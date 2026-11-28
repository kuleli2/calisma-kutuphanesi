import { logger } from "@/lib/logger";
import type { Queue } from "@/lib/queue";

export const HEALTH_JOB = "system-health";
/** Every 5 minutes. */
export const HEALTH_CRON = "*/5 * * * *";

/** Health job: only writes a log line (no side effects). */
export async function healthJob(): Promise<void> {
  logger.info("worker health ok", { job: HEALTH_JOB });
}

export async function registerJobs(queue: Queue): Promise<void> {
  await queue.work(HEALTH_JOB, healthJob);
  await queue.schedule(HEALTH_JOB, HEALTH_CRON);
}
