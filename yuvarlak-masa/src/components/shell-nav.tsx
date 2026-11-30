"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { authClient } from "@/lib/auth/client";

const TOP = [
  { href: "/y", label: "Y · Yaratım" },
  { href: "/z", label: "Z · Zekâ" },
  { href: "/a", label: "A · Araştırma" },
];
const QUIET = [
  { href: "/projeler", label: "Projeler" },
  { href: "/onaylar", label: "Onaylar" },
  { href: "/arsiv", label: "Arşiv" },
];

function current(pathname: string, href: string): "page" | undefined {
  return pathname === href || pathname.startsWith(`${href}/`) ? "page" : undefined;
}

async function signOut() {
  await authClient.signOut();
  window.location.href = "/giris";
}

export function TopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Departmanlar" className="top-nav">
      {TOP.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="pill"
          aria-current={current(pathname, item.href)}
        >
          {item.label}
        </Link>
      ))}
      {QUIET.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="pill pill-quiet"
          aria-current={current(pathname, item.href)}
        >
          {item.label}
        </Link>
      ))}
      <button type="button" className="pill pill-quiet" onClick={signOut}>
        Çıkış
      </button>
    </nav>
  );
}

export function BottomNav() {
  const pathname = usePathname();
  const dept = (href: string, letter: string, label: string) => (
    <Link href={href} aria-current={current(pathname, href)}>
      <span className="letter">{letter}</span>
      <small>{label}</small>
    </Link>
  );
  return (
    <nav aria-label="Ana menü" className="bottom-nav">
      <Link href="/" aria-current={pathname === "/" ? "page" : undefined}>
        <svg
          width="22"
          height="22"
          viewBox="0 0 22 22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          aria-hidden="true"
        >
          <circle cx="11" cy="11" r="9" />
          <circle cx="11" cy="11" r="4" />
        </svg>
        <small>Masa</small>
      </Link>
      {dept("/y", "Y", "Yaratım")}
      <button
        type="button"
        className="fab"
        aria-label="Masaya konu getir (yakında)"
        title="Masaya konu getirme Sprint 3'te açılacak"
        disabled
      >
        +
      </button>
      {dept("/z", "Z", "Zekâ")}
      {dept("/a", "A", "Araştırma")}
    </nav>
  );
}

/** Phone-only secondary links (the bottom bar has no room for them). */
export function PhoneMenu() {
  return (
    <nav aria-label="Diğer" className="phone-menu">
      <Link href="/onaylar">Onaylar</Link>
      <Link href="/projeler">Projeler</Link>
      <Link href="/arsiv">Arşiv</Link>
      <button type="button" onClick={signOut}>
        Çıkış
      </button>
    </nav>
  );
}
