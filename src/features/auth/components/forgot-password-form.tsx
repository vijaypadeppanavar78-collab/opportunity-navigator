"use client";

import * as React from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  forgotPasswordSchema,
  type ForgotPasswordInput,
} from "@/features/auth/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";

export function ForgotPasswordForm() {
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotPasswordInput>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: "" },
  });

  async function onSubmit(values: ForgotPasswordInput) {
    setServerError(null);
    setSuccessMessage(null);
    try {
      const response = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      const payload = (await response.json()) as
        | { message?: string }
        | AppErrorResponse;

      if (!response.ok) {
        const errPayload = payload as AppErrorResponse;
        setServerError(
          errPayload.error?.message ?? "Could not send password reset email."
        );
        return;
      }

      setSuccessMessage(
        "message" in payload && payload.message
          ? payload.message
          : "If an account exists for that email, password reset instructions have been sent."
      );
    } catch {
      setServerError("Network error. Please try again.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}
      {successMessage ? <Alert tone="success">{successMessage}</Alert> : null}

      <div className="space-y-1.5">
        <label
          htmlFor="forgot-email"
          className="block text-[14px] font-semibold text-text"
        >
          Email address
        </label>
        <Input
          id="forgot-email"
          type="email"
          autoComplete="email"
          hasError={Boolean(errors.email)}
          {...register("email")}
        />
        {errors.email ? (
          <p className="text-[13px] text-danger">{errors.email.message}</p>
        ) : null}
      </div>

      <Button type="submit" size="lg" className="w-full" isLoading={isSubmitting}>
        Send reset link
      </Button>

      <p className="pt-2 text-center text-[14px] text-text-muted">
        <Link href="/login" className="font-semibold text-brand-700 hover:underline">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
