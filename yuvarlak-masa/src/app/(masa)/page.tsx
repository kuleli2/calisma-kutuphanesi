import Link from "next/link";
import { DesktopTable, PhoneTable } from "@/components/round-table";
import { getDb } from "@/lib/db";
import { countPendingApprovals } from "@/modules/approvals";
import { DEMO_TABLE } from "@/modules/core";

export const dynamic = "force-dynamic";

const weekday = () =>
  new Intl.DateTimeFormat("tr-TR", { weekday: "long", timeZone: "Europe/Istanbul" }).format(
    new Date(),
  );

export default async function HomePage() {
  // Real count from the approvals table; the table/motion content is DEMO.
  const pending = await countPendingApprovals(getDb());
  const { motion, recent } = DEMO_TABLE;

  return (
    <>
      <div className="home-desktop">
        <DesktopTable pending={pending} />
        <section aria-label="Masadaki önerge" className="motion">
          <span className="eyebrow">MASADA ŞU AN · ÖNERGE · ÖRNEK VERİ</span>
          <h1 className="page-title">{motion.title}</h1>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: "var(--color-text-body)" }}>
            {motion.summary}
          </p>
          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <button className="btn" type="button" disabled title="Tartışma ekranı Sprint 3'te">
              Tartışmayı aç (yakında)
            </button>
            <button className="btn" type="button" disabled title="Sprint 3'te">
              Masadan kaldır
            </button>
          </div>
          <div className="recent">
            <span className="eyebrow">MASADA SON KONUŞULANLAR</span>
            <div className="recent-grid">
              {recent.map((r) => (
                <div key={r.knight + r.text} style={{ display: "contents" }}>
                  <span style={{ color: "var(--color-text-secondary)" }}>{r.knight}</span>
                  <span>{r.text}</span>
                </div>
              ))}
            </div>
          </div>
          <label className="composer">
            <input
              type="text"
              placeholder="Masaya bir konu getir… (yakında)"
              aria-label="Masaya konu getir"
              disabled
            />
            <button type="button" aria-label="Gönder" disabled>
              ↑
            </button>
          </label>
        </section>
      </div>

      <div className="home-phone">
        <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
          <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
            {weekday()} · ÖRNEK VERİ
          </span>
          <h1 className="serif" style={{ margin: 0, fontSize: 36, lineHeight: 1.05 }}>
            Masa toplandı.
          </h1>
          <p className="muted">Dört şövalye bir önergeyi tartıştı; son söz sende.</p>
        </div>
        <PhoneTable />
        <p
          style={{
            margin: "-8px 0 0",
            fontSize: 11,
            color: "var(--color-text-secondary)",
            textAlign: "center",
          }}
        >
          Yeşil halka: tartışmada · bir koltuğa dokun, şövalyeyi tanı
        </p>
        <Link
          href="/onaylar"
          className="card"
          style={{
            display: "flex",
            flexDirection: "column",
            gap: 10,
            textDecoration: "none",
            borderRadius: 16,
            padding: 16,
          }}
        >
          <span className="eyebrow" style={{ fontSize: 11 }}>
            MASADA ŞU AN · LANCELOT GETİRDİ
          </span>
          <span className="serif" style={{ fontSize: 24, lineHeight: 1.15 }}>
            3. bölümün açılışı kısalsın mı?
          </span>
          <span
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              gap: 8,
            }}
          >
            <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
              {pending > 0 ? `${pending} karar bekliyor` : "Bekleyen karar yok"}
            </span>
            <span
              className="btn btn-primary"
              style={{ minHeight: 40, fontSize: 14, fontWeight: 600 }}
            >
              Karar ver
            </span>
          </span>
        </Link>
        <div className="box-grid">
          <div className="box">
            <span className="eyebrow" style={{ fontSize: 11, letterSpacing: "0.12em" }}>
              KÂSE ARAYIŞI
            </span>
            <span style={{ fontSize: 14, fontWeight: 500 }}>İlk albümü yayınla</span>
            <span className="progress" aria-label="6 adımdan 2'si">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <i key={i} data-on={i <= 2} />
              ))}
            </span>
          </div>
          <div className="box">
            <span className="eyebrow" style={{ fontSize: 11, letterSpacing: "0.12em" }}>
              CUMA MECLİSİ
            </span>
            <span style={{ fontSize: 14, fontWeight: 500 }}>Geçen haftanın tutanağı</span>
            <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
              sonraki: Cuma 09:00
            </span>
          </div>
        </div>
      </div>
    </>
  );
}
