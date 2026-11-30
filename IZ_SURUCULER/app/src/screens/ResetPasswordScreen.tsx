import { useState } from "react";
import { supabase } from "../lib/supabase";
import { trError } from "../lib/util";

// E-postadaki "şifre yenile" bağlantısına tıklanınca bu ekran açılır.
export default function ResetPasswordScreen({ onDone }: { onDone: () => void }) {
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [msg, setMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (p1.length < 8) return setMsg("Şifre en az 8 karakter olmalı.");
    if (p1 !== p2) return setMsg("Şifreler aynı değil.");
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password: p1 });
    setBusy(false);
    if (error) return setMsg(trError(error));
    onDone();
  }

  return (
    <div className="auth">
      <form className="card paper" onSubmit={save}>
        <h2>Yeni şifre belirle</h2>
        <label>Yeni şifre<input type="password" autoComplete="new-password" value={p1} onChange={(e) => setP1(e.target.value)} /></label>
        <label>Yeni şifre (tekrar)<input type="password" autoComplete="new-password" value={p2} onChange={(e) => setP2(e.target.value)} /></label>
        {msg && <p className="err" role="alert">{msg}</p>}
        <button className="primary" disabled={busy}>{busy ? "Kaydediliyor…" : "Şifreyi kaydet"}</button>
      </form>
    </div>
  );
}
