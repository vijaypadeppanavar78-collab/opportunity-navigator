import { describe, expect, it } from "vitest";
import { AppError, toSafeErrorResponse } from "@/lib/errors/app-error";

describe("app-error", () => {
  it("formats AppError safely with requestId and fieldErrors", () => {
    const err = new AppError({
      code: "VALIDATION_ERROR",
      message: "Please check your inputs.",
      fieldErrors: { email: ["Enter a valid email address."] },
      requestId: "req-123",
    });

    const result = toSafeErrorResponse(err);
    expect(result.statusCode).toBe(400);
    expect(result.body).toEqual({
      error: {
        code: "VALIDATION_ERROR",
        message: "Please check your inputs.",
        requestId: "req-123",
        fieldErrors: { email: ["Enter a valid email address."] },
      },
    });
  });

  it("hides internal error messages and SQL details for unknown errors", () => {
    const unknown = new Error("SELECT * FROM accounts WHERE password='secret'");
    const result = toSafeErrorResponse(unknown, "req-fallback");

    expect(result.statusCode).toBe(500);
    expect(result.body.error.code).toBe("INTERNAL_ERROR");
    expect(result.body.error.message).not.toContain("SELECT");
    expect(result.body.error.requestId).toBe("req-fallback");
  });
});
