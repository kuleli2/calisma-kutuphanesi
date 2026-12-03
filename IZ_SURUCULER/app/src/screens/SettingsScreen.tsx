import { useState } from "react";
import { SPECIALTIES, supabase } from "../lib/supabase";
import type { TeamData } from "../lib/useTeamData";
import Avatar from "../components/Avatar";
import { trError } from "../lib/util";

const SIZES = [["kucuk", "Küçük"], ["normal", "Normal"], ["buyuk", "Büyük"], ["cokbuyuk", "Çok büyük"]] as const;

export default function SettingsScreen({ data, isGuest, onEditProfile }: { data: TeamData; isGuest: boolean; onEditProfile: () => void }) {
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

      {isGuest ? <GuestNote /> : data.partner && <ReconnectCode partnerName={data.partner.detective_name} />}

      <button className="secondary" onClick={() => {
        if (isGuest && !confirm("Davet koduyla girdin. Çıkış yaparsan bu cihazdan tekrar girmek için ortağından yeni bir kod istemen gerekir. Yine de çıkılsın mı?")) return;
        supabase.auth.signOut();
      }}>Çıkış yap</button>
      <p className="muted small">İZ SÜRÜCÜLER · AŞAMA 1 sürümü</p>
    </div>
  );
}

function GuestNote() {
  return (
    <section className="card paper">
      <h2>Davet koduyla giriş</h2>
      <p className="small">Hesabın bu cihazda saklı. Telefonunu değiştirirsen ya da tarayıcı verilerini silersen
        ortağından <b>yeniden bağlanma kodu</b> iste; giriş ekranında "Davet kodum var" kutusuna yazınca
        dedektifin ve oyunun aynen geri gelir.</p>
    </section>
  );
}

// Ortağın cihazı değiştiyse ona tek kullanımlık yeniden bağlanma kodu üret.
function ReconnectCode({ partnerName }: { partnerName: string }) {
  const [code, setCode] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function make() {
    setErr(null); setBusy(true);
    const { data, error } = await supabase.rpc("new_reconnect_code");
    setBusy(false);
    if (error) setErr(trError(error)); else setCode(data as string);
  }

  return (
    <section className="card paper">
      <h2>Ortağının cihazı değişti mi?</h2>
      <p className="small">{partnerName} davet koduyla giriş yaptıysa ve yeni bir cihaza geçtiyse, ona bir kod üret.
        Kodu giriş ekranında "Davet kodum var" kutusuna yazar; dedektifi ve oyunu geri gelir.</p>
      {code && <><p className="code">{code}</p><p className="muted small">1 gün geçerli, tek kullanımlık. Eski cihazdaki giriş kapanır.</p></>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="secondary" disabled={busy} onClick={make}>{code ? "Yeni kod üret" : "Yeniden bağlanma kodu üret"}</button>
    </section>
  );
}
