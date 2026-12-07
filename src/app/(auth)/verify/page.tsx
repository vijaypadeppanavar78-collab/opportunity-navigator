import Link from "next/link";
import { Alert } from "@/components/ui/alert";
import { AuthShell } from "@/features/auth/components/auth-shell";

export default function VerifyPage() {
  return (
    <AuthShell
      title="Account ready"
      subtitle="No email confirmation is required to use Opportunity Navigator."
    >
      <div className="space-y-4">
        <Alert tone="info" title="Sign in with your username">
          Accounts now use a username and password directly—no email verification step is needed.
        </Alert>
        <p className="text-[14px] text-text-muted">
          Continue to{" "}
          <Link href="/login" className="font-semibold text-brand-700 hover:underline">
            sign in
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
