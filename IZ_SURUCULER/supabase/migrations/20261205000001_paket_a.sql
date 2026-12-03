-- =====================================================================
-- İZ SÜRÜCÜLER – Paket A
--   1) Çağrı sistemi: vaka bir mektup/radyo/ziyaretçi… ile gelir; iki onayla başlar.
--   2) Dosya kayıtları: şüpheliler, mekânlar, zaman çizelgesi, ifadeler.
--   3) Teori + puanlama + final sahnesi (iki onay).
--   4) Akıl Hocası (Nuri Usta) ipuçları.
--   5) Deneyim puanı (DP) ve seviye.
-- Tasarım: docs/07_OYUN_SISTEMLERI.md
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. ÇAĞRI
-- ---------------------------------------------------------------------
alter table public.cases_public
  add column if not exists call_type  text,   -- mektup|ziyaretci|radyo|telefon|gazete|paket|gorev
  add column if not exists call_from  text,
  add column if not exists call_title text,
  add column if not exists call_text  text,
  add column if not exists sort_order integer not null default 100;

create table if not exists public.case_accepts (
  team_id    uuid not null references public.teams(id) on delete cascade,
  case_id    text not null references public.cases_public(id) on delete cascade,
  user_id    uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (team_id, case_id, user_id)
);
alter table public.case_accepts enable row level security;
drop policy if exists kabul_oku on public.case_accepts;
create policy kabul_oku on public.case_accepts for select to authenticated
  using (is_team_member(team_id));

-- ---------------------------------------------------------------------
-- 2. DOSYA KAYITLARI (şüpheli, mekân, zaman, ifade)
--    Vaka planında "items": {"sp_helene": {"kind":"supheli","title":..,"body":..}}
--    Ortaya çıkış: "start_items": [...] (vaka başında) ya da seçenek etkisi "add_items".
-- ---------------------------------------------------------------------
create table if not exists public.found_items (
  game_id    uuid not null references public.games(id) on delete cascade,
  item_id    text not null,
  kind       text not null check (kind in ('supheli','mekan','zaman','ifade')),
  title      text not null,
  body       text not null,
  ref        text,                 -- ifade → şüpheli; zaman → sıralama anahtarı (ör. "23:10")
  icon       text,
  found_turn integer not null,
  found_by   uuid references auth.users(id),
  primary key (game_id, item_id)
);
alter table public.found_items enable row level security;
drop policy if exists kayit_oku on public.found_items;
create policy kayit_oku on public.found_items for select to authenticated
  using (is_game_member(game_id));

