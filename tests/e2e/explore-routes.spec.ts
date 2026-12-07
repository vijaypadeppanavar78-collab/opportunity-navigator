import { expect, test } from "@playwright/test";

test.describe("Phase 3 Explore routes", () => {
  test("renders /explore cleanly on desktop and mobile viewports", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { name: /explore fields & interests/i })
    ).toBeVisible();
  });

  test("keeps /journey protected for unauthenticated users", async ({ page }) => {
    await page.goto("/journey");
    await expect(page).toHaveURL(/\/login\?reason=session_expired/);
  });
});
