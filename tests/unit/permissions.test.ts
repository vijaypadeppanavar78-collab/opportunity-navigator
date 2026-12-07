import { describe, expect, it } from "vitest";
import {
  assertAllowedRole,
  getHomeRouteForRole,
  hasAllowedRole,
} from "@/lib/auth/permissions";
import { AppError } from "@/lib/errors/app-error";
import type { SessionUser } from "@/types/domain";

const studentUser: SessionUser = {
  id: "u-1",
  email: "student@example.com",
  emailVerified: true,
  account: {
    id: "u-1",
    role: "student",
    displayName: "Riya",
    status: "active",
    createdAt: "2026-11-25T00:00:00Z",
    updatedAt: "2026-11-25T00:00:00Z",
  },
};

describe("role permissions", () => {
  it("maps roles to appropriate default home routes", () => {
    expect(getHomeRouteForRole("student")).toBe("/dashboard");
    expect(getHomeRouteForRole("guardian")).toBe("/parent");
    expect(getHomeRouteForRole("mentor")).toBe("/mentor");
    expect(getHomeRouteForRole("provider")).toBe("/mentor");
    expect(getHomeRouteForRole("admin")).toBe("/admin");
  });

  it("denies student access to admin and provider routes", () => {
    expect(hasAllowedRole(studentUser, ["admin"])).toBe(false);
    expect(hasAllowedRole(studentUser, ["mentor", "provider"])).toBe(false);
    expect(hasAllowedRole(studentUser, ["student"])).toBe(true);

    expect(() => assertAllowedRole(studentUser, ["admin"])).toThrow(AppError);
  });

  it("blocks suspended or deletion-requested accounts", () => {
    const inactive: SessionUser = {
      ...studentUser,
      account: { ...studentUser.account, status: "deletion_requested" },
    };
    expect(() => assertAllowedRole(inactive, ["student"])).toThrow(AppError);
  });
});
