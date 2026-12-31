import Link from "next/link";
import { notFound } from "next/navigation";
import { KnightIcon } from "@/components/knight-icon";
import { requireSession } from "@/lib/auth";
import { DEMO_RECORDS, findKnight, KNIGHT_PERMISSIONS, KNIGHT_PROFILES } from "@/modules/core";

export default async function KnightCardPage({ params }: { params: Promise<{ slug: string }> }) {
  await requireSession();
  const { slug } = await params;
  const knight = findKnight(slug);
  const profile = KNIGHT_PROFILES[slug];
  if (!knight || !profile) notFound();
  const record = DEMO_RECORDS[slug];
  const isMordred = slug === "mordred";
  const accepted = record?.accepted.filter(Boolean).length ?? 0;

  return (
    <article className="knight-card">
      <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
        <Link href="/" style={{ fontSize: 14, padding: "8px 0", textDecoration: "none" }}>
          ← Masa
        </Link>
        <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
          Şövalye kartı · ÖRNEK
        </span>
      </header>

      <section
        style={{
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 8,
          textAlign: "center",
        }}
      >
        <span className="knight-avatar" data-mordred={isMordred}>
          <KnightIcon
            icon={knight.icon}
            size={30}
            color={isMordred ? "var(--color-mordred-line)" : "currentColor"}
          />
        </span>
        <h1 className="serif" style={{ margin: "4px 0 0", fontSize: 36, lineHeight: 1 }}>
          Sir {knight.name}
        </h1>
        <span
          style={{ fontSize: 13, letterSpacing: "0.14em", color: "var(--color-text-secondary)" }}
        >
          {knight.role.toLocaleUpperCase("tr")} · {profile.symbol.toLocaleUpperCase("tr")}
        </span>
        {profile.motto && (
          <p
            className="serif"
            style={{
              margin: "6px 0 0",
              fontStyle: "italic",
              fontSize: 22,
              color: isMordred ? "var(--color-mordred-text)" : "var(--color-text-body-2)",
            }}
          >
            “{profile.motto}”
          </p>
        )}
      </section>

      <dl className="knight-facts">
        <dt>Bakışı</dt>
        <dd>{profile.view}</dd>
        {profile.rival && (
          <>
            <dt>Rakibi</dt>
            <dd>{profile.rival}</dd>
          </>
        )}
        <dt>Model</dt>
        <dd>{profile.modelTier} · model seçimi Sprint 3&apos;te</dd>
        <dt>Erişimi</dt>
        <dd>{KNIGHT_PERMISSIONS}</dd>
      </dl>

      <section
        aria-label="İsabet"
        className="card"
        style={{ display: "flex", flexDirection: "column", gap: 8, padding: 14 }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
            gap: 8,
          }}
        >
          <span className="eyebrow" style={{ fontSize: 11 }}>
            İSABET
          </span>
          <span style={{ fontSize: 13 }}>
            {record
              ? `${record.accepted.length} önerinin ${accepted}'unu kabul ettin`
              : "Henüz öneri yok"}
          </span>
        </div>
        {record && (
          <>
            <div aria-hidden="true" className="hit-bar">
              {record.accepted.map((ok, i) => (
                <i key={i} data-on={ok} />
              ))}
            </div>
            <span style={{ fontSize: 12, color: "var(--color-text-secondary)" }}>
              {record.note}
            </span>
          </>
        )}
      </section>

      <section aria-label="Son katkıları" style={{ display: "flex", flexDirection: "column" }}>
        <span className="eyebrow" style={{ fontSize: 11, paddingBottom: 6 }}>
          SON KATKILARI
        </span>
        {record ? (
          record.contributions.map((c) => (
            <div key={c.title} className="contribution">
              <span>{c.title}</span>
              <span
                style={{
                  color:
                    c.state === "masada" ? "var(--color-accent)" : "var(--color-text-secondary)",
                }}
              >
                {c.state}
              </span>
            </div>
          ))
        ) : (
          <p className="muted contribution">Şövalyeler Sprint 3&apos;te masaya oturacak.</p>
        )}
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 8 }}>
        <button className="btn" type="button" disabled title="Sprint 3'te">
          Masaya çağır
        </button>
        <button className="btn" type="button" disabled title="Sprint 3'te">
          Bu hafta dinlensin
        </button>
      </div>
    </article>
  );
}
