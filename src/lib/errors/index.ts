/**
 * Base application error. `userMessage` is safe to show (Turkish);
 * `message` and `details` are for logs only.
 */
export class AppError extends Error {
  constructor(
    message: string,
    public readonly userMessage: string,
    public readonly code: string,
    public readonly status: number = 500,
    public readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "Gönderilen bilgiler geçersiz.", "VALIDATION_ERROR", 400, details);
  }
}

export class NotFoundError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "Aradığınız kayıt bulunamadı.", "NOT_FOUND", 404, details);
  }
}

export class ApprovalRequiredError extends AppError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, "Bu işlem için onayınız gerekiyor.", "APPROVAL_REQUIRED", 403, details);
  }
}

export class RateLimitError extends AppError {
  constructor(message = "Rate limit exceeded") {
    super(message, "Çok fazla istek gönderildi. Lütfen biraz bekleyin.", "RATE_LIMITED", 429);
  }
}

/** Converts any thrown value into a safe, user-facing payload. */
export function toUserError(error: unknown): { code: string; message: string; status: number } {
  if (error instanceof AppError) {
    return { code: error.code, message: error.userMessage, status: error.status };
  }
  return { code: "INTERNAL_ERROR", message: "Beklenmeyen bir hata oluştu.", status: 500 };
}
