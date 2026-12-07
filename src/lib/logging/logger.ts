const SENSITIVE_KEYS = new Set([
  "password",
  "pass",
  "token",
  "access_token",
  "refresh_token",
  "secret",
  "authorization",
  "cookie",
  "servicerolekey",
  "supabase_service_role_key",
  "api_key",
  "apikey",
]);

function scrubValue(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[truncated]";
  if (value === null || value === undefined) return value;
  if (typeof value !== "object") return value;
  if (Array.isArray(value)) {
    return value.map((item) => scrubValue(item, depth + 1));
  }

  const output: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (SENSITIVE_KEYS.has(key.toLowerCase())) {
      output[key] = "[redacted]";
    } else {
      output[key] = scrubValue(entry, depth + 1);
    }
  }
  return output;
}

type LogLevel = "info" | "warn" | "error";

function emitLog(level: LogLevel, event: string, context?: Record<string, unknown>) {
  const payload = {
    timestamp: new Date().toISOString(),
    level,
    event,
    ...(context ? { context: scrubValue(context) } : {}),
  };

  const line = JSON.stringify(payload);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.info(line);
  }
}

export const logger = {
  info(event: string, context?: Record<string, unknown>) {
    emitLog("info", event, context);
  },
  warn(event: string, context?: Record<string, unknown>) {
    emitLog("warn", event, context);
  },
  error(event: string, context?: Record<string, unknown>) {
    emitLog("error", event, context);
  },
};
