import { expect, test } from "@playwright/test";

test("home page opens and shows a live database status", async ({ page }) => {
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  expect(response?.headers()["x-frame-options"]).toBe("DENY");
  await expect(page.getByRole("heading", { name: "Yuvarlak Masa çalışıyor" })).toBeVisible();
  await expect(page.getByTestId("db-status")).toHaveText("Veritabanı: bağlı");

  // No horizontal scroll on any viewport (phone included).
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
  );
  expect(overflow).toBe(false);
});
