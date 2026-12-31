import { hashPassword } from "better-auth/crypto";
import { count } from "drizzle-orm";
import type { Database } from "@/lib/db";
import { schema } from "@/lib/db";
import { ValidationError } from "@/lib/errors";
import { recordAudit, SYSTEM_ACTOR } from "@/modules/audit";

export const MIN_PASSWORD_LENGTH = 12;

/**
 * Creates the single owner account (email + password, credential provider).
 * Refuses if a user already exists: the app is single-user and sign-up is closed.
 */
export async function createOwner(
  db: Database,
  input: { email: string; displayName: string; password: string },
): Promise<{ id: string }> {
  const email = input.email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new ValidationError("invalid email");
  if (input.password.length < MIN_PASSWORD_LENGTH) throw new ValidationError("password too short");

  const passwordHash = await hashPassword(input.password);
  try {
    // Serializable: the "no user yet" check and the insert count as one step.
    return await db.transaction(
      async (tx) => {
        const [existing] = await tx.select({ n: count() }).from(schema.users);
        if ((existing?.n ?? 0) > 0) throw new ValidationError("a user already exists");

        const [user] = await tx
          .insert(schema.users)
          .values({ email, displayName: input.displayName.trim() || "Arthur", emailVerified: true })
          .returning({ id: schema.users.id });
        if (!user) throw new Error("user insert returned no row");
        await tx.insert(schema.accounts).values({
          userId: user.id,
          accountId: user.id,
          providerId: "credential",
          password: passwordHash,
        });
        await tx.insert(schema.userSettings).values({ userId: user.id });
        await recordAudit(tx, {
          actor: SYSTEM_ACTOR,
          action: "user.create_owner",
          entityType: "user",
          entityId: user.id,
          after: { email },
        });
        return user;
      },
      { isolationLevel: "serializable" },
    );
  } catch (error) {
    // Two setups at the same moment: PostgreSQL keeps one and cancels the other.
    if (isSerializationFailure(error)) throw new ValidationError("a user already exists");
    throw error;
  }
}

/** SQLSTATE 40001; Drizzle may wrap the driver error in `cause`. */
function isSerializationFailure(error: unknown): boolean {
  for (let e = error; e instanceof Error; e = e.cause) {
    if ("code" in e && e.code === "40001") return true;
  }
  return false;
}
