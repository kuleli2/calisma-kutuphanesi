"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { decideApproval } from "@/modules/approvals";

/** The user's decision only changes the approval's status; nothing is executed here. */
async function decide(form: FormData, approve: boolean): Promise<void> {
  const session = await requireSession();
  const note = String(form.get("note") ?? "").trim();
  await decideApproval(getDb(), String(form.get("id")), {
    approve,
    decidedBy: session.user.id,
    note: note || undefined,
  });
  revalidatePath("/onaylar");
  revalidatePath("/");
}

// Separate actions per button: the decision never depends on which field the browser sends.
export async function approveAction(form: FormData): Promise<void> {
  await decide(form, true);
}

export async function rejectAction(form: FormData): Promise<void> {
  await decide(form, false);
}
