-- =====================================================================
-- İZ SÜRÜCÜLER – Uzmanlık ve ekipman sistemi
--
-- 1) UZMAN SEÇENEĞİ: Vaka planında bir seçenek
--      "requires": {"specialty": "teknoloji"}
--    taşıyabilir. Yalnızca o uzmanlıktaki oyuncunun karar ekranına çıkar
--    (turda yine tam 3 seçenek: uzman seçeneği genel seçeneklerden birinin
--    yerini alır). Diğer oyuncu bu seçeneği hiçbir yoldan göremez.
--
-- 2) GİZLİ KATMAN + EKİPMAN: Bir delil, planda
--      "layers": [{"specialty": "gozlem", "text": "..."}]
--    taşıyabilir. Her uzmanlığın kişisel bir ekipmanı vardır:
--      gozlem → UV Fener · analiz → Zaman Çizelgesi · teknoloji → Dijital Mercek
--      iletisim → Ses Kaydedici · arsiv → Şifre Çözücü
--    Oyuncu, bulunmuş bir delili sırası beklemeden kendi ekipmanıyla
--    inceleyebilir (vaka başına sınırlı hak, varsayılan 3). Katman onun
--    uzmanlığına aitse ortaya çıkar ve ortak dosyaya düşer; değilse
--    "dikkat çekici bir şey yok" sonucu alınır (bu da bir bilgidir).
--
-- 3) DOLAMBAÇLI YOL: Uzman olmayan ekip aynı bilgiye hikâyede daha uzun
--    bir yoldan ulaşabilir: seçeneğin etkisinde
--      "effects": {"reveal_layers": ["ev_tuy:gozlem"]}
--
-- Not: Uzmanlık, ekibin açık bir vakası varken değiştirilemez.
-- =====================================================================

-- Ortaya çıkarılmış uzman katmanları ve ekipman kullanımları.
create table if not exists public.inspections (
  id          bigint generated always as identity primary key,
  game_id     uuid not null references public.games(id) on delete cascade,
  evidence_id text not null,
  user_id     uuid not null references auth.users(id),
  specialty   text not null,               -- kullanılan ekipmanın uzmanlığı
  method      text not null check (method in ('ekipman','hikaye')),
  found       boolean not null,            -- katman bulundu mu?
  text        text not null,
  turn_no     integer not null,
  created_at  timestamptz not null default now(),
  unique (game_id, evidence_id, specialty)
);
alter table public.inspections enable row level security;
drop policy if exists inceleme_oku on public.inspections;
create policy inceleme_oku on public.inspections for select to authenticated
  using (is_game_member(game_id));

-- Uzmanlığın ekipmanının adı (sunucu mesajları için).
create or replace function public._tool_name(p_specialty text)
returns text language sql immutable as $$
  select case p_specialty
    when 'gozlem'    then 'UV Fener'
    when 'analiz'    then 'Zaman Çizelgesi'
    when 'teknoloji' then 'Dijital Mercek'
    when 'iletisim'  then 'Ses Kaydedici'
    when 'arsiv'     then 'Şifre Çözücü'
  end;
$$;

-- Bir seçenek koşulu sağlanıyor mu? Koşuldaki bütün alanlar sağlanmalı (VE).
--   {"flag": "x"} · {"not_flag": "x"} · {"specialty": "analiz"}
create or replace function public._cond_ok(p_cond jsonb, p_state jsonb, p_specialty text)
returns boolean language sql immutable as $$
  select p_cond is null or (
        (not p_cond ? 'flag'      or coalesce(p_state->'flags', '[]'::jsonb) ? (p_cond->>'flag'))
    and (not p_cond ? 'not_flag'  or not coalesce(p_state->'flags', '[]'::jsonb) ? (p_cond->>'not_flag'))
    and (not p_cond ? 'specialty' or p_cond->>'specialty' = p_specialty));
$$;

-- Görünen seçenekler: önce uygun genel seçenekler, uzman seçeneği varsa
-- en çok 1 tanesi son sıraya girer. Her zaman tam 3. Etkiler DÖNMEZ.
create or replace function public._visible_options(p_plan jsonb, p_node text, p_state jsonb, p_specialty text)
returns jsonb language plpgsql immutable set search_path = public as $$
declare
  opt     jsonb;
  general jsonb := '[]'::jsonb;
  expert  jsonb := null;
  res     jsonb;
