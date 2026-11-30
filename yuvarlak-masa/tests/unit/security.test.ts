import { describe, expect, it } from "vitest";
import { buildCsp, createRateLimiter, isAuthorizedCron, securityHeaders } from "@/lib/security";

describe("rate limiter", () => {
  it("blocks after the limit and resets after the window", () => {
    const check = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(check("ip", 0).allowed).toBe(true);
    expect(check("ip", 10).allowed).toBe(true);
    const blocked = check("ip", 20);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);
    expect(check("other", 20).allowed).toBe(true);
    expect(check("ip", 1001).allowed).toBe(true);
  });
});

describe("security headers", () => {
  it("includes HSTS and frame protection", () => {
    const headers = Object.fromEntries(securityHeaders().map((h) => [h.key, h.value]));
    expect(headers["Strict-Transport-Security"]).toContain("max-age=");
    expect(headers["X-Frame-Options"]).toBe("DENY");
  });

  it("builds a nonce CSP without unsafe-inline scripts or eval in production", () => {
    const csp = buildCsp("abc", false);
    const scriptSrc = csp.split("; ").find((d) => d.startsWith("script-src")) ?? "";
    expect(scriptSrc).toBe("script-src 'self' 'nonce-abc' 'strict-dynamic'");
    expect(csp).toContain("frame-ancestors 'none'");
  });
});

describe("cron authorization", () => {
  const secret = "c".repeat(40);
  it("accepts only the exact bearer secret", () => {
    expect(isAuthorizedCron(`Bearer ${secret}`, secret)).toBe(true);
    expect(isAuthorizedCron(`Bearer ${secret}x`, secret)).toBe(false);
    expect(isAuthorizedCron(secret, secret)).toBe(false);
    expect(isAuthorizedCron(null, secret)).toBe(false);
  });
  it("is closed when no secret is configured", () => {
    expect(isAuthorizedCron("Bearer ", undefined)).toBe(false);
  });
});
