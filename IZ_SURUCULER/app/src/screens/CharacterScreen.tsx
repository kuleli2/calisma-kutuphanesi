import { useState } from "react";
import { SPECIALTIES, supabase, type Profile, type Specialty } from "../lib/supabase";
import { trError } from "../lib/util";
import Avatar from "../components/Avatar";

const COLORS = ["#4CC9F0", "#F28482", "#3BB273", "#FCA311", "#9B5DE5", "#F4EDE1"];
const EMOJIS = ["🕵️", "🦉", "🦊", "🐺", "🦅", "🐢"];

export default function CharacterScreen({ current, onSaved }: { current: Profile | null; onSaved: () => void }) {
  const [name, setName] = useState(current?.detective_name ?? "");
  const [spec, setSpec] = useState<Specialty>(current?.specialty ?? "gozlem");
  const [color, setColor] = useState(current?.avatar.color ?? COLORS[0]);
  const [emoji, setEmoji] = useState(current?.avatar.emoji ?? EMOJIS[0]);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    if (name.trim().length < 2) return setErr("Dedektif adı en az 2 harf olmalı.");
    setBusy(true);
    const { error } = await supabase.rpc("save_profile", { p_name: name, p_specialty: spec, p_avatar: { color, emoji } });
    setBusy(false);
    if (error) return setErr(trError(error));
    onSaved();
  }

  return (
    <div className="page">
      <h1>{current ? "Dedektifini düzenle" : "Dedektifini yarat"}</h1>
      <div className="avatar-preview"><Avatar color={color} emoji={emoji} size={96} /></div>

      <label>Dedektif adı
        <input maxLength={20} value={name} onChange={(e) => setName(e.target.value)} placeholder="ör. Kartal Göz" />
      </label>

      <fieldset><legend>Simge</legend>
        <div className="row wrap">{EMOJIS.map((e) =>
          <button key={e} className={"chip big" + (e === emoji ? " on" : "")} onClick={() => setEmoji(e)} aria-label={e}>{e}</button>)}</div>
      </fieldset>
      <fieldset><legend>Renk</legend>
        <div className="row wrap">{COLORS.map((c) =>
          <button key={c} className={"swatch" + (c === color ? " on" : "")} style={{ background: c }} onClick={() => setColor(c)} aria-label={"Renk " + c} />)}</div>
      </fieldset>

      <fieldset><legend>Uzmanlık ve ekipman</legend>
        <p className="muted small">Her uzmanın kendi ekipmanı var. Ekipmanınla delillerde yalnızca senin görebileceğin
          ayrıntıları bulursun; ortağın aynı bilgiye ancak uzun yoldan ulaşır.</p>
        <div className="list">{SPECIALTIES.map((s) => (
          <button key={s.id} className={"option" + (s.id === spec ? " on" : "")} onClick={() => setSpec(s.id)}>
            <span className="opt-icon">{s.icon}</span>
            <span><b>{s.name}</b><br /><span className="muted small">{s.desc}</span>
              <br /><span className="small">{s.toolIcon} <b>{s.tool}:</b> {s.toolDesc}</span></span>
          </button>))}
        </div>
      </fieldset>

      {err && <p className="err">{err}</p>}
      <button className="primary" disabled={busy} onClick={save}>{busy ? "Kaydediliyor…" : "Kaydet"}</button>
    </div>
  );
}
