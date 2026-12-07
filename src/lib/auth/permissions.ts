import { AppError } from "@/lib/errors/app-error";
import type { SessionUser, UserRole } from "@/types/domain";

export function getHomeRouteForRole(role: UserRole): string {
  switch (role) {
    case "guardian":
      return "/parent";
    case "mentor":
    case "provider":
      return "/mentor";
    case "admin":
      return "/admin";
    case "student":
    default:
      return "/dashboard";
  }
}

export function hasAllowedRole(
  user: Pick<SessionUser, "account">,
  allowedRoles: readonly UserRole[]
): boolean {
  return allowedRoles.includes(user.account.role);
}

export function assertAllowedRole(
  user: SessionUser,
  allowedRoles: readonly UserRole[]
): void {
  if (user.account.status !== "active") {
    throw new AppError({
      code: "FORBIDDEN",
      message: "This account is not active.",
    });
  }

  if (!hasAllowedRole(user, allowedRoles)) {
    throw new AppError({
      code: "FORBIDDEN",
      message: "You do not have permission to access this resource.",
    });
  }
}

export const ROLE_LABELS: Record<UserRole, string> = {
  student: "Student / Explorer",
  guardian: "Parent / Guardian",
  mentor: "Mentor / Instructor",
  provider: "Organization / Provider",
  admin: "Administrator",
};
