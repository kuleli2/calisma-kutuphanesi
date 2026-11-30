import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { schema, type Database } from "@/lib/db";
import {
  createProject,
  listProjects,
  listTrashedProjects,
  restoreProject,
  trashProject,
} from "@/modules/projects";
import { createTestDb } from "./test-db";

let db: Database;
let cleanup: () => Promise<void>;

beforeAll(async () => {
  ({ db, cleanup } = await createTestDb());
});
afterAll(async () => cleanup());

describe("projects (soft delete)", () => {
  it("trash and restore never erase the row, and every step is audited", async () => {
    const project = await createProject(db, "user", { title: "DEMO kitap" });
    expect((await listProjects(db)).map((p) => p.id)).toEqual([project.id]);

    await trashProject(db, "user", project.id);
    expect(await listProjects(db)).toEqual([]);
    expect((await listTrashedProjects(db)).map((p) => p.id)).toEqual([project.id]);

    await restoreProject(db, "user", project.id);
    expect((await listProjects(db)).map((p) => p.id)).toEqual([project.id]);

    const audits = await db
      .select()
      .from(schema.auditLogs)
      .where(eq(schema.auditLogs.entityId, project.id))
      .orderBy(schema.auditLogs.id);
    expect(audits.map((a) => a.action)).toEqual([
      "project.create",
      "project.trash",
      "project.restore",
    ]);
  });

  it("rejects an empty title and trashing twice", async () => {
    await expect(createProject(db, "user", { title: "  " })).rejects.toThrow();
    const p = await createProject(db, "user", { title: "DEMO iki" });
    await trashProject(db, "user", p.id);
    await expect(trashProject(db, "user", p.id)).rejects.toThrow("not found");
  });
});
