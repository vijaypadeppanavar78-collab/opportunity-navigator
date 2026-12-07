import {
  sanitizeRedirectPath,
  usernameToAuthEmail,
  type ForgotPasswordInput,
  type ResetPasswordInput,
  type SignInInput,
  type SignUpInput,
} from "@/features/auth/schemas";
import { getHomeRouteForRole } from "@/lib/auth/permissions";
import {
  getPublicEnv,
  getServerEnv,
  hasServiceRoleKey,
  isSupabaseConfigured,
} from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AccountStatus, SessionUser, UserRole } from "@/types/domain";

export type AuthSupabaseLike = {
  auth: {
    signUp: (params: {
      email: string;
      password: string;
      options?: {
        data?: Record<string, unknown>;
        emailRedirectTo?: string;
      };
    }) => Promise<{
      data: {
        user: {
          id: string;
          email?: string | null;
          identities?: Array<unknown> | null;
        } | null;
        session: unknown | null;
      };
      error: { message: string; status?: number } | null;
    }>;
    signInWithPassword: (params: {
      email: string;
      password: string;
    }) => Promise<{
      data: {
        user: { id: string; email?: string | null } | null;
        session: unknown | null;
      };
      error: { message: string; status?: number } | null;
    }>;
    signOut: () => Promise<{ error: { message: string } | null }>;
    getUser: () => Promise<{
      data: { user: { id: string; email?: string | null } | null };
      error: { message: string } | null;
    }>;
    resetPasswordForEmail: (
      email: string,
      options?: { redirectTo?: string }
    ) => Promise<{ error: { message: string } | null }>;
    updateUser: (params: {
      password: string;
    }) => Promise<{ error: { message: string } | null }>;
  };
  from: (table: string) => {
    select: (columns: string) => {
      eq: (col: string, val: string) => {
        single: <T>() => Promise<{ data: T | null; error: { message: string } | null }>;
      };
    };
    update: (values: Record<string, unknown>) => {
      eq: (col: string, val: string) => Promise<{ error: { message: string } | null }>;
    };
  };
};

export type AuthAdminSupabaseLike = {
  auth: {
    admin: {
      createUser: (params: {
        email: string;
        password: string;
        email_confirm?: boolean;
        user_metadata?: Record<string, unknown>;
      }) => Promise<{
        data: { user: { id: string; email?: string | null } | null };
        error: { message: string; status?: number } | null;
      }>;
    };
  };
};

type AccountLookup = {
  id: string;
  role: UserRole;
  display_name: string;
  status: AccountStatus;
};

export async function recordAuthAuditEvent(params: {
  accountId: string | null;
  eventType: string;
  metadata?: Record<string, unknown>;
}) {
  logger.info("auth.audit", {
    accountId: params.accountId,
    eventType: params.eventType,
    ...(params.metadata ?? {}),
  });

  if (typeof window !== "undefined") return;
  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    return;
  }

  try {
    const admin = createSupabaseAdminClient();
    await admin.from("auth_audit_logs").insert({
      account_id: params.accountId,
      event_type: params.eventType,
      metadata: params.metadata ?? {},
    });
  } catch (err) {
    logger.warn("auth.audit_db_write_failed", {
      eventType: params.eventType,
      reason: err instanceof Error ? err.message : "unknown",
    });
  }
}

async function resolveClient(provided?: AuthSupabaseLike): Promise<AuthSupabaseLike> {
  if (provided) return provided;
  if (!isSupabaseConfigured()) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "Authentication service is not configured yet. Add Supabase credentials in .env.local.",
    });
  }
  return (await createSupabaseServerClient()) as unknown as AuthSupabaseLike;
}

