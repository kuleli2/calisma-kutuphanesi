import { useEffect, useState } from "react";
import { OPTION_ICONS, supabase, type Turn } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import { timeAgo } from "../lib/util";
import Avatar from "../components/Avatar";

export default function HistoryScreen({ data, userId }: { data: TeamData; userId: string }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const gameId = data.game?.id;
  const turnNo = data.game?.turn_no;

  useEffect(() => {
    if (!gameId) return;
    supabase.from("turns").select("*").eq("game_id", gameId).order("turn_no", { ascending: false })
      .then(({ data: rows }) => setTurns((rows as Turn[]) ?? []));
  }, [gameId, turnNo]);

  return (
    <div className="page">
      <h1>Bölüm geçmişi</h1>
      {turns.length === 0 && <p className="muted">Henüz karar verilmedi.</p>}
      <ol className="timeline">
        {turns.map((t) => {
          const p = t.player_id === userId ? data.profile! : data.partner!;
          return (
            <li key={t.id} className="card paper">
              <div className="row"><Avatar {...p.avatar} size={32} /><b>Tur {t.turn_no} · {p.detective_name}</b>
                <span className="muted small push">{timeAgo(t.created_at)}</span></div>
              <details><summary className="muted small">Sahne</summary><p>{t.scene_text}</p></details>
              <p><span aria-hidden>{OPTION_ICONS[t.option_type]} </span><b>{t.option_label}</b></p>
              <p className="story">{t.result_text}</p>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
