-- =====================================================================
-- İZ SÜRÜCÜLER – AŞAMA 1: Temel altyapı
-- Tablolar, satır düzeyi güvenlik (RLS) ve oyun kuralı fonksiyonları.
--
-- İlke: Oyuncular tablolara DOĞRUDAN yazamaz. Bütün yazma işlemleri
-- aşağıdaki fonksiyonlardan geçer; fonksiyonlar kimliği auth.uid() ile
-- doğrular. Vaka gerçekleri (case_secrets) hiçbir oyuncuya açık değildir.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. TABLOLAR
-- ---------------------------------------------------------------------

create table public.profiles (
  id             uuid primary key references auth.users(id) on delete cascade,
  detective_name text not null check (char_length(detective_name) between 2 and 20),
  specialty      text not null check (specialty in
                   ('gozlem','analiz','teknoloji','iletisim','arsiv')),
  avatar         jsonb not null default '{}'::jsonb,
  xp             integer not null default 0,
  level          integer not null default 1,
  created_at     timestamptz not null default now()
);

create table public.teams (
  id                uuid primary key default gen_random_uuid(),
  name              text not null check (char_length(name) between 2 and 30),
  invite_code       text unique,
  invite_expires_at timestamptz,
  created_by        uuid not null references auth.users(id) on delete cascade,
  created_at        timestamptz not null default now()
);

create table public.team_members (
  team_id   uuid not null references public.teams(id) on delete cascade,
  user_id   uuid not null references auth.users(id) on delete cascade,
  slot      smallint not null check (slot in (1, 2)),
  joined_at timestamptz not null default now(),
  primary key (team_id, user_id),
  unique (team_id, slot),
  unique (user_id)                      -- ilk sürüm: bir hesap = bir ekip
);

create table public.cases_public (
  id          text primary key,
  title       text not null,
  city        text not null,
  briefing    text not null,
  total_turns integer not null
);

-- Vaka planının tamamı: gerçek çözüm, düğümler, etkiler. KİMSE okuyamaz.
create table public.case_secrets (
  case_id text primary key references public.cases_public(id) on delete cascade,
  plan    jsonb not null
);

create table public.games (
  id             uuid primary key default gen_random_uuid(),
  team_id        uuid not null references public.teams(id) on delete cascade,
  case_id        text not null references public.cases_public(id),
  status         text not null default 'active'
                   check (status in ('active','theory','finished')),
  turn_no        integer not null default 1,
  active_player  uuid references auth.users(id),
  current_node   text not null,
  current_scene  text not null,           -- iki oyuncunun da görebildiği sahne metni
  last_summary   text,                    -- "Son gelişme"
  last_turn_at   timestamptz,
  last_turn_by   uuid references auth.users(id),
  state          jsonb not null default '{"flags":[],"clock":0}'::jsonb,
  created_at     timestamptz not null default now()
);
-- Bir ekibin aynı anda yalnızca bir bitmemiş oyunu olabilir.
create unique index games_one_open_per_team
  on public.games(team_id) where status <> 'finished';

-- Aktif turun seçenekleri. YALNIZCA aktif oyuncu okuyabilir.
-- Etkiler (effects) burada TUTULMAZ; sadece görünen etiketler.
create table public.pending_options (
  game_id   uuid primary key references public.games(id) on delete cascade,
  turn_no   integer not null,
  player_id uuid not null references auth.users(id),
  options   jsonb not null              -- [{id, type, label}] tam 3 adet
);

-- Oynanmış turlar. Yalnızca SEÇİLEN seçenek kaydedilir.
create table public.turns (
  id           bigint generated always as identity primary key,
  game_id      uuid not null references public.games(id) on delete cascade,
  turn_no      integer not null,
  player_id    uuid not null references auth.users(id),
  node_id      text not null,
  scene_text   text not null,
  option_id    text not null,
  option_type  text not null,
  option_label text not null,
  result_text  text not null,
  request_key  uuid not null unique,     -- çift gönderim koruması
  created_at   timestamptz not null default now(),
  unique (game_id, turn_no)
);

-- Bulunan deliller: yalnızca GÖRÜNEN bilgiler kopyalanır.
create table public.found_evidence (
  game_id     uuid not null references public.games(id) on delete cascade,
  evidence_id text not null,
  type        text not null,
  title       text not null,
  description text not null,
  found_turn  integer not null,
  found_by    uuid not null references auth.users(id),
  found_at    timestamptz not null default now(),
  primary key (game_id, evidence_id)
);

-- ---------------------------------------------------------------------
-- 2. YARDIMCI FONKSİYONLAR
-- ---------------------------------------------------------------------

create or replace function public.is_team_member(p_team uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from team_members
                 where team_id = p_team and user_id = auth.uid());
$$;

create or replace function public.my_team_id()
returns uuid language sql stable security definer set search_path = public as $$
  select team_id from team_members where user_id = auth.uid();
$$;

create or replace function public.is_game_member(p_game uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from games g
                 join team_members m on m.team_id = g.team_id
                 where g.id = p_game and m.user_id = auth.uid());
