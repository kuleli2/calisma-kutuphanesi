import { loadLocalEnv } from "../../scripts/load-env";
import { getEnv } from "@/lib/env";
import { logger } from "@/lib/logger";
import { createQueue } from "@/lib/queue";
import { registerJobs } from "./jobs";

async function main(): Promise<void> {
  loadLocalEnv();
  const queue = createQueue(getEnv().DATABASE_URL);
  await queue.start();
  await registerJobs(queue);
  logger.info("worker started");

  const shutdown = async (): Promise<void> => {
    logger.info("worker stopping");
    await queue.stop();
    process.exit(0);
  };
  process.on("SIGINT", () => void shutdown());
  process.on("SIGTERM", () => void shutdown());
}

main().catch((error: unknown) => {
  logger.error("worker failed to start", { error });
  process.exit(1);
});
