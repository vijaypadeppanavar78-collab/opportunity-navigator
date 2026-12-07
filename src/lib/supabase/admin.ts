import { createClient } from "@supabase/supabase-js";
import { getServerEnv } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";

export function createSupabaseAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseAdminClient() must never run in the browser.");
  }

  const env = getServerEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Server database credentials are not configured yet.",
    });
  }

  return createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
