import Link from "next/link";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { isSetupOpen, MIN_PASSWORD_LENGTH } from "@/modules/core";
import { FirstAccountForm } from "./form";

export const dynamic = "force-dynamic";

/** One-time owner account creation for hosted installs (needs SETUP_CODE; closes once a user exists). */
export default async function FirstSetupPage() {
  const open = await isSetupOpen(getDb(), getEnv().SETUP_CODE);
  return (
    <main className="auth-shell">
      {open ? (
        <FirstAccountForm minPassword={MIN_PASSWORD_LENGTH} />
      ) : (
        <div className="card auth-card">
          <h1>İlk kurulum kapalı</h1>
          <p className="muted">Hesap zaten oluşturulmuş ya da kurulum kodu tanımlı değil.</p>
          <Link className="btn btn-primary" href="/giris">
            Girişe git
          </Link>
        </div>
      )}
    </main>
  );
}
