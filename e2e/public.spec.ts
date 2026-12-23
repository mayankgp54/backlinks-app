import { expect, test } from "@playwright/test";

test("public pages load", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/about");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goto("/robots.txt");
  await expect(page.locator("body")).toContainText("Sitemap");
});

test("signed-out visits to the workspace redirect to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);

  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
});
