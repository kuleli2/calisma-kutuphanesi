"use client";

import { useActionState } from "react";
import { createFirstAccountAction, type SetupState } from "./actions";

export function FirstAccountForm({ minPassword }: { minPassword: number }) {
  const [state, action, pending] = useActionState<SetupState, FormData>(
    createFirstAccountAction,
    {},
  );
  return (
    <form className="card auth-card" action={action}>
      <h1>İlk kurulum</h1>
      <p className="muted">
        Tek kullanıcılı hesabınızı oluşturun. Kurulum kodu, sunucu ayarlarına yazdığınız SETUP_CODE
        değeridir.
      </p>
      <label className="field">
        Kurulum kodu
        <input name="code" type="password" autoComplete="off" required />
      </label>
      <label className="field">
        E-posta
        <input name="email" type="email" autoComplete="username" required />
      </label>
      <label className="field">
        Görünen ad (boş bırakılırsa Arthur)
        <input name="displayName" type="text" autoComplete="name" />
      </label>
      <label className="field">
        Şifre (en az {minPassword} karakter)
        <input
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={minPassword}
          required
        />
      </label>
      <label className="field">
        Şifre (tekrar)
        <input
          name="passwordAgain"
          type="password"
          autoComplete="new-password"
          minLength={minPassword}
          required
        />
      </label>
      {state.error && (
        <p className="form-error" role="alert">
          {state.error}
        </p>
      )}
      <button className="btn btn-primary" type="submit" disabled={pending}>
        {pending ? "Oluşturuluyor…" : "Hesabı oluştur"}
      </button>
    </form>
  );
}
