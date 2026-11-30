import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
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
  async function wrongSignIn(auth: ReturnType<typeof createAuth>): Promise<number> {
    const res = await auth.handler(
      new Request(`${BASE}/api/auth/sign-in/email`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: BASE,
          "x-forwarded-for": "10.0.0.9",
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
