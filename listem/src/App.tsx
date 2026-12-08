import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { ago, calendar, dayLbl, pd, rangeLabel } from './lib/dates';
import { groupItems, hint, newItem, people, st, summary, tracking, transition, uid, VERB, VERB_LIVE, type Filter } from './lib/logic';
import { parse } from './lib/parse';
import type { Snapshot, Store } from './lib/store';
import type { Act, Item, Kind } from './lib/types';

const PAL = ['#ff9a82', '#cfd4d9', '#f2bb4e', '#a3c4d6'];
const col = (id: string) => { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return PAL[h % PAL.length]; };

const OK = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>;
const NA = <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><path d="M6 12h12" /></svg>;
const DOTS = <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="19" cy="12" r="1.8" /></svg>;

const TITLE = 'Listem';
const SEEN_KEY = 'listem_seen';
const boot = Date.now();

type MenuAct = 'tg' | 'na' | 're' | 'mv' | 'ed' | 'dl';

export default function App({ store }: { store: Store }) {
  const me = store.me;
  const [snap, setSnap] = useState<Snapshot>({ items: [], log: [], names: {}, members: [], ready: false });
  useEffect(() => store.subscribe(setSnap), [store]);
  const { items, log, names } = snap;

  // saat: her dakika yeniden çiz ("5 dk önce", gün değişimi)
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 60000); return () => clearInterval(t); }, []);
  const c = useMemo(() => calendar(now), [now]);

  const nm = useCallback((id: string) => (id === me ? 'Sen' : names[id] || 'Biri'), [me, names]);
  const Av = ({ id }: { id: string }) => (
    <span className="av" style={{ background: col(id) }} title={nm(id)}>
      {((id === me ? names[id] : '') || nm(id)).trim().charAt(0).toLocaleUpperCase('tr') || '?'}
    </span>
  );

  // ---------- liste filtresi ve arama ----------
  const [filter, setFilter] = useState<Filter>('all');
  const [searchOn, setSearchOn] = useState(false);
  const [query, setQuery] = useState('');
  const searchRef = useRef<HTMLInputElement>(null);
  const [dnOpen, setDnOpen] = useState(false);

  // ---------- son ziyaret ----------
  const lastSeen = useRef(0);
  if (!lastSeen.current) { try { lastSeen.current = +(localStorage.getItem(SEEN_KEY) || 0) || -1; } catch { lastSeen.current = -1; } }
  const seen = () => { lastSeen.current = Date.now(); try { localStorage.setItem(SEEN_KEY, String(lastSeen.current)); } catch { /* */ } };
  useEffect(() => { addEventListener('pagehide', seen); return () => removeEventListener('pagehide', seen); }, []);
  const [noteClosed, setNoteClosed] = useState(false);

  // iPhone: bildirimler yalnızca Ana Ekrana eklenmiş uygulamada çalışır → ilk açılışta kısa yönerge
  const [iosTip, setIosTip] = useState(() => {
    const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
    let dismissed = false; try { dismissed = !!localStorage.getItem('listem_ios_tip'); } catch { /* */ }
    return ios && !standalone && !dismissed;
  });
  const closeIosTip = () => { setIosTip(false); try { localStorage.setItem('listem_ios_tip', '1'); } catch { /* */ } };

  // ---------- bildirim çubuğu (toast) ----------
  const [toastS, setToastS] = useState<{ text: string; undo?: () => void; on: boolean }>({ text: '', on: false });
  const tt = useRef<number>(0);
  const toast = useCallback((text: string, undo?: () => void) => {
    setToastS({ text, undo, on: true });
    clearTimeout(tt.current);
    tt.current = window.setTimeout(() => setToastS((s) => ({ ...s, on: false })), undo ? 6000 : 4000);
  }, []);

  // ---------- veri yazma ----------
  const announced = useRef(new Set<string>());
  const put = (i: Item) => store.put(i).catch(() => toast('Kaydedilemedi. Yetkiniz olmayabilir.'));
  const rm = (id: string) => store.remove(id).catch(() => toast('Silinemedi.'));
  const note = (act: Act, text: string, kind: Kind | '', itemId?: string) => {
    const l = { id: uid(), t: Date.now(), who: me, act, text, kind: kind || '', ...(itemId ? { itemId } : {}) } as const;
    announced.current.add(l.id);
    store.note(l).catch(() => {});
  };

  // ---------- başkalarının değişiklikleri (uygulama açıkken) ----------
  const unread = useRef(0);
  useEffect(() => {
    const f = log.filter((l) => l.t > boot && l.who !== me && !announced.current.has(l.id));
    f.forEach((l) => announced.current.add(l.id));
    if (!f.length) return;
    const l = f[0];
    toast(`${nm(l.who)}: “${l.text}” ${VERB_LIVE[l.act] || 'değiştirdi'}${f.length > 1 ? ` (+${f.length - 1})` : ''}`);
    if (document.hidden) { unread.current += f.length; document.title = `(${unread.current}) ${TITLE}`; }
  }, [log]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    const v = () => { if (!document.hidden) { unread.current = 0; document.title = TITLE; } };
    document.addEventListener('visibilitychange', v);
    return () => document.removeEventListener('visibilitychange', v);
  }, []);

  // ---------- alttan açılan sayfalar ----------
  const [sheet, setSheet] = useState<'add' | 'act' | null>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const openS = (s: 'add' | 'act') => { lastFocus.current = document.activeElement as HTMLElement; setSheet(s); };
  const closeS = useCallback(() => { setSheet(null); lastFocus.current?.focus?.(); }, []);
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') closeS(); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [closeS]);

  // ---------- ekleme / düzenleme formu ----------
  const [editing, setEditing] = useState<string | null>(null);
  const [mode, setMode] = useState<'one' | 'bulk'>('one');
  const [text, setText] = useState('');
  const [qty, setQty] = useState('');
  const [due, setDue] = useState('');
  const [dueB, setDueB] = useState('');
  const [bulk, setBulk] = useState('');
  const [kind, setKind] = useState<Kind>('shop');
  const [imp, setImp] = useState(false);
  const [asg, setAsg] = useState('');
  const tRef = useRef<HTMLInputElement>(null);
  const parsed = useMemo(() => (mode === 'bulk' ? parse(bulk) : []), [mode, bulk]);

  const openAdd = (i?: Item) => {
    setEditing(i ? i.id : null);
    setDue(i?.due || c.defDue); setDueB(i?.due || c.defDue);
    setKind(i?.kind || 'shop'); setImp(!!i?.imp);
    setText(i?.text || ''); setQty(i?.qty || ''); setAsg(i?.who || ''); setBulk('');
    setMode('one');
    openS('add');
    setTimeout(() => tRef.current?.focus(), 320);
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const who = asg;
    if (mode === 'bulk') {
      const p = parse(bulk); if (!p.length) return;
      const d = dueB || c.defDue, t0 = Date.now();
      closeS();
      for (const [n, x] of p.entries()) await put(newItem({ text: x.text, qty: x.qty, kind, due: d, who, imp, by: me, at: t0 + n }));
      note('bulk', `${p.length} madde: ${p.slice(0, 3).map((x) => x.text).join(', ')}${p.length > 3 ? '…' : ''}`, kind);
      toast(`${p.length} madde eklendi`);
      return;
    }
    const tx = text.trim(); if (!tx) { tRef.current?.focus(); return; }
    const base = editing ? items.find((x) => x.id === editing) : undefined;
    const fields = { text: tx, qty: qty.trim(), kind, due: due || c.defDue, who, imp };
    const i: Item = base ? { ...base, ...fields } : newItem({ ...fields, by: me });
    closeS(); put(i); note(base ? 'ed' : 'ad', tx, kind, i.id);
    if (!base) toast(`“${tx}” eklendi`);
  };

  // ---------- madde işlemleri ----------
  const act = (a: MenuAct, i: Item) => {
    if (a === 'ed') return openAdd(i);
    if (a === 'dl') {
      const copy = { ...i };
      rm(i.id); note('dl', i.text, i.kind, i.id);
      toast(`“${i.text}” silindi`, () => { put(copy); note('ad', copy.text, copy.kind, copy.id); });
      return;
    }
    const r = transition(a, i, me, c);
    put(r.item); note(r.act, i.text, i.kind, i.id);
  };

  // menü açılırken maddenin o anki hali gösterilir; işlem anında güncel hali kullanılır
  const [actItem, setActItem] = useState<Item | null>(null);
  const menu = (i: Item) => { setActItem(i); openS('act'); };
  const actsRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sheet === 'act') { const t = setTimeout(() => actsRef.current?.querySelector('button')?.focus(), 300); return () => clearTimeout(t); } }, [sheet]);

  // bildirimden gelen bağlantı: ?madde=<id> → o maddeyi aç
  const deepLinked = useRef(false);
  useEffect(() => {
    if (deepLinked.current || !snap.ready) return;
    const id = new URLSearchParams(location.search).get('madde');
    if (!id) { deepLinked.current = true; return; }
    const i = items.find((x) => x.id === id);
    if (!i) return; // veri henüz gelmemiş olabilir
    deepLinked.current = true;
    history.replaceState(null, '', location.pathname);
    document.querySelector(`[data-id="${CSS.escape(id)}"]`)?.scrollIntoView({ block: 'center' });
    menu(i);
  }, [snap.ready, items]); // eslint-disable-line react-hooks/exhaustive-deps

  // ---------- hesaplananlar ----------
  const ppl = people(me, items, log, snap.members);
  const { groups, done } = groupItems(items, c, me, filter, searchOn ? query : '');
  const sm = summary(items, c);
  const tr = tracking(items, log, c);

  const noteMsg = (() => {
    if (noteClosed) return '';
    const fresh = log.filter((l) => l.t > lastSeen.current && l.t < boot && l.who !== me).length, m: string[] = [];
    if (fresh) m.push(`Son ziyaretinden beri ${fresh} değişiklik var.`);
    if ((c.w === 6 || c.w === 0) && sm.left) m.push(`Hafta sonu geldi: ${sm.left} madde bekliyor.`);
    else if (c.w === 5 && sm.left) m.push(`Yarın hafta sonu, ${sm.left} madde hazır.`);
    if (sm.late) m.push(`${sm.late} madde gecikti, unutulmasın.`);
    return m.join(' ');
  })();

  const row = (i: Item) => {
    const s = st(i), late = s === 'open' && i.due < c.today;
    const b: React.ReactNode[] = [];
    if (i.imp && s === 'open') b.push(<i key="im" className="im">Önemli</i>);
    if (s === 'done') b.push(<i key="d">{nm(i.doneBy)} aldı/yaptı · {ago(i.doneAt)}</i>);
    else if (s === 'na') b.push(<i key="n">Markette yoktu · {nm(i.naBy)} · {ago(i.naAt)}</i>);
    else {
      b.push(<i key="k">{i.kind === 'task' ? 'İş' : 'Alışveriş'}</i>);
      if (late) b.push(<i key="l" className="lt">{Math.round((+pd(c.today) - +pd(i.due)) / 864e5)} gündür bekliyor</i>);
      else b.push(<i key="dd">{dayLbl(i.due, c)}</i>);
      if (i.who) b.push(<i key="w">→ {nm(i.who)}</i>);
      if (i.moved) b.push(<i key="m">{i.moved}× ertelendi</i>);
    }
    return (
      <li key={i.id} className={`it ${s === 'done' ? 'd' : s === 'na' ? 'na' : ''}${late ? ' late' : ''}`} data-id={i.id}>
        <button className="chk" aria-label={`${s === 'open' ? 'Yapıldı olarak işaretle' : 'Geri al'}: ${i.text}`} onClick={() => act('tg', i)}><i>{s === 'na' ? NA : OK}</i></button>
        <button className="tx" onClick={() => menu(i)}><b>{i.text}</b><small>{b}</small></button>
        {i.qty ? <span className="qty">{i.qty}</span> : <span />}
        <button className="more" aria-label="Seçenekler" onClick={() => menu(i)}>{DOTS}</button>
      </li>
    );
  };

  const menuActs: [MenuAct, string, string][] = [];
  if (actItem) {
    const s = st(actItem);
    if (s === 'open') {
      menuActs.push(['tg', '✓', 'Yapıldı / alındı']);
      if (actItem.kind === 'shop') menuActs.push(['na', '–', 'Markette yoktu']);
      menuActs.push(['mv', '→', actItem.due < c.today ? 'Bu hafta sonuna al' : 'Sonraki hafta sonuna ertele']);
    } else if (s === 'na') { menuActs.push(['tg', '✓', 'Başka yerden alındı'], ['re', '↺', 'Tekrar listeye al']); }
    else menuActs.push(['tg', '↺', 'Yapılmadı, geri al']);
    menuActs.push(['ed', '✎', 'Düzenle'], ['dl', '×', 'Sil']);
  }

  const saveLabel = mode === 'bulk' ? (parsed.length ? `${parsed.length} maddeyi ekle` : 'Listeyi ekle') : editing ? 'Kaydet' : 'Ekle';

  return (
    <>
      <header className="top"><div className="wrap">
        <div className="brand"><span className="mark"><img src={`${import.meta.env.BASE_URL}icons/listem.svg`} alt="" /></span>{TITLE}</div>
        <div className="who">{ppl.slice(0, 3).map((p) => <Av key={p} id={p} />)}</div>
      </div></header>

      <main className="wrap">
        <section className="hero" aria-label="Özet">
          <div className="hg">
            <div>
              <div className="eyb">{rangeLabel(c)}</div>
              <h1 className="num">{sm.closed} <span>/ {sm.total}</span></h1>
              <p className="hint">{snap.ready ? hint(sm) : 'Liste yükleniyor…'}</p>
            </div>
            <div className="dial">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <defs><linearGradient id="g" x1="0" x2="1" y1="1" y2="0"><stop offset="0" stopColor="#d9482b" /><stop offset="1" stopColor="#ffc2b3" /></linearGradient></defs>
                <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.08)" strokeWidth="8" strokeDasharray="235.6 314.2" transform="rotate(135 60 60)" strokeLinecap="round" />
                <circle id="arc" cx="60" cy="60" r="50" fill="none" stroke="url(#g)" strokeWidth="8" strokeDasharray="235.6 314.2" transform="rotate(135 60 60)" strokeLinecap="round" style={{ strokeDashoffset: 235.6 * (1 - sm.pct / 100) }} />
                <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(255,255,255,.06)" strokeDasharray="1 5.97" />
              </svg>
              <div className="v"><b className="num">{sm.pct}%</b><small>tamamlandı</small></div>
            </div>
          </div>
          <div className="pills">
            <div><em className="num">{sm.left}</em><small>Kalan</small></div>
            <div className="l"><em className="num">{sm.late}</em><small>Geciken</small></div>
            <div className="n"><em className="num">{sm.na}</em><small>Yoktu</small></div>
            <div><em className="num">{sm.doneWeek}</em><small>Bu hafta biten</small></div>
          </div>
        </section>
        {iosTip && <div className="note on"><p>iPhone'da bildirim almak için Safari'de <b>Paylaş</b> düğmesine dokunup <b>“Ana Ekrana Ekle”</b>yi seç, sonra Listem'i ana ekrandan aç.</p><button className="btn2" onClick={closeIosTip}>Tamam</button></div>}
        <div className={`note${noteMsg ? ' on' : ''}`} role="status"><p>{noteMsg}</p><button className="btn2" onClick={() => { setNoteClosed(true); seen(); }}>Tamam</button></div>
      </main>

      <section className="wrap" aria-label="Liste">
        <div className="bar">
          <div className="seg" role="group" aria-label="Filtre">
            {([['all', 'Hepsi'], ['shop', 'Alışveriş'], ['task', 'İşler'], ['mine', 'Bana']] as const).map(([f, l]) => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>{l}</button>
            ))}
          </div>
          <button className="sbtn" aria-label="Ara" onClick={() => { const on = !searchOn; setSearchOn(on); if (on) setTimeout(() => searchRef.current?.focus()); else setQuery(''); }}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
          </button>
        </div>
        <div className={`srch${searchOn ? ' on' : ''}`}><input ref={searchRef} type="search" placeholder="Listede ara" aria-label="Listede ara" value={query} onChange={(e) => setQuery(e.target.value)} /></div>
        <div>
          {groups.map(([k, label, list]) => (
            <div key={k} className={`grp ${k}`}><h2><span>{label}</span><span className="num">{list.length}</span></h2><div className="box"><ul className="ls">{list.map(row)}</ul></div></div>
          ))}
          {done.length > 0 && (
            <details className="grp" open={dnOpen} onToggle={(e) => setDnOpen(e.currentTarget.open)}>
              <summary><h2><span>Tamamlananlar · {done.length}</span></h2></summary>
              <div className="box"><ul className="ls">{done.map(row)}</ul></div>
            </details>
          )}
          {!groups.length && !done.length && (
            snap.ready
              ? <div className="empty"><b>{items.length ? 'Burada bir şey yok' : 'Liste boş'}</b>{items.length ? 'Bu filtrede madde bulunmuyor.' : 'Sağ alttaki Ekle ile tek madde ekleyin ya da bir listeyi tek seferde yapıştırın.'}</div>
              : <div className="empty"><b>Yükleniyor</b>Paylaşımlı liste açılıyor…</div>
          )}
        </div>
      </section>

      <section className="wrap">
        <div className="pan"><h2>Takip</h2><p>Son 30 gün: kim neyi bitirdi, neler unutuluyor, markette neler bulunamadı.</p>
          <div>{ppl.map((p) => <div key={p} className="pb"><Av id={p} /><div className="tr"><span style={{ width: `${((tr.count[p] || 0) / tr.max) * 100}%` }} /></div><em className="num">{tr.count[p] || 0}</em></div>)}</div>
          <div className="facts">
            <div><span>30 günde tamamlanan</span><b className="num">{tr.done30}</b></div>
            <div><span>En çok ertelenen</span><b>{tr.mostMoved ? `${tr.mostMoved.text} · ${tr.mostMoved.moved}×` : '—'}</b></div>
            <div><span>En uzun bekleyen</span><b>{tr.oldest ? `${tr.oldest.text} · ${dayLbl(tr.oldest.due, c)}` : '—'}</b></div>
            <div><span>Markette bulunamayan</span><b>{tr.notFound.length ? tr.notFound.join(', ') : '—'}</b></div>
            <div><span>30 günde silinen</span><b className="num">{tr.deleted30}</b></div>
          </div>
        </div>
        <div className="pan"><h2>Değişiklik geçmişi</h2><p>Her ekleme, işaret, düzenleme ve silme. Son ziyaretinden sonrakiler “yeni”.</p>
          <ul className="feed">
            {log.length ? log.slice(0, 60).map((l) => (
              <li key={l.id} className={l.t > lastSeen.current && l.who !== me ? 'new' : ''}><Av id={l.who} /><span><b>{nm(l.who)}</b> “{l.text}” {VERB[l.act] || 'değiştirdi'}<time>{ago(l.t)}</time></span></li>
            )) : <li><span /><span style={{ color: 'var(--mut)' }}>Henüz hareket yok.</span></li>}
          </ul>
        </div>
      </section>
      <footer>{store.local ? 'Şimdilik liste yalnızca bu cihazda saklanıyor. Aile paylaşımı bir sonraki aşamada gelecek.' : ''}</footer>

      <button className="fab" onClick={() => openAdd()}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M12 5v14M5 12h14" /></svg>Ekle</button>
      <div className={`scrim${sheet ? ' on' : ''}`} onClick={closeS} />

      <div className={`sheet${sheet === 'add' ? ' on' : ''}`} role="dialog" aria-modal="true" aria-labelledby="addH" aria-hidden={sheet !== 'add'}>
        <div className="grab" />
        <h3 id="addH">{editing ? 'Düzenle' : 'Yeni ekle'}</h3>
        <div className="mode" hidden={!!editing}>
          <button type="button" aria-pressed={mode === 'one'} onClick={() => setMode('one')}>Tek madde</button>
          <button type="button" aria-pressed={mode === 'bulk'} onClick={() => setMode('bulk')}>Liste yapıştır</button>
        </div>
        <form autoComplete="off" onSubmit={submit}>
          <div hidden={mode !== 'one'}>
            <label className="fld">Ne lazım?<input ref={tRef} type="text" maxLength={120} placeholder="Örn. süt ya da ampulü değiştir" value={text} onChange={(e) => setText(e.target.value)} /></label>
            <div className="g2">
              <label className="fld">Miktar / not<input type="text" maxLength={40} placeholder="2 kg" value={qty} onChange={(e) => setQty(e.target.value)} /></label>
              <label className="fld">Ne zaman<input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
            </div>
          </div>
          <div hidden={mode !== 'bulk'}>
            <label className="fld">Her satır bir madde. WhatsApp'tan kopyaladığınız liste olabilir.<textarea placeholder={'2 kg domates\nSüt x2\nEkmek\n- Deterjan (büyük)\nMusluğu tamir et'} value={bulk} onChange={(e) => setBulk(e.target.value)} /></label>
            <div className="prev">{parsed.map((x, n) => <span key={n}>{x.text}{x.qty && <> <em>{x.qty}</em></>}</span>)}</div>
            <label className="fld" style={{ marginTop: 12 }}>Ne zaman<input type="date" value={dueB} onChange={(e) => setDueB(e.target.value)} /></label>
          </div>
          <div className="chips">
            <button type="button" className="chip" aria-pressed={kind === 'shop'} onClick={() => setKind('shop')}>Alışveriş</button>
            <button type="button" className="chip" aria-pressed={kind === 'task'} onClick={() => setKind('task')}>İş</button>
            <button type="button" className="chip st" aria-pressed={imp} onClick={() => setImp(!imp)}>Önemli</button>
          </div>
          <label className="fld" style={{ marginTop: 12 }}>Kim yapacak<select value={ppl.includes(asg) ? asg : ''} onChange={(e) => setAsg(e.target.value)}>
            <option value="">Herkes</option>
            {ppl.map((p) => <option key={p} value={p}>{nm(p)}</option>)}
          </select></label>
          <button className="cta" disabled={mode === 'bulk' && !parsed.length}>{saveLabel}</button>
        </form>
      </div>

      <div className={`sheet${sheet === 'act' ? ' on' : ''}`} role="dialog" aria-modal="true" aria-labelledby="actH" aria-hidden={sheet !== 'act'}>
        <div className="grab" />
        <h3 id="actH">{actItem?.text}</h3>
        <p className="sub">{actItem ? [actItem.qty, actItem.kind === 'task' ? 'İş' : 'Alışveriş', dayLbl(actItem.due, c), actItem.by ? 'ekleyen: ' + nm(actItem.by) : ''].filter(Boolean).join(' · ') : ''}</p>
        <div className="acts" ref={actsRef}>
          {menuActs.map(([a, ic, l]) => (
            <button key={a + l} className={a === 'dl' ? 'red' : ''} onClick={() => { const i = items.find((x) => x.id === actItem?.id); closeS(); if (i) act(a, i); }}><i>{ic}</i>{l}</button>
          ))}
        </div>
      </div>

      <div className={`toast${toastS.on ? ' on' : ''}`} role="status">
        <span>{toastS.text}</span>
        <button hidden={!toastS.undo} onClick={() => { toastS.undo?.(); setToastS((s) => ({ ...s, undo: undefined, on: false })); }}>Geri al</button>
      </div>
    </>
  );
}
