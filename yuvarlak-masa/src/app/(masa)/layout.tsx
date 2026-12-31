import Link from "next/link";
import { BottomNav, PhoneMenu, TopNav } from "@/components/shell-nav";
import { requireSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

/**
 * Every page in this group requires a signed-in user with two-factor enabled.
 * This check alone is not enough: Next.js renders the page alongside the layout and streams its
 * output even when the layout redirects. Each page must call requireSession() before reading data.
 */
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
