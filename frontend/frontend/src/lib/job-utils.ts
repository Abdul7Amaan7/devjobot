
import type { Job } from "./api";

export type JobFilters = {
  location: string;
  source: string;
};

export function formatJobDate(
  date?: string | null,
): string {
  if (!date) {
    return "Date unavailable";
  }

  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Date unavailable";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function getSafeJobUrl(
  url?: string | null,
): string | null {
  if (!url) {
    return null;
  }

  try {
    const parsedUrl = new URL(url);

    if (
      parsedUrl.protocol !== "https:" &&
      parsedUrl.protocol !== "http:"
    ) {
      return null;
    }

    return parsedUrl.href;
  } catch {
    return null;
  }
}

export function filterJobs(
  jobs: Job[],
  search: string,
  filters: JobFilters,
): Job[] {
  const searchTerm = search.trim().toLowerCase();

  return jobs.filter((job) => {
    const searchableContent = [
      job.title,
      job.company,
      job.location,
      job.description,
      job.source,
    ]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();

    const matchesSearch =
      !searchTerm ||
      searchableContent.includes(searchTerm);

    const matchesLocation =
      !filters.location ||
      (job.location || "").toLowerCase() ===
        filters.location.toLowerCase();

    const matchesSource =
      !filters.source ||
      (job.source || "").toLowerCase() ===
        filters.source.toLowerCase();

    return matchesSearch && matchesLocation && matchesSource;
  });
}

export function getUniqueValues(
  values: (string | null | undefined)[],
): string[] {
  return [
    ...new Set(
      values
        .filter(
          (value): value is string =>
            typeof value === "string" &&
            value.trim().length > 0,
        )
        .map((value) => value.trim()),
    ),
  ].sort((a, b) => a.localeCompare(b));
}
