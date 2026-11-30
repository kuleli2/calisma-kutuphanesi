import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const configMissing = !url || !key || url.includes("PROJE-KODUN");

export const supabase = createClient(url ?? "http://localhost", key ?? "yok", {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
});

// --- Veritabanındaki tablolarla aynı biçimdeki türler ---
export type Specialty = "gozlem" | "analiz" | "teknoloji" | "iletisim" | "arsiv";

export interface Profile {
  id: string; detective_name: string; specialty: Specialty;
  avatar: { color?: string; emoji?: string }; xp: number; level: number;
}
export interface Team { id: string; name: string; invite_code: string | null; invite_expires_at: string | null; }
export interface Member { team_id: string; user_id: string; slot: 1 | 2; }
export interface CasePublic { id: string; title: string; city: string; briefing: string; total_turns: number; }
export interface Game {
  id: string; team_id: string; case_id: string; status: "active" | "theory" | "finished";
  turn_no: number; active_player: string | null; current_scene: string;
  last_summary: string | null; last_turn_at: string | null; last_turn_by: string | null;
}
export interface Option { id: string; type: string; label: string; }
export interface Turn {
  id: number; turn_no: number; player_id: string; scene_text: string;
  option_type: string; option_label: string; result_text: string; created_at: string;
}
export interface Evidence { evidence_id: string; type: string; title: string; description: string; found_turn: number; found_by: string; }

export const SPECIALTIES: { id: Specialty; name: string; desc: string; icon: string }[] = [
  { id: "gozlem",    name: "Gözlem Uzmanı",        desc: "Olay yerinde gözden kaçan ayrıntıları fark eder.", icon: "👁️" },
  { id: "analiz",    name: "Analiz Uzmanı",        desc: "İfadeleri ve saatleri karşılaştırıp çelişki bulur.", icon: "🧩" },
  { id: "teknoloji", name: "Teknoloji Uzmanı",     desc: "Kamera kayıtları ve dijital izlerde ustadır.", icon: "💻" },
  { id: "iletisim",  name: "İletişim Uzmanı",      desc: "İnsanlarla konuşur, güven kazanır, ek soru sorar.", icon: "💬" },
  { id: "arsiv",     name: "Tarih ve Arşiv Uzmanı", desc: "Eski belgeleri ve sembolleri çözer.", icon: "📜" },
];

export const OPTION_ICONS: Record<string, string> = {
  incele: "🔍", sorgula: "💬", git: "👣", arastir: "🗄️", gozle: "👁️",
};
