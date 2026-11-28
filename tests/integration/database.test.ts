import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { checkDatabase, schema, type Database } from "@/lib/db";
import { seedDepartments } from "@/modules/core";
import { createTestDb } from "./test-db";

let db: Database;
let cleanup: () => Promise<void>;

beforeAll(async () => {
  ({ db, cleanup } = await createTestDb());
});
afterAll(async () => cleanup());

describe("migrations on an empty database", () => {
  it("creates all Sprint 1 tables", async () => {
    const result = await db.execute<{ table_name: string }>(
      sql`select table_name from information_schema.tables where table_schema = 'public' order by table_name`,
    );
    expect(result.rows.map((r) => r.table_name)).toEqual(
      expect.arrayContaining(["approvals", "audit_logs", "departments", "user_settings", "users"]),
    );
    expect(await checkDatabase(db)).toBe(true);
  });

  it("seeds Y/Z/A departments idempotently and audits the inserts", async () => {
    expect(await seedDepartments(db)).toEqual(["Y", "Z", "A"]);
    expect(await seedDepartments(db)).toEqual([]);
    const departments = await db.select().from(schema.departments);
    expect(departments.map((d) => d.code).sort()).toEqual(["A", "Y", "Z"]);
    const audits = await db.select().from(schema.auditLogs);
    expect(audits.filter((a) => a.action === "department.seed")).toHaveLength(3);
  });

  it("stores users with settings", async () => {
    const [user] = await db
      .insert(schema.users)
      .values({ email: "demo@example.com", displayName: "DEMO Kullanıcı" })
      .returning();
    await db.insert(schema.userSettings).values({ userId: user!.id });
    const [settings] = await db.select().from(schema.userSettings);
    expect(settings).toMatchObject({ locale: "tr", timezone: "Europe/Istanbul" });
  });
});
