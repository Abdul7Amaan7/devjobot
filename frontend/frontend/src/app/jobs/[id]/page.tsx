
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { api, type Job } from "@/lib/api";
import JobDetails from "@/components/jobs/JobDetails";
import { DashboardLayout } from "@/components/dashboard-layout";

export default function JobDetailsPage() {
  const params = useParams<{ id: string }>();

  const jobId = Number(params.id);

  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function fetchJob() {
      if (
        !Number.isInteger(jobId) ||
        jobId <= 0
      ) {
        setError("Invalid job ID.");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const result = await api.getJob(jobId);

        if (active) {
          setJob(result);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load job details.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void fetchJob();

    return () => {
      active = false;
    };
  }, [jobId]);

  return (
    <DashboardLayout>
        <div className="space-y-6">
      <div>
        <Link
          href="/jobs"
          className="inline-flex text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          ← Back to Jobs
        </Link>
      </div>

      {loading && (
        <div className="rounded-xl border border-gray-200 bg-white py-16 text-center">
          <p className="text-sm text-gray-500">
            Loading job details...
          </p>
        </div>
      )}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-white p-6">
          <h2 className="font-semibold text-red-700">
            Unable to load job
          </h2>

          <p className="mt-2 text-sm text-red-600">
            {error}
          </p>

          <Link
            href="/jobs"
            className="mt-4 inline-block text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            Return to jobs
          </Link>
        </div>
      )}

      {!loading && !error && job && (
        <JobDetails job={job} />
      )}
    </div>
    </DashboardLayout>
    
  );
}
