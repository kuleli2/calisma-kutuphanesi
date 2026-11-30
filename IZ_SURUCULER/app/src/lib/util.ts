// Sunucudan gelen hata kodlarını anlaşılır Türkçeye çevirir.
const MESSAGES: Record<string, string> = {
  GIRIS_GEREKLI: "Önce giriş yapmalısın.",
  ONCE_KARAKTER_OLUSTUR: "Önce dedektif karakterini oluştur.",
  ZATEN_EKIPTESIN: "Zaten bir ekiptesin.",
  KOD_GECERSIZ: "Davet kodu geçersiz veya süresi dolmuş.",
  EKIP_DOLU: "Bu ekip zaten iki kişi.",
  EKIP_YOK: "Henüz bir ekibin yok.",
  ORTAK_BEKLENIYOR: "Vakayı başlatmak için ortağının ekibe katılması gerekiyor.",
  ACIK_VAKA_VAR: "Ekibin zaten açık bir vakası var.",
  VAKA_YOK: "Bu vaka bulunamadı.",
  SIRA_SENDE_DEGIL: "Şu an sıra sende değil.",
  TUR_ZATEN_OYNANDI: "Bu tur zaten oynanmış. Ekran yenileniyor.",
  SECENEK_GECERSIZ: "Bu seçenek artık geçerli değil. Ekran yenileniyor.",
  OYUN_AKTIF_DEGIL: "Bu vakada şu an karar verilemiyor.",
  "Invalid login credentials": "E-posta veya şifre hatalı.",
  "Email not confirmed": "E-posta adresin henüz onaylanmamış. Gelen kutunu kontrol et.",
  "User already registered": "Bu e-posta ile zaten bir hesap var.",
  "email rate limit exceeded": "Çok fazla e-posta istendi. Biraz bekleyip tekrar dene.",
  "Failed to fetch": "İnternet bağlantısı yok gibi görünüyor.",
};

export function trError(e: unknown): string {
  const msg = e instanceof Error ? e.message : typeof e === "object" && e && "message" in e ? String((e as { message: unknown }).message) : String(e);
  for (const [k, v] of Object.entries(MESSAGES)) if (msg.includes(k)) return v;
  if (msg.toLowerCase().includes("password")) return "Şifre en az 8 karakter olmalı.";
  return "Bir şeyler ters gitti: " + msg;
}

const rtf = new Intl.RelativeTimeFormat("tr", { numeric: "auto" });
export function timeAgo(iso: string | null): string {
  if (!iso) return "";
  const s = (new Date(iso).getTime() - Date.now()) / 1000;
  const steps: [number, Intl.RelativeTimeFormatUnit][] = [[60, "second"], [60, "minute"], [24, "hour"], [7, "day"], [4.35, "week"], [12, "month"]];
  let v = s;
  for (const [n, unit] of steps) {
    if (Math.abs(v) < n) return rtf.format(Math.round(v), unit);
    v /= n;
  }
  return rtf.format(Math.round(v), "year");
}

// Bir karar için "istek anahtarı": aynı turda tekrar denenirse aynı anahtar kullanılır,
// böylece internet kopup yeniden gönderilse bile çift kayıt oluşmaz.
export function requestKey(gameId: string, turnNo: number, optionId: string): string {
  const k = `iz:req:${gameId}:${turnNo}:${optionId}`;
  let v = localStorage.getItem(k);
  if (!v) { v = crypto.randomUUID(); localStorage.setItem(k, v); }
  return v;
}