$$;

-- Bir düğümde, oyun durumuna göre görünen seçenekleri hesaplar.
-- Koşul: {"flag": "x"} → bayrak varsa; {"not_flag": "x"} → bayrak yoksa.
-- İlk uygun 3 seçenek döner. Etkiler DÖNMEZ.
create or replace function public._visible_options(p_plan jsonb, p_node text, p_state jsonb)
returns jsonb language plpgsql immutable set search_path = public as $$
declare
  opt   jsonb;
  cond  jsonb;
  flags jsonb := coalesce(p_state->'flags', '[]'::jsonb);
  res   jsonb := '[]'::jsonb;
begin
  for opt in select * from jsonb_array_elements(p_plan->'nodes'->p_node->'options') loop
    cond := opt->'requires';
    if cond is null
       or ((cond ? 'flag'     and flags ?  (cond->>'flag'))
        or (cond ? 'not_flag' and not flags ? (cond->>'not_flag'))) then
      res := res || jsonb_build_array(jsonb_build_object(
               'id', opt->>'id', 'type', opt->>'type', 'label', opt->>'label'));
    end if;
    exit when jsonb_array_length(res) = 3;
  end loop;
  if jsonb_array_length(res) <> 3 then
    raise exception 'VAKA_HATASI: % düğümünde 3 uygun seçenek yok', p_node;
  end if;
  return res;
end $$;

-- ---------------------------------------------------------------------
-- 3. OYUN FONKSİYONLARI (tek yazma yolu)
-- ---------------------------------------------------------------------

