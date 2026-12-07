import { describe, expect, it, vi } from "vitest";
import { AppError } from "@/lib/errors/app-error";
import {
  requestAccountDeletion,
  signInWithPassword,
  signOutCurrentSession,
  signUpWithPassword,
  updatePasswordForSession,
  type AuthSupabaseLike,
} from "@/server/services/auth-service";
import type { SessionUser } from "@/types/domain";

function createMockSupabase(overrides?: Partial<AuthSupabaseLike>): AuthSupabaseLike {
  const authMock = {
    signUp: vi.fn().mockResolvedValue({
      data: {
        user: { id: "user-1", email: "student@example.com", identities: [{}] },
        session: null,
      },
      error: null,
    }),
    signInWithPassword: vi.fn().mockResolvedValue({
      data: { user: { id: "user-1", email: "student@example.com" }, session: {} },
      error: null,
    }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    getUser: vi.fn().mockResolvedValue({
      data: { user: { id: "user-1", email: "student@example.com" } },
      error: null,
    }),
    resetPasswordForEmail: vi.fn().mockResolvedValue({ error: null }),
    updateUser: vi.fn().mockResolvedValue({ error: null }),
  };

  const fromMock = vi.fn().mockReturnValue({
    select: () => ({
      eq: () => ({
        single: async () => ({
          data: {
            id: "user-1",
            role: "student",
            display_name: "Riya",
            status: "active",
          },
          error: null,
        }),
      }),
    }),
    update: () => ({
      eq: async () => ({ error: null }),
    }),
  });

  return {
    auth: overrides?.auth ?? authMock,
    from: overrides?.from ?? fromMock,
  };
}

describe("auth-service", () => {
  it("auto-confirms and signs in immediately when admin client is available", async () => {
    const supabase = createMockSupabase();
    const createUser = vi.fn().mockResolvedValue({
      data: { user: { id: "user-1", email: "riya_01@users.opportunitynavigator.local" } },
      error: null,
    });
    const res = await signUpWithPassword(
      {
        displayName: "Riya",
        username: "riya_01",
        password: "Password1",
        confirmPassword: "Password1",
        role: "student",
        acceptedPrivacy: true,
      },
      {
        supabase,
        adminSupabase: { auth: { admin: { createUser } } },
      }
    );

    expect(createUser).toHaveBeenCalledWith(
      expect.objectContaining({
        email: "riya_01@users.opportunitynavigator.local",
        email_confirm: true,
      })
    );
    expect(res.requiresEmailVerification).toBe(false);
    expect(res.redirectTo).toBe("/dashboard");
  });

  it("handles fallback registration without admin client", async () => {
    const supabase = createMockSupabase();
    const res = await signUpWithPassword(
      {
        displayName: "Riya",
        username: "riya_01",
        password: "Password1",
        confirmPassword: "Password1",
        role: "student",
        acceptedPrivacy: true,
      },
      { supabase }
    );

    expect(res.requiresEmailVerification).toBe(true);
    expect(res.redirectTo).toBe("/dashboard");
  });

  it("rejects duplicate username registration when identities array is empty", async () => {
    const supabase = createMockSupabase();
    supabase.auth.signUp = vi.fn().mockResolvedValue({
      data: {
        user: { id: "user-1", email: "riya_01@users.opportunitynavigator.local", identities: [] },
        session: null,
      },
      error: null,
    });

    await expect(
      signUpWithPassword(
        {
          displayName: "Riya",
          username: "riya_01",
          password: "Password1",
          confirmPassword: "Password1",
          role: "student",
          acceptedPrivacy: true,
        },
        { supabase }
      )
    ).rejects.toMatchObject({ code: "CONFLICT" });
  });

  it("rejects invalid credentials with safe error message", async () => {
    const supabase = createMockSupabase();
    supabase.auth.signInWithPassword = vi.fn().mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "Invalid login credentials" },
    });

    await expect(
      signInWithPassword(
        { username: "riya_01", password: "WrongPassword1" },
        { supabase }
      )
    ).rejects.toMatchObject({
      code: "AUTH_INVALID",
      message: "Invalid username or password.",
    });
  });

  it("reports unconfirmed account clearly during sign-in", async () => {
    const supabase = createMockSupabase();
    supabase.auth.signInWithPassword = vi.fn().mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "Email not confirmed", status: 400 },
    });

    await expect(
      signInWithPassword(
        { username: "riya_01", password: "Password1" },
        { supabase }
      )
    ).rejects.toMatchObject({
      code: "AUTH_INVALID",
    });
  });

  it("surfaces Supabase email rate-limit errors clearly on signup", async () => {
    const supabase = createMockSupabase();
    supabase.auth.signUp = vi.fn().mockResolvedValue({
      data: { user: null, session: null },
      error: { message: "email rate limit exceeded", status: 429 },
    });

    await expect(
      signUpWithPassword(
        {
          displayName: "Riya",
          username: "riya_01",
          password: "Password1",
          confirmPassword: "Password1",
          role: "student",
          acceptedPrivacy: true,
        },
        { supabase }
      )
    ).rejects.toMatchObject({
      code: "RATE_LIMITED",
    });
  });

  it("uses server-side database role for redirect rather than client assumptions", async () => {
    const supabase = createMockSupabase({
      from: vi.fn().mockReturnValue({
        select: () => ({
          eq: () => ({
            single: async () => ({
              data: {
                id: "user-admin",
                role: "guardian",
                display_name: "Parent User",
                status: "active",
              },
              error: null,
            }),
          }),
        }),
        update: () => ({ eq: async () => ({ error: null }) }),
      }),
    });

    const result = await signInWithPassword(
      { username: "parent_01", password: "Password1" },
      { supabase }
    );
    expect(result.role).toBe("guardian");
    expect(result.redirectTo).toBe("/parent");
  });

  it("rejects password update when recovery session is expired", async () => {
    const supabase = createMockSupabase();
    supabase.auth.getUser = vi.fn().mockResolvedValue({
      data: { user: null },
      error: { message: "JWT expired" },
    });

    await expect(
      updatePasswordForSession(
        { password: "NewPassword1", confirmPassword: "NewPassword1" },
        { supabase }
      )
    ).rejects.toBeInstanceOf(AppError);
  });

  it("signs out cleanly and records deletion request", async () => {
    const supabase = createMockSupabase();
    await signOutCurrentSession({ supabase });
    expect(supabase.auth.signOut).toHaveBeenCalledTimes(1);

    const sessionUser: SessionUser = {
      id: "user-1",
      email: "riya@example.com",
      emailVerified: true,
      account: {
        id: "user-1",
        role: "student",
        displayName: "Riya",
        status: "active",
        createdAt: "2026-11-25T00:00:00Z",
        updatedAt: "2026-11-25T00:00:00Z",
      },
    };

    await requestAccountDeletion(sessionUser, { supabase });
    expect(supabase.auth.signOut).toHaveBeenCalledTimes(2);
  });
});
