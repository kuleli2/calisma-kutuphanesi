import Link from "next/link";
import { KnightIcon } from "@/components/knight-icon";
import { DEMO_TABLE, KNIGHTS, MORDRED, type SeatStatus } from "@/modules/core";

/** Desktop seat positions (px, 640×640) and disk→seat line, from tasarim/masaustu-masa.html. */
const DESKTOP: Record<
  string,
  { left: number; top: number; line: [number, number, number, number] }
> = {
  merlin: { left: 245, top: 54, line: [320, 202, 320, 128] },
  kay: { left: 408, top: 121, line: [404, 236, 440, 200] },
  percival: { left: 475, top: 284, line: [438, 320, 474, 320] },
  lancelot: { left: 408, top: 447, line: [404, 404, 440, 440] },
  tristan: { left: 245, top: 514, line: [320, 438, 320, 512] },
  gawain: { left: 82, top: 447, line: [236, 404, 210, 440] },
  galahad: { left: 15, top: 284, line: [202, 320, 167, 320] },
  bedivere: { left: 82, top: 121, line: [236, 236, 200, 200] },
};

/** Phone arc seat positions (px in a 350×222 box), from tasarim/telefon-1-masa.html. */
const ARC: Record<string, { left: number; top: number }> = {
  bedivere: { left: 13, top: 153 },
  galahad: { left: 27, top: 92 },
  gawain: { left: 66, top: 44 },
  merlin: { left: 122, top: 16 },
  lancelot: { left: 184, top: 16 },
  percival: { left: 240, top: 44 },
  kay: { left: 279, top: 92 },
  tristan: { left: 293, top: 153 },
};

const seats: Record<string, SeatStatus> = DEMO_TABLE.seats;

function DecisionButton({ pending }: { pending: number }) {
  return (
    <Link href="/onaylar" className="btn btn-primary" style={{ marginTop: 8, fontWeight: 600 }}>
      {pending > 0 ? `${pending} karar bekliyor` : "Bekleyen karar yok"}
    </Link>
  );
}

export function DesktopTable({ pending }: { pending: number }) {
  return (
    <section aria-label="Yuvarlak masa" className="table-desktop">
      <svg
        width="640"
        height="640"
        viewBox="0 0 640 640"
        aria-hidden="true"
        style={{ position: "absolute", inset: 0 }}
      >
        <circle cx="320" cy="320" r="230" fill="none" stroke="var(--color-line-soft)" />
        <circle
          cx="320"
          cy="320"
          r="118"
          fill="var(--color-surface-2)"
          stroke="var(--color-line)"
        />
        {KNIGHTS.filter((k) => seats[k.slug]?.debating).map((k) => {
          const [x1, y1, x2, y2] = DESKTOP[k.slug]!.line;
          return (
            <line
              key={k.slug}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke="var(--color-accent)"
              strokeWidth="1.5"
              strokeDasharray="3 4"
            />
          );
        })}
      </svg>
      <div className="arthur">
        <span
          style={{ fontSize: 11, letterSpacing: "0.14em", color: "var(--color-text-secondary)" }}
        >
          ARTHUR&apos;UN YERİ
        </span>
        <span style={{ fontSize: 30, fontWeight: 600 }}>Sen</span>
        <DecisionButton pending={pending} />
      </div>
      {KNIGHTS.map((k) => {
        const pos = DESKTOP[k.slug]!;
        const status = seats[k.slug];
        return (
          <Link
            key={k.slug}
            href={`/sovalye/${k.slug}`}
            className="seat"
            data-debating={status?.debating ?? false}
            style={{ left: pos.left, top: pos.top }}
          >
            <span className="seat-name">
              <KnightIcon icon={k.icon} />
              {k.name}
            </span>
            <span className="seat-role">{k.role}</span>
            <span className="seat-status">{status?.text ?? "boşta"}</span>
          </Link>
        );
      })}
    </section>
  );
}

const pct = (value: number, total: number) => `${(value / total) * 100}%`;

export function PhoneTable() {
  return (
    <section aria-label="Yuvarlak masa" className="table-arc">
      <svg viewBox="0 0 350 222" aria-hidden="true">
        <path
          d="M35 175A140 140 0 0 1 315 175"
          fill="none"
          stroke="var(--color-line)"
          strokeWidth="1"
        />
        <path
          d="M95 175A80 80 0 0 1 255 175"
          fill="var(--color-surface-2)"
          stroke="var(--color-line)"
        />
      </svg>
      <div className="arc-center">
        <span className="serif" style={{ fontSize: 26, lineHeight: 1 }}>
          Sen
        </span>
        <span style={{ fontSize: 11, color: "var(--color-text-secondary)" }}>
          Arthur&apos;un yeri
        </span>
      </div>
      {KNIGHTS.map((k) => {
        const pos = ARC[k.slug]!;
        const leader = k.slug === "merlin";
        return (
          <Link
            key={k.slug}
            href={`/sovalye/${k.slug}`}
            aria-label={`${k.name}, ${k.role.toLocaleLowerCase("tr")} — kartını aç`}
            className="arc-seat"
            data-debating={!leader && (seats[k.slug]?.debating ?? false)}
            data-leader={leader}
            style={{ left: pct(pos.left, 350), top: pct(pos.top, 222) }}
          >
            <KnightIcon
              icon={k.icon}
              size={18}
              color={leader ? "var(--color-accent)" : "currentColor"}
            />
          </Link>
        );
      })}
      <Link
        href="/sovalye/mordred"
        aria-label="Mordred, şeytanın avukatı — masanın dışında"
        className="arc-seat"
        data-mordred="true"
        style={{ left: pct(306, 350), top: 0 }}
      >
        <KnightIcon icon={MORDRED.icon} color="var(--color-mordred-line)" />
      </Link>
    </section>
  );
}
