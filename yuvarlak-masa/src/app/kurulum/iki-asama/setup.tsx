"use client";

import QRCode from "qrcode";
import { useEffect, useState, type FormEvent } from "react";
import { authClient } from "@/lib/auth/client";
import { authErrorMessage } from "@/lib/auth/messages";

interface Enrollment {
  totpURI: string;
  qr: string;
  secret: string;
  backupCodes: string[];
}

export function TwoFactorSetup() {
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // Submit stays disabled until hydrated, so the browser never sends the form natively.
  const [ready, setReady] = useState(false);
  useEffect(() => setReady(true), []);

  async function start(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const password = String(new FormData(event.currentTarget).get("password"));
    setBusy(true);
    setError(null);
    const { data, error: err } = await authClient.twoFactor.enable({ password });
    setBusy(false);
    if (err || !data || data.method !== "totp") return setError(authErrorMessage(err));
    setEnrollment({
      totpURI: data.totpURI,
      qr: await QRCode.toDataURL(data.totpURI, { margin: 1, width: 220 }),
      secret: new URL(data.totpURI).searchParams.get("secret") ?? "",
      backupCodes: data.backupCodes,
    });
  }

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = String(new FormData(event.currentTarget).get("code")).replace(/\s/g, "");
    setBusy(true);
    setError(null);
    const { error: err } = await authClient.twoFactor.verifyTotp({ code });
    if (err) {
      setBusy(false);
      return setError(authErrorMessage(err));
    }
    window.location.href = "/";
  }

  return (
    <main className="auth-shell">
      <div className="card auth-card">
        <h1>İki aşamalı doğrulama</h1>
        {!enrollment ? (
          <form method="post" onSubmit={start} style={{ display: "grid", gap: 16 }}>
            <p className="muted">
              Devam etmeden önce doğrulama uygulaması (Google Authenticator, Microsoft Authenticator
              vb.) bağlamanız gerekiyor. Onaylamak için şifrenizi girin.
            </p>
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
              Devam et
            </button>
          </form>
        ) : (
          <form method="post" onSubmit={verify} style={{ display: "grid", gap: 16 }}>
            <p className="muted">1. Uygulamada QR kodu okutun veya anahtarı elle girin.</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- local data URL */}
            <img
              src={enrollment.qr}
              alt="Doğrulama uygulaması için QR kod"
              width={220}
              height={220}
              style={{ justifySelf: "center", borderRadius: 12 }}
            />
            <code
              data-testid="totp-uri"
              data-uri={enrollment.totpURI}
              style={{ wordBreak: "break-all", fontSize: 13 }}
            >
              {enrollment.secret}
            </code>
            <p className="muted">
              2. Yedek kodları güvenli bir yere yazın. Telefonunuzu kaybederseniz bunlarla
              girersiniz:
            </p>
            <code style={{ fontSize: 13, lineHeight: 1.7 }}>
              {enrollment.backupCodes.join("  ")}
            </code>
            <label className="field">
              3. Uygulamadaki 6 haneli kod
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={7}
                required
              />
            </label>
            {error && (
              <p className="form-error" role="alert">
                {error}
              </p>
            )}
            <button className="btn btn-primary" type="submit" disabled={busy || !ready}>
              Doğrula ve bitir
            </button>
          </form>
        )}
      </div>
    </main>
  );
}
