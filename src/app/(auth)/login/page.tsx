import { AuthShell } from "@/features/auth/components/auth-shell";
import { LoginForm } from "@/features/auth/components/login-form";
import { sanitizeRedirectPath } from "@/features/auth/schemas";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; reason?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next ? sanitizeRedirectPath(params.next) : undefined;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to continue exploring your interests safely."
    >
      <LoginForm nextPath={nextPath} reason={params.reason} />
    </AuthShell>
  );
}
