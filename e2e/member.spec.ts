import { expect, test } from "@playwright/test";

const email = process.env.E2E_EMAIL;
const password = process.env.E2E_PASSWORD;

test.describe("member flows", () => {
  test.skip(!email || !password, "Set E2E_EMAIL and E2E_PASSWORD to run member flows.");

  test("register or login, then open core workspace pages", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(email!);
    await page.getByLabel("Password").fill(password!);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await page.waitForURL(/\/(dashboard|verify-email)/);

    if (page.url().includes("/dashboard")) {
      await page.goto("/websites");
      await expect(page.getByRole("heading", { name: "My websites" })).toBeVisible();

      await page.goto("/marketplace");
      await expect(page.getByRole("heading", { name: "Marketplace" })).toBeVisible();

      await page.goto("/requests");
      await expect(page.getByRole("heading", { name: "Requests" })).toBeVisible();

      await page.goto("/chat");
      await expect(page.getByRole("heading", { name: "Chat" })).toBeVisible();

      await page.goto("/links");
      await expect(page.getByRole("heading", { name: "Active links" })).toBeVisible();
    }
  });
});

test.describe("admin approval", () => {
  test.skip(
    !process.env.E2E_ADMIN_EMAIL || !process.env.E2E_ADMIN_PASSWORD,
    "Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD to run admin approval.",
  );

  test("admin can open the approvals queue", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(process.env.E2E_ADMIN_EMAIL!);
    await page.getByLabel("Password").fill(process.env.E2E_ADMIN_PASSWORD!);
    await page.getByRole("button", { name: /sign in|log in/i }).click();
    await page.waitForURL(/\/dashboard/);
    await page.goto("/admin/approvals");
    await expect(page.getByRole("heading", { name: "Website approvals" })).toBeVisible();
  });
});