async function handleAuthCreateError(
  error: { message: string; status?: number },
  role: UserRole
): Promise<never> {
  const normalized = error.message.toLowerCase();
  if (
    normalized.includes("already registered") ||
    normalized.includes("already been registered") ||
    normalized.includes("already exists")
  ) {
    await recordAuthAuditEvent({
      accountId: null,
      eventType: "signup_duplicate",
      metadata: { role },
    });
    throw new AppError({
      code: "CONFLICT",
      message: "That username is already taken. Try signing in or choose another username.",
    });
  }

  if (
    error.status === 429 ||
    normalized.includes("rate limit") ||
    normalized.includes("over_email_send_rate_limit")
  ) {
    await recordAuthAuditEvent({
      accountId: null,
      eventType: "signup_email_rate_limited",
      metadata: { role },
    });
    throw new AppError({
      code: "RATE_LIMITED",
      message:
        "Signup email limit reached on Supabase. Add SUPABASE_SERVICE_ROLE_KEY or disable Confirm email in Supabase Auth settings.",
    });
  }

  if (normalized.includes("not authorized") || normalized.includes("email_address_not_authorized")) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message:
        "Supabase tried to send a confirmation email. Add SUPABASE_SERVICE_ROLE_KEY or disable Confirm email in Supabase Auth settings.",
    });
  }

  throw new AppError({
    code: "VALIDATION_ERROR",
    message: "Could not create your account. Please check your details and try again.",
  });
}

export async function signUpWithPassword(
  input: SignUpInput,
  deps?: { supabase?: AuthSupabaseLike; adminSupabase?: AuthAdminSupabaseLike }
): Promise<{
  requiresEmailVerification: boolean;
  redirectTo: string;
}> {
  const supabase = await resolveClient(deps?.supabase);
  const authEmail = usernameToAuthEmail(input.username);

  let createdUserId: string | null = null;
  let hasSession = false;

  const adminClient =
    deps?.adminSupabase ??
    (!deps?.supabase && hasServiceRoleKey()
      ? (createSupabaseAdminClient() as unknown as AuthAdminSupabaseLike)
      : null);

  if (adminClient) {
    const { data: created, error: createError } = await adminClient.auth.admin.createUser({
      email: authEmail,
      password: input.password,
      email_confirm: true,
      user_metadata: {
        role: input.role,
        display_name: input.displayName,
        username: input.username,
      },
    });

    if (createError) {
      await handleAuthCreateError(createError, input.role);
    }

    createdUserId = created.user?.id ?? null;

    const { data: signedIn, error: signInError } = await supabase.auth.signInWithPassword({
      email: authEmail,
      password: input.password,
    });

    if (signInError || !signedIn.user) {
      throw new AppError({
        code: "DEPENDENCY_UNAVAILABLE",
        message: "Account created, but automatic sign-in failed. Please sign in with your username and password.",
      });
    }

    hasSession = Boolean(signedIn.session);
  } else {
    const { data, error } = await supabase.auth.signUp({
      email: authEmail,
      password: input.password,
      options: {
        data: {
          role: input.role,
          display_name: input.displayName,
          username: input.username,
        },
      },
    });

    if (error) {
      await handleAuthCreateError(error, input.role);
    }

    // Supabase returns empty identities when an account already exists under confirmation-required mode.
    if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
      await recordAuthAuditEvent({
        accountId: null,
        eventType: "signup_duplicate",
        metadata: { role: input.role },
      });
      throw new AppError({
        code: "CONFLICT",
        message: "That username is already taken. Try signing in or choose another username.",
      });
    }

    createdUserId = data.user?.id ?? null;
    hasSession = Boolean(data.session);
  }

  await recordAuthAuditEvent({
    accountId: createdUserId,
    eventType: "signup_succeeded",
    metadata: {
      role: input.role,
      requiresEmailVerification: !hasSession,
    },
  });

  return {
    requiresEmailVerification: !hasSession,
    redirectTo: getHomeRouteForRole(input.role),
  };
}

