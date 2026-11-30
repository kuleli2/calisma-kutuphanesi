import { lt } from "drizzle-orm";
import { getDb, schema, type Database } from "@/lib/db";
import { logger } from "@/lib/logger";
import type { Queue } from "@/lib/queue";

export const HEALTH_JOB = "system-health";
/** Every 5 minutes (local worker only; hosted cron runs once a day). */
export const HEALTH_CRON = "*/5 * * * *";

export const RATE_LIMIT_CLEANUP_JOB = "rate-limit-cleanup";
/** Daily at 04:00. */
export const RATE_LIMIT_CLEANUP_CRON = "0 4 * * *";
/** Counters untouched for a day are stale (the longest window is one minute). */
const RATE_LIMIT_MAX_AGE_MS = 24 * 60 * 60 * 1000;

/** Health job: only writes a log line (no side effects). */
export async function healthJob(): Promise<void> {
  logger.info("worker health ok", { job: HEALTH_JOB });
}

/** Removes stale rate-limit counters so the table stays small. Returns rows removed. */
export async function rateLimitCleanupJob(
  db: Database = getDb(),
  now: number = Date.now(),
): Promise<number> {
  const removed = await db
    .delete(schema.rateLimits)
    .where(lt(schema.rateLimits.lastRequest, now - RATE_LIMIT_MAX_AGE_MS))
    .returning({ id: schema.rateLimits.id });
  logger.info("rate limit cleanup", { job: RATE_LIMIT_CLEANUP_JOB, removed: removed.length });
  return removed.length;
}

/**
 * Jobs the hosted scheduler (Vercel Cron, see vercel.json) runs once a day.
 * Locally the pg-boss worker runs the same functions on its own schedule.
 */
export async function runDailyJobs(db: Database = getDb()): Promise<string[]> {
  await healthJob();
  await rateLimitCleanupJob(db);
  return [HEALTH_JOB, RATE_LIMIT_CLEANUP_JOB];
}

export async function registerJobs(queue: Queue): Promise<void> {
  await queue.work(HEALTH_JOB, healthJob);
  await queue.schedule(HEALTH_JOB, HEALTH_CRON);
  await queue.work(RATE_LIMIT_CLEANUP_JOB, async () => {
    await rateLimitCleanupJob();
  });
  await queue.schedule(RATE_LIMIT_CLEANUP_JOB, RATE_LIMIT_CLEANUP_CRON);
}
