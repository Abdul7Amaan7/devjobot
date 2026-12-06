
import Link from "next/link";
import type { Job } from "@/lib/api";
import {
  formatJobDate,
  getSafeJobUrl,
} from "@/lib/job-utils";

type JobCardProps = {
  job: Job;
};

export default function JobCard({
  job,
}: JobCardProps) {
  const originalUrl = getSafeJobUrl(job.job_url);

  const description = job.description?.trim();

  return (
    <article className="rounded-xl border border-gray-200 bg-white p-5 transition hover:border-blue-200 hover:shadow-md">
      <div className="flex flex-col justify-between gap-3 sm:flex-row">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold text-gray-900">
            {job.title}
          </h2>

          <p className="mt-1 text-sm font-medium text-gray-700">
            {job.company}
          </p>
        </div>

        <span className="shrink-0 text-xs text-gray-500">
          Discovered: {formatJobDate(job.created_at)}
        </span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        {job.location && (
          <span className="rounded-md bg-gray-100 px-3 py-1.5 text-xs text-gray-700">
            {job.location}
          </span>
        )}

        {job.source && (
          <span className="rounded-md bg-blue-50 px-3 py-1.5 text-xs text-blue-700">
            {job.source}
          </span>
        )}
      </div>

      <div className="mt-4">
        {description ? (
          <p className="whitespace-pre-line break-words text-sm leading-6 text-gray-600">
            {description.length > 300
              ? `${description.slice(0, 300)}...`
              : description}
          </p>
        ) : (
          <p className="text-sm italic text-gray-400">
            No job description available.
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-3 border-t border-gray-100 pt-4">
        <Link
          href={`/jobs/${job.id}`}
          className="rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-blue-700"
        >
          View Details
        </Link>

        {originalUrl ? (
          <a
            href={originalUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50"
          >
            Open Original Posting ↗
          </a>
        ) : (
          <span className="self-center text-xs text-gray-400">
            Original posting unavailable
          </span>
        )}
      </div>
    </article>
  );
}
