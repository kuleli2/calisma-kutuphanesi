import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getDb } from "@/lib/db";
import { getEnv } from "@/lib/env";
import { createAuth, type Auth } from "./config";

export { createAuth, APP_NAME, type Auth } from "./config";

let instance: Auth | undefined;

export function getAuth(): Auth {
  const env = getEnv();
  instance ??= createAuth({ db: getDb(), secret: env.BETTER_AUTH_SECRET, baseURL: env.APP_URL });
  return instance;
}

export type SessionData = NonNullable<Awaited<ReturnType<Auth["api"]["getSession"]>>>;

/** Returns the verified session or redirects. Enforces TOTP setup before any page opens. */
export async function requireSession(
  options: { allowWithout2fa?: boolean } = {},
): Promise<SessionData> {
  const session = await getAuth().api.getSession({ headers: await headers() });
  if (!session) redirect("/giris");
  if (!session.user.twoFactorEnabled && !options.allowWithout2fa) redirect("/kurulum/iki-asama");
  return session;
}
