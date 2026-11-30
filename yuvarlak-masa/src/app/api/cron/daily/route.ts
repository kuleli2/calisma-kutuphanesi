import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { isAuthorizedCron } from "@/lib/security/cron";
import { runDailyJobs } from "@/worker/jobs";

export const dynamic = "force-dynamic";

/** Called by Vercel Cron (vercel.json). Disabled unless CRON_SECRET is set. */
export async function GET(request: Request): Promise<Response> {
  if (!isAuthorizedCron(request.headers.get("authorization"), getEnv().CRON_SECRET)) {
    return new Response("Yetkisiz.", { status: 401 });
  }
  try {
    const jobs = await runDailyJobs();
    return Response.json({ ok: true, jobs });
  } catch (error) {
    logger.error("daily jobs failed", { error });
    return Response.json({ ok: false }, { status: 500 });
  }
}
