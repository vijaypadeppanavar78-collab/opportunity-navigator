import { LoadingState } from "@/components/feedback/state-views";

export default function DashboardLoading() {
  return (
    <div className="mx-auto max-w-content px-4 py-10 sm:px-6 lg:px-8">
      <LoadingState label="Loading your student dashboard..." />
    </div>
  );
}
