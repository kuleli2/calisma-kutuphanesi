import type { Database } from "@/lib/db";
import { schema } from "@/lib/db";

/** A transaction or the db itself: audit rows are written in the same transaction as the change. */
export type DbExecutor = Pick<Database, "insert" | "select" | "update">;

export interface AuditEntry {
  actor: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  before?: unknown;
  after?: unknown;
  metadata?: Record<string, unknown>;
}

export const SYSTEM_ACTOR = "system";

export async function recordAudit(db: DbExecutor, entry: AuditEntry): Promise<void> {
  await db.insert(schema.auditLogs).values({
    actor: entry.actor,
    action: entry.action,
    entityType: entry.entityType,
    entityId: entry.entityId ?? null,
    before: entry.before ?? null,
    after: entry.after ?? null,
    metadata: entry.metadata ?? null,
  });
}
