/** Turkish messages for Better Auth error codes (never show raw server errors to the user). */
const MESSAGES: Record<string, string> = {
  INVALID_EMAIL_OR_PASSWORD: "E-posta veya şifre hatalı.",
  INVALID_PASSWORD: "Şifre hatalı.",
  INVALID_CODE: "Kod hatalı. Uygulamadaki güncel kodu girin.",
  INVALID_TWO_FACTOR_COOKIE: "Doğrulama süresi doldu. Lütfen yeniden giriş yapın.",
  TOO_MANY_ATTEMPTS: "Çok fazla deneme yapıldı. Lütfen biraz bekleyin.",
  TOTP_ALREADY_ENABLED: "İki aşamalı doğrulama zaten açık.",
};

export function authErrorMessage(
  error: { code?: string; status?: number } | null | undefined,
): string {
  if (!error) return "Beklenmeyen bir hata oluştu.";
  if (error.status === 429) return "Çok fazla deneme yapıldı. Lütfen bir dakika bekleyin.";
  return (error.code && MESSAGES[error.code]) || "İşlem tamamlanamadı. Lütfen tekrar deneyin.";
}
