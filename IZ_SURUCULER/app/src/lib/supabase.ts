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
export type CallType = "mektup" | "ziyaretci" | "radyo" | "telefon" | "gazete" | "paket" | "gorev";
export interface CasePublic {
  id: string; title: string; city: string; briefing: string; total_turns: number;
  call_type?: CallType | null; call_from?: string | null; call_title?: string | null; call_text?: string | null; sort_order?: number;
}
export interface Accept { team_id: string; case_id: string; user_id: string; created_at: string; }
export interface FoundItem {
  item_id: string; kind: "supheli" | "mekan" | "zaman" | "ifade"; title: string; body: string;
  ref: string | null; icon: string | null; found_turn: number; found_by: string | null;
}
export interface TheoryResult {
  puan: number; derece: string; kim: number; nasil: number; neden: number; deliller: number;
  ipucu_kesintisi: number; final: string; final_turu: "tam" | "kismi" | "yanlis"; gercek: string;
}
export interface Theory {
  game_id: string; proposed_by: string; who: string; how: string; why: string; evidence: string[];
  confirmed_by: string | null; result: TheoryResult | null;
}
export interface HintUsed { hint_id: string; level: number; text: string; requested_by: string; created_at: string; }

export const CALL_STYLE: Record<CallType, { icon: string; name: string; verb: string }> = {
  mektup:    { icon: "✉️", name: "Mühürlü mektup", verb: "Zarfı aç" },
  ziyaretci: { icon: "🚪", name: "Kapıda bir ziyaretçi", verb: "Kapıyı aç" },
  radyo:     { icon: "📻", name: "Radyo haberi", verb: "Radyoyu aç" },
  telefon:   { icon: "☎️", name: "Telefon", verb: "Telefonu aç" },
  gazete:    { icon: "📰", name: "Gazete kupürü", verb: "Haberi oku" },
  paket:     { icon: "📦", name: "Gizemli paket", verb: "Paketi aç" },
  gorev:     { icon: "🗂️", name: "Ajans görev emri", verb: "Dosyayı aç" },
};
export interface Game {
  id: string; team_id: string; case_id: string; status: "active" | "theory" | "finished";
  turn_no: number; active_player: string | null; current_scene: string;
  last_summary: string | null; last_turn_at: string | null; last_turn_by: string | null;
}
export interface Option { id: string; type: string; label: string; specialty?: Specialty; }
export interface Turn {
  id: number; turn_no: number; player_id: string; scene_text: string;
  option_type: string; option_label: string; result_text: string; created_at: string;
}
export interface Inspection {
  id: number; evidence_id: string; user_id: string; specialty: Specialty;
  method: "ekipman" | "hikaye"; found: boolean; text: string; turn_no: number;
}
export interface Evidence { evidence_id: string; type: string; title: string; description: string; found_turn: number; found_by: string; }

export const SPECIALTIES: { id: Specialty; name: string; desc: string; icon: string; tool: string; toolIcon: string; toolDesc: string }[] = [
  { id: "gozlem",    name: "Gözlem Uzmanı",        desc: "Olay yerinde gözden kaçan ayrıntıları fark eder.", icon: "👁️",
    tool: "UV Fener", toolIcon: "🔦", toolDesc: "Gözle görünmeyen izleri, lekeleri ve gizli mürekkebi gösterir." },
  { id: "analiz",    name: "Analiz Uzmanı",        desc: "İfadeleri ve saatleri karşılaştırıp çelişki bulur.", icon: "🧩",
    tool: "Zaman Çizelgesi", toolIcon: "⏱️", toolDesc: "Saatleri ve ifadeleri yan yana koyup çelişkileri yakalar." },
  { id: "teknoloji", name: "Teknoloji Uzmanı",     desc: "Kamera kayıtları ve dijital izlerde ustadır.", icon: "💻",
    tool: "Dijital Mercek", toolIcon: "🔬", toolDesc: "Fotoğraf ve kayıtlarda gizli ayrıntıyı ve kayıt bilgisini açar." },
  { id: "iletisim",  name: "İletişim Uzmanı",      desc: "İnsanlarla konuşur, güven kazanır, ek soru sorar.", icon: "💬",
    tool: "Ses Kaydedici", toolIcon: "🎙️", toolDesc: "İfadeleri yeniden dinler; ses tonundaki tereddüdü fark eder." },
  { id: "arsiv",     name: "Tarih ve Arşiv Uzmanı", desc: "Eski belgeleri ve sembolleri çözer.", icon: "📜",
    tool: "Şifre Çözücü", toolIcon: "🗝️", toolDesc: "Eski yazıları, sembolleri ve şifreli notları okur." },
];
export const specialtyOf = (id: string | undefined) => SPECIALTIES.find((s) => s.id === id);

export const OPTION_ICONS: Record<string, string> = {
  incele: "🔍", sorgula: "💬", git: "👣", arastir: "🗄️", gozle: "👁️",
};
