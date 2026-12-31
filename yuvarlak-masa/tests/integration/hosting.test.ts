import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { createAuth } from "@/lib/auth/config";
import { schema, type Database } from "@/lib/db";
import {
  createOwner,
  createOwnerWithSetupCode,
  isSetupOpen,
  SETUP_MAX_FAILURES,
} from "@/modules/core";
import { rateLimitCleanupJob } from "@/worker/jobs";
import { createTestDb } from "./test-db";

const BASE = "http://localhost:3000";
const CODE = "DEMO-setup-code-1234567890";
const owner = { email: "demo@example.com", displayName: "DEMO", password: "demo-password-123" };

let db: Database;
let cleanup: () => Promise<void>;

beforeAll(async () => {
  ({ db, cleanup } = await createTestDb());
});
afterAll(async () => cleanup());

describe("first-account setup (hosted)", () => {
  it("is closed without a setup code", async () => {
    expect(await isSetupOpen(db, undefined)).toBe(false);
    await expect(createOwnerWithSetupCode(db, { ...owner, code: "" }, undefined)).rejects.toThrow(
      "setup closed",
    );
  });

  it("rejects a wrong code, audits it and locks after too many tries", async () => {
    for (let i = 0; i < SETUP_MAX_FAILURES; i++) {
      await expect(
        createOwnerWithSetupCode(db, { ...owner, code: "wrong-code" }, CODE),
      ).rejects.toThrow("wrong setup code");
    }
    const audits = await db
      .select()
      .from(schema.auditLogs)
      .where(eq(schema.auditLogs.action, "setup.code_rejected"));
    expect(audits).toHaveLength(SETUP_MAX_FAILURES);
    // Even the right code is refused while locked.
    await expect(createOwnerWithSetupCode(db, { ...owner, code: CODE }, CODE)).rejects.toThrow(
      "setup attempts",
    );
  });

  it("creates the owner with the right code, then closes for good", async () => {
    // An hour later the 15-minute lock window has passed.
    const later = new Date(Date.now() + 60 * 60 * 1000);
    const user = await createOwnerWithSetupCode(db, { ...owner, code: CODE }, CODE, later);
    expect(user.id).toBeTruthy();
    expect(await isSetupOpen(db, CODE)).toBe(false);
    await expect(
      createOwnerWithSetupCode(db, { ...owner, email: "x@example.com", code: CODE }, CODE),
    ).rejects.toThrow("setup closed");
  });
});

describe("rate limits in PostgreSQL", () => {
  async function wrongSignIn(
    auth: ReturnType<typeof createAuth>,
    forwardedFor = "10.0.0.9",
  ): Promise<number> {
    const res = await auth.handler(
      new Request(`${BASE}/api/auth/sign-in/email`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: BASE,
          "x-forwarded-for": forwardedFor,
        },
        body: JSON.stringify({ email: owner.email, password: "wrong-password-xx" }),
      }),
    );
    return res.status;
  }

  it("keeps counting across separate app instances (serverless)", async () => {
    const options = { db, secret: "t".repeat(40), baseURL: BASE };
    const first = createAuth(options);
    for (let i = 0; i < 5; i++) expect(await wrongSignIn(first)).toBe(401);
    // A brand-new instance shares the counter through the database.
    expect(await wrongSignIn(createAuth(options))).toBe(429);
    expect((await db.select().from(schema.rateLimits)).length).toBeGreaterThan(0);
  });

  it("cannot be dodged with a forged X-Forwarded-For outside Vercel", async () => {
    await db.delete(schema.rateLimits);
    const auth = createAuth({ db, secret: "t".repeat(40), baseURL: BASE });
    for (let i = 1; i <= 5; i++) expect(await wrongSignIn(auth, `203.0.113.${i}`)).toBe(401);
    expect(await wrongSignIn(auth, "203.0.113.6")).toBe(429);
  });

  it("counts each address separately on Vercel, which sets the header itself", async () => {
    await db.delete(schema.rateLimits);
    vi.stubEnv("VERCEL", "1");
    const auth = createAuth({ db, secret: "t".repeat(40), baseURL: BASE });
    vi.unstubAllEnvs();
    for (let i = 0; i < 5; i++) expect(await wrongSignIn(auth, "203.0.113.1")).toBe(401);
    expect(await wrongSignIn(auth, "203.0.113.1")).toBe(429);
    expect(await wrongSignIn(auth, "203.0.113.2")).toBe(401);
  });

  it("cleanup job removes only stale counters", async () => {
    await db.insert(schema.rateLimits).values({ key: "DEMO-old", count: 1, lastRequest: 1 });
    const removed = await rateLimitCleanupJob(db);
    expect(removed).toBe(1);
    expect((await db.select().from(schema.rateLimits)).length).toBeGreaterThan(0);
  });
});

it("createOwner still refuses a second account", async () => {
  await expect(createOwner(db, { ...owner, email: "z@example.com" })).rejects.toThrow(
    "a user already exists",
  );
});

it("two setups at the same moment create only one account", async () => {
  const fresh = await createTestDb();
  try {
    for (let round = 0; round < 5; round++) {
      await fresh.db.execute(sql`truncate table ${schema.users} cascade`);
      const results = await Promise.allSettled(
        ["a", "b"].map((x) =>
          createOwnerWithSetupCode(
            fresh.db,
            { ...owner, email: `${x}${round}@example.com`, code: CODE },
            CODE,
          ),
        ),
      );
      expect(await fresh.db.select().from(schema.users)).toHaveLength(1);
      const refused = results.flatMap((r) => (r.status === "rejected" ? [String(r.reason)] : []));
      expect(refused).toHaveLength(1);
      expect(refused[0]).toMatch(/a user already exists|setup closed/);
    }
  } finally {
    await fresh.cleanup();
  }
});
