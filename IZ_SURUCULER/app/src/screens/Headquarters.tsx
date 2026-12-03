import { useState } from "react";
import { CALL_STYLE, supabase, type CasePublic, type CallType } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import type { Tab } from "../App";
import { timeAgo, trError } from "../lib/util";
import Avatar from "../components/Avatar";
import CallScreen from "./CallScreen";
import TheoryScreen from "./TheoryScreen";

export default function Headquarters({ data, userId, go }: { data: TeamData; userId: string; go: (t: Tab) => void }) {
  const { game, caseInfo, profile, partner, team } = data;
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [callOpen, setCallOpen] = useState<CasePublic | null>(null);
  const [theoryOpen, setTheoryOpen] = useState(false);

  if (callOpen && data.paketA) {
    const fresh = data.cases.find((c) => c.id === callOpen.id) ?? callOpen;
    // Vaka başladıysa çağrı ekranından çık
    if (!game || game.status === "finished") return <CallScreen c={fresh} data={data} userId={userId} onBack={() => setCallOpen(null)} />;
  }
  if (theoryOpen && game && data.paketA) return <TheoryScreen data={data} userId={userId} onBack={() => setTheoryOpen(false)} />;

  const total = caseInfo?.total_turns ?? 1;
  const theoryAvail = data.paketA && !!game && (game.status === "theory" || (game.status === "active" && (game.turn_no - 1) * 3 >= total * 2));
  const lastResult = game?.status === "finished" ? data.theory?.result : null;
  const p = profile!;
  const lvlNeed = p.level * 100;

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
      {data.paketA && <div className="xp" title="Deneyim puanı">
        <span className="small">Seviye {p.level}</span>
        <progress max={lvlNeed} value={Math.min(p.xp, lvlNeed)} aria-label="Deneyim" />
        <span className="small muted">{p.level >= 10 ? "En üst seviye" : `${p.xp}/${lvlNeed} DP`}</span>
      </div>}

      {!game || game.status === "finished" ? (
        <>
          {lastResult && (
            <button className="card paper result-mini" onClick={() => setTheoryOpen(true)}>
              <span className="muted small">Son vaka: {caseInfo?.title}</span>
              <b>{lastResult.derece} · {lastResult.puan} puan</b>
            </button>
          )}
          {data.paketA ? <>
            <h2>📬 Çağrılar</h2>
            <p className="muted small">Karargâha yeni haberler geldi. Hangisinin peşine düşeceksiniz?</p>
            {data.cases.map((c) => {
              const st = CALL_STYLE[(c.call_type ?? "gorev") as CallType];
              const mine = data.accepts.some((a) => a.case_id === c.id && a.user_id === userId);
              const his = data.accepts.some((a) => a.case_id === c.id && a.user_id !== userId);
              return (
                <button key={c.id} className="card paper call-item" onClick={() => setCallOpen(c)}>
                  <span className="call-icon" aria-hidden>{st.icon}</span>
                  <span>
                    <b>{c.call_title ?? c.title}</b><br />
                    <span className="muted small">{st.name}{c.call_from ? ` · ${c.call_from}` : ""} · {c.city}</span>
                    {(mine || his) && <><br /><span className="small accent">{mine ? "✓ Sen kabul ettin" : `★ ${partner!.detective_name} kabul etti`}</span></>}
                  </span>
                </button>
              );
            })}
          </> : <>
            <div className="badge wait">Yeni vaka seçin</div>
            {data.cases.map((c) => (
              <div key={c.id} className="card paper">
                <h2>{c.title}</h2>
                <p className="muted small">{c.city} · {c.total_turns} tur</p>
                <p>{c.briefing}</p>
                <button className="primary" disabled={busy} onClick={() => start(c.id)}>Göreve hazırız →</button>
              </div>
            ))}
          </>}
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
              <div className="badge done">Soruşturma tamamlandı – sıra teoride!</div>
              {data.paketA
                ? <>
                    <p className="muted small center-text">Dosyadaki delilleri ekipmanınla incelemeyi unutma. Sonra ortağınla teorinizi kurun.</p>
                    <button className="primary big" onClick={() => setTheoryOpen(true)}>
                      🧠 {data.theory ? (data.theory.proposed_by === userId ? "Teorimiz (onay bekliyor)" : "Ortağının teorisini gör") : "Teoriyi kur"}
                    </button>
                  </>
                : <p className="muted small center-text">Dosyadaki delilleri ekipmanınla incelemeyi unutma. Bitirince vakayı kapatıp yenisine geçebilirsiniz.</p>}
              {!data.paketA && <button className="secondary" disabled={busy} onClick={async () => {
                if (!confirm("Vakayı kapatıp yeni vaka seçme ekranına geçilsin mi?")) return;
                setBusy(true); setErr(null);
                const { error } = await supabase.rpc("close_case");
                setBusy(false);
                if (error) setErr(trError(error)); else data.reload();
              }}>Vakayı kapat</button>}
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
          {theoryAvail && game.status === "active" && (
            <button className="secondary" onClick={() => setTheoryOpen(true)}>🧠 Erken teori kur {data.theory && "(öneri var!)"}</button>
          )}
          <button className="secondary" onClick={() => go("dosya")}>Soruşturma dosyası</button>
        </>
      )}
      {err && <p className="err" role="alert">{err}</p>}
    </div>
  );
}
