
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  api,
  Application,
  ApplicationDetail,
  ApplicationStatus,
  Job,
  normalizeList,
} from "@/lib/api";

import { DashboardLayout } from "@/components/dashboard-layout";

const TRACKER_STATUSES: ApplicationStatus[] = [
  "SHORTLISTED",
  "READY_FOR_REVIEW",
  "SUBMISSION_IN_PROGRESS",
  "SUBMITTED",
  "INTERVIEW",
  "REJECTED",
  "FAILED",
];

const statusColors: Record<string, string> = {
  SHORTLISTED: "border-indigo-300 bg-indigo-50",
  READY_FOR_REVIEW: "border-purple-300 bg-purple-50",
  SUBMISSION_IN_PROGRESS: "border-yellow-300 bg-yellow-50",
  SUBMITTED: "border-green-300 bg-green-50",
  INTERVIEW: "border-teal-300 bg-teal-50",
  REJECTED: "border-red-300 bg-red-50",
  FAILED: "border-orange-300 bg-orange-50",
};

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString();
}

export default function TrackerPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selected, setSelected] =
    useState<ApplicationDetail | null>(null);

  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [error, setError] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [applicationData, jobData] = await Promise.all([
        api.getApplications(),
        api.getJobs(),
      ]);

      setApplications(
        normalizeList<Application>(applicationData),
      );

      setJobs(normalizeList<Job>(jobData));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load tracker data.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function getJob(jobId: number) {
    return jobs.find((job) => job.id === jobId);
  }

  async function openHistory(applicationId: number) {
    setDetailLoading(true);
    setSelected(null);

    try {
      const detail = await api.getApplication(applicationId);
      setSelected(detail);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load application history.",
      );
    } finally {
      setDetailLoading(false);
    }
  }

  const countByStatus = (status: ApplicationStatus) =>
    applications.filter(
      (application) => application.status === status,
    ).length;

  return (
    <DashboardLayout>
      <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Application Tracker
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Monitor application progress, interviews, and rejections.
          </p>
        </div>

        <button
          onClick={() => void loadData()}
          className="rounded-lg border border-gray-300 px-4 py-2 text-sm hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800"
        >
          Refresh
        </button>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <p className="py-10 text-center text-gray-500">
          Loading tracker...
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {TRACKER_STATUSES.map((status) => (
              <div
                key={status}
                className={`rounded-xl border p-4 ${
                  statusColors[status] ||
                  "border-gray-200 bg-white"
                }`}
              >
                <p className="text-xs font-semibold text-gray-600">
                  {status.replaceAll("_", " ")}
                </p>

                <p className="mt-2 text-2xl font-bold text-gray-900">
                  {countByStatus(status)}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-6">
            {TRACKER_STATUSES.map((status) => {
              const records = applications.filter(
                (application) => application.status === status,
              );

              if (records.length === 0) return null;

              return (
                <section key={status}>
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="font-semibold text-gray-900 dark:text-white">
                      {status.replaceAll("_", " ")}
                    </h2>

                    <span className="text-sm text-gray-500">
                      {records.length} record(s)
                    </span>
                  </div>

                  <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                    {records.map((application) => {
                      const job = getJob(application.job_id);

                      return (
                        <div
                          key={application.id}
                          className="rounded-xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-gray-900"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <h3 className="font-semibold text-gray-900 dark:text-white">
                                {job?.title ||
                                  `Job #${application.job_id}`}
                              </h3>

                              <p className="mt-1 text-sm text-gray-500">
                                {job?.company || "Company unavailable"}
                              </p>
                            </div>

                            <span className="rounded-full bg-gray-100 px-2 py-1 text-xs text-gray-700">
                              #{application.id}
                            </span>
                          </div>

                          <div className="mt-4 space-y-2 text-sm text-gray-500">
                            <p>
                              Location: {job?.location || "—"}
                            </p>

                            <p>
                              Created:{" "}
                              {formatDate(application.created_at)}
                            </p>

                            <p>
                              Submitted:{" "}
                              {formatDate(application.submitted_at)}
                            </p>
                          </div>

                          <div className="mt-5 flex items-center justify-between">
                            {job?.job_url ? (
                              <a
                                href={job.job_url}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm font-medium text-blue-600 hover:underline"
                              >
                                Job posting
                              </a>
                            ) : (
                              <span />
                            )}

                            <button
                              onClick={() =>
                                void openHistory(application.id)
                              }
                              className="rounded-lg bg-gray-900 px-3 py-2 text-sm text-white hover:bg-gray-700 dark:bg-gray-700"
                            >
                              View history
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {applications.length === 0 && (
            <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center dark:border-gray-700">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                No applications to track
              </h3>
              <p className="mt-2 text-sm text-gray-500">
                Shortlist a job and add it to Applications to begin tracking.
              </p>
            </div>
          )}
        </>
      )}

      {detailLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="rounded-xl bg-white p-6 dark:bg-gray-900">
            Loading history...
          </div>
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
          <div className="mx-auto my-8 max-w-2xl rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Application History
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  Application #{selected.id}
                </p>
              </div>

              <button
                onClick={() => setSelected(null)}
                className="rounded-lg border border-gray-300 px-3 py-1 text-sm dark:border-gray-700"
              >
                Close
              </button>
            </div>

            <div className="mt-6 space-y-5">
              {selected.logs?.length ? (
                selected.logs.map((log) => (
                  <div
                    key={log.id}
                    className="relative border-l-2 border-blue-500 pl-5"
                  >
                    <div className="absolute -left-[6px] top-1 h-2.5 w-2.5 rounded-full bg-blue-500" />

                    <p className="font-semibold text-gray-900 dark:text-white">
                      {log.event_type.replaceAll("_", " ")}
                    </p>

                    <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">
                      {log.message}
                    </p>

                    {(log.old_status || log.new_status) && (
                      <p className="mt-1 text-xs text-gray-500">
                        {log.old_status || "NEW"} →{" "}
                        {log.new_status || "—"}
                      </p>
                    )}

                    <p className="mt-2 text-xs text-gray-400">
                      {formatDate(log.created_at)}
                    </p>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">
                  No history recorded yet.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
    </DashboardLayout>
  );
}
