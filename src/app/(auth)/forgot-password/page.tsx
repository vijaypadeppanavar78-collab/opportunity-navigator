import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { AuthShell } from "@/features/auth/components/auth-shell";

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      title="Sign in with your username"
      subtitle="Email-based password recovery is disabled."
    >
      <div className="space-y-4">
        <Alert tone="info" title="No email recovery required">
          Accounts use a username and password without email storage. If you forgot your
          password, return to sign up to create a fresh account.
        </Alert>
        <p className="text-[14px] text-text-muted">
          <Link href="/login" className="font-semibold text-brand-700 hover:underline">
            Back to sign in
          </Link>{" "}
          or{" "}
          <Link href="/signup" className="font-semibold text-brand-700 hover:underline">
            create a new account
          </Link>
          .
        </p>
      </div>
    </AuthShell>
  );
}
