"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { signUpSchema, type SignUpInput } from "@/features/auth/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";

export function SignupForm() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignUpInput>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      displayName: "",
      username: "",
      password: "",
      confirmPassword: "",
      role: "student",
      acceptedPrivacy: false as unknown as true,
    },
  });

  async function onSubmit(values: SignUpInput) {
    setServerError(null);
    try {
      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as
        | { requiresEmailVerification?: boolean; redirectTo?: string }
        | AppErrorResponse;

      if (!response.ok) {
        const errPayload = payload as AppErrorResponse;
        setServerError(
          errPayload.error?.message ?? "Could not create your account."
        );
        return;
      }

      if ("requiresEmailVerification" in payload && payload.requiresEmailVerification) {
        router.push("/verify");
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
        "Network error while creating your account. Please try again."
      );
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}

      <div className="space-y-1.5">
        <label
          htmlFor="signup-name"
          className="block text-[14px] font-semibold text-text"
        >
          Display name
        </label>
        <Input
          id="signup-name"
          type="text"
          autoComplete="name"
          placeholder="e.g., Aarav"
          hasError={Boolean(errors.displayName)}
          aria-describedby={errors.displayName ? "signup-name-error" : undefined}
          {...register("displayName")}
        />
        {errors.displayName ? (
          <p id="signup-name-error" className="text-[13px] text-danger">
            {errors.displayName.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signup-role"
          className="block text-[14px] font-semibold text-text"
        >
          I am signing up as a
        </label>
        <Select
          id="signup-role"
          hasError={Boolean(errors.role)}
          aria-describedby={errors.role ? "signup-role-error" : undefined}
          {...register("role")}
        >
          <option value="student">Student / Explorer</option>
          <option value="guardian">Parent / Guardian</option>
          <option value="mentor">Mentor / Instructor</option>
          <option value="provider">Organization / Provider</option>
        </Select>
        {errors.role ? (
          <p id="signup-role-error" className="text-[13px] text-danger">
            {errors.role.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signup-username"
          className="block text-[14px] font-semibold text-text"
        >
          Username
        </label>
        <Input
          id="signup-username"
          type="text"
          autoComplete="username"
          placeholder="e.g., aarav_01"
          hasError={Boolean(errors.username)}
          aria-describedby={errors.username ? "signup-username-error" : "signup-username-help"}
          {...register("username")}
        />
        <p id="signup-username-help" className="text-[13px] text-text-muted">
          Use 3–32 lowercase letters, numbers, dots, underscores, or hyphens.
        </p>
        {errors.username ? (
          <p id="signup-username-error" className="text-[13px] text-danger">
            {errors.username.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signup-password"
          className="block text-[14px] font-semibold text-text"
        >
          Password
        </label>
        <Input
          id="signup-password"
          type="password"
          autoComplete="new-password"
          hasError={Boolean(errors.password)}
          aria-describedby="signup-password-help"
          {...register("password")}
        />
        <p id="signup-password-help" className="text-[13px] text-text-muted">
          Use at least 8 characters including a letter and a number.
        </p>
        {errors.password ? (
          <p className="text-[13px] text-danger">{errors.password.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="signup-confirm-password"
          className="block text-[14px] font-semibold text-text"
        >
          Confirm password
        </label>
        <Input
          id="signup-confirm-password"
          type="password"
          autoComplete="new-password"
          hasError={Boolean(errors.confirmPassword)}
          aria-describedby={errors.confirmPassword ? "signup-confirm-error" : undefined}
          {...register("confirmPassword")}
        />
        {errors.confirmPassword ? (
          <p id="signup-confirm-error" className="text-[13px] text-danger">
            {errors.confirmPassword.message}
          </p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label className="flex min-h-[44px] cursor-pointer items-start gap-2.5 text-[14px] text-text">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 rounded border-border text-brand-900 focus:ring-brand-500"
            {...register("acceptedPrivacy")}
          />
          <span>
            I have read the{" "}
            <Link href="/safety" className="font-semibold text-brand-700 hover:underline">
              Child Safety &amp; Privacy Notice
            </Link>{" "}
            and understand accounts start with private defaults.
          </span>
        </label>
        {errors.acceptedPrivacy ? (
          <p className="text-[13px] text-danger">
            {errors.acceptedPrivacy.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
        Create account
      </Button>

      <p className="pt-2 text-center text-[14px] text-text-muted">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
