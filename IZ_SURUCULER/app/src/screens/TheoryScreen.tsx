import { useEffect, useState } from "react";
import { supabase, type Evidence, type FoundItem, type TheoryResult } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import { trError } from "../lib/util";

type Card = { id: string; label: string };

// Teori: Kim? Nasıl? Neden? Hangi delillerle? Biri önerir, ortağı onaylar → puan ve final.
export default function TheoryScreen({ data, userId, onBack }: { data: TeamData; userId: string; onBack: () => void }) {
  const game = data.game!;
  const t = data.theory;
  const [opts, setOpts] = useState<{ acik: boolean; how: Card[]; why: Card[] } | null>(null);
  const [suspects, setSuspects] = useState<FoundItem[]>([]);
  const [evidence, setEvidence] = useState<Evidence[]>([]);
  const [who, setWho] = useState(t?.who ?? "");
  const [how, setHow] = useState(t?.how ?? "");
  const [why, setWhy] = useState(t?.why ?? "");
  const [evs, setEvs] = useState<string[]>(t?.evidence ?? []);
  const [editing, setEditing] = useState(!t);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    supabase.rpc("theory_options", { p_game: game.id }).then(({ data: o }) => setOpts(o));
    supabase.from("found_items").select("*").eq("game_id", game.id).eq("kind", "supheli")
      .then(({ data: r }) => setSuspects((r as FoundItem[]) ?? []));
    supabase.from("found_evidence").select("*").eq("game_id", game.id).order("found_turn")
      .then(({ data: r }) => setEvidence((r as Evidence[]) ?? []));
  }, [game.id]);

  if (t?.result) return <Result r={t.result} onBack={onBack} />;
  if (!opts) return <div className="page"><p className="muted">Dosya açılıyor…</p></div>;

  const label = (list: Card[], id: string) => list.find((x) => x.id === id)?.label ?? "?";
  const nameOf = (id: string) => suspects.find((s) => s.item_id === id)?.title ?? "?";
  const partner = data.partner?.detective_name ?? "Ortağın";

  async function propose() {
    setBusy(true); setErr(null);
    const { error } = await supabase.rpc("propose_theory", { p_game: game.id, p_who: who, p_how: how, p_why: why, p_evidence: evs });
    setBusy(false);
    if (error) setErr(trError(error)); else { setEditing(false); data.reload(); }
  }
  async function confirm() {
    setBusy(true); setErr(null);
    const { error } = await supabase.rpc("confirm_theory", { p_game: game.id });
    setBusy(false);
    if (error) setErr(trError(error)); else data.reload();
  }
  const toggleEv = (id: string) => setEvs((cur) => cur.includes(id) ? cur.filter((x) => x !== id) : cur.length < 3 ? [...cur, id] : cur);

  // Önerilmiş teori: özet + onay
  if (t && !editing) {
    const byMe = t.proposed_by === userId;
    return (
      <div className="page">
        <button className="link" onClick={onBack}>← Karargâh</button>
        <h1>🧠 Ortak teori</h1>
        <section className="card paper">
          <p className="muted small">{byMe ? "Senin önerin" : `${partner}'in önerisi`}</p>
          <p><b>Kim?</b> {nameOf(t.who)}</p>
          <p><b>Nasıl?</b> {label(opts.how, t.how)}</p>
          <p><b>Neden?</b> {label(opts.why, t.why)}</p>
          <p><b>Deliller:</b> {t.evidence.map((e) => evidence.find((x) => x.evidence_id === e)?.title ?? e).join(" · ")}</p>
        </section>
        {byMe
          ? <div className="badge wait">{partner}'in onayı bekleniyor…</div>
          : <button className="primary big" disabled={busy} onClick={confirm}>✅ Katılıyorum, teoriyi sun</button>}
        <button className="secondary" onClick={() => setEditing(true)}>✏️ Değiştir</button>
        <p className="muted small center-text">Teori sunulunca vaka kapanır ve puanınız hesaplanır.</p>
        {err && <p className="err" role="alert">{err}</p>}
      </div>
    );
  }

  return (
    <div className="page">
      <button className="link" onClick={onBack}>← Karargâh</button>
      <h1>🧠 Teorini kur</h1>
      {!opts.acik && <p className="err">Teori henüz açılmadı. Biraz daha soruşturun.</p>}

      <fieldset><legend>Kim yaptı?</legend>
        <div className="list">{suspects.map((s) => (
          <button key={s.item_id} className={"option" + (who === s.item_id ? " on" : "")} onClick={() => setWho(s.item_id)}>
            <span className="opt-icon" aria-hidden>{s.icon ?? "🧑"}</span><span><b>{s.title}</b><br /><span className="small muted">{s.body}</span></span>
          </button>))}</div>
      </fieldset>
      <fieldset><legend>Nasıl yaptı?</legend>
        <div className="list">{opts.how.map((h) => (
          <button key={h.id} className={"option" + (how === h.id ? " on" : "")} onClick={() => setHow(h.id)}>{h.label}</button>))}</div>
      </fieldset>
      <fieldset><legend>Neden yaptı?</legend>
        <div className="list">{opts.why.map((w) => (
          <button key={w.id} className={"option" + (why === w.id ? " on" : "")} onClick={() => setWhy(w.id)}>{w.label}</button>))}</div>
      </fieldset>
      <fieldset><legend>Hangi delillerle? (en çok 3)</legend>
        <div className="list">{evidence.map((e) => (
          <button key={e.evidence_id} className={"option" + (evs.includes(e.evidence_id) ? " on" : "")} onClick={() => toggleEv(e.evidence_id)}>
            <span className="opt-icon" aria-hidden>{evs.includes(e.evidence_id) ? "☑️" : "⬜"}</span><span>{e.title}</span>
          </button>))}</div>
      </fieldset>

      {err && <p className="err" role="alert">{err}</p>}
      <button className="primary big" disabled={busy || !opts.acik || !who || !how || !why || evs.length === 0} onClick={propose}>
        Ortağıma öner →</button>
      <p className="muted small center-text">Ortağın onaylayınca teori sunulur. Değiştirmek isterse yeni öneri yapabilir.</p>
    </div>
  );
}

function Result({ r, onBack }: { r: TheoryResult; onBack: () => void }) {
  const emoji = r.final_turu === "tam" ? "🏆" : r.final_turu === "kismi" ? "🔎" : "🌀";
  return (
    <div className="page">
      <h1>{emoji} {r.derece}</h1>
      <article className="card paper story">{r.final}</article>
      <section className="card paper">
        <p className="score">{r.puan} <span className="small muted">/ 100</span></p>
        <p className="small">Kim: {r.kim}/35 · Nasıl: {r.nasil}/20 · Neden: {r.neden}/15 · Deliller: {r.deliller}/30
          {r.ipucu_kesintisi > 0 && <> · İpucu: −{r.ipucu_kesintisi}</>}</p>
      </section>
      <section className="card paper">
        <p className="muted small">Gerçekte ne oldu?</p>
        <p>{r.gercek}</p>
      </section>
      <p className="muted small center-text">Puanınız ikinize de deneyim puanı (DP) olarak yazıldı.</p>
      <button className="primary" onClick={onBack}>Karargâha dön</button>
    </div>
  );
}
