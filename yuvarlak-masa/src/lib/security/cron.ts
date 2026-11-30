import { timingSafeEqual } from "node:crypto";

/** True only if the request carries "Authorization: Bearer <secret>" (constant-time compare). */
export function isAuthorizedCron(header: string | null, secret: string | undefined): boolean {
  if (!secret || !header) return false;
  const given = Buffer.from(header);
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}
