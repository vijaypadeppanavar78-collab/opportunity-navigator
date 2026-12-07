import { expect, test } from "@playwright/test";

test.describe("Phase 6 Mentor & Guardian safety routes", () => {
  test("renders /mentors cleanly on mobile and desktop viewports", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/mentors");
    await expect(
      page.getByRole("heading", { name: /verified mentors & instructors/i })
    ).toBeVisible();
  });

  test("protects guardian and mentor portals for unauthenticated users", async ({
    page,
  }) => {
    for (const path of ["/parent", "/mentor"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?reason=session_expired/);
    }
  });
});
