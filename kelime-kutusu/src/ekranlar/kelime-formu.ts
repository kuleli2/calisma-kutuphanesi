import { kelimeKaydet, kelimeSil, uniteler, yeniKelime } from '../veri/db';
import type { Artikel, Kelime } from '../veri/tipler';
import { bildir, kac, pencereAc } from '../ui';
import { rozetKontrol } from '../rozet-kontrol';

const EMOJILER: Record<string, string> = {
  'Hayvan': '🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦🦆🦉🐴🦄🐝🐛🦋🐌🐞🐢🐍🦖🐙🦀🐠🐬🐳🦈🐊🦒🐘🐑',
  'Yiyecek': '🍎🍐🍊🍋🍌🍉🍇🍓🍒🍑🍍🥝🍅🥕🌽🥔🥒🥦🍄🥜🍞🧀🥚🥞🍗🍔🍟🍕🌭🥪🌮🍝🍲🍚🍰🎂🍪🍫🍬🍭🍦🥛🧃☕🍵💧',
  'Okul & Ev': '✏️🖊️🖍️📏📐✂️📕📓📒📖📚📝🎒🧮💻🖥️🗺️🔔🏫🏠🚪🪟🛏️🛋️🪑🛁🚿🚽💡🔑⏰🧸🎁📦🧹🧺',
  'Doğa': '☀️🌙⭐🌈☁️🌧️⛈️❄️⛄🔥💧🌊🌳🌲🌴🌵🌷🌹🌻🌸🍀🍁🍂🌍⛰️🏝️',
  'İnsan': '👶🧒👦👧🧑👩👨👵👴🧑‍🏫🧑‍🎓🧑‍🍳🧑‍⚕️👮🧑‍🚒👋✋👍👏💪👀👂👃👄🦷🧠❤️😀😊😢😡😴🤔',
  'Hobi & Araç': '⚽🏀🏈⚾🎾🏐🏓🏸🥊🎳🎮🎲🧩♟️🎨🎤🎧🎸🎹🥁🎺🎻📷🚲🛴🚗🚌🚓🚑🚒🚜✈️🚀⛵🚂',
  'Simge': '❓❗✅❌⭕🔴🟠🟡🟢🔵🟣⚫⚪🟤💯🔢1️⃣2️⃣3️⃣🔟➕➖✖️➗🎉🏆🥇🎈',
};

const parcala = (s: string) => [...new Intl.Segmenter('tr', { granularity: 'grapheme' }).segment(s)].map((x) => x.segment);