begin
  for opt in select * from jsonb_array_elements(p_plan->'nodes'->p_node->'options') loop
    continue when not _cond_ok(opt->'requires', p_state, p_specialty);
    if opt->'requires' ? 'specialty' then
      if expert is null then
        expert := jsonb_build_object('id', opt->>'id', 'type', opt->>'type',
                    'label', opt->>'label', 'specialty', opt->'requires'->>'specialty');
      end if;
    else
      general := general || jsonb_build_array(jsonb_build_object(
                   'id', opt->>'id', 'type', opt->>'type', 'label', opt->>'label'));
    end if;
  end loop;

  if expert is not null and jsonb_array_length(general) >= 2 then
    res := (select jsonb_agg(e) from (select e from jsonb_array_elements(general) e limit 2) x)
           || jsonb_build_array(expert);
  elsif jsonb_array_length(general) >= 3 then
    res := (select jsonb_agg(e) from (select e from jsonb_array_elements(general) e limit 3) x);
  else
    raise exception 'VAKA_HATASI: % düğümünde 3 uygun seçenek yok', p_node;
  end if;
  return res;
end $$;

-- Eski (uzmanlıksız) sürüm artık kullanılmıyor.
drop function if exists public._visible_options(jsonb, text, jsonb);

create or replace function public._specialty_of(p_user uuid)
returns text language sql stable security definer set search_path = public as $$
  select specialty from profiles where id = p_user;
$$;

-- Bir delili oyuna ekle (zaten varsa dokunma). Yalnızca görünen bilgiler.
create or replace function public._add_evidence(p_game uuid, p_plan jsonb, p_ev text, p_turn int, p_user uuid)
returns void language plpgsql security definer set search_path = public as $$
declare v_evd jsonb := p_plan->'evidence'->p_ev;
begin
  if v_evd is null then raise exception 'VAKA_HATASI: delil % tanımsız', p_ev; end if;
  insert into found_evidence (game_id, evidence_id, type, title, description, found_turn, found_by)
  values (p_game, p_ev, v_evd->>'type', v_evd->>'title', v_evd->>'visible_description', p_turn, p_user)
  on conflict do nothing;
end $$;

