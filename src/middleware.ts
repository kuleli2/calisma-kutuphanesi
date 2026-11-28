import { NextResponse, type NextRequest } from "next/server";
import { createRateLimiter } from "@/lib/security/rate-limit";

const limiter = createRateLimiter({ limit: 120, windowMs: 60_000 });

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
  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
