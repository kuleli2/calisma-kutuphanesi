import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createQueue, type Queue } from "@/lib/queue";
import { dropDatabase, ensureDatabase } from "../../scripts/pg-local";

let queue: Queue;
let url: string;

beforeAll(async () => {
  const base = new URL(process.env.DATABASE_URL_TEST ?? "");
  base.pathname = `/test_queue_${randomUUID().replaceAll("-", "").slice(0, 8)}`;
  url = base.toString();
  await ensureDatabase(url);
  queue = createQueue(url, { pollingIntervalSeconds: 0.5 });
  await queue.start();
});

afterAll(async () => {
  await queue.stop();
  await dropDatabase(url);
});

describe("queue (pg-boss)", () => {
  it("delivers a sent job to its worker", async () => {
    const received = new Promise<Record<string, unknown>>((resolve) => {
      void queue.work("test-job", async (data) => resolve(data));
    });
    await queue.send("test-job", { hello: "DEMO" });
    await expect(received).resolves.toEqual({ hello: "DEMO" });
  });
});
