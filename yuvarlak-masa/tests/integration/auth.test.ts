import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { schema, type Database } from "@/lib/db";
import { createAuth, type Auth } from "@/lib/auth/config";
import { createOwner } from "@/modules/core";
import { totpFromUri } from "../helpers/totp";
import { createTestDb } from "./test-db";

const BASE = "http://localhost:3000";
const owner = { email: "demo@example.com", displayName: "DEMO", password: "demo-password-123" };

let db: Database;
let cleanup: () => Promise<void>;
let auth: Auth;

beforeAll(async () => {
  ({ db, cleanup } = await createTestDb());
  auth = createAuth({ db, secret: "t".repeat(40), baseURL: BASE });
  await createOwner(db, owner);
});
afterAll(async () => cleanup());

/** Collects Set-Cookie values into a Cookie header. */
function cookiesFrom(res: Response, jar = new Map<string, string>()): Map<string, string> {
  for (const line of res.headers.getSetCookie()) {
    const [pair] = line.split(";");
    const [name, ...rest] = pair!.split("=");
    jar.set(name!.trim(), rest.join("="));
  }
  return jar;
}
const header = (jar: Map<string, string>) =>
  new Headers({ cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; "), origin: BASE });

async function signIn(password = owner.password): Promise<Response> {
  return auth.api.signInEmail({
    body: { email: owner.email, password },
    headers: new Headers({ origin: BASE }),
    asResponse: true,
  });
}

describe("auth (single user + TOTP)", () => {
  it("refuses a second user and public sign-up", async () => {
    await expect(createOwner(db, { ...owner, email: "x@example.com" })).rejects.toThrow(
      "a user already exists",
    );
    const res = await auth.api.signUpEmail({
      body: { email: "y@example.com", password: "another-pass-123", name: "x" },
      asResponse: true,
    });
    expect(res.ok).toBe(false);
  });

  it("rejects a wrong password", async () => {
    expect((await signIn("wrong-password-xx")).status).toBe(401);
  });

  it("enables TOTP, then requires the code at sign-in", async () => {
    const first = await signIn();
    expect(first.ok).toBe(true);
    const jar = cookiesFrom(first);

    const enable = await auth.api.enableTwoFactor({
      body: { password: owner.password },
      headers: header(jar),
    });
    if (enable.method !== "totp") throw new Error("expected totp enrollment");
    expect(enable.totpURI).toMatch(/^otpauth:\/\/totp\//);

    // Verifying the first code turns two-factor on.
    const verify = await auth.api.verifyTOTP({
      body: { code: totpFromUri(enable.totpURI) },
      headers: header(jar),
      asResponse: true,
    });
    expect(verify.ok).toBe(true);
    const [user] = await db.select().from(schema.users);
    expect(user?.twoFactorEnabled).toBe(true);

    // A fresh sign-in now stops at the second step: no session yet.
    const second = await signIn();
    expect(await second.json()).toMatchObject({ twoFactorRedirect: true });
    const pending = cookiesFrom(second);
    const noSession = await auth.api.getSession({ headers: header(pending) });
    expect(noSession).toBeNull();

    const wrong = await auth.api.verifyTOTP({
      body: { code: "000000" },
      headers: header(pending),
      asResponse: true,
    });
    expect(wrong.ok).toBe(false);

    const ok = await auth.api.verifyTOTP({
      body: { code: totpFromUri(enable.totpURI) },
      headers: header(pending),
      asResponse: true,
    });
    expect(ok.ok).toBe(true);
    const session = await auth.api.getSession({ headers: header(cookiesFrom(ok, pending)) });
    expect(session?.user.email).toBe(owner.email);

    const audits = await db.select().from(schema.auditLogs);
    expect(audits.some((a) => a.action === "auth.session.create")).toBe(true);
  });
});