export async function signInWithPassword(
  input: SignInInput,
  deps?: { supabase?: AuthSupabaseLike }
): Promise<{
  redirectTo: string;
  role: UserRole;
}> {
  const supabase = await resolveClient(deps?.supabase);
  const authEmail = usernameToAuthEmail(input.username);

  const { data, error } = await supabase.auth.signInWithPassword({
    email: authEmail,
    password: input.password,
  });

  if (error || !data.user) {
    const normalized = error?.message.toLowerCase() ?? "";
    const isUnconfirmed =
      normalized.includes("email not confirmed") || normalized.includes("email_not_confirmed");

    await recordAuthAuditEvent({
      accountId: null,
      eventType: isUnconfirmed ? "signin_unconfirmed_email" : "signin_failed",
    });

    if (isUnconfirmed) {
      throw new AppError({
        code: "AUTH_INVALID",
        message:
          "This account is awaiting confirmation in Supabase. Disable Confirm email or confirm the user in Supabase Dashboard.",
      });
    }

    throw new AppError({
      code: "AUTH_INVALID",
      message: "Invalid username or password.",
    });
  }

  const { data: account, error: accountError } = await supabase
    .from("accounts")
    .select("id, role, display_name, status")
    .eq("id", data.user.id)
    .single<AccountLookup>();

  if (accountError || !account) {
    await supabase.auth.signOut();
    throw new AppError({
      code: "FORBIDDEN",
      message: "Your account profile is incomplete. Please contact support.",
    });
  }

  if (account.status !== "active") {
    await supabase.auth.signOut();
    await recordAuthAuditEvent({
      accountId: account.id,
      eventType: "signin_blocked_inactive",
      metadata: { status: account.status },
    });
    throw new AppError({
      code: "FORBIDDEN",
      message: "This account is currently inactive or awaiting deletion.",
    });
  }

  const defaultRoute = getHomeRouteForRole(account.role);
  const redirectTo = sanitizeRedirectPath(input.next, defaultRoute);

  await recordAuthAuditEvent({
    accountId: account.id,
    eventType: "signin_succeeded",
    metadata: { role: account.role },
  });

  return {
    redirectTo,
    role: account.role,
  };
}

export async function signOutCurrentSession(deps?: {
  supabase?: AuthSupabaseLike;
}): Promise<void> {
  if (!deps?.supabase && !isSupabaseConfigured()) {
    return;
  }

  const supabase = await resolveClient(deps?.supabase);
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not complete sign-out. Please try again.",
    });
  }

  await recordAuthAuditEvent({
    accountId: user?.id ?? null,
    eventType: "signout_succeeded",
  });
}

export async function requestPasswordReset(
  input: ForgotPasswordInput,
  deps?: { supabase?: AuthSupabaseLike }
): Promise<void> {
  const supabase = await resolveClient(deps?.supabase);
  const { NEXT_PUBLIC_APP_URL } = getPublicEnv();

  const { error } = await supabase.auth.resetPasswordForEmail(input.email, {
    redirectTo: `${NEXT_PUBLIC_APP_URL}/auth/callback?next=/reset-password`,
  });

  if (error) {
    logger.warn("auth.password_reset_provider_error", {
      reason: error.message,
    });
  }

  await recordAuthAuditEvent({
    accountId: null,
    eventType: "password_reset_requested",
  });
}

export async function updatePasswordForSession(
  input: ResetPasswordInput,
  deps?: { supabase?: AuthSupabaseLike }
): Promise<void> {
  const supabase = await resolveClient(deps?.supabase);
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    throw new AppError({
      code: "AUTH_REQUIRED",
      message: "Your password recovery session has expired. Request a new reset link.",
    });
  }

  const { error } = await supabase.auth.updateUser({
    password: input.password,
  });

  if (error) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Could not update password. Choose a stronger password and try again.",
    });
  }

  await recordAuthAuditEvent({
    accountId: user.id,
    eventType: "password_updated",
  });
}

export async function requestAccountDeletion(
  sessionUser: SessionUser,
  deps?: { supabase?: AuthSupabaseLike }
): Promise<void> {
  const supabase = await resolveClient(deps?.supabase);

  const { error } = await supabase
    .from("accounts")
    .update({ status: "deletion_requested" })
    .eq("id", sessionUser.id);

  if (error) {
    throw new AppError({
      code: "DEPENDENCY_UNAVAILABLE",
      message: "Could not submit your account deletion request right now.",
    });
  }

  await recordAuthAuditEvent({
    accountId: sessionUser.id,
    eventType: "account_deletion_requested",
    metadata: { role: sessionUser.account.role },
  });

  await supabase.auth.signOut();
}
