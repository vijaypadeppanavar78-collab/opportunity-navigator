import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { sanitizeRedirectPath } from "@/features/auth/schemas";
import { getHomeRouteForRole } from "@/lib/auth/permissions";
import { getCurrentSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next ? sanitizeRedirectPath(params.next) : undefined;

  if (!params.reason) {
    const sessionUser = await getCurrentSessionUser();
    if (sessionUser && sessionUser.account.status === "active") {
      redirect(nextPath ?? getHomeRouteForRole(sessionUser.account.role));
    }
  }

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue exploring your interests safely."
    >
      <LoginForm nextPath={nextPath} reason={params.reason} />
    </AuthShell>
  );
}
