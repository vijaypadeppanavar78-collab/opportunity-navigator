import { expect, test } from "@playwright/test";

test.describe("Phase 7 AI Guidance Assistant route", () => {
  test("protects /assistant for unauthenticated users without breaking public routes", async ({
    page,
  }) => {
    await page.goto("/assistant");
    await expect(page).toHaveURL(/\/login\?reason=session_expired/);

    // Core public exploration routes remain available regardless of AI state
    await page.goto("/explore");
    await expect(
      page.getByRole("heading", { name: /explore fields & interests/i })
    ).toBeVisible();
  });
});
