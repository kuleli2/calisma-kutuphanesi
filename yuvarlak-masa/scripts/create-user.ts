/**
 * Creates the single owner account. Run once: pnpm user:create
 * The password is typed hidden and never logged. Two-factor (TOTP) is set up at first sign-in.
 */
import { createInterface } from "node:readline";
import { createDb } from "../src/lib/db";
import { parseEnv } from "../src/lib/env";
import { createOwner, MIN_PASSWORD_LENGTH } from "../src/modules/core";
import { loadLocalEnv } from "./load-env";

function ask(question: string, hidden = false): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      const write = (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput;
      (rl as unknown as { _writeToOutput: (s: string) => void })._writeToOutput = (s: string) =>
        write.call(rl, s.startsWith(question) ? s : "*");
    }
    rl.question(question, (answer) => {
      rl.close();
      if (hidden) process.stdout.write("\n");
      resolve(answer);
    });
  });
}

async function main(): Promise<void> {
  loadLocalEnv();
  const { db, pool } = createDb(parseEnv(process.env).DATABASE_URL);
  try {
    const email = await ask("E-posta: ");
    const displayName = await ask("Görünen ad (boş bırakılırsa Arthur): ");
    const password = await ask(`Şifre (en az ${MIN_PASSWORD_LENGTH} karakter): `, true);
    const again = await ask("Şifre (tekrar): ", true);
    if (password !== again) throw new Error("Şifreler aynı değil.");
    await createOwner(db, { email, displayName, password });
    console.log("Kullanıcı oluşturuldu. İlk girişte iki aşamalı doğrulamayı kuracaksınız.");
  } finally {
    await pool.end();
  }
}

main().catch((error: unknown) => {
  const msg = error instanceof Error ? error.message : String(error);
  const tr: Record<string, string> = {
    "a user already exists": "Zaten bir kullanıcı var (uygulama tek kullanıcılı).",
    "password too short": `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.`,
    "invalid email": "E-posta adresi geçersiz.",
  };
  console.error("Kullanıcı oluşturulamadı:", tr[msg] ?? msg);
  process.exit(1);
});
