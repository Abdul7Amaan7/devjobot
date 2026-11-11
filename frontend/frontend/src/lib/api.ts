
const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export type Job = {
  id: number;
  title: string;
  company: string;
  location?: string | null;
  description?: string;
  job_url?: string;
  source?: string;
  created_at?: string;
};

export type Application = {
  id: number;
  job_id: number;
  resume_id: number;
  status: string;
  application_url?: string | null;
  submitted_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type Resume = {
  id: number;
  filename: string;
  file_type?: string;
  file_size?: number;
  created_at?: string;
};

export type ScheduledRun = {
  id: number;
  task_name: string;
  status: string;
  started_at: string;
  finished_at?: string | null;
  jobs_analyzed: number;
  jobs_shortlisted: number;
  jobs_skipped: number;
  error_message?: string | null;
};

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `API request failed (${response.status})`;

    try {
      const error = await response.json();
      message = error.detail || error.message || message;
    } catch {
      // Keep the default error message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

export function normalizeList<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (data && typeof data === "object") {
    const result = data as Record<string, unknown>;

    for (const key of ["items", "results", "data", "jobs", "applications", "resumes"]) {
      if (Array.isArray(result[key])) {
        return result[key] as T[];
      }
    }
  }

  return [];
}

export const api = {
  getJobs: () => request<unknown>("/api/jobs"),

  getApplications: () =>
    request<unknown>("/api/applications"),

  getResumes: () =>
    request<unknown>("/api/resumes"),

  getSchedulerStatus: () =>
    request<{
      running: boolean;
      next_run: string | null;
      timezone?: string;
    }>("/api/scheduler/status"),

  getSchedulerRuns: () =>
    request<unknown>("/api/scheduler/runs"),

  getPreferences: () =>
    request<unknown>("/api/preferences"),
};
