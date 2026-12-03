import { useCallback, useEffect, useState } from "react";
import { specialtyOf, supabase, type Evidence, type FoundItem, type HintUsed, type Inspection } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import { trError } from "../lib/util";

const TYPE_LABEL: Record<string, string> = { fiziksel: "🧪 Fiziksel", dijital: "💾 Dijital", ifade: "💬 İfade", belge: "📄 Belge", cagri: "📬 Çağrı" };

type Section = "deliller" | "supheli" | "mekan" | "zaman" | "nuri";
const SECTIONS: { id: Section; label: string }[] = [
  { id: "deliller", label: "🧪 Deliller" }, { id: "supheli", label: "🧑 Şüpheliler" },
  { id: "mekan", label: "📍 Mekânlar" }, { id: "zaman", label: "⏱️ Zaman" }, { id: "nuri", label: "☎️ Nuri Usta" },
];

// Soruşturma dosyası: bulunan deliller + uzman incelemeleri.
// Oyuncu kendi uzmanlığının ekipmanıyla, sırası beklemeden delil inceleyebilir.
export default function CaseFileScreen({ data, userId }: { data: TeamData; userId: string }) {
  const [items, setItems] = useState<Evidence[]>([]);
  const [insp, setInsp] = useState<Inspection[]>([]);
  const [left, setLeft] = useState<number | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sec, setSec] = useState<Section>("deliller");
  const [found, setFound] = useState<FoundItem[]>([]);
  const [hints, setHints] = useState<HintUsed[]>([]);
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
    if (data.paketA) {
      const [fi, h] = await Promise.all([
        supabase.from("found_items").select("*").eq("game_id", gameId).order("found_turn"),
        supabase.from("hints_used").select("*").eq("game_id", gameId).order("created_at"),
      ]);
      setFound((fi.data as FoundItem[]) ?? []);
      setHints((h.data as HintUsed[]) ?? []);
    }
  }, [gameId, data.paketA]);

  useEffect(() => { load(); }, [load, turnNo]);

  // Ortak bir delili incelediğinde anında görünsün.
  useEffect(() => {
    if (!gameId) return;
    const ch = supabase.channel("iz-inceleme")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "inspections" }, () => load())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "found_items" }, () => load())
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "hints_used" }, () => load())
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

  async function askNuri() {
    if (!gameId) return;
    if (!confirm("Nuri Usta'yı arayalım mı? Her ipucu teori puanınızdan biraz düşer.")) return;
    setErr(null); setBusy("nuri");
    const { error } = await supabase.rpc("request_hint", { p_game: gameId });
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

      {data.paketA && (
        <div className="seg file-tabs" role="tablist">
          {SECTIONS.map((x) => (
            <button key={x.id} role="tab" aria-selected={sec === x.id} className={sec === x.id ? "on" : ""} onClick={() => setSec(x.id)}>{x.label}</button>
          ))}
        </div>
      )}
      {err && <p className="err" role="alert">{err}</p>}

      {sec !== "deliller" && sec !== "nuri" && <ItemList kind={sec} items={found} />}
      {sec === "nuri" && (
        <section className="card paper">
          <p><b>☎️ Nuri Usta</b> — emekli dedektif, ajansın eski kurdu. Takıldığınızda arayın; ama her ipucu teori puanınızdan düşer (1. ipucu −2, 2. −4, 3. −6).</p>
          {hints.map((h) => (
            <div key={h.hint_id} className="layer">
              <p className="small"><b>{h.level}. ipucu · {nameOf(h.requested_by)} aradı</b></p>
              <p>{h.text}</p>
            </div>
          ))}
          {hints.length > 0 && <p className="muted small">Toplam kesinti: −{hints.reduce((t, h) => t + h.level * 2, 0)} puan</p>}
          {!finished && <button className="secondary" disabled={busy !== null} onClick={askNuri}>
            {busy === "nuri" ? "Aranıyor…" : "📞 Nuri Usta'yı ara"}</button>}
        </section>
      )}

      {sec === "deliller" && items.length === 0 && <p className="muted">Henüz delil yok. Kararlarınla dosya dolacak.</p>}
      {sec === "deliller" && items.map((e) => {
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

const EMPTY: Record<string, string> = {
  supheli: "Henüz şüpheli yok.", mekan: "Henüz mekân yok.", zaman: "Zaman çizelgesi boş.",
};

function ItemList({ kind, items }: { kind: "supheli" | "mekan" | "zaman"; items: FoundItem[] }) {
  const list = items.filter((i) => i.kind === kind)
    .sort((a, b) => kind === "zaman" ? (a.ref ?? "").localeCompare(b.ref ?? "") : a.found_turn - b.found_turn);
  if (list.length === 0) return <p className="muted">{EMPTY[kind]}</p>;
  return <>{list.map((i) => {
    const said = kind === "supheli" ? items.filter((x) => x.kind === "ifade" && x.ref === i.item_id) : [];
    return (
      <article key={i.item_id} className={"card paper evidence" + (kind === "zaman" ? " timeline" : "")}>
        <h3>{kind === "zaman" ? <span className="time">{i.ref}</span> : <span aria-hidden>{i.icon ?? ""} </span>}{kind === "zaman" ? " " : ""}{i.title}</h3>
        <p>{i.body}</p>
        {said.map((x) => (
          <div key={x.item_id} className="layer"><p className="small"><b>💬 {x.title}</b></p><p>{x.body}</p></div>
        ))}
      </article>
    );
  })}</>;
}
