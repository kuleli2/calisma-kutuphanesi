import Link from "next/link";
import { BottomNav, PhoneMenu, TopNav } from "@/components/shell-nav";
import { requireSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Every page in this group requires a signed-in user with two-factor enabled. */
export default async function MasaLayout({ children }: { children: React.ReactNode }) {
  await requireSession();
  return (
    <div className="shell">
      <header className="shell-header">
        <Link href="/" className="brand" style={{ textDecoration: "none" }}>
          <strong>Yuvarlak Masa</strong>
          <span>ÖRNEK VERİ</span>
        </Link>
        <TopNav />
        <PhoneMenu />
      </header>
      <main className="shell-main">{children}</main>
      <BottomNav />
    </div>
  );
}
