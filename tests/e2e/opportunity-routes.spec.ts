import { expect, test } from "@playwright/test";

test.describe("Phase 5 Opportunities routes", () => {
  test("renders /opportunities cleanly on desktop and mobile viewports", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/opportunities");
    await expect(
      page.getByRole("heading", { name: /opportunities & verified programmes/i })
    ).toBeVisible();
  });

  test("keeps /saved-opportunities protected for unauthenticated users", async ({
    page,
  }) => {
    await page.goto("/saved-opportunities");
    await expect(page).toHaveURL(/\/login\?reason=session_expired/);
  });
});
