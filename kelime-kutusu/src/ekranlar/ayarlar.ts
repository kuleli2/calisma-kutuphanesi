import { oku, sesAyarla, sesVarMi } from '../ses';
import { ayarlariOku, ayarlariYaz, ilerlemeyiSifirla, yedekAl, yedekYukle } from '../veri/db';
import type { Ayarlar } from '../veri/tipler';
import { bildir, kac, type Ekran } from '../ui';
import { Kutucuk, KUTUCUK_RENKLERI, renkUygula } from '../karakter';

export const ayarlarEkrani: Ekran = async (kok) => {
  let a = await ayarlariOku();
  const kaydet = async (yeni: Ayarlar) => {
    a = yeni;
    await ayarlariYaz(a);
    sesAyarla(a.ses, a.sesHizi);
  };

  kok.innerHTML = `
    <h1 class="baslik">⚙️ Ayarlar</h1>
    <section class="ayar-kart">
      <h2>🎨 Kutucuk'un rengi</h2>
      <div class="kutucuk-onizleme"><div class="sandik-kutu" aria-hidden="true"></div></div>
      <div class="renk-izgara" role="radiogroup" aria-label="Kutucuk'un rengi">
        ${Object.entries(KUTUCUK_RENKLERI).map(([id, r]) => `<button class="renk-secenek" role="radio" data-renk="${id}" aria-checked="${a.kutuRengi === id}"><span class="renk-ornek" style="background:${r.govde};border-color:${r.kenar};--serit:${r.serit}" aria-hidden="true"></span>${kac(r.ad)}</button>`).join('')}
      </div>
    </section>
    <section class="ayar-kart">
      <h2>🌍 Hangi dilleri öğreniyorum?</h2>
      <label class="anahtar"><input type="checkbox" name="en" ${a.diller.en ? 'checked' : ''}><span class="kaydirici"></span>🇬🇧 İngilizce</label>
      <label class="anahtar"><input type="checkbox" name="de" ${a.diller.de ? 'checked' : ''}><span class="kaydirici"></span>🇩🇪 Almanca</label>
    </section>
    <section class="ayar-kart">
      <h2>🔊 Ses</h2>
      <label class="anahtar"><input type="checkbox" name="ses" ${a.ses ? 'checked' : ''}><span class="kaydirici"></span>Sesler ve sesli okuma</label>
      <label class="hiz">Konuşma hızı: <b class="hiz-deger"></b>
        <input type="range" name="hiz" min="0.6" max="1.3" step="0.05" value="${a.sesHizi}">
      </label>
      <button class="ikincil dene">▶️ Dene</button>
      <p class="ipucu ses-uyari"></p>
    </section>
    <section class="ayar-kart">
      <h2>🆕 Günde kaç yeni kelime?</h2>
      <div class="mod-secici sola" role="radiogroup" aria-label="Günlük yeni kelime">
        ${[5, 10, 15, 20].map((n) => `<button class="cip" role="radio" data-n="${n}" aria-checked="${a.gunlukYeni === n}" aria-pressed="${a.gunlukYeni === n}">${n}</button>`).join('')}
      </div>
    </section>
    <section class="ayar-kart">
      <h2>💾 Yedekleme</h2>
      <p>Tüm kelimelerin ve ilerlemen bu cihazda saklanır. Yeni telefona geçerken yedeği indir, sonra orada yükle.</p>
      <div class="form-dugmeler sola">
        <button class="yesil yedek-al">📤 Yedeği indir</button>
        <label class="dugme ikincil yedek-yukle">📥 Yedekten yükle<input type="file" accept="application/json,.json" hidden></label>
      </div>
    </section>
    <section class="ayar-kart">
      <h2>📲 Ana ekrana ekle</h2>
      <p><b>iPhone / iPad:</b> Safari'de Paylaş <span aria-hidden="true">⬆️</span> → “Ana Ekrana Ekle”.<br>
      <b>Android:</b> Chrome menüsü <span aria-hidden="true">⋮</span> → “Ana ekrana ekle” ya da “Uygulamayı yükle”.<br>
      Bir kez açtıktan sonra internetsiz de çalışır.</p>
    </section>
    <section class="ayar-kart tehlike">
      <h2>🧹 Baştan başla</h2>
      <p>Kelimeler kalır ama kutular, seri ve rozetler sıfırlanır.</p>
      <button class="kirmizi sifirla">İlerlemeyi sıfırla</button>
    </section>
    <p class="ipucu kunye">Kelime Kutusu · internetsiz çalışır · veriler yalnızca bu cihazda</p>`;

  // Kutucuk önizlemesi ve renk seçimi
  const onizleme = new Kutucuk(kok.querySelector<HTMLElement>('.kutucuk-onizleme .sandik-kutu')!);
  renkUygula(onizleme.el, a.kutuRengi);
  setTimeout(() => onizleme.konus('Hangi rengi seversin?', 2400), 300);
  kok.querySelectorAll<HTMLButtonElement>('[data-renk]').forEach((b) => {
    b.onclick = async () => {
      const id = b.dataset.renk!;
      await kaydet({ ...a, kutuRengi: id });
      kok.querySelectorAll('[data-renk]').forEach((x) => x.setAttribute('aria-checked', String(x === b)));
      renkUygula(onizleme.el, id);
      onizleme.ruh('mutlu', 1200);
      onizleme.konus(id === 'siyah' ? 'Gece gibi havalıyım!' : id === 'gokkusagi' ? 'Rengârenk oldum!' : `${KUTUCUK_RENKLERI[id].ad}! Yakıştı mı?`, 2000);
    };
  });

  const hizDeger = kok.querySelector<HTMLElement>('.hiz-deger')!;
  const hizYaz = () => { hizDeger.textContent = a.sesHizi < 0.8 ? '🐢 yavaş' : a.sesHizi > 1.05 ? '🐇 hızlı' : '🙂 normal'; };
  hizYaz();
  const uyari = kok.querySelector<HTMLElement>('.ses-uyari')!;
  const sesKontrol = () => {
    const eksik = [['en', 'İngilizce'], ['de', 'Almanca']].filter(([d]) => a.diller[d as 'en' | 'de'] && !sesVarMi(d as 'en' | 'de')).map(([, ad]) => ad);
    uyari.textContent = !('speechSynthesis' in window) ? 'Bu tarayıcı sesli okumayı desteklemiyor.' : eksik.length ? `Bu cihazda ${eksik.join(' ve ')} ses yüklü görünmüyor. Telefon ayarlarından "Metin okuma" seslerini ekleyebilirsin.` : '';
  };
  sesKontrol();
  setTimeout(sesKontrol, 800);

  for (const dil of ['en', 'de'] as const) {
    const kutu = kok.querySelector<HTMLInputElement>(`input[name=${dil}]`)!;
    kutu.addEventListener('change', async () => {
      const diller = { ...a.diller, [dil]: kutu.checked };
      if (!diller.en && !diller.de) { kutu.checked = true; bildir('En az bir dil açık kalmalı 🙂'); return; }
      await kaydet({ ...a, diller });
      sesKontrol();
    });
  }
  kok.querySelector<HTMLInputElement>('input[name=ses]')!.addEventListener('change', (e) => kaydet({ ...a, ses: (e.target as HTMLInputElement).checked }));
  kok.querySelector<HTMLInputElement>('input[name=hiz]')!.addEventListener('change', async (e) => { await kaydet({ ...a, sesHizi: Number((e.target as HTMLInputElement).value) }); hizYaz(); });
  kok.querySelector<HTMLInputElement>('input[name=hiz]')!.addEventListener('input', (e) => { a = { ...a, sesHizi: Number((e.target as HTMLInputElement).value) }; hizYaz(); });
  kok.querySelector<HTMLButtonElement>('.dene')!.onclick = async () => {
    sesAyarla(true, a.sesHizi);
    await oku('Merhaba!', 'tr');
    if (a.diller.en) await oku('Hello!', 'en');
    if (a.diller.de) await oku('Hallo!', 'de');
    sesAyarla(a.ses, a.sesHizi);
  };
  kok.querySelectorAll<HTMLButtonElement>('[data-n]').forEach((b) => {
    b.onclick = async () => {
      await kaydet({ ...a, gunlukYeni: Number(b.dataset.n) });
      kok.querySelectorAll('[data-n]').forEach((x) => { x.setAttribute('aria-checked', String(x === b)); x.setAttribute('aria-pressed', String(x === b)); });
    };
  });

  kok.querySelector<HTMLButtonElement>('.yedek-al')!.onclick = async () => {
    const yedek = await yedekAl();
    const ad = `kelime-kutusu-yedek-${yedek.tarih.slice(0, 10)}.json`;
    const dosya = new File([JSON.stringify(yedek)], ad, { type: 'application/json' });
    // Telefonlarda paylaşım menüsü (Dosyalar'a kaydet, e-posta…) daha kullanışlı
    if (navigator.canShare?.({ files: [dosya] }) && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ files: [dosya], title: 'Kelime Kutusu yedeği' }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
    }
    const url = URL.createObjectURL(dosya);
    const l = Object.assign(document.createElement('a'), { href: url, download: ad });
    document.body.append(l);
    l.click();
    l.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    bildir('📤 Yedek indirildi');
  };
  kok.querySelector<HTMLInputElement>('.yedek-yukle input')!.addEventListener('change', async (e) => {
    const girdi = e.target as HTMLInputElement;
    const f = girdi.files?.[0];
    girdi.value = '';
    if (!f) return;
    try {
      const veri = JSON.parse(await f.text());
      if (!confirm('Bu cihazdaki tüm kelimeler ve ilerleme, yedektekilerle değiştirilecek. Emin misin?')) return;
      await yedekYukle(veri);
      a = await ayarlariOku();
      sesAyarla(a.ses, a.sesHizi);
      bildir('📥 Yedek yüklendi!');
      location.hash = '#/defter';
    } catch (err) {
      bildir(`⚠️ ${err instanceof SyntaxError ? 'Bu dosya okunamadı.' : (err as Error).message}`, 4000);
    }
  });
  kok.querySelector<HTMLButtonElement>('.sifirla')!.onclick = async () => {
    if (!confirm('Tüm ilerlemen (kutular, seri, rozetler) silinecek. Emin misin?')) return;
    if (!confirm('Gerçekten mi? Bu geri alınamaz. Önce yedek almak isteyebilirsin.')) return;
    await ilerlemeyiSifirla();
    bildir('🧹 İlerleme sıfırlandı');
  };
  return () => onizleme.temizle();
};
