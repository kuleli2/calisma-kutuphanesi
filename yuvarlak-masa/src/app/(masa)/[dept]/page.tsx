import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { requireSession } from "@/lib/auth";
import { getDb, schema } from "@/lib/db";

const ROUTES: Record<string, string> = { y: "Y", z: "Z", a: "A" };

const PLANNED: Record<string, string> = {
  Y: "Kitap Stüdyosu (Sprint 4) ve Müzik Stüdyosu (Sprint 5).",
  Z: "Masanın kararları, Cuma Meclisi ve Kâse arayışı (Sprint 3 ve sonrası).",
  A: "Araştırma ve Fırsat Radarı: Percival ve Gawain (Sprint 6).",
};

export default async function DepartmentPage({ params }: { params: Promise<{ dept: string }> }) {
  await requireSession();
  const { dept } = await params;
  const code = ROUTES[dept];
  if (!code) notFound();
  const [department] = await getDb()
    .select()
    .from(schema.departments)
    .where(eq(schema.departments.code, code));
  if (!department) notFound();

  return (
    <div className="page">
      <span className="eyebrow">DEPARTMAN · {code}</span>
      <h1 className="page-title">
        {code} · {department.name}
      </h1>
      {department.description && <p className="muted">{department.description}</p>}
      <div className="card" style={{ maxWidth: 520 }}>
        <span className="demo-badge">YAKINDA</span>
        <p style={{ margin: "12px 0 0", lineHeight: 1.5 }}>{PLANNED[code]}</p>
      </div>
    </div>
  );
}
