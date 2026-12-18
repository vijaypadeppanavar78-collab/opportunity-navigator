import { redirect } from "next/navigation";
import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignupForm } from "@/features/auth/components/signup-form";
import { getHomeRouteForRole } from "@/lib/auth/permissions";
import { getCurrentSessionUser } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function SignupPage() {
  const sessionUser = await getCurrentSessionUser();
  if (sessionUser && sessionUser.account.status === "active") {
    redirect(getHomeRouteForRole(sessionUser.account.role));
  }

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start with basic account access. Age or grade details are only asked when needed."
    >
      <SignupForm />
    </AuthShell>
  );
}
