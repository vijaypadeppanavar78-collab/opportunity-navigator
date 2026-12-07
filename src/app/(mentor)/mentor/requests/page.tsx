import { redirect } from "next/navigation";
import { requirePageRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function MentorRequestsPage() {
  await requirePageRole("/mentor/requests", ["mentor", "provider", "admin"]);
  redirect("/mentor");
}
