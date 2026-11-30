/**
 * Knights of the table. Roles and icons come from docs/TASARIM.md.
 * Statuses and table content below are DEMO data (no agents run yet in Sprint 2).
 */
export interface KnightIcon {
  path: string;
  circle?: { cx: number; cy: number; r: number };
}

export interface Knight {
  slug: string;
  name: string;
  role: string;
  icon: KnightIcon;
}

export const KNIGHTS: Knight[] = [
  {
    slug: "merlin",
    name: "Merlin",
    role: "Ajans yöneticisi",
    icon: { path: "M9 1l2 6 6 2-6 2-2 6-2-6-6-2 6-2z" },
  },
  {
    slug: "kay",
    name: "Kay",
    role: "İş koordinatörü",
    icon: { path: "M8 9h9M14 9v3M17 9v2", circle: { cx: 5, cy: 9, r: 3 } },
  },
  {
    slug: "percival",
    name: "Percival",
    role: "Araştırmacı",
    icon: { path: "M4 3h10c0 5-2 7-5 7s-5-2-5-7zM9 10v5M5 16h8" },
  },
  {
    slug: "lancelot",
    name: "Lancelot",
    role: "Editör",
    icon: { path: "M14 2l2 2-9 9-2-2zM4 11l3 3M2 16l3-3" },
  },
  {
    slug: "tristan",
    name: "Tristan",
    role: "Müzik prodüktörü",
    icon: { path: "M3 16V3c6 1 10 5 12 13zM7 6v9M11 9v6" },
  },
  {
    slug: "gawain",
    name: "Gawain",
    role: "Yayın yönetmeni",
    icon: {
      path: "M9 1v2.5M9 14.5V17M1 9h2.5M14.5 9H17M3.3 3.3l1.8 1.8M12.9 12.9l1.8 1.8M3.3 14.7l1.8-1.8M12.9 5.1l1.8-1.8",
      circle: { cx: 9, cy: 9, r: 3.5 },
    },
  },
  {
    slug: "galahad",
    name: "Galahad",
    role: "Kalite bekçisi",
    icon: { path: "M9 1l7 3v5c0 4-3 7-7 8-4-1-7-4-7-8V4z" },
  },
  {
    slug: "bedivere",
    name: "Bedivere",
    role: "Teknoloji mimarı",
    icon: { path: "M4 17V6h10v11zM4 6V2h2v2h2V2h2v2h2V2h2v4M8 17v-4h2v4" },
  },
];

export const MORDRED: Knight = {
  slug: "mordred",
  name: "Mordred",
  role: "Şeytanın avukatı",
  icon: { path: "M2 14l1.5-9 4 4L9 3l1.5 6 4-4 1.5 9zM9 9l-1 3 2 2" },
};

export function findKnight(slug: string): Knight | undefined {
  return [...KNIGHTS, MORDRED].find((k) => k.slug === slug);
}

export interface SeatStatus {
  text: string;
  /** In the current debate: accent border + accent status text. */
  debating: boolean;
}

/** DEMO table state (matches the approved reference screen). */
export const DEMO_TABLE = {
  isDemo: true as const,
  seats: {
    merlin: { text: "tartışmayı yönetiyor", debating: true },
    kay: { text: "takvimi tutuyor", debating: false },
    percival: { text: "masada · görüş verdi", debating: true },
    lancelot: { text: "önergeyi getirdi", debating: true },
    tristan: { text: "boşta", debating: false },
    gawain: { text: "masada · görüş verdi", debating: true },
    galahad: { text: "masada · şartı var", debating: true },
    bedivere: { text: "sırada: Cuma", debating: false },
  } satisfies Record<string, SeatStatus>,
  motion: {
    title: "3. bölümün açılışı iki paragraf kısalsın mı?",
    summary:
      "Lancelot getirdi. Dört şövalye görüş verdi, bir tur karşılıklı tartıştılar. Merlin uzlaşıyı ve açık kalan noktayı özetledi; son söz senin.",
  },
  recent: [
    {
      knight: "Merlin",
      text: "Kurulun tam kitap değerlendirmesi ~1,40 USD tutar; Cuma'ya bırakmayı öneriyor.",
    },
    { knight: "Percival", text: "Haftalık rapora 5 video ekledi; 2'sinin transkriptini okudu." },
    { knight: "Galahad", text: "Yeni bir fırsatı B'ye koydu: “Rakipler incelenmeden A vermem.”" },
  ],
};

