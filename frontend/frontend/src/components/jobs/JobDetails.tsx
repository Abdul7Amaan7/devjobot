
import type { Job } from "@/lib/api";
import {
  formatJobDate,
  getSafeJobUrl,
} from "@/lib/job-utils";

type JobDetailsProps = {
  job: Job;
};

export default function JobDetails({
  job,
}: JobDetailsProps) {
  const originalUrl = getSafeJobUrl(job.job_url);

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
      {/* Job heading */}

      <div className="border-b border-gray-100 pb-6">
        <h1 className="text-2xl font-bold text-gray-900">
          {job.title}
        </h1>

        <p className="mt-2 text-lg font-medium text-gray-700">
          {job.company}
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {job.location && (
            <span className="rounded-md bg-gray-100 px-3 py-1.5 text-sm text-gray-700">
              {job.location}
            </span>
          )}

          {job.source && (
            <span className="rounded-md bg-blue-50 px-3 py-1.5 text-sm text-blue-700">
              Source: {job.source}
            </span>
          )}
        </div>
      </div>

      {/* Job information */}

      <div className="grid gap-5 border-b border-gray-100 py-6 sm:grid-cols-2">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Company
          </p>

          <p className="mt-1 text-sm font-medium text-gray-900">
            {job.company || "Not available"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Location
          </p>

          <p className="mt-1 text-sm font-medium text-gray-900">
            {job.location || "Not specified"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Job source
          </p>

          <p className="mt-1 text-sm font-medium text-gray-900">
            {job.source || "Not specified"}
          </p>
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-gray-400">
            Discovered date
          </p>

          <p className="mt-1 text-sm font-medium text-gray-900">
            {formatJobDate(job.created_at)}
          </p>
        </div>
      </div>

      {/* Description */}

      <section className="py-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Job Description
        </h2>

        {job.description ? (
          <div className="mt-4 whitespace-pre-wrap break-words text-sm leading-7 text-gray-700">
            {job.description}
          </div>
        ) : (
          <p className="mt-3 text-sm text-gray-500">
            No job description is available.
          </p>
        )}
      </section>

      {/* Original job link */}

      <div className="border-t border-gray-100 pt-6">
        {originalUrl ? (
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex rounded-lg bg-blue-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-blue-700"
          >
            Open Original Job Posting ↗
          </a>
        ) : (
          <p className="text-sm text-gray-500">
            Original job posting URL is unavailable.
          </p>
        )}
      </div>
    </article>
  );
}
