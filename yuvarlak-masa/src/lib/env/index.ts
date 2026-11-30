import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z
    .string({
      error: "DATABASE_URL tanımlı değil. .env.example dosyasını .env.local olarak kopyalayın.",
    })
    .url({ error: "DATABASE_URL geçerli bir bağlantı adresi değil." }),
  DATABASE_URL_TEST: z
    .string()
    .url({ error: "DATABASE_URL_TEST geçerli bir bağlantı adresi değil." })
    .optional(),
  BETTER_AUTH_SECRET: z
    .string({ error: "BETTER_AUTH_SECRET tanımlı değil. .env.example dosyasına bakın." })
    .min(32, { error: "BETTER_AUTH_SECRET en az 32 karakter olmalı." }),
  APP_URL: z
    .string()
    .url({ error: "APP_URL geçerli bir adres değil." })
    .default("http://localhost:3000"),
  FILE_STORAGE_DIR: z.string().default(".data/files"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),
});

export type Env = z.infer<typeof envSchema>;

export class EnvValidationError extends Error {
  constructor(public readonly issues: string[]) {
    super(`Ortam değişkenleri hatalı:\n- ${issues.join("\n- ")}`);
    this.name = "EnvValidationError";
  }
}

export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    throw new EnvValidationError(
      result.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`),
    );
  }
  return result.data;
}

let cached: Env | undefined;

/** Validated environment; throws a readable Turkish error on first access if invalid. */
export function getEnv(): Env {
  cached ??= parseEnv(process.env);
  return cached;
}
