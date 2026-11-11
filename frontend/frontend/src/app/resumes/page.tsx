"use client";

import { api } from "@/lib/api";
import { ResourcePage } from "@/components/resource-page";

export default function ResumesPage() {
  return (
    <ResourcePage
      title="My Resumes"
      description="View resumes uploaded to your DevJobBot account."
      endpoint={api.getResumes}
      columns={[
        "id",
        "filename",
        "file_type",
        "file_size",
        "created_at",
      ]}
    />
  );
}