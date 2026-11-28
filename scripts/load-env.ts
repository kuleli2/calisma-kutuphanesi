import { existsSync } from "node:fs";

/** Loads .env.local for CLI scripts (Next.js loads it itself for the app). */
export function loadLocalEnv(): void {
  for (const file of [".env.local", ".env"]) {
    if (existsSync(file)) process.loadEnvFile(file);
  }
}
