import { mkdir, readFile, rename, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { ValidationError } from "@/lib/errors";

/**
 * File storage interface. Local folder driver now; a Cloudflare R2 driver implements the
 * same interface at deploy time, so callers never change.
 */
export interface FileStorage {
  put(key: string, data: Uint8Array, contentType: string): Promise<void>;
  get(key: string): Promise<{ data: Uint8Array; contentType: string } | null>;
  exists(key: string): Promise<boolean>;
  /** Soft delete: moves the file under `.trash/` instead of erasing it. */
  trash(key: string): Promise<void>;
}

const KEY = /^[a-z0-9][a-z0-9/_.-]{0,250}$/;

/** Keys are lowercase relative paths; no "..", no absolute paths, no hidden segments. */
export function assertSafeKey(key: string): void {
  const segments = key.split("/");
  if (!KEY.test(key) || segments.some((s) => s === "" || s === ".." || s.startsWith("."))) {
    throw new ValidationError(`invalid storage key: ${JSON.stringify(key)}`);
  }
}

export function createLocalStorage(rootDir: string): FileStorage {
  const root = path.resolve(rootDir);
  const resolve = (key: string, base = root): string => {
    assertSafeKey(key);
    const full = path.resolve(base, key);
    if (!full.startsWith(base + path.sep)) throw new ValidationError("storage key escapes root");
    return full;
  };
  const metaOf = (full: string) => `${full}.meta.json`;

  return {
    async put(key, data, contentType) {
      const full = resolve(key);
      await mkdir(path.dirname(full), { recursive: true });
      // Never overwrite silently: originals are kept (new version = new key).
      if (await exists(full)) throw new ValidationError(`file already exists: ${key}`);
      await writeFile(full, data, { flag: "wx" });
      await writeFile(metaOf(full), JSON.stringify({ contentType }), { flag: "wx" });
    },
    async get(key) {
      const full = resolve(key);
      if (!(await exists(full))) return null;
      const meta = JSON.parse(await readFile(metaOf(full), "utf8")) as { contentType: string };
      return { data: new Uint8Array(await readFile(full)), contentType: meta.contentType };
    },
    async exists(key) {
      return exists(resolve(key));
    },
    async trash(key) {
      const full = resolve(key);
      if (!(await exists(full))) return;
      const target = resolve(`${Date.now()}/${key}`, path.join(root, ".trash"));
      await mkdir(path.dirname(target), { recursive: true });
      await rename(full, target);
      await rename(metaOf(full), metaOf(target));
    },
  };
}

async function exists(full: string): Promise<boolean> {
  try {
    await stat(full);
    return true;
  } catch {
    return false;
  }
}

/**
 * App-wide storage. Hosted on Vercel the local disk is temporary, so the local driver is
 * refused there instead of silently losing files; a cloud driver comes with the first
 * feature that stores files.
 */
export function getFileStorage(
  source: Record<string, string | undefined> = process.env,
  rootDir: string = source.FILE_STORAGE_DIR || ".data/files",
): FileStorage {
  if (source.VERCEL) {
    throw new ValidationError(
      "Dosya depolama bulut sunucusunda henüz açık değil (bulut deposu eklenmedi).",
    );
  }
  return createLocalStorage(rootDir);
}
