import { expect, test } from "@playwright/test";

test.describe("Phase 2 protected student routes", () => {
  test("rejects unauthenticated requests to dashboard and section routes", async ({
    page,
  }) => {
    for (const path of [
      "/dashboard",
      "/pathways",
      "/roadmap/football",
      "/journey",
      "/saved-opportunities",
      "/notifications",
      "/profile",
    ]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\?reason=session_expired/);
    }
  });
});
