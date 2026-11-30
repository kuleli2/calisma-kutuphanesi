import { useState } from "react";
import { SPECIALTIES, supabase } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import Avatar from "../components/Avatar";

const SIZES = [["normal", "Normal"], ["buyuk", "Büyük"], ["cokbuyuk", "Çok büyük"]] as const;

export default function SettingsScreen({ data, onEditProfile }: { data: TeamData; onEditProfile: () => void }) {
  const p = data.profile!;
  const [size, setSize] = useState(document.documentElement.dataset.font ?? "normal");
  const spec = SPECIALTIES.find((s) => s.id === p.specialty);

  function pick(v: string) {
    setSize(v);
    document.documentElement.dataset.font = v;
    localStorage.setItem("iz:fontsize", v);
  }

  return (
    <div className="page">
      <h1>Ayarlar</h1>
      <section className="card paper row">
        <Avatar {...p.avatar} size={64} />
        <div><b>{p.detective_name}</b><br /><span className="muted small">{spec?.icon} {spec?.name} · Seviye {p.level}</span></div>
        <button className="link push" onClick={onEditProfile}>Düzenle</button>
      </section>

      <fieldset><legend>Yazı boyutu</legend>
        <div className="seg">{SIZES.map(([v, l]) =>
          <button key={v} className={size === v ? "on" : ""} onClick={() => pick(v)}>{l}</button>)}</div>
      </fieldset>

      <button className="secondary" onClick={() => supabase.auth.signOut()}>Çıkış yap</button>
      <p className="muted small">İZ SÜRÜCÜLER · AŞAMA 1 sürümü</p>
    </div>
  );
}
