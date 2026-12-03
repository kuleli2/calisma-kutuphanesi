import { useCallback, useEffect, useState } from "react";
import { specialtyOf, supabase, type Evidence, type Inspection } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import { trError } from "../lib/util";

const TYPE_LABEL: Record<string, string> = { fiziksel: "🧪 Fiziksel", dijital: "💾 Dijital", ifade: "💬 İfade", belge: "📄 Belge" };

// Soruşturma dosyası: bulunan deliller + uzman incelemeleri.
// Oyuncu kendi uzmanlığının ekipmanıyla, sırası beklemeden delil inceleyebilir.
export default function CaseFileScreen({ data, userId }: { data: TeamData; userId: string }) {
  const [items, setItems] = useState<Evidence[]>([]);
  const [insp, setInsp] = useState<Inspection[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const gameId = data.game?.id;
  const turnNo = data.game?.turn_no;
  const finished = data.game?.status === "finished";
  const me = specialtyOf(data.profile?.specialty);

  const load = useCallback(async () => {
    if (!gameId) return;
    const [ev, ins, l] = await Promise.all([
      supabase.from("found_evidence").select("*").eq("game_id", gameId).order("found_turn"),
      supabase.from("inspections").select("*").eq("game_id", gameId).order("id"),
      supabase.rpc("equipment_left", { p_game: gameId }),
    ]);
    setItems((ev.data as Evidence[]) ?? []);
    setInsp((ins.data as Inspection[]) ?? []);
    setLeft((l.data as number | null) ?? null);
  }, [gameId]);

  useEffect(() => { load(); }, [load, turnNo]);

  // Ortak bir delili incelediğinde anında görünsün.
  useEffect(() => {
    if (!gameId) return;
    const ch = supabase.channel("iz-inceleme")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "inspections" }, () => load())
      .subscribe();
    return () => { supabase.removeChannel(ch); };
  }, [gameId, load]);

  async function inspect(e: Evidence) {
    if (!gameId || !me) return;
    if (!confirm(`${me.toolIcon} ${me.tool} ile "${e.title}" delilini incelemek istiyor musun? (${left} hakkın var)`)) return;
    setErr(null); setBusy(e.evidence_id);
    const { error } = await supabase.rpc("use_equipment", { p_game: gameId, p_evidence: e.evidence_id });
    setBusy(null);
    if (error) setErr(trError(error));
    await load();
  }

  const nameOf = (uid: string) => uid === userId ? "Sen" : data.partner?.detective_name ?? "Ortağın";

  return (
    <div className="page">
      <h1>Soruşturma dosyası</h1>
      <p className="muted small">{data.caseInfo?.title}</p>

      {me && !finished && (
        <div className="card paper row">
          <span style={{ fontSize: "1.8em" }} aria-hidden>{me.toolIcon}</span>
          <div><b>Ekipmanın: {me.tool}</b><br />
            <span className="muted small">{me.toolDesc} Bu vakada {left ?? "…"} kullanım hakkın kaldı.</span></div>
        </div>
      )}

      {items.length === 0 && <p className="muted">Henüz delil yok. Kararlarınla dosya dolacak.</p>}
      {err && <p className="err" role="alert">{err}</p>}

      {items.map((e) => {
        const layers = insp.filter((i) => i.evidence_id === e.evidence_id);
        const mine = me && layers.some((i) => i.specialty === me.id);
        return (
          <article key={e.evidence_id} className="card paper evidence">
            <span className="tag">{TYPE_LABEL[e.type] ?? e.type}</span>
            <h3>{e.title}</h3>
            <p>{e.description}</p>
            <p className="muted small">Tur {e.found_turn} · {e.found_by === userId ? "Sen buldun" : `${data.partner?.detective_name} buldu`}</p>

            {layers.map((i) => {
              const s = specialtyOf(i.specialty);
              return (
                <div key={i.id} className={"layer" + (i.found ? "" : " none")}>
                  <p className="small"><b>{s?.toolIcon} {i.method === "hikaye" ? "Soruşturmada ortaya çıktı" : `${nameOf(i.user_id)} · ${s?.tool}`}</b></p>
                  <p>{i.text}</p>
                </div>
              );
            })}

            {me && !mine && !finished && (left ?? 0) > 0 && (
              <button className="secondary tool-btn" disabled={busy !== null} onClick={() => inspect(e)}>
                {busy === e.evidence_id ? "İnceleniyor…" : `${me.toolIcon} ${me.tool} ile incele`}
              </button>
            )}
          </article>
        );
      })}
    </div>
  );
}
