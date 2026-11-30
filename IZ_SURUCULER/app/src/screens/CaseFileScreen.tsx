import { useEffect, useState } from "react";
import { supabase, type Evidence } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";

const TYPE_LABEL: Record<string, string> = { fiziksel: "🧪 Fiziksel", dijital: "💾 Dijital", ifade: "💬 İfade" };

// AŞAMA 1: Basit delil listesi. Şüpheliler, pano ve bağlantılar AŞAMA 2–3'te.
export default function CaseFileScreen({ data, userId }: { data: TeamData; userId: string }) {
  const [items, setItems] = useState<Evidence[]>([]);
  const gameId = data.game?.id;
  const turnNo = data.game?.turn_no;

  useEffect(() => {
    if (!gameId) return;
    supabase.from("found_evidence").select("*").eq("game_id", gameId).order("found_turn")
      .then(({ data: rows }) => setItems((rows as Evidence[]) ?? []));
  }, [gameId, turnNo]);

  return (
    <div className="page">
      <h1>Soruşturma dosyası</h1>
      <p className="muted small">{data.caseInfo?.title}</p>
      {items.length === 0 && <p className="muted">Henüz delil yok. Kararlarınla dosya dolacak.</p>}
      {items.map((e) => (
        <article key={e.evidence_id} className="card paper evidence">
          <span className="tag">{TYPE_LABEL[e.type] ?? e.type}</span>
          <h3>{e.title}</h3>
          <p>{e.description}</p>
          <p className="muted small">Tur {e.found_turn} · {e.found_by === userId ? "Sen buldun" : `${data.partner?.detective_name} buldu`}</p>
        </article>
      ))}
    </div>
  );
}
