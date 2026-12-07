import { z } from "zod";
import { SELF_SIGNUP_ROLES } from "@/types/domain";

export const SYNTHETIC_EMAIL_DOMAIN = "users.opportunitynavigator.local";

export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .min(3, "Username must be at least 3 characters.")
  .max(32, "Username must be 32 characters or fewer.")
  .regex(
    /^[a-z0-9][a-z0-9._-]*[a-z0-9]$/,
    "Use lowercase letters, numbers, dots, underscores, or hyphens (start and end with a letter or number)."
  );

export function usernameToAuthEmail(identifier: string): string {
  const normalized = identifier.trim().toLowerCase();
  if (normalized.includes("@")) {
    return normalized;
  }
  return `${normalized}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

export function authEmailToDisplayIdentifier(email: string): string {
  const lower = email.toLowerCase();
  const suffix = `@${SYNTHETIC_EMAIL_DOMAIN}`;
  if (lower.endsWith(suffix)) {
    return email.slice(0, email.length - suffix.length);
  }
  return email;
}

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters long.")
  .max(72, "Password must be 72 characters or fewer.")
  .regex(/[A-Za-z]/, "Password must include at least one letter.")
  .regex(/[0-9]/, "Password must include at least one number.");

export const signUpSchema = z
  .object({
    displayName: z
      .string()
      .trim()
      .min(2, "Display name must be at least 2 characters.")
      .max(80, "Display name must be 80 characters or fewer."),
    username: usernameSchema,
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your password."),
    role: z.enum(SELF_SIGNUP_ROLES, {
      errorMap: () => ({ message: "Please select a valid account role." }),
    }),
    acceptedPrivacy: z.literal(true, {
      errorMap: () => ({
        message: "Please review and acknowledge the child safety and privacy notice.",
      }),
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type SignUpInput = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Enter your username.")
    .max(80, "Username must be 80 characters or fewer."),
  password: z.string().min(1, "Enter your password."),
  next: z.string().optional(),
});

export type SignInInput = z.infer<typeof signInSchema>;

export const forgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email("Enter a valid email address."),
});

export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z
  .object({
    password: passwordSchema,
    confirmPassword: z.string().min(1, "Confirm your new password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const deletionRequestSchema = z.object({
  confirmation: z
    .string()
    .trim()
    .superRefine((value, ctx) => {
      if (value !== "DELETE") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'Type "DELETE" to confirm your account deletion request.',
        });
      }
    }),
});

export type DeletionRequestInput = z.infer<typeof deletionRequestSchema>;

/**
 * Allows only relative internal paths so auth redirects cannot become open redirects.
 */
export function sanitizeRedirectPath(
  candidate: string | null | undefined,
  fallback = "/dashboard"
): string {
  if (!candidate) return fallback;
  const trimmed = candidate.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return fallback;
  }
  return trimmed;
}
