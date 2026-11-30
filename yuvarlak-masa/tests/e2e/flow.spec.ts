import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { totpFromUri } from "../helpers/totp";
import { E2E_OWNER, resetRateLimits } from "./fixtures";

test.beforeEach(async () => {
  await resetRateLimits();
});

const TOTP_FILE = "test-results/e2e-totp-uri.txt";

async function expectNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
}

/** Signs in; enrolls TOTP on the very first run, uses the saved secret afterwards. */
async function signIn(page: Page) {
  await page.goto("/giris");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("E-posta").fill(E2E_OWNER.email);
  await page.getByLabel("Şifre").fill(E2E_OWNER.password);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/(kurulum\/iki-asama|giris\/dogrulama)$/);

  if (page.url().endsWith("/kurulum/iki-asama")) {
    await page.getByLabel("Şifre").fill(E2E_OWNER.password);
    await page.getByRole("button", { name: "Devam et" }).click();
    const uri = await page.getByTestId("totp-uri").getAttribute("data-uri");
    if (!uri) throw new Error("no TOTP URI on setup page");
    mkdirSync("test-results", { recursive: true });
    writeFileSync(TOTP_FILE, uri);
    await page.getByLabel("3. Uygulamadaki 6 haneli kod").fill(totpFromUri(uri));
    await page.getByRole("button", { name: "Doğrula ve bitir" }).click();
  } else {
    const uri = readFileSync(TOTP_FILE, "utf8");
    await page.getByLabel("Kod").fill(totpFromUri(uri));
    await page.getByRole("button", { name: "Doğrula" }).click();
  }
  await page.waitForURL((url) => url.pathname === "/");
}

test("unauthenticated visitors are sent to the sign-in page", async ({ page }) => {
  const response = await page.goto("/");
  expect(page.url()).toMatch(/\/giris$/);
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  await expect(page.getByRole("heading", { name: "Yuvarlak Masa" })).toBeVisible();
  await expectNoHorizontalScroll(page);
});

test("wrong password is rejected with a Turkish message", async ({ page }) => {
  await page.goto("/giris");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("E-posta").fill(E2E_OWNER.email);
  await page.getByLabel("Şifre").fill("wrong-password-123");
  await page.getByRole("button", { name: "Giriş yap" }).click();
  // (Next.js adds an empty role="alert" route announcer, so match the message text.)
  // First call compiles the auth route in dev mode, which can take a while.
  await expect(page.getByText("E-posta veya şifre hatalı.")).toBeVisible({ timeout: 30_000 });
  expect(page.url()).not.toContain("password");
});

test("sign-in with TOTP opens the round table", async ({ page, isMobile }) => {
  const consoleErrors: string[] = [];
  page.on("console", (msg) => {
    if (msg.type() === "error") consoleErrors.push(msg.text());
  });
  await signIn(page);
  await expect(
    page.getByRole("region", { name: "Yuvarlak masa" }).filter({ visible: true }),
  ).toBeVisible();
  // The sample motion was removed: the table is empty until the knights start working.
  await expect(page.getByText(/kısalsın/)).toHaveCount(0);
  if (isMobile) {
    await expect(page.getByRole("heading", { name: "Masa boş." })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Ana menü" })).toBeVisible();
  } else {
    await expect(page.getByRole("link", { name: "1 karar bekliyor" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Masada şu an önerge yok." })).toBeVisible();
    await expect(page.getByRole("link", { name: /Lancelot/ }).first()).toBeVisible();
  }
  await expectNoHorizontalScroll(page);
  // Checked before the screenshot: screenshots inject a caret style that React reports.
  expect(consoleErrors).toEqual([]);
  await page.screenshot({
    path: `test-results/home-${isMobile ? "phone" : "desktop"}.png`,
    fullPage: true,
  });
});
