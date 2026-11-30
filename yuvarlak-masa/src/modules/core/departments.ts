import type { Database } from "@/lib/db";
import { schema } from "@/lib/db";
import { recordAudit, SYSTEM_ACTOR } from "@/modules/audit";

export const DEFAULT_DEPARTMENTS = [
  { code: "Y", name: "Yaratım", description: "Üretim ve yaratıcı işler" },
  { code: "Z", name: "Zekâ", description: "Analiz ve strateji" },
  { code: "A", name: "Araştırma", description: "Bilgi toplama ve doğrulama" },
] as const;

/** Idempotent: inserts missing default departments and audits each insert. Returns inserted codes. */
export async function seedDepartments(db: Database): Promise<string[]> {
  return db.transaction(async (tx) => {
    const inserted = await tx
      .insert(schema.departments)
      .values([...DEFAULT_DEPARTMENTS])
      .onConflictDoNothing({ target: schema.departments.code })
      .returning();
    for (const row of inserted) {
      await recordAudit(tx, {
        actor: SYSTEM_ACTOR,
        action: "department.seed",
        entityType: "department",
        entityId: row.id,
        after: row,
      });
    }
    return inserted.map((row) => row.code);
  });
}
