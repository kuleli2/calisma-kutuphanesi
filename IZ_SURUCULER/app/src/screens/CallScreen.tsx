import { useState } from "react";
import { CALL_STYLE, supabase, type CasePublic, type CallType } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import { trError } from "../lib/util";

// Bir çağrıyı açma ekranı: mektup, radyo, ziyaretçi… Her türün kendi görünümü var.
// İki dedektif de "Davayı alıyoruz" deyince vaka başlar.
export default function CallScreen({ c, data, userId, onBack }: { c: CasePublic; data: TeamData; userId: string; onBack: () => void }) {
  const type = (c.call_type ?? "gorev") as CallType;
  const st = CALL_STYLE[type];
  const [opened, setOpened] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const mine = data.accepts.some((a) => a.case_id === c.id && a.user_id === userId);
  const partners = data.accepts.some((a) => a.case_id === c.id && a.user_id !== userId);

  async function accept() {
    setBusy(true); setErr(null);
    const { error } = await supabase.rpc("accept_case", { p_case_id: c.id });
    setBusy(false);
    if (error) setErr(trError(error)); else data.reload();
  }
  async function withdraw() {
    setBusy(true);
    await supabase.rpc("withdraw_accept");
    setBusy(false); data.reload();
  }

  return (
    <div className="page">
      <button className="link" onClick={onBack}>← Karargâh</button>
      <p className="muted small">{st.icon} {st.name} · {c.city}</p>
      <h1>{c.call_title ?? c.title}</h1>

      {!opened ? (
        <button className={"call-closed call-" + type} onClick={() => setOpened(true)}>
          <span className="call-big" aria-hidden>{st.icon}</span>
          <span>{st.verb}</span>
        </button>
      ) : (
        <article className={"call-open call-" + type}>
          {type === "radyo" && <p className="call-head">📻 ••• HABER BÜLTENİ •••</p>}
          {type === "telefon" && <p className="call-head">☎️ Sesli mesaj · 1 yeni</p>}
          {type === "gazete" && <p className="call-head">GECE GAZETESİ · Son Dakika</p>}
          {type === "gorev" && <p className="call-head">GİZLİ · GÖREV EMRİ</p>}
          <p className="call-text">{c.call_text}</p>
          <p className="call-from">— {c.call_from}</p>
          {type === "mektup" && <span className="seal" aria-hidden>✷</span>}
        </article>
      )}

      {opened && <>
        <section className="card paper">
          <p className="muted small">Dava özeti</p>
          <p>{c.briefing}</p>
          <p className="muted small">{c.total_turns} tur · Çağrı, vaka başlayınca dosyanıza ilk delil olarak girer; ekipmanınızla onu da inceleyebilirsiniz.</p>
        </section>

        {partners && !mine && <div className="badge mine">Ortağın bu davayı almak istiyor!</div>}
        {mine
          ? <>
              <div className="badge wait">Sen kabul ettin. Ortağın bekleniyor…</div>
              <button className="secondary" disabled={busy} onClick={withdraw}>Vazgeç</button>
            </>
          : <button className="primary big" disabled={busy} onClick={accept}>🕵️ Davayı alıyoruz</button>}
        <p className="muted small center-text">İkiniz de kabul edince vaka başlar. İlk sıra, önce kabul edenindir.</p>
      </>}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
