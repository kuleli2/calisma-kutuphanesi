// Yolculuğun sırası. Yeni bölüm ya da geçiş yazılınca yalnız buraya bir satır eklenir.
// Kayıt sıra numarasını değil `id`yi tutar; araya bölüm girince eski kayıtlar kaymaz.
export const YOL = [
  { id: 'ev', tur: 'bolum', yukle: () => import('../bolumler/00-ev.js') },
  { id: 'ev-hint', tur: 'gecis', yukle: () => import('../gecisler/ev-hint.js') },
  { id: 'hint', tur: 'bolum', no: 1, yukle: () => import('../bolumler/01-dort-kol.js') },
  { id: 'hint-iran', tur: 'gecis', yukle: () => import('../gecisler/hint-iran.js') },
  { id: 'iran', tur: 'bolum', no: 2, yukle: () => import('../bolumler/02-bilmece.js') },
  { id: 'iran-abbasi', tur: 'gecis', yukle: () => import('../gecisler/iran-abbasi.js') },
  { id: 'abbasi', tur: 'bolum', no: 3, yukle: () => import('../bolumler/03-yenilen-ustat.js') },
  { id: 'abbasi-bagdat', tur: 'gecis', yukle: () => import('../gecisler/abbasi-bagdat.js') },
  { id: 'bagdat', tur: 'bolum', no: 4, yukle: () => import('../bolumler/04-sulinin-elmasi.js') },
  { id: 'bagdat-konak', tur: 'gecis', yukle: () => import('../gecisler/bagdat-konak.js') },
  { id: 'konak', tur: 'bolum', no: 5, yukle: () => import('../bolumler/05-dilaram.js') },
  { id: 'konak-endulus', tur: 'gecis', yukle: () => import('../gecisler/konak-endulus.js') },
  { id: 'endulus', tur: 'bolum', no: 6, yukle: () => import('../bolumler/06-bir-sehir-icin.js') },
  { id: 'endulus-gemi', tur: 'gecis', yukle: () => import('../gecisler/endulus-gemi.js') },
  { id: 'gemi', tur: 'bolum', no: 22, yukle: () => import('../bolumler/22-gemi.js') },
  { id: 'gemi-rihtim', tur: 'gecis', yukle: () => import('../gecisler/gemi-rihtim.js') },
];
