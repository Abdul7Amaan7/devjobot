
"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  api,
  normalizeList,
  type Job,
} from "@/lib/api";

import {
  filterJobs,
  type JobFilters as JobFilterValues,
} from "@/lib/job-utils";

import JobSearch from "@/components/jobs/JobSearch";
import JobFilters from "@/components/jobs/JobFilters";
import JobList from "@/components/jobs/JobList";
import JobPagination from "@/components/jobs/JobPagination";
import { DashboardLayout } from "@/components/dashboard-layout";

const PAGE_SIZE = 10;

const INITIAL_FILTERS: JobFilterValues = {
  location: "",
  source: "",
};

export default function JobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);

  const [search, setSearch] = useState("");

  const [filters, setFilters] =
    useState<JobFilterValues>(INITIAL_FILTERS);

  const [currentPage, setCurrentPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchJobs = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await api.getJobs();

      const normalizedJobs =
        normalizeList<Job>(response);

      setJobs(normalizedJobs);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load jobs.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchJobs();
  }, [fetchJobs]);

  const filteredJobs = useMemo(() => {
    return filterJobs(jobs, search, filters);
  }, [jobs, search, filters]);

  const totalPages = Math.max(
    1,
    Math.ceil(filteredJobs.length / PAGE_SIZE),
  );

  const paginatedJobs = useMemo(() => {
    const startIndex =
      (currentPage - 1) * PAGE_SIZE;

    return filteredJobs.slice(
      startIndex,
      startIndex + PAGE_SIZE,
    );
  }, [filteredJobs, currentPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [search, filters]);

  return (
<DashboardLayout>
      <div className="space-y-6">
      {/* Page heading */}

      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">
            Discovered Jobs
          </h1>

          <p className="mt-1 text-sm text-gray-500">
            Explore opportunities collected by your job discovery service.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void fetchJobs()}
          disabled={loading}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Refreshing..." : "Refresh Jobs"}
        </button>
      </div>

      {/* Search */}

      <JobSearch
        value={search}
        onChange={setSearch}
      />

      {/* Filters */}

      <JobFilters
        jobs={jobs}
        filters={filters}
        onChange={setFilters}
      />

      {/* Results information */}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-gray-600">
          {filteredJobs.length}{" "}
          {filteredJobs.length === 1 ? "job" : "jobs"} found
        </p>

        {(search || filters.location || filters.source) && (
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setFilters(INITIAL_FILTERS);
            }}
            className="text-sm font-medium text-blue-600 hover:text-blue-800"
          >
            Reset search and filters
          </button>
        )}
      </div>

      {/* Loading */}

      {loading && (
        <div className="rounded-xl border border-gray-200 bg-white py-16 text-center">
          <p className="text-sm text-gray-500">
            Loading discovered jobs...
          </p>
        </div>
      )}

      {/* Error */}

      {!loading && error && (
        <div className="rounded-xl border border-red-200 bg-white p-6">
          <h2 className="font-semibold text-red-700">
            Unable to load jobs
          </h2>

          <p className="mt-2 whitespace-pre-line text-sm text-red-600">
            {error}
          </p>

          <button
            type="button"
            onClick={() => void fetchJobs()}
            className="mt-4 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Job list */}

      {!loading && !error && (
        <>
          <JobList jobs={paginatedJobs} />

          <JobPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </>
      )}
    </div>
</DashboardLayout>
  );
}