/** Kelime ekleme/düzenleme penceresi. Değişiklik olursa true döner. */
export function kelimeFormu(mevcut?: Kelime): Promise<boolean> {
  return new Promise(async (coz) => {
    const k = mevcut;
    const tumUniteler = await uniteler();
    let artikel: Artikel = k?.deArtikel ?? '–';
    let emoji = k?.emoji ?? '📝';
    const d = pencereAc(`
      <form method="dialog" class="kelime-formu">
        <h2>${k ? '✏️ Kelimeyi düzenle' : '➕ Yeni kelime'}</h2>
        <div class="emoji-satir">
          <button type="button" class="emoji-sec" aria-label="Emoji seç">${emoji}</button>
          <label class="tam">Türkçe<input name="tr" required autocomplete="off" value="${kac(k?.tr ?? '')}"></label>
        </div>
        <div class="emoji-izgara" hidden>
          ${Object.entries(EMOJILER).map(([ad, liste]) => `<p>${ad}</p><div>${parcala(liste).map((e) => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>`).join('')}
          <label>Ya da klavyeden bir emoji yaz<input name="emojiYaz" autocomplete="off" maxlength="12"></label>
        </div>
        <label>🇬🇧 İngilizce<input name="en" autocomplete="off" autocapitalize="none" lang="en" value="${kac(k?.en ?? '')}"></label>
        <label>🇩🇪 Almanca<input name="de" autocomplete="off" lang="de" value="${kac(k?.de ?? '')}"></label>
        <div class="artikel-sec" role="radiogroup" aria-label="Artikel">
          ${(['der', 'die', 'das', '–'] as Artikel[]).map((a) => `<button type="button" role="radio" class="art-${a === '–' ? 'yok' : a}" data-a="${a}" aria-checked="${a === artikel}">${a === '–' ? 'artikel yok' : a}</button>`).join('')}
        </div>
        <label>Ünite<input name="unite" list="unite-listesi" autocomplete="off" value="${kac(k?.unite ?? 'Benim Kelimelerim')}"></label>
        <datalist id="unite-listesi">${tumUniteler.map((u) => `<option value="${kac(u)}">`).join('')}</datalist>
        <p class="hata" role="alert"></p>
        <div class="form-dugmeler">
          ${k ? '<button type="button" class="kirmizi sil">🗑️ Sil</button>' : ''}
          <button type="button" class="ikincil vazgec">Vazgeç</button>
          <button type="submit" class="yesil">💾 Kaydet</button>
        </div>
      </form>`);
    const form = d.querySelector('form')!;
    const izgara = d.querySelector<HTMLElement>('.emoji-izgara')!;
    const emojiDugme = d.querySelector<HTMLButtonElement>('.emoji-sec')!;
    let sonuc = false;
    d.addEventListener('close', () => coz(sonuc));

    const emojiKoy = (e: string) => { emoji = e; emojiDugme.textContent = e; izgara.hidden = true; };
    emojiDugme.onclick = () => { izgara.hidden = !izgara.hidden; };
    izgara.addEventListener('click', (e) => {
      const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-e]');
      if (b) emojiKoy(b.dataset.e!);
    });
    form.emojiYaz.addEventListener('change', () => { const v = parcala(form.emojiYaz.value.trim())[0]; if (v) emojiKoy(v); });

    d.querySelectorAll<HTMLButtonElement>('.artikel-sec button').forEach((b) => {
      b.onclick = () => {
        artikel = b.dataset.a as Artikel;
        d.querySelectorAll('.artikel-sec button').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      };
    });
    // "der Hund" yazılırsa artikeli kendisi ayır
    form.de.addEventListener('change', () => {
      const m = /^(der|die|das)\s+(.+)$/i.exec(form.de.value.trim());
      if (m) {
        form.de.value = m[2];
        d.querySelector<HTMLButtonElement>(`.artikel-sec [data-a="${m[1].toLowerCase()}"]`)?.click();
      }
    });

    d.querySelector<HTMLButtonElement>('.vazgec')!.onclick = () => d.close();
    d.querySelector<HTMLButtonElement>('.sil')?.addEventListener('click', async () => {
      if (!k || !confirm(`"${k.tr}" silinsin mi?`)) return;
      await kelimeSil(k.id);
      bildir('🗑️ Kelime silindi');
      sonuc = true;
      d.close();
    });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const tr = form.tr.value.trim(), en = form.en.value.trim();
      let de = form.de.value.trim();
      const hata = d.querySelector('.hata')!;
      if (!tr) { hata.textContent = 'Türkçesini yazmayı unutma!'; form.tr.focus(); return; }
      if (!en && !de) { hata.textContent = 'İngilizcesini ya da Almancasını yaz.'; form.en.focus(); return; }
      if (de && artikel !== '–') de = de[0].toLocaleUpperCase('de') + de.slice(1);
      const alanlar = { tr, en, de, deArtikel: de ? artikel : ('–' as Artikel), emoji, unite: form.unite.value };
      const kayit = k ? { ...k, ...yeniKelime({ ...alanlar, id: k.id }), kutu: k.kutu, sonTekrar: k.sonTekrar, sonrakiTekrar: k.sonrakiTekrar, dogru: k.dogru, yanlis: k.yanlis, ozel: k.ozel } : yeniKelime({ ...alanlar, ozel: true });
      await kelimeKaydet(kayit);
      bildir(k ? '✅ Kaydedildi' : `✅ "${tr}" defterine eklendi`);
      if (!k) void rozetKontrol();
      sonuc = true;
      d.close();
    });
  });
}
