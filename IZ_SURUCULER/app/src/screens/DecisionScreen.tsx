import { useState } from "react";
import { OPTION_ICONS, specialtyOf, supabase, type Option } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import { requestKey, trError } from "../lib/util";

export default function DecisionScreen({ data, onDone }: { data: TeamData; onDone: () => void }) {
  const game = data.game!;
  const [picked, setPicked] = useState<Option | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [result, setResult] = useState<string | null>(null);

  async function confirm() {
    if (!picked) return;
    setBusy(true); setErr(null);
    const { data: r, error } = await supabase.rpc("submit_decision", {
      p_game: game.id, p_turn_no: game.turn_no, p_option_id: picked.id,
      p_request_key: requestKey(game.id, game.turn_no, picked.id),
    });
    setBusy(false);
    if (error) {
      setErr(trError(error));
      if (/TUR_ZATEN|SECENEK_GECERSIZ|SIRA_SENDE/.test(error.message)) data.reload();
      return;
    }
    setResult((r as { sonuc?: string }).sonuc ?? "Kararın kaydedildi.");
  }

  if (result) {
    return (
      <div className="page">
        <div className="card paper"><p className="muted small">Sonuç</p><p className="story">{result}</p></div>
        <p className="center-text">Sıra ortağına geçti. 🕵️</p>
        <button className="primary" onClick={() => { data.reload(); onDone(); }}>Karargâha dön</button>
      </div>
    );
  }

  return (
    <div className="page">
      <p className="muted small">Tur {game.turn_no}</p>
      <article className="card paper story">{game.current_scene}</article>

      <h2>Ne yapacaksın?</h2>
      <div className="list">
        {(data.options ?? []).map((o) => (
          <button key={o.id} className={"option" + (picked?.id === o.id ? " on" : "") + (o.specialty ? " expert" : "")} onClick={() => setPicked(o)} disabled={busy}>
            <span className="opt-icon" aria-hidden>{OPTION_ICONS[o.type] ?? "•"}</span>
            <span>{o.specialty && <span className="expert-tag">{specialtyOf(o.specialty)?.icon} Uzman seçeneği</span>}{o.label}</span>
          </button>
        ))}
      </div>

      {picked && (
        <div className="confirm card">
          <p>Bu kararı verdiğinde sıra ortağına geçecek. Emin misin?</p>
          <div className="row">
            <button className="secondary" onClick={() => setPicked(null)} disabled={busy}>Vazgeç</button>
            <button className="primary" onClick={confirm} disabled={busy}>{busy ? "Gönderiliyor…" : "Kararı ver"}</button>
          </div>
        </div>
      )}
      {err && <p className="err" role="alert">{err} {err.includes("İnternet") && "Tekrar denediğinde kararın iki kez kaydedilmez."}</p>}
    </div>
  );
}
