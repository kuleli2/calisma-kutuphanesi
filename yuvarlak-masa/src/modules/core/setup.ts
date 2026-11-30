import { createHash, timingSafeEqual } from "node:crypto";
import { and, count, eq, gt } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { schema } from "@/lib/db";
import { RateLimitError, ValidationError } from "@/lib/errors";
import { recordAudit, SYSTEM_ACTOR } from "@/modules/audit";
import { createOwner } from "./users";

/** Failed setup-code attempts allowed per window (counted in the audit log, so shared by all instances). */
export const SETUP_MAX_FAILURES = 5;
export const SETUP_WINDOW_MS = 15 * 60 * 1000;
const REJECTED = "setup.code_rejected";

/** True when the first-account page may be used: a setup code is configured and no user exists. */
export async function isSetupOpen(db: Database, setupCode: string | undefined): Promise<boolean> {
  if (!setupCode) return false;
  const [row] = await db.select({ n: count() }).from(schema.users);
  return (row?.n ?? 0) === 0;
}

function sameCode(given: string, expected: string): boolean {
  // Hash first so lengths match and the comparison is constant-time.
  const a = createHash("sha256").update(given).digest();
  const b = createHash("sha256").update(expected).digest();
  return timingSafeEqual(a, b);
}

/**
 * Hosted first-run: creates the single owner account when the one-time SETUP_CODE matches.
 * Wrong codes are audited and limited; once a user exists this always refuses.
 */
export async function createOwnerWithSetupCode(
  db: Database,
  input: { code: string; email: string; displayName: string; password: string },
  setupCode: string | undefined,
  now: Date = new Date(),
): Promise<{ id: string }> {
  if (!(await isSetupOpen(db, setupCode)) || !setupCode) {
    throw new ValidationError("setup closed");
  }
  const since = new Date(now.getTime() - SETUP_WINDOW_MS);
  const [failures] = await db
    .select({ n: count() })
    .from(schema.auditLogs)
    .where(and(eq(schema.auditLogs.action, REJECTED), gt(schema.auditLogs.createdAt, since)));
  if ((failures?.n ?? 0) >= SETUP_MAX_FAILURES) throw new RateLimitError("setup attempts");

  if (!sameCode(input.code.trim(), setupCode)) {
    await recordAudit(db, { actor: SYSTEM_ACTOR, action: REJECTED, entityType: "setup" });
    throw new ValidationError("wrong setup code");
  }
  return createOwner(db, input);
}