-- Uzmanlık: açık vaka varken değiştirilemez.
create or replace function public.save_profile(p_name text, p_specialty text, p_avatar jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare v_old text := _specialty_of(auth.uid());
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  if v_old is not null and v_old <> p_specialty and exists (
       select 1 from games g where g.team_id = my_team_id() and g.status <> 'finished') then
    raise exception 'UZMANLIK_KILITLI';
  end if;
  insert into profiles (id, detective_name, specialty, avatar)
  values (auth.uid(), trim(p_name), p_specialty, coalesce(p_avatar, '{}'::jsonb))
  on conflict (id) do update
    set detective_name = excluded.detective_name,
        specialty      = excluded.specialty,
        avatar         = excluded.avatar;
end $$;

create or replace function public.start_case(p_case_id text)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  v_team uuid := my_team_id();
  v_plan jsonb;
  v_node text;
  v_game uuid;
  v_state jsonb := '{"flags":[],"clock":0}'::jsonb;
begin
  if v_team is null then raise exception 'EKIP_YOK'; end if;
  if (select count(*) from team_members where team_id = v_team) <> 2 then
    raise exception 'ORTAK_BEKLENIYOR'; end if;
  if exists (select 1 from games where team_id = v_team and status <> 'finished') then
    raise exception 'ACIK_VAKA_VAR'; end if;

  select plan into v_plan from case_secrets where case_id = p_case_id;
  if v_plan is null then raise exception 'VAKA_YOK'; end if;
  v_node := v_plan->>'start';

  insert into games (team_id, case_id, active_player, current_node, current_scene,
                     last_summary, state)
  values (v_team, p_case_id, auth.uid(), v_node, v_plan->'nodes'->v_node->>'text',
          'Soruşturma başladı.', v_state)
  returning id into v_game;

  insert into pending_options (game_id, turn_no, player_id, options)
  values (v_game, 1, auth.uid(),
          _visible_options(v_plan, v_node, v_state, _specialty_of(auth.uid())));
  return v_game;
end $$;

-- KARAR VER. (Önceki sürüme ek: uzman seçeneği, reveal_layers.)
create or replace function public.submit_decision(
  p_game uuid, p_turn_no integer, p_option_id text, p_request_key uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  g        games%rowtype;
  v_plan   jsonb;
  v_node   jsonb;
  v_opt    jsonb;
  v_next   text;
  v_nextn  jsonb;
  v_state  jsonb;
  v_other  uuid;
  v_ev     text;
  v_rl     text;
  v_ev_id  text;
  v_spec   text;
  v_layer  jsonb;
  v_prev   turns%rowtype;
  v_pend   pending_options%rowtype;
  v_name   text;
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;

  select * into g from games where id = p_game for update;
  if not found or not is_game_member(p_game) then raise exception 'OYUN_YOK'; end if;

  select * into v_prev from turns where request_key = p_request_key;
  if found then
    if v_prev.player_id <> auth.uid() or v_prev.game_id <> p_game then
      raise exception 'GECERSIZ_ISTEK'; end if;
    return jsonb_build_object('ok', true, 'tekrar', true, 'turn_no', v_prev.turn_no,
                              'sonuc', v_prev.result_text);
  end if;
  if g.status <> 'active' then raise exception 'OYUN_AKTIF_DEGIL'; end if;
  if g.active_player <> auth.uid() then raise exception 'SIRA_SENDE_DEGIL'; end if;
  if g.turn_no <> p_turn_no then raise exception 'TUR_ZATEN_OYNANDI'; end if;

  select * into v_pend from pending_options where game_id = p_game;
  if not found or v_pend.player_id <> auth.uid() or v_pend.turn_no <> g.turn_no
     or not exists (select 1 from jsonb_array_elements(v_pend.options) o
                    where o->>'id' = p_option_id) then
    raise exception 'SECENEK_GECERSIZ';
  end if;

  select plan into v_plan from case_secrets where case_id = g.case_id;
  v_node := v_plan->'nodes'->g.current_node;
  select o into v_opt from jsonb_array_elements(v_node->'options') o
  where o->>'id' = p_option_id;

  -- Etkiler
  v_state := g.state;
  if v_opt->'effects' ? 'flags_add' then
    v_state := jsonb_set(v_state, '{flags}',
      (select coalesce(jsonb_agg(distinct f), '[]'::jsonb) from (
         select jsonb_array_elements_text(v_state->'flags') f
         union select jsonb_array_elements_text(v_opt->'effects'->'flags_add')) x));
  end if;
  if v_opt->'effects' ? 'flags_remove' then
    v_state := jsonb_set(v_state, '{flags}',
      (select coalesce(jsonb_agg(f), '[]'::jsonb) from
         jsonb_array_elements_text(v_state->'flags') f
       where not (v_opt->'effects'->'flags_remove') ? f));
  end if;
  if v_opt->'effects' ? 'clock' then
    v_state := jsonb_set(v_state, '{clock}',
      to_jsonb(coalesce((v_state->>'clock')::int, 0) + (v_opt->'effects'->>'clock')::int));
  end if;
  for v_ev in select jsonb_array_elements_text(coalesce(v_opt->'effects'->'add_evidence','[]'::jsonb)) loop
    perform _add_evidence(p_game, v_plan, v_ev, g.turn_no, auth.uid());
  end loop;
  -- Dolambaçlı yol: uzman katmanı hikâyeyle ortaya çıkar ("delil:uzmanlık").
  for v_rl in select jsonb_array_elements_text(coalesce(v_opt->'effects'->'reveal_layers','[]'::jsonb)) loop
    v_ev_id := split_part(v_rl, ':', 1);
    v_spec  := split_part(v_rl, ':', 2);
    select l into v_layer from jsonb_array_elements(v_plan->'evidence'->v_ev_id->'layers') l
    where l->>'specialty' = v_spec;
    if v_layer is null then raise exception 'VAKA_HATASI: katman % tanımsız', v_rl; end if;
    perform _add_evidence(p_game, v_plan, v_ev_id, g.turn_no, auth.uid());
    insert into inspections (game_id, evidence_id, user_id, specialty, method, found, text, turn_no)
    values (p_game, v_ev_id, auth.uid(), v_spec, 'hikaye', true, v_layer->>'text', g.turn_no)
    on conflict do nothing;
  end loop;

  insert into turns (game_id, turn_no, player_id, node_id, scene_text, option_id,
                     option_type, option_label, result_text, request_key)
  values (p_game, g.turn_no, auth.uid(), g.current_node, g.current_scene, p_option_id,
          v_opt->>'type', v_opt->>'label', v_opt->>'result', p_request_key);

  delete from pending_options where game_id = p_game;

  v_next  := v_opt->>'next';
  v_nextn := v_plan->'nodes'->v_next;
  if v_nextn is null then raise exception 'VAKA_HATASI: düğüm % yok', v_next; end if;
  select user_id into v_other from team_members
  where team_id = g.team_id and user_id <> auth.uid();
  select detective_name into v_name from profiles where id = auth.uid();

  update games set
    turn_no       = g.turn_no + 1,
    current_node  = v_next,
    current_scene = v_nextn->>'text',
    state         = v_state,
    active_player = case when (v_nextn->>'end')::boolean then null else v_other end,
    status        = case when (v_nextn->>'end')::boolean then 'theory' else 'active' end,
    last_summary  = v_name || ': ' || (v_opt->>'label'),
    last_turn_at  = now(),
    last_turn_by  = auth.uid()
  where id = p_game;

  if not coalesce((v_nextn->>'end')::boolean, false) then
    insert into pending_options (game_id, turn_no, player_id, options)
    values (p_game, g.turn_no + 1, v_other,
            _visible_options(v_plan, v_next, v_state, _specialty_of(v_other)));
  end if;

  return jsonb_build_object('ok', true, 'tekrar', false, 'turn_no', g.turn_no,
                            'sonuc', v_opt->>'result');
end $$;

-- EKİPMANLA İNCELE: Sıra gerekmez. Vaka başına sınırlı hak.
create or replace function public.use_equipment(p_game uuid, p_evidence text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  g       games%rowtype;
  v_plan  jsonb;
  v_spec  text := _specialty_of(auth.uid());
  v_limit int;
  v_used  int;
  v_layer jsonb;
  v_text  text;
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  select * into g from games where id = p_game for update;   -- eş zamanlı kullanımı sıraya koy
  if not found or not is_game_member(p_game) then raise exception 'OYUN_YOK'; end if;
  if g.status = 'finished' then raise exception 'OYUN_AKTIF_DEGIL'; end if;
  if v_spec is null then raise exception 'ONCE_KARAKTER_OLUSTUR'; end if;
  if not exists (select 1 from found_evidence where game_id = p_game and evidence_id = p_evidence) then
    raise exception 'DELIL_BULUNMADI'; end if;
  if exists (select 1 from inspections where game_id = p_game and evidence_id = p_evidence
             and specialty = v_spec) then
    raise exception 'ZATEN_INCELENDI'; end if;

  select plan into v_plan from case_secrets where case_id = g.case_id;
  v_limit := coalesce((v_plan->>'equipment_uses')::int, 3);
  select count(*) into v_used from inspections
  where game_id = p_game and user_id = auth.uid() and method = 'ekipman';
  if v_used >= v_limit then raise exception 'EKIPMAN_HAKKI_BITTI'; end if;

  select l into v_layer from jsonb_array_elements(coalesce(v_plan->'evidence'->p_evidence->'layers', '[]'::jsonb)) l
  where l->>'specialty' = v_spec;
  v_text := coalesce(v_layer->>'text',
            _tool_name(v_spec) || ' ile incelediğinde dikkat çekici bir şey görmedin.');

  insert into inspections (game_id, evidence_id, user_id, specialty, method, found, text, turn_no)
  values (p_game, p_evidence, auth.uid(), v_spec, 'ekipman', v_layer is not null, v_text, g.turn_no);

  return jsonb_build_object('found', v_layer is not null, 'text', v_text,
                            'kalan', v_limit - v_used - 1);
end $$;

-- Kalan ekipman hakkım (ekranda göstermek için).
create or replace function public.equipment_left(p_game uuid)
returns integer language sql stable security definer set search_path = public as $$
  select coalesce((cs.plan->>'equipment_uses')::int, 3)
       - (select count(*)::int from inspections i
          where i.game_id = p_game and i.user_id = auth.uid() and i.method = 'ekipman')
  from games g join case_secrets cs on cs.case_id = g.case_id
  where g.id = p_game and is_game_member(p_game);
$$;

-- Teori aşaması gelene kadar: soruşturması biten vakayı kapat (yeni vaka açılabilsin).
create or replace function public.close_case()
returns void language plpgsql security definer set search_path = public as $$
begin
  if my_team_id() is null then raise exception 'EKIP_YOK'; end if;
  update games set status = 'finished', active_player = null
  where team_id = my_team_id() and status = 'theory';
  if not found then raise exception 'KAPATILACAK_VAKA_YOK'; end if;
end $$;

-- Yeni cihaza taşınmada ekipman kayıtları da taşınsın.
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
  end if;

  update teams set invite_code = null, invite_expires_at = null, invite_for = null
  where id = v_team;
  return v_team;
end $$;

-- ---------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------
revoke all on public.inspections from anon, authenticated;
grant select on public.inspections to authenticated;
revoke all on function public._tool_name(text), public._cond_ok(jsonb, jsonb, text),
  public._visible_options(jsonb, text, jsonb, text), public._specialty_of(uuid),
  public._add_evidence(uuid, jsonb, text, int, uuid),
  public.use_equipment(uuid, text), public.equipment_left(uuid)
  from public, anon, authenticated;
grant execute on function public.use_equipment(uuid, text), public.equipment_left(uuid), public.close_case(),
  public.save_profile(text, text, jsonb), public.start_case(text),
  public.submit_decision(uuid, integer, text, uuid), public.join_team(text)
  to authenticated;

do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables
                     where pubname = 'supabase_realtime' and tablename = 'inspections') then
    alter publication supabase_realtime add table public.inspections;
  end if;
end $$;

notify pgrst, 'reload schema';
