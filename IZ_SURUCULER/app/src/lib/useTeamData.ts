import { useCallback, useEffect, useState } from "react";
import { supabase, type Accept, type CasePublic, type Game, type Option, type Profile, type Team, type Theory } from "./supabase";

export interface TeamData {
  loading: boolean;
  profile: Profile | null;
  team: Team | null;
  partner: Profile | null;
  game: Game | null;
  caseInfo: CasePublic | null;
  options: Option[] | null;      // yalnızca sıra bendeyken dolu
  cases: CasePublic[];
  accepts: Accept[];             // ekibin "davayı alıyoruz" onayları
  theory: Theory | null;         // son oyunun teorisi
  paketA: boolean;               // veritabanında Paket A kurulu mu?
  reload: () => Promise<void>;
}

// Oyuncunun ekip ve oyun bilgisini sunucudan çeker; değişiklikleri anında dinler.
// "Doğru" olan her zaman sunucudur: ekran açılınca, uygulamaya geri dönülünce
// ve sunucudan değişiklik haberi gelince yeniden yüklenir.
export function useTeamData(userId: string): TeamData {
  const [s, setS] = useState<Omit<TeamData, "reload">>({
    loading: true, profile: null, team: null, partner: null, game: null,
    caseInfo: null, options: null, cases: [], accepts: [], theory: null, paketA: false,
  });

  const reload = useCallback(async () => {
    const { data: profile } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
    const { data: member } = await supabase.from("team_members").select("*").eq("user_id", userId).maybeSingle();
    let team: Team | null = null, partner: Profile | null = null, game: Game | null = null;
    let caseInfo: CasePublic | null = null, options: Option[] | null = null;

    if (member) {
      ({ data: team } = await supabase.from("teams").select("*").eq("id", member.team_id).single());
      const { data: others } = await supabase.from("team_members").select("user_id").eq("team_id", member.team_id).neq("user_id", userId);
      if (others?.length) {
        ({ data: partner } = await supabase.from("profiles").select("*").eq("id", others[0].user_id).maybeSingle());
      }
      ({ data: game } = await supabase.from("games").select("*").eq("team_id", member.team_id)
        .order("created_at", { ascending: false }).limit(1).maybeSingle());
      if (game) {
        ({ data: caseInfo } = await supabase.from("cases_public").select("*").eq("id", game.case_id).single());
        if (game.active_player === userId) {
          const { data: p } = await supabase.from("pending_options").select("options").eq("game_id", game.id).maybeSingle();
          options = (p?.options as Option[]) ?? null;
        }
      }
    }
    const { data: cases } = await supabase.from("cases_public").select("*").order("id");
    // Paket A tabloları yoksa (veritabanı henüz güncellenmediyse) eski davranış sürer.
    let accepts: Accept[] = [], theory: Theory | null = null, paketA = false;
    if (member) {
      const a = await supabase.from("case_accepts").select("*").eq("team_id", member.team_id);
      paketA = !a.error;
      accepts = (a.data as Accept[]) ?? [];
      if (paketA && game) {
        const t = await supabase.from("theories").select("*").eq("game_id", game.id).maybeSingle();
        theory = (t.data as Theory) ?? null;
      }
    }
    const sorted = (cases ?? []).sort((x, y) => (x.sort_order ?? 100) - (y.sort_order ?? 100) || x.id.localeCompare(y.id));
    setS({ loading: false, profile, team, partner, game, caseInfo, options, cases: sorted, accepts, theory, paketA });
  }, [userId]);

  useEffect(() => {
    reload();
    const onVisible = () => { if (document.visibilityState === "visible") reload(); };
    document.addEventListener("visibilitychange", onVisible);
    const timer = setInterval(reload, 30_000); // Anlık güncelleme kaçarsa yedek
    const channel = supabase.channel("iz-oyun")
      .on("postgres_changes", { event: "*", schema: "public", table: "games" }, () => reload())
      .on("postgres_changes", { event: "*", schema: "public", table: "pending_options" }, () => reload())
      .on("postgres_changes", { event: "*", schema: "public", table: "case_accepts" }, () => reload())
      .on("postgres_changes", { event: "*", schema: "public", table: "theories" }, () => reload())
      .subscribe();
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      clearInterval(timer);
      supabase.removeChannel(channel);
    };
  }, [reload]);

  // Sekme başlığında sıra bilgisi
  useEffect(() => {
    const mine = s.game?.status === "active" && s.game.active_player === userId;
    document.title = mine ? "● Sıra sende – İZ SÜRÜCÜLER" : "İZ SÜRÜCÜLER";
  }, [s.game, userId]);

  return { ...s, reload };
}
