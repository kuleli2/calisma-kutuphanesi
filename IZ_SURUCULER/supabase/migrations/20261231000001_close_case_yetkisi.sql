-- close_case yalnız giriş yapmış oyuncuya açık olsun.
-- 20261204000001 dosyasındaki geri alma listesinde unutulmuştu; girişsiz ziyaretçi de çağırabiliyordu.
-- (Ekibi olmayan çağrı zaten hata alıyordu, veri değişmiyordu.) Tekrar çalıştırmak zararsızdır.
revoke all on function public.close_case() from public, anon;
grant execute on function public.close_case() to authenticated;

notify pgrst, 'reload schema';
