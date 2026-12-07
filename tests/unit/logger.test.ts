import { describe, expect, it, vi } from "vitest";
import { logger } from "@/lib/logging/logger";

describe("logger", () => {
  it("redacts sensitive keys from structured logs", () => {
    const spy = vi.spyOn(console, "info").mockImplementation(() => {});

    logger.info("auth.signin", {
      email: "user@example.com",
      password: "super-secret-password",
      nested: {
        token: "jwt-token-value",
        safeField: "ok",
      },
    });

    expect(spy).toHaveBeenCalledTimes(1);
    const logged = spy.mock.calls[0]?.[0] as string;
    expect(logged).toContain("[redacted]");
    expect(logged).not.toContain("super-secret-password");
    expect(logged).not.toContain("jwt-token-value");
    expect(logged).toContain("ok");

    spy.mockRestore();
  });
});
