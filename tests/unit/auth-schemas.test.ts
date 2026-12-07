import { describe, expect, it } from "vitest";
import {
  authEmailToDisplayIdentifier,
  sanitizeRedirectPath,
  signInSchema,
  signUpSchema,
  usernameToAuthEmail,
} from "@/features/auth/schemas";

describe("auth schemas", () => {
  it("accepts valid self-signup roles, confirmPassword match, and rejects admin self-signup", () => {
    const valid = signUpSchema.safeParse({
      displayName: "Aarav",
      username: "Aarav_01",
      password: "Password1",
      confirmPassword: "Password1",
      role: "student",
      acceptedPrivacy: true,
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.username).toBe("aarav_01");
      expect(usernameToAuthEmail(valid.data.username)).toBe(
        "aarav_01@users.opportunitynavigator.local"
      );
      expect(
        authEmailToDisplayIdentifier("aarav_01@users.opportunitynavigator.local")
      ).toBe("aarav_01");
    }

    const mismatch = signUpSchema.safeParse({
      displayName: "Aarav",
      username: "aarav_01",
      password: "Password1",
      confirmPassword: "Password2",
      role: "student",
      acceptedPrivacy: true,
    });
    expect(mismatch.success).toBe(false);

    const adminEscalation = signUpSchema.safeParse({
      displayName: "Attacker",
      username: "attacker_01",
      password: "Password1",
      confirmPassword: "Password1",
      role: "admin",
      acceptedPrivacy: true,
    });
    expect(adminEscalation.success).toBe(false);
  });

  it("requires privacy consent and password strength on sign-up", () => {
    const weak = signUpSchema.safeParse({
      displayName: "Mia",
      username: "mia_01",
      password: "short",
      confirmPassword: "short",
      role: "guardian",
      acceptedPrivacy: false,
    });
    expect(weak.success).toBe(false);
  });

  it("sanitizes redirect paths to prevent open redirects", () => {
    expect(sanitizeRedirectPath("/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/admin?tab=users")).toBe("/admin?tab=users");
    expect(sanitizeRedirectPath("https://evil.example/phish", "/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("//evil.example", "/dashboard")).toBe("/dashboard");
    expect(sanitizeRedirectPath("/\\evil", "/dashboard")).toBe("/dashboard");
  });

  it("validates signInSchema", () => {
    expect(
      signInSchema.safeParse({ username: "aarav_01", password: "Password1" }).success
    ).toBe(true);
    expect(
      signInSchema.safeParse({ username: "ab", password: "" }).success
    ).toBe(false);
  });
});
