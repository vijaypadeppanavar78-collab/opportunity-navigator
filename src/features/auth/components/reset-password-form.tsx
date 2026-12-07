"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  resetPasswordSchema,
  type ResetPasswordInput,
} from "@/features/auth/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";

export function ResetPasswordForm() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [completed, setCompleted] = React.useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetPasswordInput>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: "", confirmPassword: "" },
  });

  async function onSubmit(values: ResetPasswordInput) {
    setServerError(null);
    try {
      const response = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const errPayload = (await response.json()) as AppErrorResponse;
        setServerError(
          errPayload.error?.message ?? "Could not update your password."
        );
        return;
      }

      setCompleted(true);
      router.push("/dashboard");
      router.refresh();
    } catch {
      setServerError("Network error while updating your password.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}
      {completed ? (
        <Alert tone="success">
          Password updated. Redirecting you to your account...
        </Alert>
      ) : null}

      <div className="space-y-1.5">
        <label
          htmlFor="reset-password"
          className="block text-[14px] font-semibold text-text"
        >
          New password
        </label>
        <Input
          id="reset-password"
          type="password"
          autoComplete="new-password"
          hasError={Boolean(errors.password)}
          {...register("password")}
        />
        {errors.password ? (
          <p className="text-[13px] text-danger">{errors.password.message}</p>
        ) : null}
      </div>

      <div className="space-y-1.5">
        <label
          htmlFor="reset-confirm"
          className="block text-[14px] font-semibold text-text"
        >
          Confirm new password
        </label>
        <Input
          id="reset-confirm"
          type="password"
          autoComplete="new-password"
          hasError={Boolean(errors.confirmPassword)}
          {...register("confirmPassword")}
        />
        {errors.confirmPassword ? (
          <p className="text-[13px] text-danger">
            {errors.confirmPassword.message}
          </p>
        ) : null}
      </div>

      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
        Update password
      </Button>

      <p className="pt-2 text-center text-[14px] text-text-muted">
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
