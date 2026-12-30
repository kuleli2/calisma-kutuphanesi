// Konuşanların küçük portreleri. Benzetme değil, dönemin saçı, başlığı ve giysisiyle simgedir.
const TEN = ['#f0cfae', '#dfb088', '#c08a5e', '#93603d'], K = '#2a2220', KUM = '#8a5a34', SARI = '#c9a25a', KIR = '#9a948c', AK = '#e6e1d6', KIZIL = '#9c4f2a';
const SAC = {
  yok: () => '', kisa: s => `<path d="M14.500 20Q13 8 24 8.500Q35 8 33.500 20Q32.500 14.500 29 13.500Q23 15 18.500 13.500Q15.500 15 14.500 20Z" fill="${s}"/>`,
  yana: s => `<path d="M14.500 21Q12.500 8 24 8Q35.500 8 33.500 21L32 15.500Q25 15.500 19.500 11.500Q18 15 16 16Z" fill="${s}"/>`,
  geriye: s => `<path d="M14.800 19Q13.500 8.500 24 8Q34.500 8.500 33.200 19L31.500 14Q24 10.500 16.500 14Z" fill="${s}"/>`,
  kabarik: s => `<path d="M13.500 23Q9.500 17 13 12Q15 5.500 22 6.500Q30 3.500 34 10Q38.500 16 34.500 23L32.800 15.500Q28 13.500 24 14Q19 13 15.300 16Z" fill="${s}"/>`,
  firca: s => `<path d="M14.800 18L15 11L17 8.500L19 9.500L21 7.500L23 9L25 7.300L27 9L29.500 8L31 10L33 11.500L33.200 18L31 13.500H17Z" fill="${s}"/>`,
  dokuk: s => `<path d="M14.300 23Q12.500 17 15.200 14Q15.500 18 16 20.500ZM33.700 23Q35.500 17 32.800 14Q32.500 18 32 20.500Z" fill="${s}"/>`,
  tonsur: s => `<path d="M14.300 21Q12.500 14 15.500 12.500Q24 16.500 32.500 12.500Q35.500 14 33.700 21L32 16Q24 18.500 16 16Z" fill="${s}"/>`,
  kut: s => `<path d="M12.500 28Q11 8 24 7.500Q37 8 35.500 28H32.500V17Q26 16.500 22 12.500Q19 16.500 15.500 17V28Z" fill="${s}"/>`,
  peruk: () => `<path d="M14 18Q12 7 24 6.500Q36 7 34 18Q32 13 24 12.500Q16 13 14 18Z" fill="#ece7dc"/><g fill="#d9d2c3"><rect x="10.500" y="17" width="5" height="4" rx="2"/><rect x="10.500" y="21.500" width="5" height="4" rx="2"/><rect x="32.500" y="17" width="5" height="4" rx="2"/><rect x="32.500" y="21.500" width="5" height="4" rx="2"/></g>`,
};
const UZUN = s => `<path d="M13 32Q10 8 24 8Q38 8 35 32Q24 36 13 32Z" fill="${s}"/>`; // başın arkasında kalan saç
const BAS = {
  sarik: r => `<path d="M12.500 15.500Q10 5 24 4Q38 5 35.500 15.500Q24 11 12.500 15.500Z" fill="${r}"/><path d="M13 12Q22 5 34 8M14 15Q26 8 35 13" stroke="#0003" fill="none"/>`,
  sorguc: r => BAS.sarik(r) + '<path d="M24 9L22 1Q25-1 26.500 1Z" fill="#f3ead2"/><circle cx="24" cy="9.500" r="2" fill="#b3392f"/>',
  kulah: r => `<path d="M15 14.500L20 3Q24 1 28 3L33 14.500Q24 11 15 14.500Z" fill="${r}"/>`,
  tac: r => `<path d="M14.500 14V5L19 9L24 3.500L29 9L33.500 5V14Q24 11.500 14.500 14Z" fill="${r}"/>`,
  bere: r => `<path d="M12 13.500Q9 7 20 5.500Q36 4 37 11Q36 14 33.500 14Q24 11 14.500 15Z" fill="${r}"/>`,
  tuylu: r => BAS.bere(r) + '<path d="M31 8Q40 1 44 5Q40 8 33 11Z" fill="#eee4cf"/>',
  migfer: r => `<path d="M13.500 18Q12.500 6 24 4Q35.500 6 34.500 18L32 15.500H25V22H23V15.500H16Z" fill="${r}"/>`,
  asci: r => `<path d="M15.500 14V10Q10 6 16 4Q19 0 24 2.500Q30 0 32.500 4Q38 6.500 32.500 10V14Q24 11.500 15.500 14Z" fill="${r}"/>`,
  silindir: r => `<path d="M16 11.500L15.500 0H32.500L32 11.500Z" fill="${r}"/><path d="M11 13Q24 9 37 13V14.500Q24 11.500 11 14.500Z" fill="${r}"/>`,
  melon: r => `<path d="M15.500 12Q15 3 24 3Q33 3 32.500 12Z" fill="${r}"/><path d="M11.500 13Q24 9.500 36.500 13V14.500Q24 12 11.500 14.500Z" fill="${r}"/>`,
  kasket: r => `<path d="M13.500 13.500Q12.500 5 24 5Q35.500 5 34.500 13.500Q24 10 13.500 13.500Z" fill="${r}"/><path d="M15.500 13Q24 9.500 32.500 13Q33 16 31 15.500Q24 13 17 15.500Q15 16 15.500 13Z" fill="#0006"/>`,
  sapka: r => `<path d="M15.500 11.500Q16 3 20 4.500Q24 6 28 4.500Q32 3 32.500 11.500Z" fill="${r}"/><path d="M9 13.500Q24 8.500 39 13.500Q24 13 9 13.500Z" fill="${r}" stroke="${r}" stroke-width="1.500"/>`,
  ortu: r => `<path d="M12.500 36Q9.500 6 24 5Q38.500 6 35.500 36L32.500 30Q36 12.500 24 12Q12 12.500 15.500 30Z" fill="${r}"/>`,
  kalpak: r => `<path d="M15 13L16.500 1.500Q24 0 31.500 1.500L33 13Q24 9.500 15 13Z" fill="${r}"/>`,
  kivrik: r => BAS.sapka(r) + '<path d="M33 13Q42 8 37 2Q32 4 32 11Z" fill="#6f6244"/>',
  kabalak: r => `<path d="M13.500 15Q12 4 24 3.500Q36 4 34.500 15Q24 10.500 13.500 15Z" fill="${r}"/><path d="M14 11L33 6M15 14.500L34 10" stroke="#0004" fill="none"/>`,
  yazma: r => `<path d="M13.500 17.500Q13 6 24 5.500Q35 6 34.500 17.500Q24 9.500 13.500 17.500Z" fill="${r}"/><path d="M33 14L39 18L34 18Z" fill="${r}"/>`,
};
const SAKAL = {
  tam: s => `<path d="M15.300 20Q16 25 20 25.200Q24 23.300 28 25.200Q32 25 32.700 20Q35 33 24 35.500Q13 33 15.300 20Z" fill="${s}"/>`,
  uzun: s => `<path d="M15.300 20Q16 25 20 25.200Q24 23.300 28 25.200Q32 25 32.700 20Q34.500 34 24 42Q13.500 34 15.300 20Z" fill="${s}"/>`,
  sivri: s => `<path d="M20 24.800Q24 23 28 24.800L26.500 26H21.500ZM21 29H27L24 36Z" fill="${s}"/>`,
  biyik: s => `<path d="M18.500 26.300Q20 23.600 24 24.200Q28 23.600 29.500 26.300Q26.500 25.800 24 26Q21.500 25.800 18.500 26.300Z" fill="${s}"/>`,
  pala: s => `<path d="M24 24Q19 23 16.500 26.500Q15 27 14 25Q14.500 29 18.500 28Q22 27.500 24 25.800Q26 27.500 29.500 28Q33.500 29 34 25Q33 27 31.500 26.500Q29 23 24 24Z" fill="${s}"/>`,
  favori: s => `<path d="M15 17Q14 27 19 29Q18.500 23 17 17ZM33 17Q34 27 29 29Q29.500 23 31 17Z" fill="${s}"/>`,
};
const EK = {
  gozluk: '<g fill="#fff3" stroke="#2a2220" stroke-width=".900"><circle cx="20.400" cy="20.500" r="3"/><circle cx="27.600" cy="20.500" r="3"/><path d="M23.400 20.500h1.200"/></g>',
  yaka: '<path d="M18 34L24 40L30 34L32 38L24 44L16 38Z" fill="#f3ead2"/>', kravat: '<path d="M19 34L24 38L29 34L31 37L26 41L24 39L22 41L17 37Z" fill="#f3efe6"/><path d="M23 39H25L26 48H22Z" fill="#7a2f2a"/>',
  papyon: '<path d="M19 34L24 38L29 34L31 38L24 42L17 38Z" fill="#f3efe6"/><path d="M20 37L24 39L28 37V42L24 40L20 42Z" fill="#1a1716"/>',
  fular: '<path d="M18 33Q24 38 30 33L31 37Q24 42 17 37ZM22 38H26L27 45Q24 47 21 45Z" fill="#f3efe6"/>', dantel: '<path d="M14 35Q24 30 34 35L36 39Q24 44 12 39Z" fill="#f3efe6"/>',
  mikrofon: '<path d="M14 21H16V24Q17 28 21 28.500" stroke="#1a1716" stroke-width="1.300" fill="none"/><circle cx="21.500" cy="28.500" r="1.300" fill="#1a1716"/>', kurek: '<path d="M39 48V22h2v26Z" fill="#8a6a40"/>',
};
// [ten, saç, saç rengi, başlık, başlık rengi, sakal, giysi, ek, yaşlı]
const y = (ten, sac, renk, bas, br, sakal, giysi, ek, arka) => ({ ten, sac, renk, bas, br, sakal, giysi, ek, arka });
export const YUZ = {
  'Raca': y(2, 'yok', K, 'sorguc', '#c8862e', 'pala', '#8c2f39'), 'Bilge': y(2, 'yok', AK, 'sarik', '#e9dfc8', 'uzun', '#c9b48a'), '1:Kâtip': y(3, 'yok', K, 'sarik', '#7c8f5a', '', '#a8763e'),
  'Büzürgmihr': y(1, 'yok', KIR, 'kulah', '#3d5f8a', 'uzun', '#5b3a78'), 'Elçi': y(2, 'yok', K, 'sarik', '#d99a3c', 'biyik', '#2f6b57'), 'Seyis': y(2, 'kisa', K, '', '', '', '#7a5a3a'),
  'el-Adlî': y(1, 'yok', KIR, 'sarik', '#f0ead9', 'tam', '#33475e'), 'er-Râzî': y(2, 'yok', K, 'sarik', '#b9563a', 'tam', '#6f5a36'),
  'Halife': y(1, 'yok', K, 'sorguc', '#1f1d22', 'tam', '#1f1d22'), 'Vezir': y(1, 'yok', KIR, 'sarik', '#4f6f63', 'sivri', '#7c3340'), 'Sahaf': y(1, 'yok', AK, 'kulah', '#7a4d33', 'uzun', '#5a4a3a'), 'el-Mâverdî': y(1, 'yok', KIR, 'sarik', '#c9a54a', 'uzun', '#5d2f4a'), 'es-Sûlî': y(2, 'yok', K, 'sarik', '#6d8fae', 'sivri', '#26384a'),
  'Murat Bey': y(1, 'yok', K, 'sarik', '#e8e0cd', 'pala', '#274a5e'), 'Bey': y(2, 'yok', KUM, 'sarik', '#a63f3a', 'tam', '#3f5a35'), 'Dilârâm': y(1, 'yok', K, 'ortu', '#b0506a', '', '#7a3550'),
  'Alfonso': y(0, 'dokuk', KUM, 'tac', '#d8b04a', 'tam', '#8c2a2a', '', 1), 'İbn Ammâr': y(1, 'yok', K, 'sarik', '#efe6d0', 'sivri', '#2d6a62'), 'Nöbetçi': y(1, 'yok', K, 'migfer', '#8d949a', 'biyik', '#5a6066'),
  'Nakkaş': y(1, 'yok', KUM, 'bere', '#3f6f8f', '', '#b98a3a'), 'Kâtipler': y(0, 'tonsur', K, '', '', '', '#4a3a2c'),
  'Castellví': y(1, 'kisa', K, 'tuylu', '#a52f2f', 'sivri', '#a52f2f', '', 1), 'Vinyoles': y(0, 'kisa', KUM, 'tuylu', '#3f7a4a', '', '#3f7a4a', '', 1), 'Fenollar': y(0, 'tonsur', KIR, '', '', '', '#2b2624', 'yaka'),
  'Lucena': y(1, 'yok', K, 'bere', '#1f1d22', 'sivri', '#33303a', 'yaka', 1), 'Matbaacı': y(1, 'dokuk', KIR, '', '', 'tam', '#6a4a34'), 'Öğrenci': y(1, 'yok', KUM, 'bere', '#5c2f3a', '', '#2a2622', 'yaka'),
  'Leonardo': y(2, 'kabarik', K, '', '', 'biyik', '#a86a34', 'kurek'), 'Ruy López': y(1, 'tonsur', K, '', '', 'sivri', '#1f1b1a', 'yaka'), 'Aşçıbaşı': y(1, 'yok', K, 'asci', '#f1ecdf', 'pala', '#d8d0bf'),
  'Greco': y(1, 'yok', K, 'sapka', '#3a2c26', 'sivri', '#6a3a2a', 'dantel', 1), '11:Baron': y(0, 'yok', KUM, 'tuylu', '#4a2f6a', 'pala', '#4a2f6a', 'dantel', 1),
  'Philidor': y(0, 'peruk', '', '', '', '', '#6a2f3a', 'fular'), 'Lord': y(0, 'peruk', '', '', '', '', '#2c4a3a', 'fular'), 'Müzisyen': y(1, 'peruk', '', '', '', '', '#5a5a62', 'fular'),
  'Allgaier': y(0, 'kabarik', KIR, '', '', 'favori', '#38424e'), 'Mälzel': y(0, 'kisa', K, 'silindir', '#1c1a1c', 'favori', '#2f2a3a', 'fular'),
  'La Bourdonnais': y(0, 'kabarik', K, '', '', 'favori', '#5a2f2a', 'fular'), 'McDonnell': y(0, 'yana', KIZIL, '', '', 'favori', '#2c3a44', 'fular'), '14:Garson': y(0, 'geriye', KUM, '', '', '', '#efe9dc', 'papyon'),
  'Kieseritzky': y(0, 'dokuk', KUM, '', '', 'favori', '#4a3f5a', 'fular'), 'Anderssen': y(0, 'dokuk', KIR, '', '', '', '#2a2c30', 'fular'), 'Memur': y(0, 'kisa', K, 'kasket', '#2f4a6a', 'biyik', '#2f4a6a'),
  'Morphy': y(0, 'yana', K, '', '', '', '#1d1c20', 'papyon'), 'Dük': y(0, 'geriye', KIR, '', '', 'tam', '#33304a', 'papyon'), 'Kont': y(0, 'dokuk', SARI, '', '', 'pala', '#4a2f34', 'papyon'), 'Kumarbaz': y(1, 'yok', K, 'silindir', '#221f22', 'pala', '#6a2230', 'fular'),
  'Steinitz': y(0, 'dokuk', KIZIL, '', '', 'tam', '#35302c', 'papyon'), 'Zukertort': y(0, 'geriye', K, '', '', 'tam', '#23262c', 'papyon'), '17:Gazeteci': y(0, 'yok', KUM, 'melon', '#4a3a2c', 'biyik', '#6a5a40', 'kravat'), 'Kondüktör': y(3, 'yok', K, 'kasket', '#1f2c44', 'biyik', '#1f2c44'),
  'Çigorin': y(0, 'geriye', K, '', '', 'sivri', '#3f4a52', 'kravat'), 'Kulüp başkanı': y(1, 'geriye', KIR, '', '', 'pala', '#efe8d6', 'kravat'), 'Von Bardeleben': y(0, 'yana', SARI, '', '', 'pala', '#2b2a34', 'papyon'),
  'Marshall': y(0, 'kabarik', KUM, '', '', '', '#5a4632', 'papyon'), 'Levitsky': y(0, 'geriye', K, '', '', 'tam', '#2c2f38', 'kravat'), '20:Garson': y(0, 'yana', SARI, '', '', 'biyik', '#efe9dc', 'papyon'),
  'Lasker': y(0, 'kabarik', KIR, '', '', 'biyik', '#33312f', 'kravat'), 'Capablanca': y(1, 'geriye', K, '', '', '', '#3a4350', 'kravat'), 'Salon görevlisi': y(0, 'kisa', KUM, '', '', 'tam', '#6a2a2e'), 'Hakem': y(0, 'dokuk', KIR, '', '', 'biyik', '#262a30', 'kravat'),
  'Timur': y(1, 'yok', KIZIL, 'kulah', '#7a2f28', 'sivri', '#8a5a2a'), 'Bayezid': y(1, 'yok', KUM, 'sarik', '#efe7d2', 'tam', '#3a4a6a'), 'Deveci': y(2, 'yok', K, 'sarik', '#b08a5a', 'biyik', '#6a4a30'),
  'Sultan Mehmed': y(1, 'yok', KUM, 'sorguc', '#f1ead8', 'sivri', '#8a2f2f'), 'İmparator': y(1, 'dokuk', K, 'tac', '#d8b04a', 'tam', '#5a2a6a', '', 1), 'Bekçi': y(0, 'yok', KUM, 'migfer', '#7d8790', 'tam', '#5a3a3a'),
  'Mimar Sinan': y(1, 'yok', AK, 'sarik', '#f3eee0', 'uzun', '#4a5a4a'), 'Kanuni': y(1, 'yok', K, 'sorguc', '#f3eee0', 'tam', '#1f4a5a'), 'Taşçı': y(2, 'yok', KIR, 'yazma', '#c9b48a', 'pala', '#7a6a52'),
  'Tom': y(0, 'yok', KUM, 'kivrik', '#8a7a55', '', '#7a6f4a'), 'Mehmet Çavuş': y(1, 'yok', K, 'kabalak', '#8a7a58', 'pala', '#6f6545'),
  'Mustafa Kemal': y(0, 'yok', SARI, 'kalpak', '#1f1a18', 'biyik', '#5a5a48', 'yaka'), 'Trikupis': y(1, 'geriye', KIR, '', '', 'biyik', '#5f5a42'), 'Telgrafçı': y(1, 'yok', K, 'kalpak', '#3a2c22', 'biyik', '#5a5a48'),
  'Görevli': y(0, 'kisa', SARI, '', '', 'tam', '#2f5a7a'), 'Çinici': y(1, 'yok', KIR, 'bere', '#1f5f73', 'tam', '#e0d4b8'),
  'Tüccar': y(0, 'kisa', KIZIL, '', '', '', '#7a6a4a', 'kravat'), 'Emekli kaptan': y(1, 'yok', AK, 'kasket', '#f0ebdd', 'tam', '#1f2f48'), 'Kamarot': y(1, 'yok', K, 'kasket', '#8c2f2f', '', '#8c2f2f'), 'Şampiyon': y(0, 'geriye', KUM, '', '', '', '#2a2c33', 'papyon'),
  'Alekhine': y(0, 'geriye', SARI, '', '', '', '#2c2a2a', 'kravat'), 'Bandoneoncu': y(1, 'yok', K, 'sapka', '#26262b', 'biyik', '#5a2a34', 'kravat'),
  'Menchik': y(0, 'kut', K, '', '', '', '#3f5a6a', 'yaka'), 'Becker': y(0, 'yana', KUM, '', '', '', '#4a4038', 'gozluk kravat'),
  'Botvinnik': y(0, 'yana', K, '', '', '', '#3a3f48', 'gozluk kravat'), 'Şoför': y(0, 'yok', KUM, 'kasket', '#3a3a3a', '', '#5a5348'),
  'Fischer': y(0, 'yana', KUM, '', '', '', '#4a2f5a', 'kravat'), '26:Fischer': y(0, 'firca', KUM, '', '', '', '#b8a06a'), 'Byrne': y(0, 'geriye', KUM, '', '', '', '#3a4238', 'kravat'), 'Park ustası': y(3, 'yok', K, 'kasket', '#a8452f', 'tam', '#3f5a4a'), 'İzleyici': y(0, 'dokuk', KIR, '', '', '', '#5a4a3a', 'gozluk kravat'), 'Başka izleyici': y(0, 'kisa', K, '', '', 'biyik', '#3a4a5a', 'kravat'),
  'Tal': y(0, 'kabarik', K, '', '', '', '#2c3038', 'kravat'), 'Temizlik görevlisi': y(0, 'yok', KIR, 'yazma', '#b3533f', '', '#4f6a7a'),
  'Spassky': y(0, 'kabarik', KUM, '', '', '', '#54606a', 'kravat'), '28:Gazeteci': y(0, 'kabarik', SARI, '', '', 'biyik', '#7a5a3a', 'yaka'), 'Sunucu': y(1, 'geriye', KIR, '', '', '', '#2a3340', 'mikrofon kravat'),
};
const EKRAN = '<rect x="8" y="10" width="32" height="23" rx="2" fill="#b9b4a4"/><rect x="11" y="13" width="26" height="17" fill="#0d2233"/><path d="M14 17h12M14 21h18M14 25h7" stroke="#8fd0b0" stroke-width="1.600"/><path d="M20 33h8l2 6H18Z" fill="#9a9585"/>';
const sar = s => `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M0 0H48V48H0Z" fill="#d9ccb0"/>${s}</svg>`;
function ciz(v) {
  const t = TEN[v.ten], kas = v.sac === 'yok' || v.sac === 'peruk' || v.renk === AK ? '#5a4a40' : v.renk;
  return sar((v.arka ? UZUN(v.renk) : '') + `<path d="M4 48Q4 36 18 34H30Q44 36 44 48Z" fill="${v.giysi}"/><path d="M20 27H28V35Q24 38 20 35Z" fill="${t}"/><path d="M20 30Q24 33.500 28 30V32Q24 35 20 32Z" fill="#0002"/><ellipse cx="15" cy="21.500" rx="1.600" ry="2.600" fill="${t}"/><ellipse cx="33" cy="21.500" rx="1.600" ry="2.600" fill="${t}"/><path d="M15.300 18Q15 9 24 9Q33 9 32.700 18Q33 26 28.500 30Q24 33 19.500 30Q15 26 15.300 18Z" fill="${t}"/>`
    + (v.ek || '').split(' ').filter(e => e && e !== 'gozluk' && e !== 'mikrofon').map(e => EK[e]).join('') + `<path d="M18.300 17.800Q20.300 16.600 22.200 17.700M25.800 17.700Q27.700 16.600 29.700 17.800" stroke="${kas}" stroke-width="1.100" fill="none"/><circle cx="20.500" cy="20.500" r="1.150" fill="#241c1a"/><circle cx="27.500" cy="20.500" r="1.150" fill="#241c1a"/><path d="M24 20.500L23 24H24.600" stroke="#0005" stroke-width=".900" fill="none"/>`
    + (v.sakal ? SAKAL[v.sakal](v.renk) : '') + '<path d="M21.500 27.300Q24 28.500 26.500 27.300" stroke="#7a3a30" stroke-width="1.100" fill="none"/>' + SAC[v.sac](v.renk) + (v.bas ? BAS[v.bas](v.br) : '') + (/gozluk/.test(v.ek) ? EK.gozluk : '') + (/mikrofon/.test(v.ek) ? EK.mikrofon : ''));
}
// Aynı ad başka bölümde başka kişi olabilir; önce bölüme özel portreye bakılır
export function yuz(ad, no) { if (ad === 'Ekran') return sar(EKRAN); const v = Object.hasOwn(YUZ, no + ':' + ad) ? YUZ[no + ':' + ad] : Object.hasOwn(YUZ, ad) ? YUZ[ad] : null; return v && ciz(v); }