-- Dedektif profilini oluştur/güncelle. xp ve level buradan değiştirilemez.
create or replace function public.save_profile(p_name text, p_specialty text, p_avatar jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  insert into profiles (id, detective_name, specialty, avatar)
  values (auth.uid(), trim(p_name), p_specialty, coalesce(p_avatar, '{}'::jsonb))
  on conflict (id) do update
    set detective_name = excluded.detective_name,
        specialty      = excluded.specialty,
        avatar         = excluded.avatar;
end $$;

-- 10 karakterlik, tahmin edilemez davet kodu.
create or replace function public._new_invite_code()
returns text language sql volatile as $$
  select upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
$$;

create or replace function public.create_team(p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare v_team uuid; v_code text := _new_invite_code();
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  if not exists (select 1 from profiles where id = auth.uid()) then
    raise exception 'ONCE_KARAKTER_OLUSTUR'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then
    raise exception 'ZATEN_EKIPTESIN'; end if;

  insert into teams (name, invite_code, invite_expires_at, created_by)
  values (trim(p_name), v_code, now() + interval '7 days', auth.uid())
  returning id into v_team;
  insert into team_members (team_id, user_id, slot) values (v_team, auth.uid(), 1);
  return v_code;
end $$;

-- Süresi biten veya kaybolan kod için yeni kod üret (ekip henüz tek kişiyse).
create or replace function public.renew_invite_code()
returns text language plpgsql security definer set search_path = public as $$
declare v_team uuid := my_team_id(); v_code text := _new_invite_code();
begin
  if v_team is null then raise exception 'EKIP_YOK'; end if;
  if (select count(*) from team_members where team_id = v_team) >= 2 then
    raise exception 'EKIP_DOLU'; end if;
  update teams set invite_code = v_code, invite_expires_at = now() + interval '7 days'
  where id = v_team;
  return v_code;
end $$;

create or replace function public.join_team(p_code text)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_team uuid;
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  if not exists (select 1 from profiles where id = auth.uid()) then
    raise exception 'ONCE_KARAKTER_OLUSTUR'; end if;
  if exists (select 1 from team_members where user_id = auth.uid()) then
    raise exception 'ZATEN_EKIPTESIN'; end if;

  select id into v_team from teams
  where invite_code = upper(trim(p_code)) and invite_expires_at > now()
  for update;
  if v_team is null then raise exception 'KOD_GECERSIZ'; end if;
  if (select count(*) from team_members where team_id = v_team) >= 2 then
    raise exception 'EKIP_DOLU'; end if;

  insert into team_members (team_id, user_id, slot) values (v_team, auth.uid(), 2);
  update teams set invite_code = null, invite_expires_at = null where id = v_team; -- tek kullanımlık
  return v_team;
end $$;

-- Vakayı başlat. İlk sırayı vakayı başlatan oyuncu alır.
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
  values (v_game, 1, auth.uid(), _visible_options(v_plan, v_node, v_state));
  return v_game;
end $$;

-- KARAR VER. Bütün kurallar burada, tek bir işlem (transaction) içinde.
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
  v_evd    jsonb;
  v_prev   turns%rowtype;
  v_pend   pending_options%rowtype;
  v_name   text;
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;

  -- (1) Oyunu kilitle: aynı anda gelen iki istek sıraya girer.
  select * into g from games where id = p_game for update;
  if not found or not is_game_member(p_game) then raise exception 'OYUN_YOK'; end if;

  -- (2) Aynı istek daha önce işlendiyse aynı sonucu döndür: çift kayıt yok.
  --     (Kilit alındıktan sonra bakılır; böylece eş zamanlı iki kopya da güvenli.)
  select * into v_prev from turns where request_key = p_request_key;
  if found then
    if v_prev.player_id <> auth.uid() or v_prev.game_id <> p_game then
      raise exception 'GECERSIZ_ISTEK'; end if;
    return jsonb_build_object('ok', true, 'tekrar', true, 'turn_no', v_prev.turn_no,
                              'sonuc', v_prev.result_text);
  end if;
  if g.status <> 'active' then raise exception 'OYUN_AKTIF_DEGIL'; end if;

  -- (3) Sıra kontrolü.
  if g.active_player <> auth.uid() then raise exception 'SIRA_SENDE_DEGIL'; end if;

  -- (4) Tur numarası kontrolü (eski ekrandan gelen istek).
  if g.turn_no <> p_turn_no then raise exception 'TUR_ZATEN_OYNANDI'; end if;

  -- (5) Seçenek gerçekten bu oyuncuya sunulmuş mu?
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

  -- (6) Etkileri uygula.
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
    v_evd := v_plan->'evidence'->v_ev;
    if v_evd is null then raise exception 'VAKA_HATASI: delil % tanımsız', v_ev; end if;
    insert into found_evidence (game_id, evidence_id, type, title, description, found_turn, found_by)
    values (p_game, v_ev, v_evd->>'type', v_evd->>'title', v_evd->>'visible_description',
            g.turn_no, auth.uid())
    on conflict do nothing;
  end loop;

  -- (7) Tur kaydı: yalnızca seçilen seçenek.
  insert into turns (game_id, turn_no, player_id, node_id, scene_text, option_id,
                     option_type, option_label, result_text, request_key)
  values (p_game, g.turn_no, auth.uid(), g.current_node, g.current_scene, p_option_id,
          v_opt->>'type', v_opt->>'label', v_opt->>'result', p_request_key);

  -- (8) Seçilmeyen seçenekler silinir.
  delete from pending_options where game_id = p_game;

  -- (9) Sonraki düğüm ve sıra değişimi.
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
    values (p_game, g.turn_no + 1, v_other, _visible_options(v_plan, v_next, v_state));
  end if;

  return jsonb_build_object('ok', true, 'tekrar', false, 'turn_no', g.turn_no,
                            'sonuc', v_opt->>'result');
end $$;

-- ---------------------------------------------------------------------
-- 4. SATIR DÜZEYİ GÜVENLİK (RLS)
-- ---------------------------------------------------------------------
alter table public.profiles        enable row level security;
alter table public.teams           enable row level security;
alter table public.team_members    enable row level security;
alter table public.cases_public    enable row level security;
alter table public.case_secrets    enable row level security;
alter table public.games           enable row level security;
alter table public.pending_options enable row level security;
alter table public.turns           enable row level security;
alter table public.found_evidence  enable row level security;

-- Okuma izinleri (yazma izni YOK; yazma yalnızca fonksiyonlarla).
create policy profil_oku on public.profiles for select to authenticated
  using (id = auth.uid() or exists (
    select 1 from team_members a join team_members b on a.team_id = b.team_id
    where a.user_id = auth.uid() and b.user_id = profiles.id));

create policy ekip_oku on public.teams for select to authenticated
  using (is_team_member(id));

create policy uye_oku on public.team_members for select to authenticated
  using (is_team_member(team_id));

create policy vaka_oku on public.cases_public for select to authenticated using (true);

-- case_secrets: hiçbir politika yok → kimse okuyamaz.

create policy oyun_oku on public.games for select to authenticated
  using (is_team_member(team_id));

create policy secenek_oku on public.pending_options for select to authenticated
  using (player_id = auth.uid());

create policy tur_oku on public.turns for select to authenticated
  using (is_game_member(game_id));

create policy delil_oku on public.found_evidence for select to authenticated
  using (is_game_member(game_id));

-- ---------------------------------------------------------------------
-- 5. YETKİLER (Supabase'in yeni projelerdeki "açıkça izin ver" kuralına uygun)
-- ---------------------------------------------------------------------
revoke all on all tables    in schema public from anon, authenticated;
revoke all on all functions in schema public from public, anon, authenticated;

grant usage on schema public to authenticated;
grant select on public.profiles, public.teams, public.team_members, public.cases_public,
                public.games, public.pending_options, public.turns, public.found_evidence
  to authenticated;

grant execute on function
  public.save_profile(text, text, jsonb),
  public.create_team(text),
  public.renew_invite_code(),
  public.join_team(text),
  public.start_case(text),
  public.submit_decision(uuid, integer, text, uuid)
to authenticated;
-- RLS politikalarında kullanılan yardımcılar:
grant execute on function public.is_team_member(uuid), public.is_game_member(uuid),
                          public.my_team_id() to authenticated;

-- ---------------------------------------------------------------------
-- 6. ANLIK GÜNCELLEME (Realtime): "Sıra sende" bildirimi için
-- ---------------------------------------------------------------------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.games, public.pending_options;
  end if;
end $$;
