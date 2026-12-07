import { AuthShell } from "@/features/auth/components/auth-shell";
import { SignupForm } from "@/features/auth/components/signup-form";

export default function SignupPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Start with basic account access. Age or grade details are only asked when needed."
    >
      <SignupForm />
    </AuthShell>
  );
}
