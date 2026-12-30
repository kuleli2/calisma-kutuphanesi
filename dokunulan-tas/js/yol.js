// Yolculuğun sırası. Yeni bölüm ya da geçiş yazılınca yalnız buraya bir satır eklenir.
export const YOL = [
  { tur: 'bolum', ad: 'Dedenin Evi', yukle: () => import('../bolumler/00-ev.js') },
  { tur: 'gecis', yukle: () => import('../gecisler/ev-gemi.js') },
  { tur: 'bolum', ad: 'Gemi', no: 22, yukle: () => import('../bolumler/22-gemi.js') },
  { tur: 'gecis', yukle: () => import('../gecisler/gemi-rihtim.js') },
];
