import { ayarlariOku, tumKelimeler, uniteler } from '../veri/db';
import { UNITE_SIMGE } from '../veri/paketler';
import { UNITE_SIMGELERI } from '../veri/seviyeler';
import { SEVIYELER, type Kelime } from '../veri/tipler';
import { gorunum } from '../leitner';
import { seviyesi } from '../calisma';
import { almancaHtml, kac, sadelestir, type Ekran } from '../ui';
import { kelimeFormu } from './kelime-formu';
import { kartAc } from './kart';

export const defterEkrani: Ekran = async (kok) => {
  const ayar = await ayarlariOku();
  let kelimeler: Kelime[] = [];
  let secili = sessionStorage.getItem('defterUnite') ?? '';
  // Seviye filtresi: '' = hepsi, 'ozel' = kendi kelimelerim
  let sev = sessionStorage.getItem('defterSeviye') ?? ayar.seviyeler[0];
  const sevUygun = (k: Kelime) => !sev || (sev === 'ozel' ? !seviyesi(k) : seviyesi(k) === sev);

  kok.innerHTML = `
    <div class="ust-satir">
      <h1 class="baslik">📒 Defterim</h1>
      <button class="ekle yesil">➕ Kelime ekle</button>
    </div>
    <div class="arac-satir">
      <input type="search" class="ara" placeholder="🔍 Kelime ara…" aria-label="Kelime ara" autocomplete="off">
    </div>
    <div class="seviye-cipleri" role="group" aria-label="Seviye filtresi">
      ${[['', '📚 Hepsi'], ...SEVIYELER.map((x) => [x, x]), ['ozel', '✍️ Benim']].map(([d, ad]) => `<button class="cip" data-s="${d}" aria-pressed="${d === sev}">${ad}</button>`).join('')}
    </div>
    <div class="unite-cipleri" role="group" aria-label="Ünite filtresi"></div>
    <p class="sayac"></p>
    <ul class="kelime-listesi"></ul>`;

  const ara = kok.querySelector<HTMLInputElement>('.ara')!;
  const cipler = kok.querySelector<HTMLElement>('.unite-cipleri')!;
  const liste = kok.querySelector<HTMLUListElement>('.kelime-listesi')!;
  const sayac = kok.querySelector<HTMLElement>('.sayac')!;

  async function yukle() {
    kelimeler = (await tumKelimeler()).filter((k) => (ayar.diller.en && k.en) || (ayar.diller.de && k.de)).map((k) => gorunum(k, ayar.diller));
    const varolan = new Set(kelimeler.filter(sevUygun).map((k) => k.unite));
    const u = (await uniteler()).filter((x) => varolan.has(x));
    if (secili && !u.includes(secili)) secili = '';
    cipler.innerHTML = ['', ...u]
      .map((x) => `<button class="cip" data-u="${kac(x)}" aria-pressed="${x === secili}">${x ? `${UNITE_SIMGE[x] ?? UNITE_SIMGELERI[x] ?? '⭐'} ${kac(x)}` : '📚 Hepsi'}</button>`)
      .join('');
    ciz();
  }

  function ciz() {
    const q = sadelestir(ara.value);
    const sira = new Map([...cipler.querySelectorAll<HTMLButtonElement>(".cip")].map((b, i) => [b.dataset.u!, i] as const));
    const gorunen = kelimeler
      .filter((k) => sevUygun(k) && (!secili || k.unite === secili))
      .filter((k) => !q || [k.tr, k.en, k.de].some((s) => sadelestir(s).includes(q)))
      .sort((a, b) => (sira.get(a.unite) ?? 99) - (sira.get(b.unite) ?? 99) || a.id.localeCompare(b.id, 'tr', { numeric: true }));
    sayac.textContent = gorunen.length ? `${gorunen.length} kelime` : '';
    liste.innerHTML = gorunen.length
      ? gorunen.map((k) => `
        <li><button class="kelime-satir" data-id="${kac(k.id)}">
          <span class="emoji" aria-hidden="true">${kac(k.emoji)}</span>
          <span class="metinler">
            <b>${kac(k.tr)}</b>
            <span class="ceviri">${[ayar.diller.en && k.en ? `<span class="en">${kac(k.en)}</span>` : '', ayar.diller.de && k.de ? almancaHtml(k) : ''].filter(Boolean).join(' · ')}</span>
          </span>
          <span class="kutu-noktalar" title="${k.kutu}. kutu" aria-label="${k.kutu}. kutu">${'●'.repeat(k.kutu)}<i>${'●'.repeat(5 - k.kutu)}</i></span>
        </button></li>`).join('')
      : `<li class="bos">${q ? '🤷 Bu aramayla kelime bulunamadı.' : 'Bu ünitede henüz kelime yok.'}</li>`;
  }

  ara.addEventListener('input', ciz);
  kok.querySelector<HTMLElement>('.seviye-cipleri')!.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.cip');
    if (!b) return;
    sev = b.dataset.s!;
    sessionStorage.setItem('defterSeviye', sev);
    kok.querySelectorAll('.seviye-cipleri .cip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    await yukle();
  });
  cipler.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.cip');
    if (!b) return;
    secili = b.dataset.u!;
    sessionStorage.setItem('defterUnite', secili);
    cipler.querySelectorAll('.cip').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    ciz();
  });
  liste.addEventListener('click', async (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.kelime-satir');
    const k = b && kelimeler.find((x) => x.id === b.dataset.id);
    if (!k) return;
    const sonuc = await kartAc(k, { duzenle: true, kaynak: b.getBoundingClientRect() });
    if (sonuc === 'duzenle' && (await kelimeFormu(k))) await yukle();
  });
  kok.querySelector<HTMLButtonElement>('.ekle')!.onclick = async () => { if (await kelimeFormu()) await yukle(); };

  await yukle();
};
