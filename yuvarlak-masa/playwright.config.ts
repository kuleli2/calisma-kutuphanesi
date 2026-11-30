import { defineConfig, devices } from "@playwright/test";
import { E2E_DB, E2E_PORT } from "./tests/e2e/fixtures";

const baseURL = `http://localhost:${E2E_PORT}`;

export default defineConfig({
  testDir: "tests/e2e",
  timeout: 60_000,
  // One shared e2e database and one owner: run serially.
  workers: 1,
  use: { baseURL },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "phone", use: { ...devices["Pixel 7"] } },
  ],
  webServer: {
    command: `tsx scripts/e2e-prepare.ts && next dev -p ${E2E_PORT}`,
    url: `${baseURL}/giris`,
    reuseExistingServer: false,
    timeout: 240_000,
    env: {
      DATABASE_URL: `postgres://postgres:postgres@localhost:54329/${E2E_DB}`,
      APP_URL: baseURL,
      NEXT_DIST_DIR: ".next-e2e",
    },
  },
});
