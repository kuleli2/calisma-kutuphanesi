"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage } from "@/lib/auth/messages";

export default function VerifyPage() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Submit stays disabled until hydrated, so the browser never sends the form natively.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code")).replace(/\s/g, "");
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.twoFactor.verifyTotp({ code });
    if (err) {
      setError(authErrorMessage(err));
      setBusy(false);
      return;
    }
    window.location.href = "/";
  }

  return (
    <main className="auth-shell">
      <form className="card auth-card" method="post" onSubmit={onSubmit}>
        <h1>Doğrulama</h1>
        <p className="muted">Doğrulama uygulamanızdaki 6 haneli kodu girin.</p>
        <label className="field">
          Kod
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9 ]{6,7}"
            maxLength={7}
            required
            autoFocus
          />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary" type="submit" disabled={busy || !ready}>
          {busy ? "Doğrulanıyor…" : "Doğrula"}
        </button>
        <Link className="muted" href="/giris">
          Girişe dön
        </Link>
      </form>
    </main>
  );
}
