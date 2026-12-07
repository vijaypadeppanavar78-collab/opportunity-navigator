"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  deletionRequestSchema,
  type DeletionRequestInput,
} from "@/features/auth/schemas";
import type { AppErrorResponse } from "@/lib/errors/app-error";

export function DeletionRequestForm() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<DeletionRequestInput>({
    resolver: zodResolver(deletionRequestSchema),
    defaultValues: { confirmation: "" },
  });

  async function onSubmit(values: DeletionRequestInput) {
    setServerError(null);
    try {
      const response = await fetch("/api/auth/deletion-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(values),
      });

      if (!response.ok) {
        const errPayload = (await response.json()) as AppErrorResponse;
        setServerError(
          errPayload.error?.message ?? "Could not submit deletion request."
        );
        return;
      }

      router.push("/login?reason=account_inactive");
      router.refresh();
    } catch {
      setServerError("Network error while submitting deletion request.");
    }
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}

      <div className="space-y-1.5">
        <label
          htmlFor="deletion-confirmation"
          className="block text-[14px] font-semibold text-text"
        >
          Type <span className="font-mono">DELETE</span> to confirm your deletion request
        </label>
        <Input
          id="deletion-confirmation"
          type="text"
          hasError={Boolean(errors.confirmation)}
          {...register("confirmation")}
        />
        {errors.confirmation ? (
          <p className="text-[13px] text-danger">{errors.confirmation.message}</p>
        ) : null}
      </div>

      <Button type="submit" variant="destructive" isLoading={isSubmitting}>
        Request account deletion
      </Button>
    </form>
  );
}
