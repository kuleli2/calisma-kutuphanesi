import { ImageResponse } from "next/og";

const SIZES = new Set([180, 192, 512]);

/** App icon: the round table (outer ring + disk), drawn with the design tokens. */
export async function GET(_request: Request, { params }: { params: Promise<{ size: string }> }) {
  const size = Number((await params).size);
  if (!SIZES.has(size)) return new Response("Not found", { status: 404 });
  const ring = Math.round(size * 0.62);
  const disk = Math.round(size * 0.3);
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        background: "#111315",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          width: ring,
          height: ring,
          borderRadius: "50%",
          border: `${Math.max(2, Math.round(size / 48))}px solid #E9ECEA`,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div style={{ width: disk, height: disk, borderRadius: "50%", background: "#8FD3B4" }} />
      </div>
    </div>,
    { width: size, height: size },
  );
}
