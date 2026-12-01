import { useState } from "react";
import { supabase } from "../lib/supabase";
import { setPendingCode, trError } from "../lib/util";

type Mode = "giris" | "kayit" | "unuttum";

export default function AuthScreen() {
  const [mode, setMode] = useState<Mode>("giris");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [password2, setPassword2] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    if (mode === "kayit" && password !== password2) return setMsg({ ok: false, text: "Şifreler aynı değil." });
    if (mode !== "unuttum" && password.length < 8) return setMsg({ ok: false, text: "Şifre en az 8 karakter olmalı." });
    setBusy(true);
    try {
      if (mode === "giris") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else if (mode === "kayit") {
        const { data, error } = await supabase.auth.signUp({
          email, password, options: { emailRedirectTo: window.location.origin },
        });
        if (error) throw error;
        if (!data.session) setMsg({ ok: true, text: "Hesabın oluşturuldu! E-postana gelen onay bağlantısına tıkla, sonra giriş yap." });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin });
        if (error) throw error;
        setMsg({ ok: true, text: "Şifre yenileme bağlantısı e-postana gönderildi. Gelmezse spam klasörüne de bak." });
      }
    } catch (err) {
      setMsg({ ok: false, text: trError(err) });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth">
      <header className="brand">
        <img src="/icon.svg" alt="" width={72} />
        <h1>İZ SÜRÜCÜLER</h1>
        <p className="slogan">İki dedektif. Tek soruşturma. Sayısız gizem.</p>
      </header>

      <form className="card paper" onSubmit={submit}>
        {mode !== "unuttum" && (
          <div className="seg" role="tablist">
            <button type="button" className={mode === "giris" ? "on" : ""} onClick={() => setMode("giris")}>Giriş yap</button>
            <button type="button" className={mode === "kayit" ? "on" : ""} onClick={() => setMode("kayit")}>Hesap aç</button>
          </div>
        )}
        {mode === "unuttum" && <h2>Şifremi unuttum</h2>}

        <label>E-posta
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        {mode !== "unuttum" && (
          <label>Şifre
            <input type="password" autoComplete={mode === "giris" ? "current-password" : "new-password"} required minLength={8}
              value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>
        )}
        {mode === "kayit" && (
          <label>Şifre (tekrar)
            <input type="password" autoComplete="new-password" required minLength={8}
              value={password2} onChange={(e) => setPassword2(e.target.value)} />
          </label>
        )}

        {msg && <p className={msg.ok ? "ok" : "err"} role="alert">{msg.text}</p>}

        <button className="primary" disabled={busy}>
          {busy ? "Bekle…" : mode === "giris" ? "Giriş yap" : mode === "kayit" ? "Hesap aç" : "Bağlantı gönder"}
        </button>

        {mode === "giris" && <button type="button" className="link" onClick={() => { setMode("unuttum"); setMsg(null); }}>Şifremi unuttum</button>}
        {mode === "unuttum" && <button type="button" className="link" onClick={() => { setMode("giris"); setMsg(null); }}>← Girişe dön</button>}
      </form>
      <InviteCodeLogin />
      <p className="muted small">Yalnızca e-posta adresin saklanır. Ad, yaş veya telefon istenmez.
        Davet koduyla girende e-posta da istenmez.</p>
    </div>
  );
}

// E-posta ve şifre olmadan, yalnızca ortağın verdiği davet koduyla giriş.
// Bu cihaza özel bir hesap açılır (Supabase anonim giriş).
function InviteCodeLogin() {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(null); setBusy(true);
    try {
      const { data: kind, error } = await supabase.rpc("invite_code_kind", { p_code: code });
      if (error) throw error;
      if (kind !== "yeni" && kind !== "geri") throw new Error("KOD_GECERSIZ");
      setPendingCode({ code: code.trim().toUpperCase(), kind });
      const { error: e2 } = await supabase.auth.signInAnonymously();
      if (e2) { setPendingCode(null); throw e2; }
      // Giriş tamamlanınca uygulama kodu kendisi kullanır (App.tsx).
    } catch (e) {
      setErr(trError(e));
      setBusy(false);
    }
  }

  return (
    <form className="card paper" onSubmit={submit}>
      <h2>🔑 Davet kodum var</h2>
      <p className="muted small">Ortağın sana bir kod verdiyse buraya yaz. E-posta ve şifre gerekmez.</p>
      <label>Davet kodu
        <input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={10}
          autoCapitalize="characters" autoComplete="off" placeholder="10 karakter" />
      </label>
      {err && <p className="err" role="alert">{err}</p>}
      <button className="primary" disabled={busy || code.trim().length !== 10}>{busy ? "Bekle…" : "Kodla gir"}</button>
    </form>
  );
}
