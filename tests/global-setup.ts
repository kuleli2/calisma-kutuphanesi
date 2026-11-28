import { loadLocalEnv } from "../scripts/load-env";
import { configFromUrl, isRunning, startServer, stopServer } from "../scripts/pg-local";

/** Starts the local PostgreSQL for integration tests if it is not running; stops it afterwards. */
export default async function setup(): Promise<() => Promise<void>> {
  loadLocalEnv();
  const url = process.env.DATABASE_URL_TEST ?? process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL_TEST tanımlı değil (.env.example dosyasına bakın).");
  const cfg = configFromUrl(url);
  const wasRunning = await isRunning(cfg);
  if (!wasRunning) await startServer(cfg);
  return async () => {
    if (!wasRunning) await stopServer(cfg);
  };
}