create or replace function public._add_item(p_game uuid, p_plan jsonb, p_item text, p_turn int, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v jsonb := p_plan->'items'->p_item;
begin
  if v is null then raise exception 'VAKA_HATASI: kayıt % tanımsız', p_item; end if;
  insert into found_items (game_id, item_id, kind, title, body, ref, icon, found_turn, found_by)
  values (p_game, p_item, v->>'kind', v->>'title', v->>'body', v->>'ref', v->>'icon', p_turn, p_user)
  on conflict do nothing;
end $$;

-- ---------------------------------------------------------------------
-- 5. DENEYİM PUANI (önce tanımlanır; tetikleyiciler kullanır)
--    Seviye eşiği: seviye × 100 (1→2: 100, 2→3: 200 …), en çok 10.
-- ---------------------------------------------------------------------
create or replace function public._level_for(p_xp int)
returns int language plpgsql immutable as $$
declare l int := 1; x int := p_xp;
begin
  while l < 10 and x >= l * 100 loop x := x - l * 100; l := l + 1; end loop;
  return l;
end $$;

create or replace function public._give_xp(p_user uuid, p_amount int)
returns void language sql security definer set search_path = public as $$
  update profiles set xp = xp + p_amount, level = _level_for(xp + p_amount) where id = p_user;
$$;

-- Karar: +10 DP. Ayrıca seçeneğin "add_items" etkisini uygular.
create or replace function public._after_turn()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_plan jsonb; v_opt jsonb; v_it text;
begin
  perform _give_xp(new.player_id, 10);
  select cs.plan into v_plan from games g join case_secrets cs on cs.case_id = g.case_id
  where g.id = new.game_id;
  select o into v_opt from jsonb_array_elements(v_plan->'nodes'->new.node_id->'options') o
  where o->>'id' = new.option_id;
  for v_it in select jsonb_array_elements_text(coalesce(v_opt->'effects'->'add_items', '[]'::jsonb)) loop
    perform _add_item(new.game_id, v_plan, v_it, new.turn_no, new.player_id);
  end loop;
  return new;
end $$;
drop trigger if exists turns_after on public.turns;
create trigger turns_after after insert on public.turns for each row execute function public._after_turn();

-- Yeni delil: bulana +5 DP (çağrı belgesi hariç).
create or replace function public._after_evidence()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.type <> 'cagri' then perform _give_xp(new.found_by, 5); end if;
  return new;
end $$;
drop trigger if exists evidence_after on public.found_evidence;
create trigger evidence_after after insert on public.found_evidence for each row execute function public._after_evidence();

-- Ekipmanla gizli katman bulmak: +5 DP.
create or replace function public._after_inspection()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.found and new.method = 'ekipman' then perform _give_xp(new.user_id, 5); end if;
  return new;
end $$;
drop trigger if exists inspection_after on public.inspections;
create trigger inspection_after after insert on public.inspections for each row execute function public._after_inspection();

-- ---------------------------------------------------------------------
-- 1b. Vakayı başlat (ortak iç fonksiyon) ve ÇAĞRIYI KABUL ET
-- ---------------------------------------------------------------------
create or replace function public._begin_case(p_team uuid, p_case_id text, p_first uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_plan  jsonb;
  v_node  text;
  v_game  uuid;
  v_state jsonb := '{"flags":[],"clock":0}'::jsonb;
  v_it    text;
begin
  if (select count(*) from team_members where team_id = p_team) <> 2 then
    raise exception 'ORTAK_BEKLENIYOR'; end if;
  if exists (select 1 from games where team_id = p_team and status <> 'finished') then
    raise exception 'ACIK_VAKA_VAR'; end if;
  select plan into v_plan from case_secrets where case_id = p_case_id;
  if v_plan is null then raise exception 'VAKA_YOK'; end if;
  v_node := v_plan->>'start';

  insert into games (team_id, case_id, active_player, current_node, current_scene, last_summary, state)
  values (p_team, p_case_id, p_first, v_node, v_plan->'nodes'->v_node->>'text',
          'Soruşturma başladı.', v_state)
  returning id into v_game;

  -- Çağrı belgesi ilk delildir (planda "cagri" delili varsa).
  if v_plan->'evidence' ? 'cagri' then
    perform _add_evidence(v_game, v_plan, 'cagri', 0, p_first);
  end if;
  for v_it in select jsonb_array_elements_text(coalesce(v_plan->'start_items', '[]'::jsonb)) loop
    perform _add_item(v_game, v_plan, v_it, 0, p_first);
  end loop;

  insert into pending_options (game_id, turn_no, player_id, options)
  values (v_game, 1, p_first, _visible_options(v_plan, v_node, v_state, _specialty_of(p_first)));
  delete from case_accepts where team_id = p_team;
  return v_game;
end $$;

create or replace function public.start_case(p_case_id text)
returns uuid language plpgsql security definer set search_path = public as $$
begin
  if my_team_id() is null then raise exception 'EKIP_YOK'; end if;
  return _begin_case(my_team_id(), p_case_id, auth.uid());
end $$;

-- "Davayı alıyoruz": iki oyuncu da kabul edince vaka başlar.
-- İlk sırayı, çağrıyı ilk kabul eden oyuncu alır.
create or replace function public.accept_case(p_case_id text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_team uuid := my_team_id(); v_first uuid; v_game uuid;
begin
  if v_team is null then raise exception 'EKIP_YOK'; end if;
  perform 1 from teams where id = v_team for update;          -- iki kabul aynı anda gelirse sıraya koy
  if exists (select 1 from games where team_id = v_team and status <> 'finished') then
    raise exception 'ACIK_VAKA_VAR'; end if;
  if not exists (select 1 from cases_public where id = p_case_id) then raise exception 'VAKA_YOK'; end if;
  -- Başka bir çağrıya verilmiş kabul varsa, bu yenisiyle değişir.
  delete from case_accepts where team_id = v_team and user_id = auth.uid() and case_id <> p_case_id;
  insert into case_accepts (team_id, case_id, user_id) values (v_team, p_case_id, auth.uid())
  on conflict do nothing;

  if (select count(*) from case_accepts where team_id = v_team and case_id = p_case_id) = 2 then
    select user_id into v_first from case_accepts
    where team_id = v_team and case_id = p_case_id order by created_at limit 1;
    v_game := _begin_case(v_team, p_case_id, v_first);
    return jsonb_build_object('basladi', true, 'game', v_game);
  end if;
  return jsonb_build_object('basladi', false);
end $$;

create or replace function public.withdraw_accept()
returns void language sql security definer set search_path = public as $$
  delete from case_accepts where team_id = my_team_id() and user_id = auth.uid();
$$;

-- ---------------------------------------------------------------------
-- 3. TEORİ VE PUANLAMA
-- ---------------------------------------------------------------------
create table if not exists public.theories (
  game_id      uuid primary key references public.games(id) on delete cascade,
  proposed_by  uuid not null references auth.users(id),
  who          text not null,
  how          text not null,
  why          text not null,
  evidence     jsonb not null,        -- ["ev_x", ...] en çok 3
  proposed_at  timestamptz not null default now(),
  confirmed_by uuid references auth.users(id),
  result       jsonb                  -- puanlandıktan sonra dolar
);
alter table public.theories enable row level security;
drop policy if exists teori_oku on public.theories;
create policy teori_oku on public.theories for select to authenticated
  using (is_game_member(game_id));

create table if not exists public.hints_used (
  game_id      uuid not null references public.games(id) on delete cascade,
  hint_id      text not null,
  level        smallint not null,
  text         text not null,
  requested_by uuid not null references auth.users(id),
  created_at   timestamptz not null default now(),
  primary key (game_id, hint_id)
);
alter table public.hints_used enable row level security;
drop policy if exists ipucu_oku on public.hints_used;
create policy ipucu_oku on public.hints_used for select to authenticated
  using (is_game_member(game_id));

-- Teori ne zaman açılır: soruşturma bitince ya da vakanın 2/3'ü oynandıktan sonra.
create or replace function public._theory_open(g games, p_total int)
returns boolean language sql immutable as $$
  select g.status = 'theory' or (g.status = 'active' and (g.turn_no - 1) * 3 >= p_total * 2);
$$;

-- Teori formundaki kartlar (gerçek çözüm DÖNMEZ).
create or replace function public.theory_options(p_game uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare g games%rowtype; v_plan jsonb; v_total int;
begin
  select * into g from games where id = p_game;
  if not found or not is_game_member(p_game) then raise exception 'OYUN_YOK'; end if;
  select cs.plan, cp.total_turns into v_plan, v_total
  from case_secrets cs join cases_public cp on cp.id = cs.case_id where cs.case_id = g.case_id;
  return jsonb_build_object(
    'acik', _theory_open(g, v_total),
    'how',  coalesce(v_plan->'theory'->'how', '[]'::jsonb),
    'why',  coalesce(v_plan->'theory'->'why', '[]'::jsonb));
end $$;

create or replace function public.propose_theory(p_game uuid, p_who text, p_how text, p_why text, p_evidence jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare g games%rowtype; v_plan jsonb; v_total int;
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  select * into g from games where id = p_game for update;
  if not found or not is_game_member(p_game) then raise exception 'OYUN_YOK'; end if;
  select cs.plan, cp.total_turns into v_plan, v_total
  from case_secrets cs join cases_public cp on cp.id = cs.case_id where cs.case_id = g.case_id;
  if not _theory_open(g, v_total) then raise exception 'TEORI_KAPALI'; end if;
  if exists (select 1 from theories where game_id = p_game and result is not null) then
    raise exception 'TEORI_PUANLANDI'; end if;

  if not exists (select 1 from found_items where game_id = p_game and item_id = p_who and kind = 'supheli') then
    raise exception 'TEORI_GECERSIZ'; end if;
  if not exists (select 1 from jsonb_array_elements(v_plan->'theory'->'how') h where h->>'id' = p_how)
     or not exists (select 1 from jsonb_array_elements(v_plan->'theory'->'why') w where w->>'id' = p_why) then
    raise exception 'TEORI_GECERSIZ'; end if;
  if jsonb_typeof(p_evidence) <> 'array' or jsonb_array_length(p_evidence) not between 1 and 3
     or exists (select 1 from jsonb_array_elements_text(p_evidence) e
                where not exists (select 1 from found_evidence f where f.game_id = p_game and f.evidence_id = e))
     or (select count(distinct e) from jsonb_array_elements_text(p_evidence) e) <> jsonb_array_length(p_evidence) then
    raise exception 'TEORI_GECERSIZ'; end if;

  insert into theories (game_id, proposed_by, who, how, why, evidence)
  values (p_game, auth.uid(), p_who, p_how, p_why, p_evidence)
  on conflict (game_id) do update set proposed_by = excluded.proposed_by, who = excluded.who,
    how = excluded.how, why = excluded.why, evidence = excluded.evidence,
    proposed_at = now(), confirmed_by = null;
end $$;

-- Ortak onaylar → puanlanır, vaka biter, final sahnesi açılır, DP dağıtılır.
create or replace function public.confirm_theory(p_game uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  g        games%rowtype;
  t        theories%rowtype;
  v_plan   jsonb;
  v_truth  jsonb;
  s_who    int; s_how int; s_why int; s_ev int; v_pen int; v_score int;
  v_grade  text; v_end text; v_res jsonb; m uuid;
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  select * into g from games where id = p_game for update;
  if not found or not is_game_member(p_game) then raise exception 'OYUN_YOK'; end if;
  select * into t from theories where game_id = p_game;
  if not found then raise exception 'TEORI_YOK'; end if;
  if t.result is not null then return t.result; end if;           -- tekrar basılırsa aynı sonuç
  if t.proposed_by = auth.uid() then raise exception 'ORTAK_ONAYLAMALI'; end if;

  select plan into v_plan from case_secrets where case_id = g.case_id;
  v_truth := v_plan->'truth';
  s_who := case when t.who = v_truth->>'culprit' then 35 else 0 end;
  s_how := case when t.how = v_truth->>'method' then 20 else 0 end;
  s_why := case when (v_truth->'motives') ? t.why then 15 else 0 end;
  s_ev  := 10 * (select count(*) from jsonb_array_elements_text(t.evidence) e
                 where (v_truth->'key_evidence') ? e);
  v_pen := coalesce((select sum(level * 2) from hints_used where game_id = p_game), 0);
  v_score := greatest(0, s_who + s_how + s_why + s_ev - v_pen);
  v_grade := case when v_score >= 90 then 'Usta İz Sürücü'
                  when v_score >= 70 then 'Keskin Göz'
                  when v_score >= 50 then 'İzin Peşinde'
                  else 'Dosya Yeniden Açılabilir' end;
  v_end := case when s_who = 35 and v_score >= 70 then 'tam'
                when s_who = 35 then 'kismi' else 'yanlis' end;

  v_res := jsonb_build_object(
    'puan', v_score, 'derece', v_grade,
    'kim', s_who, 'nasil', s_how, 'neden', s_why, 'deliller', s_ev, 'ipucu_kesintisi', v_pen,
    'final', v_plan->'finale'->>v_end, 'final_turu', v_end,
    'gercek', v_truth->>'solution_summary');

  update theories set confirmed_by = auth.uid(), result = v_res where game_id = p_game;
  delete from pending_options where game_id = p_game;
  update games set status = 'finished', active_player = null,
    last_summary = 'Teori sunuldu: ' || v_score || ' puan – ' || v_grade, last_turn_at = now(),
    last_turn_by = auth.uid()
  where id = p_game;

  for m in select user_id from team_members where team_id = g.team_id loop
    perform _give_xp(m, v_score + case when v_pen = 0 and v_score >= 50 then 50 else 0 end);
  end loop;
  return v_res;
end $$;

-- ---------------------------------------------------------------------
-- 4. AKIL HOCASI İPUÇLARI
--    Planda "hints": [{"id","level":1-3,"needs":["ev_x"],"text"}]
--    Sıradaki ipucu: kullanılmamış, gerektirdiği deliller bulunmuş, en düşük seviyeli olan.
-- ---------------------------------------------------------------------
create or replace function public.request_hint(p_game uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g games%rowtype; v_plan jsonb; h jsonb; v_ord int;
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  select * into g from games where id = p_game for update;
  if not found or not is_game_member(p_game) then raise exception 'OYUN_YOK'; end if;
  if g.status = 'finished' then raise exception 'OYUN_AKTIF_DEGIL'; end if;
  select plan into v_plan from case_secrets where case_id = g.case_id;

  select x.h into h from jsonb_array_elements(coalesce(v_plan->'hints', '[]'::jsonb)) with ordinality x(h, ord)
  where not exists (select 1 from hints_used u where u.game_id = p_game and u.hint_id = x.h->>'id')
    and not exists (select 1 from jsonb_array_elements_text(coalesce(x.h->'needs', '[]'::jsonb)) n
                    where not exists (select 1 from found_evidence f where f.game_id = p_game and f.evidence_id = n))
  order by (x.h->>'level')::int, x.ord limit 1;
  if h is null then raise exception 'IPUCU_YOK'; end if;

  insert into hints_used (game_id, hint_id, level, text, requested_by)
  values (p_game, h->>'id', (h->>'level')::int, h->>'text', auth.uid());
  return jsonb_build_object('level', (h->>'level')::int, 'text', h->>'text');
end $$;

-- ---------------------------------------------------------------------
-- Yeni cihaza taşınma: yeni tablolar da taşınsın.
-- ---------------------------------------------------------------------
create or replace function public.join_team(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_team uuid; v_for uuid; v_me uuid := auth.uid();
begin
  if v_me is null then raise exception 'GIRIS_GEREKLI'; end if;
  if exists (select 1 from team_members where user_id = v_me) then
    raise exception 'ZATEN_EKIPTESIN'; end if;

  select id, invite_for into v_team, v_for from teams
  where invite_code = upper(trim(p_code)) and invite_expires_at > now()
  for update;
  if v_team is null then raise exception 'KOD_GECERSIZ'; end if;

  if v_for is null then
    if not exists (select 1 from profiles where id = v_me) then
      raise exception 'ONCE_KARAKTER_OLUSTUR'; end if;
    if (select count(*) from team_members where team_id = v_team) >= 2 then
      raise exception 'EKIP_DOLU'; end if;
    insert into team_members (team_id, user_id, slot) values (v_team, v_me, 2);
  else
    if v_for = v_me then raise exception 'ZATEN_EKIPTESIN'; end if;
    delete from profiles where id = v_me;
    update profiles        set id            = v_me where id            = v_for;
    update team_members    set user_id       = v_me where user_id       = v_for;
    update games           set active_player = v_me where active_player = v_for;
    update games           set last_turn_by  = v_me where last_turn_by  = v_for;
    update pending_options set player_id     = v_me where player_id     = v_for;
    update turns           set player_id     = v_me where player_id     = v_for;
    update found_evidence  set found_by      = v_me where found_by      = v_for;
    update inspections     set user_id       = v_me where user_id       = v_for;
    update found_items     set found_by      = v_me where found_by      = v_for;
    update case_accepts    set user_id       = v_me where user_id       = v_for;
    update theories        set proposed_by   = v_me where proposed_by   = v_for;
    update theories        set confirmed_by  = v_me where confirmed_by  = v_for;
    update hints_used      set requested_by  = v_me where requested_by  = v_for;
  end if;

  update teams set invite_code = null, invite_expires_at = null, invite_for = null
  where id = v_team;
  return v_team;
end $$;

-- ---------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------
revoke all on public.case_accepts, public.found_items, public.theories, public.hints_used
  from anon, authenticated;
grant select on public.case_accepts, public.found_items, public.theories, public.hints_used
  to authenticated;

revoke all on function
  public._add_item(uuid, jsonb, text, int, uuid), public._level_for(int), public._give_xp(uuid, int),
  public._after_turn(), public._after_evidence(), public._after_inspection(),
  public._begin_case(uuid, text, uuid), public._theory_open(games, int),
  public.accept_case(text), public.withdraw_accept(), public.theory_options(uuid),
  public.propose_theory(uuid, text, text, text, jsonb), public.confirm_theory(uuid),
  public.request_hint(uuid)
  from public, anon, authenticated;
grant execute on function
  public.start_case(text), public.accept_case(text), public.withdraw_accept(),
  public.theory_options(uuid), public.propose_theory(uuid, text, text, text, jsonb),
  public.confirm_theory(uuid), public.request_hint(uuid), public.join_team(text)
  to authenticated;

do $$
declare t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['case_accepts','theories','hints_used','found_items'] loop
      if not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and tablename = t) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end $$;

notify pgrst, 'reload schema';
