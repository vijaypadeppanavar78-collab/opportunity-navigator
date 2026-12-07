"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function SignOutButton({
  variant = "secondary",
}: {
  variant?: "primary" | "secondary" | "ghost";
}) {
  const router = useRouter();
  const [isPending, setIsPending] = React.useState(false);

  async function handleSignOut() {
    setIsPending(true);
    try {
      await fetch("/api/auth/signout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setIsPending(false);
    }
  }

  return (
    <Button variant={variant} onClick={handleSignOut} isLoading={isPending}>
      Sign out
    </Button>
  );
}
