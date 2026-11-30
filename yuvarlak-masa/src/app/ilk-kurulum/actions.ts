"use server";

import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { toUserError } from "@/lib/errors";
import { logger } from "@/lib/logger";
import { createOwnerWithSetupCode, MIN_PASSWORD_LENGTH } from "@/modules/core";

export interface SetupState {
  error?: string;
}

const MESSAGES: Record<string, string> = {
  "setup closed": "İlk kurulum kapalı: hesap zaten var ya da kurulum kodu tanımlı değil.",
  "wrong setup code": "Kurulum kodu yanlış.",
  "setup attempts": "Çok fazla yanlış deneme. 15 dakika sonra tekrar deneyin.",
  "a user already exists": "Zaten bir hesap var (uygulama tek kullanıcılı).",
  "password too short": `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`,
  "invalid email": "E-posta adresi geçersiz.",
};

/** Hosted first run: creates the owner account with the one-time SETUP_CODE. No session needed. */
export async function createFirstAccountAction(
  _prev: SetupState,
  form: FormData,
): Promise<SetupState> {
  const password = String(form.get("password") ?? "");
  if (password !== String(form.get("passwordAgain") ?? "")) {
    return { error: "Şifreler aynı değil." };
  }
  try {
    await createOwnerWithSetupCode(
      getDb(),
      {
        code: String(form.get("code") ?? ""),
        email: String(form.get("email") ?? ""),
        displayName: String(form.get("displayName") ?? ""),
        password,
      },
      getEnv().SETUP_CODE,
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "";
    if (!MESSAGES[message]) logger.warn("first account setup failed", { error });
    return { error: MESSAGES[message] ?? toUserError(error).message };
  }
  redirect("/giris");
}
