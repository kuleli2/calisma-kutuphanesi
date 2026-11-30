"use client";

import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage } from "@/lib/auth/messages";

export default function SignInPage() {
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Submit stays disabled until hydrated, so the browser never sends the form natively.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError(null);
    const { data, error: err } = await authClient.signIn.email({
      email: String(form.get("email")),
      password: String(form.get("password")),
    });
    if (err) {
      setError(authErrorMessage(err));
      setBusy(false);
      return;
    }
    // With two-factor on, the client plugin redirects to /giris/dogrulama.
    if (data && !("twoFactorRedirect" in data && data.twoFactorRedirect)) {
      window.location.href = "/";
    }
  }

  return (
    <main className="auth-shell">
      <form className="card auth-card" method="post" onSubmit={onSubmit}>
        <h1>Yuvarlak Masa</h1>
        <p className="muted">Arthur&apos;un yerine oturmak için giriş yapın.</p>
        <label className="field">
          E-posta
          <input name="email" type="email" autoComplete="username" required />
        </label>
        <label className="field">
          Şifre
          <input name="password" type="password" autoComplete="current-password" required />
        </label>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
        <button className="btn btn-primary" type="submit" disabled={busy || !ready}>
          {busy ? "Giriş yapılıyor…" : "Giriş yap"}
        </button>
      </form>
    </main>
  );
}
