
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  api,
  Application,
  ApplicationDetail,
  ApplicationLog,
  ApplicationStatus,
  Job,
  Resume,
  normalizeList,
} from "@/lib/api";
import { DashboardLayout } from "@/components/dashboard-layout";

const STATUSES: ApplicationStatus[] = [
  "DISCOVERED",
  "ANALYZED",
  "SHORTLISTED",
  "READY_FOR_REVIEW",
  "SUBMISSION_IN_PROGRESS",
  "SUBMITTED",
  "INTERVIEW",
  "REJECTED",
  "FAILED",
];

const statusColors: Record<string, string> = {
  DISCOVERED: "bg-gray-100 text-gray-700",
  ANALYZED: "bg-blue-100 text-blue-700",
  SHORTLISTED: "bg-indigo-100 text-indigo-700",
  READY_FOR_REVIEW: "bg-purple-100 text-purple-700",
  SUBMISSION_IN_PROGRESS: "bg-yellow-100 text-yellow-800",
  SUBMITTED: "bg-green-100 text-green-700",
  INTERVIEW: "bg-teal-100 text-teal-700",
  REJECTED: "bg-red-100 text-red-700",
  FAILED: "bg-orange-100 text-orange-700",
};

function formatDate(value?: string | null) {
  if (!value) return "—";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "—";

  return date.toLocaleString();
}

function StatusBadge({ status }: { status: string }) {
  return (
    <span
      className={`inline-flex rounded-full px-3 py-1 text-xs font-semibold ${
        statusColors[status] || "bg-gray-100 text-gray-700"
      }`}
    >
      {status.replaceAll("_", " ")}
    </span>
  );
}

