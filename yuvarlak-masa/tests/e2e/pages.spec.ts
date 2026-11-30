import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { totpFromUri } from "../helpers/totp";
import { E2E_OWNER, resetRateLimits } from "./fixtures";

test.beforeEach(async () => {
  await resetRateLimits();
});

// Runs after flow.spec.ts (alphabetical, single worker): TOTP is already enrolled.
async function signIn(page: Page) {
  await page.goto("/giris");
  await page.waitForLoadState("networkidle");
  await page.getByLabel("E-posta").fill(E2E_OWNER.email);
  await page.getByLabel("Şifre").fill(E2E_OWNER.password);
  await page.getByRole("button", { name: "Giriş yap" }).click();
  await page.waitForURL(/\/giris\/dogrulama$/);
  await page.waitForLoadState("networkidle");
  await page
    .getByLabel("Kod")
    .fill(totpFromUri(readFileSync("test-results/e2e-totp-uri.txt", "utf8")));
  await page.getByRole("button", { name: "Doğrula" }).click();
  await page.waitForURL((url) => url.pathname === "/");
}

test("projects: create, move to trash, restore from archive", async ({ page }, info) => {
  await signIn(page);
  const title = `DEMO proje ${info.project.name}`;
  await page.goto("/projeler");
  await page.getByLabel("Proje adı").fill(title);
  await page.getByRole("button", { name: "Proje ekle" }).click();
  const row = page.getByRole("listitem").filter({ hasText: title });
  await expect(row).toBeVisible();

  await row.getByRole("button", { name: "Çöp kutusuna taşı" }).click();
  await expect(row).toHaveCount(0);

  await page.goto("/arsiv");
  const trashed = page.getByRole("listitem").filter({ hasText: title });
  await trashed.getByRole("button", { name: "Geri al" }).click();
  await expect(trashed).toHaveCount(0);
  await page.goto("/projeler");
  await expect(page.getByRole("listitem").filter({ hasText: title })).toBeVisible();
});

test("knight card, department page and manifest", async ({ page }) => {
  await signIn(page);
  await page.goto("/sovalye/lancelot");
  await expect(page.getByRole("heading", { name: "Sir Lancelot" })).toBeVisible();
  await expect(page.getByText("“Daha iyi yazılabilir.”")).toBeVisible();

  await page.goto("/y");
  await expect(page.getByRole("heading", { name: "Y · Yaratım" })).toBeVisible();

  const manifest = await page.request.get("/manifest.webmanifest");
  expect((await manifest.json()).short_name).toBe("Yuvarlak Masa");
  const icon = await page.request.get("/icons/192");
  expect(icon.headers()["content-type"]).toBe("image/png");
});

test("approvals: the user's decision is recorded", async ({ page, isMobile }) => {
  // One DEMO approval exists; the desktop run approves it, the phone run sees it decided.
  await signIn(page);
  await page.goto("/onaylar");
  if (!isMobile) {
    await expect(page.getByText("DEMO").first()).toBeVisible();
    // Enter in the note field must not decide.
    await page.getByLabel("Not (isteğe bağlı)").fill("DEMO not");
    await page.getByLabel("Not (isteğe bağlı)").press("Enter");
    await expect(page.getByRole("button", { name: "Onayla" })).toBeVisible();
    await page.getByRole("button", { name: "Onayla" }).click();
    await expect(page.getByText("Bekleyen karar yok.")).toBeVisible();
  }
  await expect(page.getByText("onaylandı")).toBeVisible();
  await page.goto("/");
  await expect(
    page.getByText("Bekleyen karar yok").filter({ visible: true }).first(),
  ).toBeVisible();
});

test("first-account page is closed without SETUP_CODE and needs no session", async ({ page }) => {
  await page.goto("/ilk-kurulum");
  await expect(page.getByRole("heading", { name: "İlk kurulum kapalı" })).toBeVisible();
  await expect(page.getByLabel("Kurulum kodu")).toHaveCount(0);
});
