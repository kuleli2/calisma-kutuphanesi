import { and, desc, eq, isNotNull, isNull } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { schema } from "@/lib/db";
import { NotFoundError, ValidationError } from "@/lib/errors";
import { recordAudit } from "@/modules/audit";

export type Project = typeof schema.projects.$inferSelect;

export async function listProjects(db: Database): Promise<Project[]> {
  return db
    .select()
    .from(schema.projects)
    .where(isNull(schema.projects.deletedAt))
    .orderBy(desc(schema.projects.createdAt));
}

/** Projects in the trash (Arşiv). */
export async function listTrashedProjects(db: Database): Promise<Project[]> {
  return db
    .select()
    .from(schema.projects)
    .where(isNotNull(schema.projects.deletedAt))
    .orderBy(desc(schema.projects.deletedAt));
}

export async function createProject(
  db: Database,
  actor: string,
  input: { title: string; description?: string; departmentId?: string | null },
): Promise<Project> {
  const title = input.title.trim();
  if (!title || title.length > 200) throw new ValidationError("project title must be 1-200 chars");
  return db.transaction(async (tx) => {
    const [row] = await tx
      .insert(schema.projects)
      .values({
        title,
        description: input.description?.trim() || null,
        departmentId: input.departmentId ?? null,
      })
      .returning();
    if (!row) throw new Error("project insert returned no row");
    await recordAudit(tx, {
      actor,
      action: "project.create",
      entityType: "project",
      entityId: row.id,
      after: row,
    });
    return row;
  });
}

async function setDeleted(
  db: Database,
  actor: string,
  id: string,
  trash: boolean,
): Promise<Project> {
  return db.transaction(async (tx) => {
    const [before] = await tx
      .select()
      .from(schema.projects)
      .where(
        and(
          eq(schema.projects.id, id),
          trash ? isNull(schema.projects.deletedAt) : isNotNull(schema.projects.deletedAt),
        ),
      )
      .for("update");
    if (!before) throw new NotFoundError(`project ${id} not found`);
    const [after] = await tx
      .update(schema.projects)
      .set({ deletedAt: trash ? new Date() : null, updatedAt: new Date() })
      .where(eq(schema.projects.id, id))
      .returning();
    if (!after) throw new Error("project update returned no row");
    await recordAudit(tx, {
      actor,
      action: trash ? "project.trash" : "project.restore",
      entityType: "project",
      entityId: id,
      before,
      after,
    });
    return after;
  });
}

/** Soft delete: moves the project to the trash; nothing is erased. */
export function trashProject(db: Database, actor: string, id: string): Promise<Project> {
  return setDeleted(db, actor, id, true);
}

export function restoreProject(db: Database, actor: string, id: string): Promise<Project> {
  return setDeleted(db, actor, id, false);
}
