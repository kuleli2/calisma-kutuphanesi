import { mkdtemp, readdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { assertSafeKey, createLocalStorage, getFileStorage, type FileStorage } from "@/lib/storage";

let dir: string;
let storage: FileStorage;

beforeAll(async () => {
  dir = await mkdtemp(path.join(tmpdir(), "ym-storage-"));
  storage = createLocalStorage(dir);
});
afterAll(async () => rm(dir, { recursive: true, force: true }));

describe("local file storage", () => {
  it("stores and reads a file with its content type", async () => {
    await storage.put("projects/demo/a.txt", new TextEncoder().encode("DEMO"), "text/plain");
    const file = await storage.get("projects/demo/a.txt");
    expect(new TextDecoder().decode(file!.data)).toBe("DEMO");
    expect(file!.contentType).toBe("text/plain");
  });

  it("never overwrites an existing file", async () => {
    await expect(
      storage.put("projects/demo/a.txt", new Uint8Array([1]), "text/plain"),
    ).rejects.toThrow("already exists");
  });

  it("moves deleted files to the trash instead of erasing them", async () => {
    await storage.trash("projects/demo/a.txt");
    expect(await storage.exists("projects/demo/a.txt")).toBe(false);
    expect(await readdir(path.join(dir, ".trash"))).toHaveLength(1);
  });

  it("rejects path traversal and unsafe keys", () => {
    for (const key of ["../x", "a/../../x", "/etc/passwd", "C:/x", ".env", "a//b", "A.txt", ""]) {
      expect(() => assertSafeKey(key), key).toThrow();
    }
  });
});

describe("getFileStorage", () => {
  it("refuses the local disk on Vercel (files would be lost)", () => {
    expect(() => getFileStorage({ VERCEL: "1" })).toThrow(/bulut/);
  });
  it("uses the local folder elsewhere", () => {
    expect(getFileStorage({}, dir)).toBeTruthy();
  });
});
