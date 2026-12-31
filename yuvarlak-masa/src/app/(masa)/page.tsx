import Link from "next/link";
import { DesktopTable, PhoneTable } from "@/components/round-table";
import { requireSession } from "@/lib/auth";
import { getDb } from "@/lib/db";
import { countPendingApprovals } from "@/modules/approvals";

export const dynamic = "force-dynamic";

const weekday = () =>
  new Intl.DateTimeFormat("tr-TR", { weekday: "long", timeZone: "Europe/Istanbul" }).format(
    new Date(),
  );

export default async function HomePage() {
  await requireSession();
  // Real count from the approvals table. No motion yet: knights start working in Sprint 3.
  const pending = await countPendingApprovals(getDb());

  return (
    <>
      <div className="home-desktop">
        <DesktopTable pending={pending} />
        <section aria-label="Masadaki önerge" className="motion">
          <span className="eyebrow">MASADA ŞU AN</span>
          <h1 className="page-title">Masada şu an önerge yok.</h1>
          <p style={{ margin: 0, fontSize: 16, lineHeight: 1.55, color: "var(--color-text-body)" }}>
            Şövalyeler çalışmaya başlayınca getirdikleri önergeler burada görünecek; son söz yine
            sende.
          </p>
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
            Masa boş.
          </h1>
          <p className="muted">Şövalyeler yerinde; henüz önerge yok.</p>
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
            MASADA ŞU AN
          </span>
          <span className="serif" style={{ fontSize: 24, lineHeight: 1.15 }}>
            Önerge yok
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
              Onaylar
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
