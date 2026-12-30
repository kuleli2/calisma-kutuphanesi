// Yolculuğun sırası. Yeni bölüm ya da geçiş yazılınca yalnız buraya bir satır eklenir.
// Kayıt sıra numarasını değil `id`yi tutar; araya bölüm girince eski kayıtlar kaymaz.
export const YOL = [
  { id: 'ev', tur: 'bolum', yukle: () => import('../bolumler/00-ev.js') },
  { id: 'ev-hint', tur: 'gecis', yukle: () => import('../gecisler/ev-hint.js') },
  { id: 'hint', tur: 'bolum', no: 1, yukle: () => import('../bolumler/01-dort-kol.js') },
  { id: 'hint-gemi', tur: 'gecis', yukle: () => import('../gecisler/hint-gemi.js') },
  { id: 'gemi', tur: 'bolum', no: 22, yukle: () => import('../bolumler/22-gemi.js') },
  { id: 'gemi-rihtim', tur: 'gecis', yukle: () => import('../gecisler/gemi-rihtim.js') },
];
