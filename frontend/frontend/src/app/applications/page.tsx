"use client";

import { api } from "@/lib/api";
import { ResourcePage } from "@/components/resource-page";

export default function ApplicationsPage() {
  return (
    <ResourcePage
      title="Applications"
      description="View and manage your job application records."
      endpoint={api.getApplications}
      columns={[
        "id",
        "job_id",
        "resume_id",
        "status",
        "submitted_at",
        "created_at",
      ]}
    />
  );
}