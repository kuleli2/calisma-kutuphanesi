import { PgBoss } from "pg-boss";
import { logger } from "@/lib/logger";

/**
 * Thin queue interface. The rest of the app depends only on this,
 * so pg-boss can be swapped for BullMQ later without touching callers.
 */
export interface Queue {
  start(): Promise<void>;
  stop(): Promise<void>;
  send(name: string, data?: Record<string, unknown>): Promise<string | null>;
  work(name: string, handler: (data: Record<string, unknown>) => Promise<void>): Promise<void>;
  schedule(name: string, cron: string, data?: Record<string, unknown>): Promise<void>;
}

export function createQueue(
  connectionString: string,
  options: { pollingIntervalSeconds?: number } = {},
): Queue {
  const boss = new PgBoss({ connectionString });
  boss.on("error", (error) => logger.error("queue error", { error }));
  const created = new Set<string>();

  async function ensureQueue(name: string): Promise<void> {
    if (created.has(name)) return;
    await boss.createQueue(name);
    created.add(name);
  }

  return {
    async start() {
      await boss.start();
    },
    async stop() {
      await boss.stop({ graceful: true });
    },
    async send(name, data) {
      await ensureQueue(name);
      return boss.send(name, data ?? {});
    },
    async work(name, handler) {
      await ensureQueue(name);
      await boss.work<Record<string, unknown>>(
        name,
        { pollingIntervalSeconds: options.pollingIntervalSeconds ?? 2 },
        async (jobs) => {
          for (const job of jobs) await handler(job.data ?? {});
        },
      );
    },
    async schedule(name, cron, data) {
      await ensureQueue(name);
      await boss.schedule(name, cron, data ?? {});
    },
  };
}
