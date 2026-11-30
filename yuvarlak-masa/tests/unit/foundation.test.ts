import { describe, expect, it } from "vitest";
import { EnvValidationError, parseEnv } from "@/lib/env";
import { ApprovalRequiredError, toUserError } from "@/lib/errors";
import { MASK, redact } from "@/lib/logger";

describe("env", () => {
  it("throws a Turkish error when DATABASE_URL is missing", () => {
    expect(() => parseEnv({})).toThrow(EnvValidationError);
    expect(() => parseEnv({})).toThrow(/DATABASE_URL tanımlı değil/);
  });
  it("accepts a valid environment", () => {
    const env = parseEnv({
      DATABASE_URL: "postgres://u:p@localhost:5432/db",
      BETTER_AUTH_SECRET: "x".repeat(32),
    });
    expect(env.LOG_LEVEL).toBe("info");
  });
  it("uses the Vercel production domain when APP_URL is unset or blank", () => {
    const base = {
      DATABASE_URL: "postgres://u:p@localhost:5432/db",
      BETTER_AUTH_SECRET: "x".repeat(32),
    };
    const env = parseEnv({
      ...base,
      APP_URL: "",
      VERCEL_PROJECT_PRODUCTION_URL: "demo.vercel.app",
    });
    expect(env.APP_URL).toBe("https://demo.vercel.app");
    expect(parseEnv(base).APP_URL).toBe("http://localhost:3000");
  });
  it("accepts POSTGRES_URL from the Vercel Neon integration", () => {
    const env = parseEnv({
      POSTGRES_URL: "postgres://u:p@host:5432/db",
      BETTER_AUTH_SECRET: "x".repeat(32),
    });
    expect(env.DATABASE_URL).toBe("postgres://u:p@host:5432/db");
  });
  it("rejects a short CRON_SECRET or SETUP_CODE", () => {
    const base = {
      DATABASE_URL: "postgres://u:p@localhost:5432/db",
      BETTER_AUTH_SECRET: "x".repeat(32),
    };
    expect(() => parseEnv({ ...base, CRON_SECRET: "short" })).toThrow(/CRON_SECRET/);
    expect(() => parseEnv({ ...base, SETUP_CODE: "short" })).toThrow(/SETUP_CODE/);
  });
});

describe("errors", () => {
  it("exposes only the Turkish user message", () => {
    const err = new ApprovalRequiredError("action 42 not approved", { id: 42 });
    expect(toUserError(err)).toEqual({
      code: "APPROVAL_REQUIRED",
      message: "Bu işlem için onayınız gerekiyor.",
      status: 403,
    });
    expect(toUserError(new Error("db exploded")).message).toBe("Beklenmeyen bir hata oluştu.");
  });
});

describe("logger redact", () => {
  it("masks secret keys and URL credentials", () => {
    const out = redact({
      password: "hunter2",
      nested: { apiKey: "sk-123", ok: "visible" },
      url: "postgres://postgres:secretpw@localhost:5432/db",
    }) as Record<string, unknown>;
    expect(out.password).toBe(MASK);
    expect(out.nested).toEqual({ apiKey: MASK, ok: "visible" });
    expect(out.url).toBe(`postgres://postgres:${MASK}@localhost:5432/db`);
  });
});
