import { kazanildi, ROZETLER, seriHesapla } from '../istatistik';
import { bugun, gunEkle } from '../leitner';
import { ozetGetir, rozetKontrol } from '../rozet-kontrol';
import { gunGetir, tumGunler } from '../veri/db';
import type { Ekran } from '../ui';

const GUN_KISA = ['Pz', 'Pt', 'Sa', 'Ça', 'Pe', 'Cu', 'Ct'];

export const rozetlerEkrani: Ekran = async (kok) => {
  await rozetKontrol();
  const [o, gunler, bugunKaydi] = await Promise.all([ozetGetir(), tumGunler(), gunGetir()]);
  const s = seriHesapla(gunler);
  const aktif = new Set(gunler.filter((g) => g.tekrar > 0 || g.oyun > 0).map((g) => g.tarih));
  const b = bugun();
  const son7 = Array.from({ length: 7 }, (_, i) => gunEkle(b, i - 6));
  const kazanilan = ROZETLER.filter((r) => kazanildi(r, o)).length;
  const kutuToplam = o.kutular.reduce((a, x) => a + x, 0) || 1;

  kok.innerHTML = `
    <h1 class="baslik">🏅 Rozetlerim</h1>
    <section class="seri-kart">
      <div class="seri-alev ${s.bugunYapildi ? 'yandi' : ''}" aria-hidden="true">🔥</div>
      <div>
        <b class="seri-sayi">${s.mevcut} gün</b>
        <span>${s.mevcut === 0 ? 'Bugün bir kart çevir, serin başlasın!' : s.bugunYapildi ? 'Harika, bugünkü serini yaptın!' : 'Serin devam etsin diye bugün de çalış!'}</span>
        <small>En uzun serin: ${o.enUzunSeri} gün</small>
      </div>
    </section>
    <div class="hafta" aria-label="Son 7 gün">
      ${son7.map((t) => { const [y, m, g] = t.split('-').map(Number); const gun = new Date(y, m - 1, g).getDay(); return `<div class="hafta-gun ${aktif.has(t) ? 'aktif' : ''} ${t === b ? 'bugun' : ''}"><span aria-hidden="true">${aktif.has(t) ? '🔥' : '·'}</span><small>${GUN_KISA[gun]}</small></div>`; }).join('')}
    </div>
    <section class="istatistikler">
      <div><b>${o.ogrenilen}</b><small>öğrenilen kelime</small></div>
      <div><b>${bugunKaydi.tekrar}</b><small>bugün tekrar</small></div>
      <div><b>${o.toplamTekrar}</b><small>toplam tekrar</small></div>
      <div><b>${o.altin}</b><small>altın kart 🪙</small></div>
    </section>
    <section>
      <h2>📦 Kutularım</h2>
      <div class="kutu-dagilim" aria-label="Leitner kutularındaki kart sayıları">
        ${o.kutular.map((n, i) => `<div class="kd-sutun"><div class="kd-cubuk k${i + 1}" style="height:${Math.max(4, (n / kutuToplam) * 100)}%"></div><b>${n}</b><small>${i + 1}. kutu</small></div>`).join('')}
      </div>
      <p class="ipucu">Bildiğin kartlar bir üst kutuya çıkar. 3. kutuya çıkan kelime "öğrenildi" sayılır!</p>
    </section>
    <section>
      <h2>Rozetler <small>(${kazanilan}/${ROZETLER.length})</small></h2>
      <ul class="rozet-izgara">
        ${ROZETLER.map((r) => {
          const [a, h] = r.ilerleme(o);
          const tamam = a >= h;
          return `<li class="rozet ${tamam ? 'kazanildi' : ''}">
            <span class="rozet-simge" aria-hidden="true">${r.simge}</span>
            <b>${r.ad}</b><small>${r.aciklama}</small>
            ${tamam ? '<span class="rozet-tamam">✔ Kazandın!</span>' : `<span class="ilerleme" role="progressbar" aria-valuemin="0" aria-valuemax="${h}" aria-valuenow="${a}"><i style="width:${(a / h) * 100}%"></i></span><small>${a}/${h}</small>`}
          </li>`;
        }).join('')}
      </ul>
    </section>`;
};