export interface KnightProfile {
  /** Symbol name shown under the title (from docs/PLAN.md). */
  symbol: string;
  motto?: string;
  view: string;
  modelTier: "Güçlü" | "Ekonomik" | "Ekonomik + web arama";
  rival?: string;
}

/** Character sheet from docs/PLAN.md §4 (configuration, not demo data). */
export const KNIGHT_PROFILES: Record<string, KnightProfile> = {
  merlin: {
    symbol: "yıldız",
    motto: "Neden şimdi?",
    view: "Tartışmayı yönetir, özetler.",
    modelTier: "Güçlü",
  },
  kay: {
    symbol: "anahtar",
    motto: "Vaktimiz var mı?",
    view: "Huysuz, şüpheci; takvimi ve yükü tutar.",
    modelTier: "Ekonomik",
  },
  percival: {
    symbol: "kâse",
    motto: "Kim daha önce denedi?",
    view: "Kaynak getirir.",
    modelTier: "Ekonomik + web arama",
  },
  galahad: {
    symbol: "kalkan",
    motto: "Gerçekten değerli mi?",
    view: "Zayıfı eler, tutarlılığı korur.",
    modelTier: "Güçlü",
  },
  gawain: {
    symbol: "güneş",
    motto: "Kim okur, kim alır?",
    view: "Yayın ve kitle.",
    modelTier: "Güçlü",
  },
  lancelot: {
    symbol: "kılıç",
    motto: "Daha iyi yazılabilir.",
    view: "Zanaat: cümle, tempo, sahne kuruluşu. Mükemmeliyetçi; iyiyle yetinmez.",
    modelTier: "Güçlü",
    rival: "Galahad — güzel yazmak mı, kusursuz olmak mı?",
  },
  tristan: {
    symbol: "arp",
    motto: "Kulağa nasıl geliyor?",
    view: "Müzik ve ses.",
    modelTier: "Güçlü",
  },
  bedivere: {
    symbol: "kule",
    motto: "Nasıl, kaça inşa ederiz?",
    view: "Teknoloji ve maliyet.",
    modelTier: "Güçlü",
  },
  mordred: {
    symbol: "kırık taç",
    view: "Her önergeye itiraz eder, bir kez söz kapar. Oy veremez, işlem yapamaz; somut olmak zorunda. “Mordred, otur” ile susar.",
    modelTier: "Ekonomik",
  },
};

/** Same for every knight (PLAN.md §4 "Yetki"). */
export const KNIGHT_PERMISSIONS =
  "Okur, yazar, önerir. Metni değiştiremez, dışarı gönderemez, para harcayamaz; yalnızca görevi için gereken veriye erişir.";

/** DEMO track record, only for Lancelot (matches the approved reference card). */
export const DEMO_RECORDS: Record<
  string,
  {
    accepted: boolean[];
    note: string;
    contributions: { title: string; state: "masada" | "kabul" | "ret" }[];
  }
> = {
  lancelot: {
    accepted: [true, true, true, false, true, true, true, false, true, true, false, true],
    note: "Masada Arthur'a ikinci en yakın koltukta oturuyor.",
    contributions: [
      { title: "3. bölümün açılışı kısalsın", state: "masada" },
      { title: "2. bölümde diyalog sadeleşsin", state: "kabul" },
      { title: "Kitabın adı değişsin", state: "ret" },
    ],
  },
};
