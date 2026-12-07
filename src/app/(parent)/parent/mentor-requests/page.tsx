import { redirect } from "next/navigation";
import { requirePageRole } from "@/lib/auth/session";

export const dynamic = "force-dynamic";

export default async function ParentMentorRequestsPage() {
  await requirePageRole("/parent/mentor-requests", ["guardian", "admin"]);
  redirect("/parent");
}
