import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { configMissing, supabase } from "./lib/supabase";
import { useTeamData } from "./lib/useTeamData";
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
  return <Game userId={session.user.id} />;
}

function Game({ userId }: { userId: string }) {
  const data = useTeamData(userId);
  const [tab, setTab] = useState<Tab>("karargah");
  const [editProfile, setEditProfile] = useState(false);

  if (data.loading) return <Splash />;
  if (!data.profile || editProfile)
    return <CharacterScreen current={data.profile} onSaved={async () => { setEditProfile(false); await data.reload(); }} />;
  if (!data.team || !data.partner) return <TeamScreen data={data} />;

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
        {tab === "ayarlar" && <SettingsScreen data={data} onEditProfile={() => setEditProfile(true)} />}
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

function Splash() {
  return <div className="center"><img src="/icon.svg" alt="" width={96} className="pulse" /><p className="muted">Dosyalar açılıyor…</p></div>;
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
