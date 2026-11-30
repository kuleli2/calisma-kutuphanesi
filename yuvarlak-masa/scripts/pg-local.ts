import { execFile, spawn } from "node:child_process";
import { existsSync, mkdirSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { promisify } from "node:util";
import pg from "pg";

const execFileAsync = promisify(execFile);

/**
 * PostgreSQL refuses to run as root (e.g. in Claude Code cloud containers).
 * When root on Linux, run its binaries as an unprivileged user (PG_RUN_AS, default "nobody").
 */
const runAsUser =
  process.platform === "linux" && process.getuid?.() === 0
    ? process.env.PG_RUN_AS || "nobody"
    : null;

function wrap(cmd: string, args: string[]): [string, string[]] {
  return runAsUser ? ["runuser", ["-u", runAsUser, "--", cmd, ...args]] : [cmd, args];
}

function run(cmd: string, args: string[], opts?: Parameters<typeof execFileAsync>[2]) {
  const [c, a] = wrap(cmd, args);
  return execFileAsync(c, a, opts);
}

/** Gives the unprivileged user ownership of the local data folder. */
async function chownForRunAs(p: string): Promise<void> {
  if (runAsUser) await execFileAsync("chown", ["-R", runAsUser, p]);
}

function runDetached(cmd: string, args: string[]): Promise<void> {
  return new Promise((resolve, reject) => {
    const [c, a] = wrap(cmd, args);
    const child = spawn(c, a, { stdio: "ignore", windowsHide: true });
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`${path.basename(cmd)} çıkış kodu ${code}`)),
    );
  });
}

interface PgBinaries {
  pg_ctl: string;
  initdb: string;
}

/**
 * PostgreSQL on Windows cannot handle non-ASCII paths (e.g. "ALİ", "Çalışma").
 * Windows 8.3 short names give an ASCII alias for the same folder. Path must exist.
 */
async function toSafePath(p: string): Promise<string> {
  if (process.platform !== "win32" || /^[\x20-\x7e]*$/.test(p)) return p;
  const { stdout } = await execFileAsync("cmd.exe", [`/d /c for %I in ("${p}") do @echo %~sI`], {
    windowsVerbatimArguments: true,
  });
  const short = stdout.trim();
  if (!/^[\x20-\x7e]+$/.test(short)) {
    throw new Error(
      "Proje yolu Türkçe karakter içeriyor ve Windows kısa yol üretemedi. Projeyi ASCII bir klasöre taşıyın.",
    );
  }
  return short;
}

/** Resolves the platform binaries shipped with the embedded-postgres package. */
async function getBinaries(): Promise<PgBinaries> {
  const pkgJson = realpathSync(path.resolve("node_modules/embedded-postgres/package.json"));
  const platform = process.platform === "win32" ? "windows" : process.platform;
  const entry = path.join(
    path.dirname(pkgJson),
    "..",
    "@embedded-postgres",
    `${platform}-${process.arch}`,
    "dist",
    "index.js",
  );
  const bins = (await import(pathToFileURL(entry).href)) as PgBinaries;
  return { pg_ctl: await toSafePath(bins.pg_ctl), initdb: await toSafePath(bins.initdb) };
}

/** ASCII-safe data directory (parent folder is created first so it has a short name). */
async function safeDataDir(cfg: LocalPgConfig): Promise<string> {
  mkdirSync(path.dirname(cfg.dataDir), { recursive: true });
  return path.join(await toSafePath(path.dirname(cfg.dataDir)), path.basename(cfg.dataDir));
}

export interface LocalPgConfig {
  dataDir: string;
  port: number;
  user: string;
  password: string;
}

/** Derives local server settings from a postgres:// URL. */
export function configFromUrl(url: string, dataDir = path.resolve(".data/pg")): LocalPgConfig {
  const parsed = new URL(url);
  return {
    dataDir,
    port: Number(parsed.port || 5432),
    user: decodeURIComponent(parsed.username || "postgres"),
    password: decodeURIComponent(parsed.password || "postgres"),
  };
}

export async function isRunning(cfg: LocalPgConfig): Promise<boolean> {
  if (!existsSync(path.join(cfg.dataDir, "PG_VERSION"))) return false;
  const { pg_ctl } = await getBinaries();
  try {
    await run(pg_ctl, ["status", "-D", await safeDataDir(cfg)]);
    return true;
  } catch {
    return false;
  }
}

export async function startServer(cfg: LocalPgConfig): Promise<void> {
  const { initdb, pg_ctl } = await getBinaries();
  const dataDir = await safeDataDir(cfg);
  if (!existsSync(path.join(cfg.dataDir, "PG_VERSION"))) {
    const pwFile = `${dataDir}.pw`;
    writeFileSync(pwFile, cfg.password);
    await chownForRunAs(path.dirname(dataDir));
    try {
      await run(initdb, [
        "-D",
        dataDir,
        "-U",
        cfg.user,
        `--pwfile=${pwFile}`,
        "--auth=scram-sha-256",
        "--encoding=UTF8",
        "--locale=C",
      ]);
    } finally {
      rmSync(pwFile, { force: true });
    }
  }
  if (await isRunning(cfg)) return;
  // stdio "ignore": the server child must not inherit our pipes, or this call never returns.
  await runDetached(pg_ctl, [
    "start",
    "-D",
    dataDir,
    "-l",
    `${dataDir}.log`,
    "-w",
    "-o",
    `-p ${cfg.port} -c listen_addresses=localhost`,
  ]);
}

export async function stopServer(cfg: LocalPgConfig): Promise<void> {
  if (!(await isRunning(cfg))) return;
  const { pg_ctl } = await getBinaries();
  await run(pg_ctl, ["stop", "-D", await safeDataDir(cfg), "-m", "fast", "-w"]);
}

/** Creates the database named in the URL if it does not exist yet. */
export async function ensureDatabase(url: string): Promise<void> {
  const target = new URL(url);
  const dbName = target.pathname.slice(1);
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    const found = await client.query("SELECT 1 FROM pg_database WHERE datname = $1", [dbName]);
    if (found.rowCount === 0) {
      await client.query(`CREATE DATABASE ${pg.escapeIdentifier(dbName)}`);
    }
  } finally {
    await client.end();
  }
}

export async function dropDatabase(url: string): Promise<void> {
  const dbName = new URL(url).pathname.slice(1);
  const admin = new URL(url);
  admin.pathname = "/postgres";
  const client = new pg.Client({ connectionString: admin.toString() });
  await client.connect();
  try {
    await client.query(`DROP DATABASE IF EXISTS ${pg.escapeIdentifier(dbName)} WITH (FORCE)`);
  } finally {
    await client.end();
  }
}
