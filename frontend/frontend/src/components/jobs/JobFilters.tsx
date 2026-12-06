
"use client";

import type { Job } from "@/lib/api";
import {
  getUniqueValues,
  type JobFilters as JobFilterValues,
} from "@/lib/job-utils";

type JobFiltersProps = {
  jobs: Job[];
  filters: JobFilterValues;
  onChange: (filters: JobFilterValues) => void;
};

export default function JobFilters({
  jobs,
  filters,
  onChange,
}: JobFiltersProps) {
  const locations = getUniqueValues(
    jobs.map((job) => job.location),
  );

  const sources = getUniqueValues(
    jobs.map((job) => job.source),
  );

  function updateFilter(
    key: keyof JobFilterValues,
    value: string,
  ) {
    onChange({
      ...filters,
      [key]: value,
    });
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-gray-900">
          Filters
        </h2>

        <button
          type="button"
          onClick={() =>
            onChange({
              location: "",
              source: "",
            })
          }
          className="text-sm font-medium text-blue-600 hover:text-blue-800"
        >
          Clear filters
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-gray-700">
            Location
          </span>

          <select
            value={filters.location}
            onChange={(event) =>
              updateFilter("location", event.target.value)
            }
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-blue-500"
          >
            <option value="">All locations</option>

            {locations.map((location) => (
              <option key={location} value={location}>
                {location}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-2">
          <span className="text-sm font-medium text-gray-700">
            Job source
          </span>

          <select
            value={filters.source}
            onChange={(event) =>
              updateFilter("source", event.target.value)
            }
            className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2.5 text-sm text-gray-800 outline-none focus:border-blue-500"
          >
            <option value="">All sources</option>

            {sources.map((source) => (
              <option key={source} value={source}>
                {source}
              </option>
            ))}
          </select>
        </label>
      </div>
    </div>
  );
}
