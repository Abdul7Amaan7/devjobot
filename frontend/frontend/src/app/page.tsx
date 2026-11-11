
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

import {
  api,
  normalizeList,
  type Job,
  type Application,
  type ScheduledRun,
} from "@/lib/api";

import { DashboardLayout } from "@/components/dashboard-layout";

/* -------------------------------------------------------------------------- */
/* Helpers                                                                    */
/* -------------------------------------------------------------------------- */

function formatDate(value?: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(value?: string | null): string {
  if (!value) return "Not available";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) {
    return "Not available";
  }

  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function getTimestamp(value?: string | null): number {
  if (!value) return 0;

  const timestamp = new Date(value).getTime();

  return Number.isNaN(timestamp) ? 0 : timestamp;
}

function normalizeStatus(status?: string | null): string {
  return (status || "UNKNOWN").trim().toUpperCase();
}

function formatStatus(status?: string | null): string {
  return normalizeStatus(status)
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getStatusClass(status?: string | null): string {
  return normalizeStatus(status)
    .toLowerCase()
    .replace(/[^a-z0-9-]/g, "-");
}

function getInitial(company?: string | null): string {
  return company?.trim().charAt(0).toUpperCase() || "J";
}

function getCompanyName(company?: string | null): string {
  return company?.trim() || "Company not specified";
}

function getJobTitle(title?: string | null): string {
  return title?.trim() || "Untitled position";
}

function getLocation(location?: string | null): string {
  return location?.trim() || "Location not specified";
}

/* -------------------------------------------------------------------------- */
/* Reusable Components                                                        */
/* -------------------------------------------------------------------------- */

function StatCard({
  label,
  value,
  description,
}: {
  label: string;
  value: number;
  description: string;
}) {
  return (
    <div className="stat-card">
      <span className="stat-label">{label}</span>

      <strong className="stat-value">{value.toLocaleString("en-IN")}</strong>

      <span className="stat-description">{description}</span>
    </div>
  );
}

function SectionHeading({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description: string;
  href: string;
  linkLabel: string;
}) {
  return (
    <div className="panel-heading">
      <div>
        <h2>{title}</h2>
        <p>{description}</p>
      </div>

      <Link href={href} className="text-link">
        {linkLabel}
      </Link>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return <div className="empty-state">{message}</div>;
}

/* -------------------------------------------------------------------------- */
/* Dashboard Page                                                             */
/* -------------------------------------------------------------------------- */

export default function DashboardPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [runs, setRuns] = useState<ScheduledRun[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [todayLabel, setTodayLabel] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  /* ------------------------------------------------------------------------ */
  /* Load Dashboard Data                                                      */
  /* ------------------------------------------------------------------------ */

  useEffect(() => {
    let isMounted = true;

    async function loadDashboard() {
      setLoading(true);
      setError("");

      setTodayLabel(
        new Date().toLocaleDateString("en-IN", {
          weekday: "long",
          day: "numeric",
          month: "long",
          year: "numeric",
        }),
      );

      const errors: string[] = [];

      try {
        const results = await Promise.allSettled([
          api.getJobs(),
          api.getApplications(),
          api.getSchedulerRuns(),
        ]);

        if (!isMounted) return;

        const [jobsResult, applicationsResult, runsResult] = results;

        /* Jobs */

        if (jobsResult.status === "fulfilled") {
          setJobs(normalizeList<Job>(jobsResult.value));
        } else {
          setJobs([]);
          errors.push("Unable to load jobs.");
        }

        /* Applications */

        if (applicationsResult.status === "fulfilled") {
          setApplications(
            normalizeList<Application>(applicationsResult.value),
          );
        } else {
          setApplications([]);
          errors.push("Unable to load applications.");
        }

        /* Scheduler Runs */

        if (runsResult.status === "fulfilled") {
          setRuns(normalizeList<ScheduledRun>(runsResult.value));
        } else {
          setRuns([]);
          errors.push("Unable to load scheduler activity.");
        }

        setError(errors.join(" "));
      } catch (err) {
        if (!isMounted) return;

        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong while loading the dashboard.",
        );
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    }

    loadDashboard();

    return () => {
      isMounted = false;
    };
  }, [retryCount]);

  /* ------------------------------------------------------------------------ */
  /* Application Statistics                                                   */
  /* ------------------------------------------------------------------------ */

  const shortlisted = applications.filter(
    (application) =>
      normalizeStatus(application.status) === "SHORTLISTED",
  ).length;

  const submitted = applications.filter(
    (application) =>
      normalizeStatus(application.status) === "SUBMITTED",
  ).length;

  const interviews = applications.filter(
    (application) =>
      normalizeStatus(application.status) === "INTERVIEW",
  ).length;

  /* ------------------------------------------------------------------------ */
  /* Recent Jobs                                                              */
  /* ------------------------------------------------------------------------ */

  const recentJobs = [...jobs]
    .sort(
      (a, b) =>
        getTimestamp(b.created_at) - getTimestamp(a.created_at),
    )
    .slice(0, 5);

  /* ------------------------------------------------------------------------ */
  /* Recent Applications                                                      */
  /* ------------------------------------------------------------------------ */

  const recentApplications = [...applications]
    .sort((a, b) => {
      const dateA = getTimestamp(a.updated_at || a.created_at);
      const dateB = getTimestamp(b.updated_at || b.created_at);

      return dateB - dateA;
    })
    .slice(0, 5);

  /* ------------------------------------------------------------------------ */
  /* Latest Scheduler Run                                                    */
  /* ------------------------------------------------------------------------ */

  const latestRun = [...runs].sort(
    (a, b) =>
      getTimestamp(b.started_at) - getTimestamp(a.started_at),
  )[0];

  /* ------------------------------------------------------------------------ */
  /* Retry Handler                                                            */
  /* ------------------------------------------------------------------------ */

  function handleRetry() {
    setRetryCount((previous) => previous + 1);
  }

  /* ------------------------------------------------------------------------ */
  /* Render                                                                   */
  /* ------------------------------------------------------------------------ */

  return (
    <DashboardLayout>
      {/* Page Heading */}

      <section className="page-heading">
        <div>
          <span className="eyebrow">OVERVIEW</span>

          <h1>Dashboard</h1>

          <p>
            Track discovered opportunities and manage your application
            journey.
          </p>
        </div>

        <div className="date-label">
          {todayLabel}
        </div>
      </section>

      {/* Error Message */}

      {error && (
        <div className="error-banner">
          <strong>Some dashboard data could not be loaded</strong>

          <span>{error}</span>

          <span>
            Check that your FastAPI backend is running and that the
            frontend API URL and CORS settings are correct.
          </span>

          <button
            type="button"
            onClick={handleRetry}
            className="text-link"
          >
            Try again
          </button>
        </div>
      )}

      {/* Loading State */}

      {loading ? (
        <div className="loading-card">
          Loading your dashboard...
        </div>
      ) : (
        <>
          {/* Statistics */}

          <section className="stats-grid">
            <StatCard
              label="Discovered jobs"
              value={jobs.length}
              description="Jobs stored in your database"
            />

            <StatCard
              label="Total applications"
              value={applications.length}
              description="Applications in your tracker"
            />

            <StatCard
              label="Shortlisted"
              value={shortlisted}
              description="Waiting for your review"
            />

            <StatCard
              label="Submitted"
              value={submitted}
              description="Recorded as submitted"
            />

            <StatCard
              label="Interviews"
              value={interviews}
              description="Interview-stage applications"
            />
          </section>

          {/* Recent Activity Sections */}

          <section className="dashboard-grid">
            {/* Recently Discovered Jobs */}

            <div className="panel recent-panel">
              <SectionHeading
                title="Recently discovered jobs"
                description="Latest opportunities in your database"
                href="/jobs"
                linkLabel="View all"
              />

              {recentJobs.length === 0 ? (
                <EmptyState message="No jobs discovered yet." />
              ) : (
                <div className="job-list">
                  {recentJobs.map((job) => (
                    <div className="job-row" key={job.id}>
                      <div className="company-avatar">
                        {getInitial(job.company)}
                      </div>

                      <div className="job-info">
                        <strong>{getJobTitle(job.title)}</strong>

                        <span>
                          {getCompanyName(job.company)}
                          {" · "}
                          {getLocation(job.location)}
                        </span>
                      </div>

                      <span className="job-date">
                        {formatDate(job.created_at)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Application Activity */}

            <div className="panel activity-panel">
              <SectionHeading
                title="Application activity"
                description="Recently updated applications"
                href="/applications"
                linkLabel="View applications"
              />

              {recentApplications.length === 0 ? (
                <EmptyState message="No application activity yet." />
              ) : (
                <div className="activity-list">
                  {recentApplications.map((application) => {
                    const status = normalizeStatus(application.status);

                    return (
                      <div
                        className="activity-row"
                        key={application.id}
                      >
                        <div className="activity-indicator" />

                        <div className="activity-info">
                          <strong>
                            Application #{application.id}
                          </strong>

                          <span>
                            Job #{application.job_id}
                            {" · "}
                            {formatDate(
                              application.updated_at ||
                                application.created_at,
                            )}
                          </span>
                        </div>

                        <span
                          className={`status-badge ${getStatusClass(status)}`}
                        >
                          {formatStatus(status)}
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          {/* Scheduler Information */}

          <section className="panel scheduler-panel">
            <SectionHeading
              title="Discovery scheduler"
              description="Latest scheduled discovery and matching run"
              href="/tracker"
              linkLabel="View activity"
            />

            {latestRun ? (
              <div className="scheduler-details">
                <div>
                  <span>Last run</span>

                  <strong>
                    {formatDateTime(latestRun.started_at)}
                  </strong>
                </div>

                <div>
                  <span>Run status</span>

                  <strong
                    className={`status-badge ${getStatusClass(
                      latestRun.status,
                    )}`}
                  >
                    {formatStatus(latestRun.status)}
                  </strong>
                </div>

                <div>
                  <span>Jobs analyzed</span>

                  <strong>
                    {latestRun.jobs_analyzed ?? 0}
                  </strong>
                </div>

                <div>
                  <span>Jobs shortlisted</span>

                  <strong>
                    {latestRun.jobs_shortlisted ?? 0}
                  </strong>
                </div>
              </div>
            ) : (
              <EmptyState message="No scheduler runs recorded yet." />
            )}
          </section>
        </>
      )}
    </DashboardLayout>
  );
}
