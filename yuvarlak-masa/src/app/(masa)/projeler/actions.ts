"use server";

import { revalidatePath } from "next/cache";
import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { toUserError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { createProject, restoreProject, trashProject } from "@/modules/projects";

export interface ActionState {
  error?: string;
}

/** Server actions: session (+2FA) checked on every call; Next.js verifies the request origin (CSRF). */
export async function createProjectAction(
  _prev: ActionState,
  form: FormData,
): Promise<ActionState> {
  const session = await requireSession();
  try {
    await createProject(getDb(), session.user.id, {
      title: String(form.get("title") ?? ""),
      description: String(form.get("description") ?? ""),
    });
  } catch (error) {
    logger.warn("createProject failed", { error });
    const { code, message } = toUserError(error);
    return { error: code === "VALIDATION_ERROR" ? "Proje adı 1–200 karakter olmalı." : message };
  }
  revalidatePath("/projeler");
  return {};
}

export async function trashProjectAction(form: FormData): Promise<void> {
  const session = await requireSession();
  await trashProject(getDb(), session.user.id, String(form.get("id")));
  revalidatePath("/projeler");
  revalidatePath("/arsiv");
}

export async function restoreProjectAction(form: FormData): Promise<void> {
  const session = await requireSession();
  await restoreProject(getDb(), session.user.id, String(form.get("id")));
  revalidatePath("/projeler");
  revalidatePath("/arsiv");
}
