-- =====================================================================
-- İZ SÜRÜCÜLER – Davet koduyla giriş (e-postasız ikinci oyuncu)
--
-- İkinci oyuncu (ör. çocuk) e-posta/şifre girmez: Supabase'in "anonim
-- giriş" özelliğiyle cihazına özel bir hesap açılır ve davet koduyla
-- ekibe katılır.
--
-- Cihaz değişirse: ekip kurucusu "yeniden bağlanma kodu" üretir. Ortak,
-- yeni cihazda bu kodu aynı "davet kodu" kutusuna yazar; karakteri, ekibi
-- ve bütün oyun geçmişi yeni cihazdaki hesaba taşınır.
--
-- Supabase panelinde gereken ayar: Authentication → Sign In / Providers →
-- "Allow anonymous sign-ins" AÇIK.
-- =====================================================================

-- Kod kimin için? null = yeni üye daveti; dolu = bu üyenin yeni cihazı.
alter table public.teams
  add column if not exists invite_for uuid references auth.users(id) on delete set null;

-- Giriş yapan hesap e-postasız (anonim) mı?
create or replace function public._is_guest(p_user uuid)
returns boolean language sql stable security definer set search_path = public, auth as $$
  select coalesce((select u.is_anonymous from auth.users u where u.id = p_user), false);
$$;

-- E-postasız hesaplar ekip KURAMAZ (cihaz kaybolursa ekip de kaybolmasın).
create or replace function public.create_team(p_name text)
returns text language plpgsql security definer set search_path = public as $$
declare v_team uuid; v_code text := _new_invite_code();
begin
  if auth.uid() is null then raise exception 'GIRIS_GEREKLI'; end if;
  if _is_guest(auth.uid()) then raise exception 'MISAFIR_EKIP_KURAMAZ'; end if;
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

-- Yeni üye daveti yenilenince, varsa eski "yeniden bağlanma" kodu geçersizleşir.
create or replace function public.renew_invite_code()
returns text language plpgsql security definer set search_path = public as $$
declare v_team uuid := my_team_id(); v_code text := _new_invite_code();
begin
  if v_team is null then raise exception 'EKIP_YOK'; end if;
  if (select count(*) from team_members where team_id = v_team) >= 2 then
    raise exception 'EKIP_DOLU'; end if;
  update teams set invite_code = v_code, invite_expires_at = now() + interval '7 days',
                   invite_for = null
  where id = v_team;
  return v_code;
end $$;

-- Ortağın cihazı değişti: onun için tek kullanımlık yeniden bağlanma kodu.
-- Yalnızca e-postasız (anonim) ortak için üretilebilir; e-postalı ortak
-- yeni cihazda e-postasıyla girer. Kodu yalnızca e-postalı üye üretebilir.
create or replace function public.new_reconnect_code()
returns text language plpgsql security definer set search_path = public as $$
declare v_team uuid := my_team_id(); v_partner uuid; v_code text := _new_invite_code();
begin
  if v_team is null then raise exception 'EKIP_YOK'; end if;
  if _is_guest(auth.uid()) then raise exception 'MISAFIR_KOD_URETEMEZ'; end if;
  select user_id into v_partner from team_members
  where team_id = v_team and user_id <> auth.uid();
  if v_partner is null then raise exception 'ORTAK_YOK'; end if;
  if not _is_guest(v_partner) then raise exception 'ORTAK_EPOSTALI'; end if;

  update teams set invite_code = v_code, invite_expires_at = now() + interval '1 day',
                   invite_for = v_partner
  where id = v_team;
  return v_code;
end $$;

-- Giriş ekranı için: kod geçerli mi, ne tür? ('yeni' | 'geri' | null)
-- Giriş yapmamış kullanıcı da çağırabilir; ekip hakkında başka bilgi vermez.
create or replace function public.invite_code_kind(p_code text)
returns text language sql stable security definer set search_path = public as $$
  select case when invite_for is null then 'yeni' else 'geri' end
  from teams
  where invite_code = upper(trim(p_code)) and invite_expires_at > now();
$$;

-- Davet koduyla katıl. Kod bir "yeniden bağlanma" koduysa, eski cihazdaki
-- hesabın karakteri, ekip üyeliği ve oyun kayıtları bu hesaba taşınır.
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
    -- Yeni üye
    if not exists (select 1 from profiles where id = v_me) then
      raise exception 'ONCE_KARAKTER_OLUSTUR'; end if;
    if (select count(*) from team_members where team_id = v_team) >= 2 then
      raise exception 'EKIP_DOLU'; end if;
    insert into team_members (team_id, user_id, slot) values (v_team, v_me, 2);
  else
    -- Yeni cihaz: eski hesabın her şeyini bu hesaba taşı.
    if v_for = v_me then raise exception 'ZATEN_EKIPTESIN'; end if;
    delete from profiles where id = v_me;          -- varsa yeni cihazda açılmış boş karakter
    update profiles        set id            = v_me where id            = v_for;
    update team_members    set user_id       = v_me where user_id       = v_for;
    update games           set active_player = v_me where active_player = v_for;
    update games           set last_turn_by  = v_me where last_turn_by  = v_for;
    update pending_options set player_id     = v_me where player_id     = v_for;
    update turns           set player_id     = v_me where player_id     = v_for;
    update found_evidence  set found_by      = v_me where found_by      = v_for;
  end if;

  update teams set invite_code = null, invite_expires_at = null, invite_for = null
  where id = v_team;                                -- tek kullanımlık
  return v_team;
end $$;

-- ---------------------------------------------------------------------
-- Yetkiler
-- ---------------------------------------------------------------------
revoke all on function public._is_guest(uuid), public.new_reconnect_code(),
                       public.invite_code_kind(text) from public, anon, authenticated;
grant usage on schema public to anon;
grant execute on function public.invite_code_kind(text) to anon, authenticated;
grant execute on function public.new_reconnect_code() to authenticated;
grant execute on function public.create_team(text), public.renew_invite_code(),
                          public.join_team(text) to authenticated;

-- Supabase'in fonksiyon listesini hemen yenile (yoksa 'schema cache' hatası görülebilir).
notify pgrst, 'reload schema';
