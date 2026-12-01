import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import { trError } from "../lib/util";

export default function TeamScreen({ data, isGuest, initialError }: { data: TeamData; isGuest: boolean; initialError: string | null }) {
  const [teamName, setTeamName] = useState("");
  const [code, setCode] = useState("");
  const [err, setErr] = useState<string | null>(initialError);
  const [busy, setBusy] = useState(false);

  // Ortak beklenirken 8 saniyede bir kontrol et.
  const waiting = !!data.team;
  useEffect(() => {
    if (!waiting) return;
    const t = setInterval(() => data.reload(), 8000);
    return () => clearInterval(t);
  }, [waiting, data.reload]);

  async function run(fn: () => PromiseLike<{ error: unknown }>) {
    setErr(null); setBusy(true);
    const { error } = await fn();
    setBusy(false);
    if (error) setErr(trError(error)); else await data.reload();
  }

  // Ekip kuruldu, ortak bekleniyor
  if (data.team) {
    const invite = data.team.invite_code;
    const expired = !invite || (data.team.invite_expires_at && new Date(data.team.invite_expires_at) < new Date());
    const share = async () => {
      const text = `İZ SÜRÜCÜLER'de ekibime katıl! Uygulamayı aç, "Davet kodum var" kutusuna şu kodu yaz: ${invite}\n${location.origin}`;
      if (navigator.share) await navigator.share({ text }).catch(() => {});
      else { await navigator.clipboard.writeText(text); alert("Davet metni kopyalandı."); }
    };
    return (
      <div className="page">
        <h1>{data.team.name}</h1>
        <div className="card paper center-text">
          <p>Ortağın bu kodla ekibe katılabilir:</p>
          {expired ? <p className="err">Kodun süresi doldu.</p> : <p className="code">{invite}</p>}
          <p className="muted small">Kod 7 gün geçerli ve tek kullanımlık. Ortağın giriş ekranında
            "Davet kodum var" kutusuna yazar; e-posta gerekmez.</p>
          {!expired && <button className="primary" onClick={share}>Kodu paylaş</button>}
          <button className="secondary" disabled={busy} onClick={() => run(() => supabase.rpc("renew_invite_code"))}>Yeni kod üret</button>
        </div>
        <p className="muted center-text pulse">Ortağın bekleniyor… Katıldığında bu ekran kendiliğinden değişecek.</p>
        <button className="link" onClick={() => data.reload()}>Şimdi kontrol et</button>
        {err && <p className="err">{err}</p>}
      </div>
    );
  }

  return (
    <div className="page">
      <h1>Dedektif ekibi</h1>
      <p>{isGuest ? "Ortağının verdiği davet koduyla ekibe katıl."
        : "Bir oyuncu ekibi kurar ve davet kodunu paylaşır; diğeri kodla katılır."}</p>

      {!isGuest && <section className="card paper">
        <h2>Yeni ekip kur</h2>
        <label>Ekip adı<input maxLength={30} value={teamName} onChange={(e) => setTeamName(e.target.value)} placeholder="ör. Gece Baykuşları" /></label>
        <button className="primary" disabled={busy || teamName.trim().length < 2}
          onClick={() => run(() => supabase.rpc("create_team", { p_name: teamName }))}>Ekibi kur</button>
      </section>}

      <section className="card paper">
        <h2>Davet koduyla katıl</h2>
        <label>Davet kodu<input value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={10}
          autoCapitalize="characters" placeholder="10 karakter" /></label>
        <button className="primary" disabled={busy || code.trim().length !== 10}
          onClick={() => run(() => supabase.rpc("join_team", { p_code: code }))}>Ekibe katıl</button>
      </section>
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
