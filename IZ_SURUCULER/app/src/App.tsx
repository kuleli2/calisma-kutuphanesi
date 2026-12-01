import { useEffect, useRef, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { configMissing, supabase } from "./lib/supabase";
import { useTeamData } from "./lib/useTeamData";
import { getPendingCode, setPendingCode, trError } from "./lib/util";
import AuthScreen from "./screens/AuthScreen";
import ResetPasswordScreen from "./screens/ResetPasswordScreen";
import CharacterScreen from "./screens/CharacterScreen";
import TeamScreen from "./screens/TeamScreen";
import Headquarters from "./screens/Headquarters";
import DecisionScreen from "./screens/DecisionScreen";
import CaseFileScreen from "./screens/CaseFileScreen";
import HistoryScreen from "./screens/HistoryScreen";
import SettingsScreen from "./screens/SettingsScreen";

export type Tab = "karargah" | "karar" | "dosya" | "gecmis" | "ayarlar";

export default function App() {
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(s);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  if (configMissing) return <SetupMissing />;
  if (session === undefined) return <Splash />;
  if (recovery) return <ResetPasswordScreen onDone={() => setRecovery(false)} />;
  if (!session) return <AuthScreen />;
  return <Game userId={session.user.id} isGuest={!!session.user.is_anonymous} />;
}

function Game({ userId, isGuest }: { userId: string; isGuest: boolean }) {
  const data = useTeamData(userId);
  const [tab, setTab] = useState<Tab>("karargah");
  const [editProfile, setEditProfile] = useState(false);
  const [pending, setPending] = useState(getPendingCode);
  const [joinErr, setJoinErr] = useState<string | null>(null);

  // Davet koduyla girildiyse: yeni cihaz kodu hemen, yeni üye kodu karakter oluşunca kullanılır.
  const readyToJoin = !!pending && !data.loading && (pending.kind === "geri" || !!data.profile);
  const joining = useRef(false);
  useEffect(() => {
    if (!readyToJoin || !pending || joining.current) return;
    joining.current = true;  // aynı kod iki kez gönderilmesin
    (async () => {
      const { error } = data.team ? { error: null } : await supabase.rpc("join_team", { p_code: pending.code });
      await data.reload();
      setPendingCode(null); setPending(null);
      if (error) setJoinErr(trError(error));
    })();
  }, [readyToJoin]); // eslint-disable-line react-hooks/exhaustive-deps

  if (data.loading) return <Splash />;
  if (pending?.kind === "geri" || readyToJoin) return <Splash text="Ekibine bağlanıyorsun…" />;
  if (!data.profile || editProfile)
    return <CharacterScreen current={data.profile} onSaved={async () => { setEditProfile(false); await data.reload(); }} />;
  if (!data.team || !data.partner) return <TeamScreen data={data} isGuest={isGuest} initialError={joinErr} />;

  const myTurn = data.game?.status === "active" && data.game.active_player === userId;

  return (
    <div className="shell">
      <main className="content">
        {tab === "karargah" && <Headquarters data={data} userId={userId} go={setTab} />}
        {tab === "karar" && (myTurn
          ? <DecisionScreen data={data} onDone={() => setTab("karargah")} />
          : <Headquarters data={data} userId={userId} go={setTab} />)}
        {tab === "dosya" && <CaseFileScreen data={data} userId={userId} />}
        {tab === "gecmis" && <HistoryScreen data={data} userId={userId} />}
        {tab === "ayarlar" && <SettingsScreen data={data} isGuest={isGuest} onEditProfile={() => setEditProfile(true)} />}
      </main>
      <nav className="tabbar" aria-label="Ana menü">
        <TabBtn t="karargah" cur={tab} set={setTab} icon="🏠" label="Karargâh" />
        <TabBtn t="karar" cur={tab} set={setTab} icon="⚖️" label="Karar" dot={myTurn} disabled={!myTurn} />
        <TabBtn t="dosya" cur={tab} set={setTab} icon="🗂️" label="Dosya" disabled={!data.game} />
        <TabBtn t="gecmis" cur={tab} set={setTab} icon="📜" label="Geçmiş" disabled={!data.game} />
        <TabBtn t="ayarlar" cur={tab} set={setTab} icon="⚙️" label="Ayarlar" />
      </nav>
    </div>
  );
}

function TabBtn(p: { t: Tab; cur: Tab; set: (t: Tab) => void; icon: string; label: string; dot?: boolean; disabled?: boolean }) {
  return (
    <button className={"tab" + (p.cur === p.t ? " on" : "")} onClick={() => p.set(p.t)} disabled={p.disabled}
      aria-current={p.cur === p.t ? "page" : undefined}>
      <span aria-hidden>{p.icon}</span>{p.label}{p.dot && <i className="dot" aria-label="Sıra sende" />}
    </button>
  );
}

function Splash({ text = "Dosyalar açılıyor…" }: { text?: string }) {
  return <div className="center"><img src="/icon.svg" alt="" width={96} className="pulse" /><p className="muted">{text}</p></div>;
}

function SetupMissing() {
  return (
    <div className="center card paper">
      <h1>Kurulum eksik</h1>
      <p>Supabase bağlantı bilgileri bulunamadı. <code>app/.env.local</code> dosyasını oluşturup
        <code> VITE_SUPABASE_URL</code> ve <code>VITE_SUPABASE_ANON_KEY</code> değerlerini yaz.
        Ayrıntı: <b>KURULUM.md</b>, Adım 5.</p>
    </div>
  );
}
