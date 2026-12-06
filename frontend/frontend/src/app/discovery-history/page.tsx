
"use client";

import { api } from "@/lib/api";
import { ResourcePage } from "@/components/resource-page";

export default function DiscoveryHistoryPage() {
  return (
    <ResourcePage
      title="Discovery History"
      description="Monitor scheduled job discovery and matching executions."
      endpoint={api.getSchedulerRuns}
      columns={[
        "id",
        "task_name",
        "status",
        "jobs_analyzed",
        "jobs_shortlisted",
        "jobs_skipped",
        "started_at",
        "finished_at",
      ]}
    />
  );
}
