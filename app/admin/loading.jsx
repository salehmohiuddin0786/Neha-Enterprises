import { DashboardSkeleton } from "@/components/ui/LoadingSystem";

export default function AdminLoading() {
  return (
    <div className="min-h-screen bg-surface-container p-4 sm:p-6">
      <DashboardSkeleton cardCount={8} />
    </div>
  );
}
