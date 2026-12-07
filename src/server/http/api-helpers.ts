import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError, generateRequestId, toSafeErrorResponse } from "@/lib/errors/app-error";
import { logger } from "@/lib/logging/logger";
import { checkRateLimit, getClientIdentifier } from "@/lib/security/rate-limit";

export function formatZodFieldErrors(error: ZodError): Record<string, string[]> {
  const flattened = error.flatten().fieldErrors;
  const result: Record<string, string[]> = {};
  for (const [key, messages] of Object.entries(flattened)) {
    if (messages && messages.length > 0) {
      result[key] = messages;
    }
  }
  return result;
}

export function enforceAuthRateLimit(
  request: Request,
  action: string,
  limit = 10,
  windowMs = 60_000
) {
  const clientId = getClientIdentifier(request.headers);
  const result = checkRateLimit({
    key: `auth:${action}:${clientId}`,
    limit,
    windowMs,
  });

  if (!result.allowed) {
    throw new AppError({
      code: "RATE_LIMITED",
      message: `Too many requests. Please wait ${result.retryAfterSeconds} seconds before trying again.`,
    });
  }
}

export async function parseJsonBody<T>(request: Request): Promise<T> {
  try {
    return (await request.json()) as T;
  } catch {
    throw new AppError({
      code: "VALIDATION_ERROR",
      message: "Invalid request payload.",
    });
  }
}

export function handleApiError(error: unknown, routeName: string) {
  const requestId = generateRequestId();
  if (!(error instanceof AppError)) {
    logger.error("api.unhandled_error", {
      route: routeName,
      requestId,
      message: error instanceof Error ? error.message : "unknown",
    });
  }

  const { statusCode, body } = toSafeErrorResponse(error, requestId);
  return NextResponse.json(body, { status: statusCode });
}
