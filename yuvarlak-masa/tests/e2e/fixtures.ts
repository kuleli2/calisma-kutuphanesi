/** Test-only owner for the throwaway e2e database (never used for the real account). */
export const E2E_OWNER = {
  email: "e2e-owner@demo.test",
  displayName: "DEMO Arthur",
  password: "e2e-demo-password-123",
};

export const E2E_PORT = 3100;
export const E2E_DB = "yuvarlak_masa_e2e";

/**
 * Sign-in limits are stored in PostgreSQL (5 tries/minute), so the many sign-ins of the
 * e2e run would trip them. Each test starts with fresh counters in the throwaway database.
 */
export async function resetRateLimits(): Promise<void> {
  const { default: pg } = await import("pg");
  const client = new pg.Client({
    connectionString: `postgres://postgres:postgres@localhost:54329/${E2E_DB}`,
  });
  await client.connect();
  try {
    await client.query("delete from rate_limits");
  } finally {
    await client.end();
  }
}
