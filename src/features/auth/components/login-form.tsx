"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { signInSchema, type SignInInput } from "@/features/auth/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";

export function LoginForm({
  nextPath,
  reason,
}: {
  nextPath?: string;
  reason?: string;
}) {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignInInput>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      username: "",
      password: "",
      next: nextPath,
    },
  });

  async function onSubmit(values: SignInInput) {
    setServerError(null);
    try {
      const response = await fetch("/api/auth/signin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as
        | { redirectTo?: string }
        | AppErrorResponse;

      if (!response.ok) {
        const errPayload = payload as AppErrorResponse;
        setServerError(
          errPayload.error?.message ?? "Unable to sign in. Please try again."
        );
        return;
      }

      const target =
        "redirectTo" in payload && payload.redirectTo
          ? payload.redirectTo
          : "/dashboard";
      router.push(target);
      router.refresh();
    } catch {
      setServerError(
        "Network error while signing in. Please check your connection and try again."
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {reason === "session_expired" ? (
        <Alert tone="warning" title="Please sign in to continue">
          Your session expired or you are not signed in yet.
        </Alert>
      ) : null}

      {reason === "verification_failed" ? (
        <Alert tone="danger" title="Verification link expired">
          That verification link is no longer valid. Sign in or request a fresh link.
        </Alert>
      ) : null}

      {reason === "account_inactive" ? (
        <Alert tone="warning" title="Account inactive">
          This account is currently inactive or awaiting deletion.
        </Alert>
      ) : null}

      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}

      <div className="space-y-1.5">
        <label
          htmlFor="signin-username"
          className="block text-[14px] font-semibold text-text"
        >
          Username
        </label>
        <Input
          id="signin-username"
          type="text"
          autoComplete="username"
          placeholder="e.g., aarav_01"
          hasError={Boolean(errors.username)}
          aria-describedby={errors.username ? "signin-username-error" : undefined}
          {...register("username")}
        />
        {errors.username ? (
          <p id="signin-username-error" className="text-[13px] text-danger">
            {errors.username.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signin-password"
          className="block text-[14px] font-semibold text-text"
        >
          Password
        </label>
        <Input
          id="signin-password"
          type="password"
          autoComplete="current-password"
          hasError={Boolean(errors.password)}
          aria-describedby={errors.password ? "signin-password-error" : undefined}
          {...register("password")}
        />
        {errors.password ? (
          <p id="signin-password-error" className="text-[13px] text-danger">
            {errors.password.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
        Sign in
      </Button>

      <p className="pt-2 text-center text-[14px] text-text-muted">
        New to Opportunity Navigator?{" "}
        <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}
