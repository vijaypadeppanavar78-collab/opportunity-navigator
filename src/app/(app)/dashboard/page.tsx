import { AppShell } from "@/components/layout/app-shell";
import { StudentDashboard } from "@/features/dashboard/components/student-dashboard";
import { requirePageSessionUser } from "@/lib/auth/session";
import { getStudentDashboardData } from "@/server/services/dashboard-service";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const sessionUser = await requirePageSessionUser("/dashboard");
  const dashboardData = await getStudentDashboardData(sessionUser);

  return (
    <AppShell displayName={sessionUser.account.displayName}>
      <StudentDashboard initialData={dashboardData} />
    </AppShell>
  );
}
