import { redirect } from "next/navigation";
import { hasAllowedRole } from "@/lib/auth/permissions";
import { isSupabaseConfigured } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AccountRecord, SessionUser, UserRole } from "@/types/domain";

type AccountRow = {
  id: string;
  role: UserRole;
  display_name: string;
  status: AccountRecord["status"];
  created_at: string;
  updated_at: string;
};

/**
 * Validates the active Supabase Auth user on the server and loads the
 * authoritative account role and status from PostgreSQL.
 */
export async function getCurrentSessionUser(): Promise<SessionUser | null> {
  if (!isSupabaseConfigured()) {
    return null;
  }

  const supabase = await createSupabaseServerClient();
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user || !user.email) {
    return null;
  }

  const { data: accountData, error: accountError } = await supabase
    .from("accounts")
    .select("id, role, display_name, status, created_at, updated_at")
    .eq("id", user.id)
    .single<AccountRow>();

  if (accountError || !accountData) {
    return null;
  }

  return {
    id: user.id,
    email: user.email,
    emailVerified: Boolean(user.email_confirmed_at),
    account: {
      id: accountData.id,
      role: accountData.role,
      displayName: accountData.display_name,
      status: accountData.status,
      createdAt: accountData.created_at,
      updatedAt: accountData.updated_at,
    },
  };
}

export async function requireApiSessionUser(): Promise<SessionUser> {
  if (!isSupabaseConfigured()) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Authentication service is not configured yet.",
    });
  }

  const sessionUser = await getCurrentSessionUser();
  if (!sessionUser) {
    throw new AppError({
      code: "AUTH_REQUIRED",
      message: "Your session has expired or you are not signed in.",
    });
  }

  return sessionUser;
}

export async function requirePageSessionUser(nextPath: string): Promise<SessionUser> {
  const sessionUser = await getCurrentSessionUser();
  if (!sessionUser) {
    const encoded = encodeURIComponent(nextPath);
    redirect(`/login?reason=session_expired&next=${encoded}`);
  }

  if (sessionUser.account.status !== "active") {
    redirect("/login?reason=account_inactive");
  }

  return sessionUser;
}

export async function requirePageRole(
  nextPath: string,
  allowedRoles: readonly UserRole[]
): Promise<SessionUser> {
  const sessionUser = await requirePageSessionUser(nextPath);
  if (!hasAllowedRole(sessionUser, allowedRoles)) {
    redirect("/unauthorized");
  }
  return sessionUser;
}
