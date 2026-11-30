import { desc, eq } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { schema } from "@/lib/db";
import { ApprovalRequiredError, NotFoundError, ValidationError } from "@/lib/errors";
import { recordAudit } from "@/modules/audit";

export type Approval = typeof schema.approvals.$inferSelect;

export interface ApprovalRequest {
  actionType: string;
  payload: Record<string, unknown>;
  requestedBy: string;
}

/** Opens a "pending" approval. Nothing is executed at this point. */
export async function requestApproval(db: Database, input: ApprovalRequest): Promise<Approval> {
  return db.transaction(async (tx) => {
    const [row] = await tx.insert(schema.approvals).values(input).returning();
    if (!row) throw new Error("approval insert returned no row");
    await recordAudit(tx, {
      actor: input.requestedBy,
      action: "approval.request",
      entityType: "approval",
      entityId: row.id,
      after: row,
    });
    return row;
  });
}

/** Approves or rejects a pending approval. Only the user decides. */
export async function decideApproval(
  db: Database,
  id: string,
  decision: { approve: boolean; decidedBy: string; note?: string },
): Promise<Approval> {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(schema.approvals)
      .where(eq(schema.approvals.id, id))
      .for("update");
    if (!current) throw new NotFoundError(`approval ${id} not found`);
    if (current.status !== "pending") {
      throw new ValidationError(`approval ${id} is ${current.status}, not pending`);
    }
    const [row] = await tx
      .update(schema.approvals)
      .set({
        status: decision.approve ? "approved" : "rejected",
        decidedBy: decision.decidedBy,
        decidedAt: new Date(),
        decisionNote: decision.note ?? null,
        updatedAt: new Date(),
      })
      .where(eq(schema.approvals.id, id))
      .returning();
    if (!row) throw new Error("approval update returned no row");
    await recordAudit(tx, {
      actor: decision.decidedBy,
      action: decision.approve ? "approval.approve" : "approval.reject",
      entityType: "approval",
      entityId: id,
      before: current,
      after: row,
    });
    return row;
  });
}

/**
 * Runs `executor` only if the approval is "approved", then marks it "executed" (exactly once).
 * Any other status throws ApprovalRequiredError and the executor is never called.
 */
export async function executeApproved<T>(
  db: Database,
  id: string,
  actor: string,
  executor: (payload: Record<string, unknown>) => Promise<T>,
): Promise<T> {
  return db.transaction(async (tx) => {
    const [current] = await tx
      .select()
      .from(schema.approvals)
      .where(eq(schema.approvals.id, id))
      .for("update");
    if (!current) throw new NotFoundError(`approval ${id} not found`);
    if (current.status !== "approved") {
      throw new ApprovalRequiredError(`approval ${id} is ${current.status}; execution refused`);
    }
    const result = await executor(current.payload);
    const [row] = await tx
      .update(schema.approvals)
      .set({ status: "executed", executedAt: new Date(), updatedAt: new Date() })
      .where(eq(schema.approvals.id, id))
      .returning();
    await recordAudit(tx, {
      actor,
      action: "approval.execute",
      entityType: "approval",
      entityId: id,
      before: current,
      after: row,
    });
    return result;
  });
}

export async function countPendingApprovals(db: Database): Promise<number> {
  const rows = await db
    .select({ id: schema.approvals.id })
    .from(schema.approvals)
    .where(eq(schema.approvals.status, "pending"));
  return rows.length;
}

export async function listApprovals(db: Database): Promise<Approval[]> {
  return db.select().from(schema.approvals).orderBy(desc(schema.approvals.createdAt)).limit(100);
}
