import { createBrowserClient } from "@supabase/ssr";
import { getPublicEnv } from "@/lib/config/env";
import { AppError } from "@/lib/errors/app-error";

export function createSupabaseBrowserClient() {
  const env = getPublicEnv();
  if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.NEXT_PUBLIC_SUPABASE_ANON_KEY) {
    throw new AppError({
      code: "CONFIGURATION_ERROR",
      message: "Authentication service is not configured yet.",
    });
  }

  return createBrowserClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}
