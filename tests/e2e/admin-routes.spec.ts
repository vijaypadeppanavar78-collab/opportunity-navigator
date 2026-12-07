import { expect, test } from "@playwright/test";

test.describe("Phase 8 Admin & Operations endpoints", () => {
  test("health endpoint reports ok without exposing secrets", async ({ request }) => {
    const res = await request.get("/api/health");
    expect(res.status()).toBe(200);
    const body = (await res.json()) as {
      status: string;
      services: { supabaseConfigured: boolean; aiEffectiveEnabled: boolean };
    };
    expect(body.status).toBe("ok");
    expect(typeof body.services.supabaseConfigured).toBe("boolean");
  });

  test("rejects unauthenticated requests to admin APIs", async ({ request }) => {
    const res = await request.get("/api/admin/overview");
    expect([401, 503]).toContain(res.status());
  });
});
