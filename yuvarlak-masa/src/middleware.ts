import { getSessionCookie } from "better-auth/cookies";
import { NextResponse, type NextRequest } from "next/server";
import { buildCsp } from "@/lib/security/headers";
import { createRateLimiter } from "@/lib/security/rate-limit";

const limiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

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
