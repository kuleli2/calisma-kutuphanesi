import { useState } from "react";
import { supabase } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import type { Tab } from "../App";
import { timeAgo, trError } from "../lib/util";
import Avatar from "../components/Avatar";

export default function Headquarters({ data, userId, go }: { data: TeamData; userId: string; go: (t: Tab) => void }) {
  const { game, caseInfo, profile, partner, team } = data;
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const myTurn = game?.status === "active" && game.active_player === userId;
  const lastByMe = game?.last_turn_by === userId;

  async function start(caseId: string) {
    setBusy(true); setErr(null);
    const { error } = await supabase.rpc("start_case", { p_case_id: caseId });
    setBusy(false);
    if (error) setErr(trError(error)); else data.reload();
  }

  return (
    <div className="page">
      <header className="hq-head">
        <div className="row"><Avatar {...profile!.avatar} /><Avatar {...partner!.avatar} /></div>
        <div><b>{team!.name}</b><br /><span className="muted small">{profile!.detective_name} & {partner!.detective_name}</span></div>
      </header>

      {!game || game.status === "finished" ? (
        <>
          <div className="badge wait">Yeni vaka seçin</div>
          {data.cases.map((c) => (
            <div key={c.id} className="card paper">
              <h2>{c.title}</h2>
              <p className="muted small">{c.city} · {c.total_turns} tur</p>
              <p>{c.briefing}</p>
              <button className="primary" disabled={busy} onClick={() => start(c.id)}>Göreve hazırız →</button>
            </div>
          ))}
          {data.cases.length === 0 && <p className="muted">Henüz yüklenmiş vaka yok. (KURULUM.md, Adım 4)</p>}
        </>
      ) : (
        <>
          {game.status === "active" ? (
            <div className={"badge " + (myTurn ? "mine" : "wait")} role="status">
              {myTurn ? "● SIRA SENDE" : `Sıra ${partner!.detective_name}'de`}
            </div>
          ) : (
            <>
              <div className="badge done">Soruşturma tamamlandı – teori aşaması yakında</div>
              <p className="muted small center-text">Dosyadaki delilleri ekipmanınla incelemeyi unutma. Bitirince vakayı kapatıp yenisine geçebilirsiniz.</p>
              <button className="secondary" disabled={busy} onClick={async () => {
                if (!confirm("Vakayı kapatıp yeni vaka seçme ekranına geçilsin mi?")) return;
                setBusy(true); setErr(null);
                const { error } = await supabase.rpc("close_case");
                setBusy(false);
                if (error) setErr(trError(error)); else data.reload();
              }}>Vakayı kapat</button>
            </>
          )}

          <section className="card">
            <p className="muted small">Aktif vaka</p>
            <h2>{caseInfo?.title}</h2>
            <p className="muted small">{caseInfo?.city} · Tur {Math.min(game.turn_no, caseInfo?.total_turns ?? 0)}/{caseInfo?.total_turns}</p>
            <progress max={caseInfo?.total_turns ?? 1} value={game.turn_no - 1} aria-label="Vaka ilerlemesi" />
          </section>

          <section className="card paper">
            <p className="muted small">Son gelişme</p>
            <p>{game.last_summary}</p>
            {game.last_turn_at && <p className="muted small">
              {lastByMe ? "Sen" : partner!.detective_name} · {timeAgo(game.last_turn_at)}</p>}
          </section>

          {myTurn
            ? <button className="primary big" onClick={() => go("karar")}>Karar ver →</button>
            : game.status === "active" && <p className="muted center-text">Ortağının kararı bekleniyor. Bu sırada dosyayı inceleyebilirsin.</p>}
          <button className="secondary" onClick={() => go("dosya")}>Soruşturma dosyası</button>
        </>
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
