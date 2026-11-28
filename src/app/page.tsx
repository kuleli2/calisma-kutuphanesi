import { checkDatabase } from "@/lib/db";

// Always render on request: the database status must be a live check, never cached.
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const dbOk = await checkDatabase();

  return (
    <main
      style={{
        minHeight: "100dvh",
        display: "grid",
        placeItems: "center",
        padding: "24px 16px",
        textAlign: "center",
      }}
    >
      <div>
        <h1
          style={{
            fontFamily: "var(--font-serif)",
            fontWeight: 400,
            fontSize: "clamp(2rem, 8vw, 3.5rem)",
            margin: 0,
          }}
        >
          Yuvarlak Masa çalışıyor
        </h1>
        <p data-testid="db-status" style={{ color: "var(--color-text-secondary)", marginTop: 16 }}>
          Veritabanı: {dbOk ? "bağlı" : "bağlantı yok"}
        </p>
      </div>
    </main>
  );
}
