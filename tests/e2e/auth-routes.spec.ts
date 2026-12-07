import { expect, test } from "@playwright/test";

test.describe("Phase 1 authentication and route protection", () => {
  test("redirects unauthenticated visitors from protected routes to /login", async ({
    page,
  }) => {
    for (const protectedPath of ["/dashboard", "/profile", "/parent", "/mentor", "/admin"]) {
      await page.goto(protectedPath);
      await expect(page).toHaveURL(/\/login\?reason=session_expired/);
    }
  });

  test("renders login and signup forms cleanly on mobile viewport", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
    await expect(page.getByLabel(/username/i)).toBeVisible();

    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: /create your account/i })).toBeVisible();
    await expect(page.getByLabel(/username/i)).toBeVisible();
    await expect(page.getByLabel(/confirm password/i)).toBeVisible();
    await expect(page.getByLabel(/i am signing up as a/i)).toBeVisible();
  });
});
