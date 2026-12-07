export type ErrorCode =
  | "VALIDATION_ERROR"
  | "AUTH_REQUIRED"
  | "AUTH_INVALID"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "RATE_LIMITED"
  | "DEPENDENCY_UNAVAILABLE"
  | "CONFIGURATION_ERROR"
  | "INTERNAL_ERROR";

export type AppErrorResponse = {
  error: {
    code: ErrorCode;
    message: string;
    requestId?: string;
    fieldErrors?: Record<string, string[]>;
  };
};

export class AppError extends Error {
  public readonly code: ErrorCode;
  public readonly statusCode: number;
  public readonly fieldErrors?: Record<string, string[]>;
  public readonly requestId: string;

  constructor(options: {
    code: ErrorCode;
    message: string;
    statusCode?: number;
    fieldErrors?: Record<string, string[]>;
    requestId?: string;
    cause?: unknown;
  }) {
    super(options.message, { cause: options.cause });
    this.name = "AppError";
    this.code = options.code;
    this.statusCode = options.statusCode ?? mapCodeToStatus(options.code);
    this.fieldErrors = options.fieldErrors;
    this.requestId = options.requestId ?? generateRequestId();
  }
}

export function generateRequestId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `req_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

export function mapCodeToStatus(code: ErrorCode): number {
  switch (code) {
    case "VALIDATION_ERROR":
      return 400;
    case "AUTH_REQUIRED":
    case "AUTH_INVALID":
      return 401;
    case "FORBIDDEN":
      return 403;
    case "NOT_FOUND":
      return 404;
    case "CONFLICT":
      return 409;
    case "RATE_LIMITED":
      return 429;
    case "DEPENDENCY_UNAVAILABLE":
    case "CONFIGURATION_ERROR":
      return 503;
    case "INTERNAL_ERROR":
    default:
      return 500;
  }
}

/**
 * Converts unknown errors into a safe, user-facing AppErrorResponse.
 * Never exposes stack traces, SQL errors, or internal secrets.
 */
export function toSafeErrorResponse(
  error: unknown,
  fallbackRequestId?: string
): { statusCode: number; body: AppErrorResponse } {
  if (error instanceof AppError) {
    return {
      statusCode: error.statusCode,
      body: {
        error: {
          code: error.code,
          message: error.message,
          requestId: error.requestId,
          ...(error.fieldErrors ? { fieldErrors: error.fieldErrors } : {}),
        },
      },
    };
  }

  return {
    statusCode: 500,
    body: {
      error: {
        code: "INTERNAL_ERROR",
        message: "Something went wrong. Please try again in a moment.",
        requestId: fallbackRequestId ?? generateRequestId(),
      },
    },
  };
}
