import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins/two-factor";
import type { Database } from "@/lib/db";
import { schema } from "@/lib/db";
import { recordAudit } from "@/modules/audit";

export const APP_NAME = "Yuvarlak Masa";

export interface AuthOptions {
  db: Database;
  secret: string;
  baseURL: string;
}

/**
 * Single-user auth: email + password, sign-up disabled (user is created by script),
 * TOTP two-factor. Better Auth's own rate limiter and origin (CSRF) checks are on.
 */
export function createAuth({ db, secret, baseURL }: AuthOptions) {
  return betterAuth({
    appName: APP_NAME,
    secret,
    baseURL,
    trustedOrigins: [baseURL],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: schema.users,
        session: schema.sessions,
        account: schema.accounts,
        verification: schema.verifications,
        twoFactor: schema.twoFactors,
        rateLimit: schema.rateLimits,
      },
    }),
    user: { modelName: "user", fields: { name: "displayName" } },
    emailAndPassword: { enabled: true, disableSignUp: true, minPasswordLength: 12 },
    session: { expiresIn: 60 * 60 * 24 * 7, updateAge: 60 * 60 * 24 },
    rateLimit: {
      enabled: true,
      // Database, not memory: on serverless hosting memory is not shared between requests.
      storage: "database",
      window: 60,
      max: 30,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/two-factor/verify-totp": { window: 60, max: 5 },
      },
    },
    advanced: {
      database: { generateId: "uuid" },
      useSecureCookies: baseURL.startsWith("https://"),
      // Sign-in limits are counted per client IP. Vercel overwrites X-Forwarded-For with the real
      // address; anywhere else a client can send any value, so the header is ignored there and all
      // requests share one counter. (trustedProxies would not help: it still accepts a forged value.)
      ipAddress: { ipAddressHeaders: process.env.VERCEL ? ["x-forwarded-for"] : [] },
    },
    databaseHooks: {
      session: {
        create: {
          after: async (session) => {
            await recordAudit(db, {
              actor: session.userId,
              action: "auth.session.create",
              entityType: "session",
              entityId: session.id,
              metadata: { userAgent: session.userAgent ?? null },
            });
          },
        },
      },
    },
    plugins: [twoFactor({ issuer: APP_NAME }), nextCookies()],
  });
}

export type Auth = ReturnType<typeof createAuth>;