export default function ApplicationsPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);

  const [selected, setSelected] =
    useState<ApplicationDetail | null>(null);
  const [selectedJob, setSelectedJob] =
    useState<Job | null>(null);
  const [selectedResume, setSelectedResume] =
    useState<Resume | null>(null);

  const [filter, setFilter] = useState("ALL");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [error, setError] = useState("");
  const [detailError, setDetailError] = useState("");

  const loadApplications = useCallback(async () => {
    setLoading(true);
    setError("");

    try {
      const [applicationData, jobData, resumeData] =
        await Promise.all([
          api.getApplications(),
          api.getJobs(),
          api.getResumes(),
        ]);

      setApplications(
        normalizeList<Application>(applicationData),
      );
      setJobs(normalizeList<Job>(jobData));
      setResumes(normalizeList<Resume>(resumeData));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load applications.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadApplications();
  }, [loadApplications]);

  const getJob = (jobId: number) =>
    jobs.find((job) => job.id === jobId);

  const getResume = (resumeId: number) =>
    resumes.find((resume) => resume.id === resumeId);

  const filteredApplications = applications.filter(
    (application) => {
      const matchesStatus =
        filter === "ALL" || application.status === filter;

      const job = getJob(application.job_id);

      const searchText = [
        job?.title,
        job?.company,
        job?.location,
        application.status,
        String(application.id),
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return (
        matchesStatus &&
        searchText.includes(search.toLowerCase())
      );
    },
  );

  async function openDetails(applicationId: number) {
    setDetailLoading(true);
    setDetailError("");
    setSelected(null);
    setSelectedJob(null);
    setSelectedResume(null);

    try {
      const detail = await api.getApplication(applicationId);

      setSelected(detail);

      const [jobResult, resumeResult] = await Promise.allSettled([
        api.getJob(detail.job_id),
        api.getResume(detail.resume_id),
      ]);

      if (jobResult.status === "fulfilled") {
        setSelectedJob(jobResult.value);
      }

      if (resumeResult.status === "fulfilled") {
        setSelectedResume(resumeResult.value);
      }
    } catch (err) {
      setDetailError(
        err instanceof Error
          ? err.message
          : "Unable to load application details.",
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function changeStatus(
    applicationId: number,
    newStatus: ApplicationStatus,
  ) {
    setUpdating(true);
    setError("");

    try {
      await api.updateApplication(applicationId, {
        status: newStatus,
      });

      await loadApplications();

      if (selected?.id === applicationId) {
        await openDetails(applicationId);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to update application status.",
      );
    } finally {
      setUpdating(false);
    }
  }

  const counts = STATUSES.reduce(
    (result, status) => {
      result[status] = applications.filter(
        (item) => item.status === status,
      ).length;

      return result;
    },
    {} as Record<string, number>,
  );

  return (
    <DashboardLayout>
      <div className="space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
            Applications
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Manage your shortlisted jobs and application progress.
          </p>
        </div>

        <button
          onClick={() => void loadApplications()}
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

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-5">
        {[
          { label: "Total", value: applications.length },
          { label: "Shortlisted", value: counts.SHORTLISTED },
          { label: "Submitted", value: counts.SUBMITTED },
          { label: "Interviews", value: counts.INTERVIEW },
          { label: "Rejected", value: counts.REJECTED },
        ].map((item) => (
          <div
            key={item.label}
            className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900"
          >
            <p className="text-sm text-gray-500">
              {item.label}
            </p>
            <p className="mt-2 text-2xl font-bold text-gray-900 dark:text-white">
              {item.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-3 md:flex-row">
        <input
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search job title, company, or application ID..."
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />

        <select
          value={filter}
          onChange={(event) => setFilter(event.target.value)}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        >
          <option value="ALL">All statuses</option>
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {status.replaceAll("_", " ")}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <p className="py-10 text-center text-gray-500">
          Loading applications...
        </p>
      ) : filteredApplications.length === 0 ? (
        <div className="rounded-xl border border-dashed border-gray-300 p-10 text-center dark:border-gray-700">
          <h3 className="font-semibold text-gray-800 dark:text-white">
            No applications found
          </h3>
          <p className="mt-2 text-sm text-gray-500">
            Add a shortlisted job from your matching results to get started.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
          <table className="w-full min-w-[850px] text-left text-sm">
            <thead className="bg-gray-50 text-gray-600 dark:bg-gray-900 dark:text-gray-400">
              <tr>
                <th className="p-4">Job</th>
                <th className="p-4">Company</th>
                <th className="p-4">Resume</th>
                <th className="p-4">Status</th>
                <th className="p-4">Created</th>
                <th className="p-4">Actions</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {filteredApplications.map((application) => {
                const job = getJob(application.job_id);
                const resume = getResume(application.resume_id);

                return (
                  <tr
                    key={application.id}
                    className="text-gray-700 dark:text-gray-300"
                  >
                    <td className="p-4">
                      <p className="font-medium text-gray-900 dark:text-white">
                        {job?.title || `Job #${application.job_id}`}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Application #{application.id}
                      </p>
                    </td>

                    <td className="p-4">
                      {job?.company || "—"}
                    </td>

                    <td className="p-4">
                      {resume?.filename ||
                        `Resume #${application.resume_id}`}
                    </td>

                    <td className="p-4">
                      <StatusBadge status={application.status} />
                    </td>

                    <td className="p-4">
                      {formatDate(application.created_at)}
                    </td>

                    <td className="p-4">
                      <button
                        onClick={() =>
                          void openDetails(application.id)
                        }
                        className="font-medium text-blue-600 hover:underline"
                      >
                        View details
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {detailLoading && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/40">
          <div className="rounded-xl bg-white p-6 dark:bg-gray-900">
            Loading application details...
          </div>
        </div>
      )}

      {detailError && (
        <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {detailError}
        </div>
      )}

      {selected && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/50 p-4">
          <div className="mx-auto my-8 max-w-3xl rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-xl font-bold text-gray-900 dark:text-white">
                  Application Details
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

            <div className="mt-6 grid gap-4 md:grid-cols-2">
              <div>
                <p className="text-xs text-gray-500">Job title</p>
                <p className="mt-1 font-medium text-gray-900 dark:text-white">
                  {selectedJob?.title || `Job #${selected.job_id}`}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Company</p>
                <p className="mt-1 font-medium text-gray-900 dark:text-white">
                  {selectedJob?.company || "—"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Location</p>
                <p className="mt-1 text-gray-900 dark:text-white">
                  {selectedJob?.location || "—"}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Resume</p>
                <p className="mt-1 text-gray-900 dark:text-white">
                  {selectedResume?.filename ||
                    `Resume #${selected.resume_id}`}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Created</p>
                <p className="mt-1 text-gray-900 dark:text-white">
                  {formatDate(selected.created_at)}
                </p>
              </div>

              <div>
                <p className="text-xs text-gray-500">Submitted</p>
                <p className="mt-1 text-gray-900 dark:text-white">
                  {formatDate(selected.submitted_at)}
                </p>
              </div>
            </div>

            {selectedJob?.job_url && (
              <a
                href={selectedJob.job_url}
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-block text-sm font-medium text-blue-600 hover:underline"
              >
                Open original job posting
              </a>
            )}

            <div className="mt-6 border-t border-gray-200 pt-5 dark:border-gray-800">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Update application status
              </h3>

              <div className="mt-3 flex flex-wrap items-center gap-3">
                <select
                  value={selected.status}
                  disabled={updating}
                  onChange={(event) =>
                    void changeStatus(
                      selected.id,
                      event.target.value as ApplicationStatus,
                    )
                  }
                  className="rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                >
                  {STATUSES.map((status) => (
                    <option key={status} value={status}>
                      {status.replaceAll("_", " ")}
                    </option>
                  ))}
                </select>

                {updating && (
                  <span className="text-sm text-gray-500">
                    Updating...
                  </span>
                )}
              </div>
            </div>

            <div className="mt-6 border-t border-gray-200 pt-5 dark:border-gray-800">
              <h3 className="font-semibold text-gray-900 dark:text-white">
                Application history
              </h3>

              {selected.logs?.length ? (
                <div className="mt-4 space-y-4">
                  {selected.logs.map((log: ApplicationLog) => (
                    <div
                      key={log.id}
                      className="border-l-2 border-blue-500 pl-4"
                    >
                      <p className="font-medium text-gray-900 dark:text-white">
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

                      <p className="mt-1 text-xs text-gray-400">
                        {formatDate(log.created_at)}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="mt-3 text-sm text-gray-500">
                  No history available.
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
