// Başlangıç: dedenin evi. Masadaki oyun kurgudur; 30. bölümde kaldığı yerden sürecek.
export const bilgi = { no: 0, ad: 'Dedenin Evi', yer: 'Kapısı kilitli bir daire', yil: 'Bugün', tema: 'ev' };
export const MASA = 'r2q1rk1/pb1nbppp/1p2pn2/2pp4/3P1B2/2PBPN2/PP1NQPPP/R4RK1 w - - 0 10';
export const CIZIM = `<svg viewBox="0 0 400 120" preserveAspectRatio="xMidYMid slice"><rect width="400" height="120" fill="#2b3134"/><path d="M0 100H400V120H0Z" fill="#1b1e1f"/>
<g><rect x="150" y="10" width="100" height="80" fill="#7f8f97"/><path d="M150 68l16-9 13 5 20-14 17 10 14-6 20 12V90H150Z" fill="#4e5c63"/><path d="M200 10V90M150 46H250" stroke="#1d2224" stroke-width="4"/><rect x="150" y="10" width="100" height="80" fill="none" stroke="#1d2224" stroke-width="6"/><path d="M138 4q12 40 2 92h-14V4ZM262 4q-12 40-2 92h14V4Z" fill="#59483f"/></g>
<g fill="#15191a"><path d="M40 116V62h5v28h34V62h5v54h-5V97H45v19Z"/><path d="M42 62q0-22 20-22t20 22Z"/><path d="M318 116V50h-14l8-24h30l8 24h-20v66Z"/></g><path d="M304 50h46l26 70H280Z" fill="#c9b27a" opacity=".13"/><g fill="#23292b"><rect x="96" y="26" width="18" height="24"/><rect x="360" y="14" width="26" height="20"/></g></svg>`;
export async function oyna(o) {
  o.sahne(CIZIM); o.diz(MASA, false);
  await o.anlat([
    'Anahtar iki kere dönüyor. Kapı, son geldiğindeki gibi biraz takılıyor.',
    'Dedenin evi sessiz. Birileri perdeleri yıkamış, saati durdurmamış.',
    'Masada satranç takımı duruyor. Toz almışlar, ama taşlara kimse dokunmamış. Oyun yarım.',
    'Karşı sandalye geriye çekilmiş. Sanki biri az önce kalkmış, birazdan gelecekmiş gibi.',
    'Sana ilk öğrettiği şeyi hatırlıyorsun: dokunduğun taşı oynarsın.',
  ]);
  o.satir('Sıra beyazda.'); o.satir('Bir taşa dokun.');
  o.ilkTas = await o.birTas();
}
