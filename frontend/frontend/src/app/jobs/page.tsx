"use client";

import { api } from "@/lib/api";
import { ResourcePage } from "@/components/resource-page";

export default function JobsPage() {
  return (
    <ResourcePage
      title="Discovered Jobs"
      description="Explore opportunities collected by your job discovery service."
      endpoint={api.getJobs}
      columns={[
        "id",
        "title",
        "company",
        "location",
        "source",
        "created_at",
      ]}
    />
  );
}