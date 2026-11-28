import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { schema, type Database } from "@/lib/db";
import { ApprovalRequiredError } from "@/lib/errors";
import { decideApproval, executeApproved, requestApproval } from "@/modules/approvals";
import { createTestDb } from "./test-db";

let db: Database;
let cleanup: () => Promise<void>;

beforeAll(async () => {
  ({ db, cleanup } = await createTestDb());
});
afterAll(async () => cleanup());

const request = { actionType: "demo.send", payload: { text: "DEMO" }, requestedBy: "agent:test" };

describe("approval service", () => {
  it("never executes a pending approval", async () => {
    const approval = await requestApproval(db, request);
    expect(approval.status).toBe("pending");
    const executor = vi.fn(async () => "done");
    await expect(executeApproved(db, approval.id, "agent:test", executor)).rejects.toBeInstanceOf(
      ApprovalRequiredError,
    );
    expect(executor).not.toHaveBeenCalled();
  });

  it("never executes a rejected approval", async () => {
    const approval = await requestApproval(db, request);
    await decideApproval(db, approval.id, { approve: false, decidedBy: "user" });
    const executor = vi.fn(async () => "done");
    await expect(executeApproved(db, approval.id, "agent:test", executor)).rejects.toBeInstanceOf(
      ApprovalRequiredError,
    );
    expect(executor).not.toHaveBeenCalled();
  });

  it("executes an approved action exactly once and audits every step", async () => {
    const approval = await requestApproval(db, request);
    await decideApproval(db, approval.id, { approve: true, decidedBy: "user" });
    const executor = vi.fn(async (payload: Record<string, unknown>) => payload.text);
    expect(await executeApproved(db, approval.id, "agent:test", executor)).toBe("DEMO");
    await expect(executeApproved(db, approval.id, "agent:test", executor)).rejects.toBeInstanceOf(
      ApprovalRequiredError,
    );
    expect(executor).toHaveBeenCalledTimes(1);

    const audits = await db
      .select()
      .from(schema.auditLogs)
      .where(eq(schema.auditLogs.entityId, approval.id))
      .orderBy(schema.auditLogs.id);
    expect(audits.map((a) => a.action)).toEqual([
      "approval.request",
      "approval.approve",
      "approval.execute",
    ]);
  });
});
