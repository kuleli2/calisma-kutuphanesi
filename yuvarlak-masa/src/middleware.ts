import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { buildCsp } from "@/lib/security/headers";
import { createRateLimiter } from "@/lib/security/rate-limit";

const limiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

/**
 * Maintenance switch. When true the whole app is closed: every request gets a
 * static 503 page and no data, session or API is served. The owner is not using
 * the app right now and asked for it to be passive. Flip to false to reopen.
 */
const SITE_CLOSED = true;

const CLOSED_PAGE = `<!doctype html><html lang="tr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Yuvarlak Masa kapalı</title>
<style>
html,body{margin:0;height:100%}
body{background:#14110c;color:#e8e0cf;font:16px/1.6 system-ui,sans-serif;display:flex;align-items:center;justify-content:center;padding:24px}
main{max-width:420px;text-align:center}
h1{font-size:22px;font-weight:600;margin:0 0 12px}
p{margin:0 0 10px;color:#b9b09b}
</style></head><body><main>
<h1>Yuvarlak Masa şu an kapalı</h1>
<p>Bu kişisel uygulama beklemede. Şimdilik kullanıma açık değil.</p>
</main></body></html>`;

/** Paths reachable without a session. Everything else needs one (verified again on the server). */
const PUBLIC = [
  "/giris",
  "/api/auth",
  "/api/cron",
  "/ilk-kurulum",
  "/manifest.webmanifest",
  "/sw.js",
  "/icons",
  "/cevrimdisi",
];

export function middleware(request: NextRequest): NextResponse {
  if (SITE_CLOSED) {
    return new NextResponse(CLOSED_PAGE, {
      status: 503,
      headers: {
        "Content-Type": "text/html; charset=utf-8",
        "Cache-Control": "no-store",
        "Retry-After": "86400",
      },
    });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  const result = limiter(ip);
  if (!result.allowed) {
    return new NextResponse("Çok fazla istek gönderildi. Lütfen biraz bekleyin.", {
      status: 429,
      headers: {
        "Retry-After": String(result.retryAfterSeconds),
        "Content-Type": "text/plain; charset=utf-8",
      },
    });
  }

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  // Fast check only (cookie present). Real session + 2FA checks run in requireSession().
  if (!isPublic && !getSessionCookie(request)) {
    const url = request.nextUrl.clone();
    url.pathname = "/giris";
    url.search = "";
    return NextResponse.redirect(url);
  }
  // Per-request CSP nonce: forwarded to Next.js (request header) and sent to the browser.
  const nonce = btoa(crypto.randomUUID());
  const csp = buildCsp(nonce, process.env.NODE_ENV !== "production");
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("x-nonce", nonce);
  requestHeaders.set("Content-Security-Policy", csp);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", csp);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
