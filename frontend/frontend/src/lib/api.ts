
// const API_BASE_URL =
//   process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

// /* =========================================
//    TYPES
// ========================================= */

// export type Job = {
//   id: number;
//   title: string;
//   company: string;
//   location?: string | null;
//   description?: string | null;
//   job_url?: string | null;
//   source?: string | null;
//   created_at?: string | null;
// };

// export type Application = {
//   id: number;
//   job_id: number;
//   resume_id: number;
//   status: string;
//   application_url?: string | null;
//   submitted_at?: string | null;
//   created_at?: string;
//   updated_at?: string;
// };

// export type Resume = {
//   id: number;
//   filename: string;
//   file_type?: string;
//   file_size?: number;
//   created_at?: string;
// };

// export type ResumeDetail = Resume & {
//   extracted_text: string;
// };

// export type ScheduledRun = {
//   id: number;
//   task_name: string;
//   status: string;
//   started_at: string;
//   finished_at?: string | null;
//   jobs_analyzed: number;
//   jobs_shortlisted: number;
//   jobs_skipped: number;
//   error_message?: string | null;
// };

// export type SchedulerStatus = {
//   running: boolean;
//   next_run: string | null;
//   timezone?: string;
// };

// export type DeleteResumeResponse = {
//   message: string;
// };

// /* =========================================
//    MATCHING TYPES
// ========================================= */

// export type MatchingAnalysis = {
//   required_skills: string[];
//   preferred_skills: string[];
//   required_experience: string;
//   relevant_resume_evidence: string[];
//   missing_skills: string[];
//   eligibility_concerns: string[];
//   suitability_reasons: string[];
//   overall_assessment: string;
// };

// export type MatchingResponse = {
//   id: number;
//   resume_id: number;
//   job_id: number;
//   semantic_similarity_score: number;
//   ai_analysis: MatchingAnalysis | null;
//   ai_analysis_status: "completed" | "failed";
//   ai_analysis_error: string | null;
//   created_at: string;
// };

// export type MatchingRequest = {
//   resume_id: number;
//   job_id: number;
// };

// /* =========================================
//    COMMON API REQUEST FUNCTION
// ========================================= */

// async function request<T>(
//   endpoint: string,
//   options: RequestInit = {},
// ): Promise<T> {
//   const headers = new Headers(options.headers);

//   const isFormData =
//     typeof FormData !== "undefined" &&
//     options.body instanceof FormData;

//   if (isFormData) {
//     headers.delete("Content-Type");
//   } else if (!headers.has("Content-Type")) {
//     headers.set("Content-Type", "application/json");
//   }

//   const response = await fetch(`${API_BASE_URL}${endpoint}`, {
//     ...options,
//     headers,
//     cache: "no-store",
//   });

//   if (!response.ok) {
//     let message = `API request failed (${response.status})`;

//     try {
//       const error = await response.json();

//       if (typeof error.detail === "string") {
//         message = error.detail;
//       } else if (Array.isArray(error.detail)) {
//         message = error.detail
//           .map(
//             (item: {
//               loc?: unknown[];
//               msg?: string;
//             }) => {
//               const location =
//                 item.loc?.join(" → ") || "Request";

//               return `${location}: ${
//                 item.msg || "Invalid value"
//               }`;
//             },
//           )
//           .join("\n");
//       } else if (typeof error.message === "string") {
//         message = error.message;
//       }
//     } catch {
//       // Keep the default error message.
//     }

//     throw new Error(message);
//   }

//   if (response.status === 204) {
//     return undefined as T;
//   }

//   return response.json() as Promise<T>;
// }

// /* =========================================
//    LIST RESPONSE NORMALIZER
// ========================================= */

// export function normalizeList<T>(data: unknown): T[] {
//   if (Array.isArray(data)) {
//     return data as T[];
//   }

//   if (data && typeof data === "object") {
//     const result = data as Record<string, unknown>;

//     const possibleKeys = [
//       "items",
//       "results",
//       "data",
//       "jobs",
//       "applications",
//       "resumes",
//     ];

//     for (const key of possibleKeys) {
//       if (Array.isArray(result[key])) {
//         return result[key] as T[];
//       }
//     }
//   }

//   return [];
// }

// /* =========================================
//    API METHODS
// ========================================= */

// export const api = {
//   /* -------------------------------------
//      JOBS
//   ------------------------------------- */

//   getJobs: () =>
//     request<unknown>("/api/jobs"),

//   getJob: (jobId: number) =>
//     request<Job>(`/api/jobs/${jobId}`),

//   /* -------------------------------------
//      MATCHING
//   ------------------------------------- */

//   runMatching: (data: MatchingRequest) =>
//     request<MatchingResponse>("/api/matching/run", {
//       method: "POST",
//       body: JSON.stringify(data),
//     }),

//   /* -------------------------------------
//      APPLICATIONS
//   ------------------------------------- */

//   getApplications: () =>
//     request<unknown>("/api/applications"),

//   /* -------------------------------------
//      RESUMES
//   ------------------------------------- */

//   getResumes: () =>
//     request<Resume[]>("/api/resumes"),

//   getResume: (resumeId: number) =>
//     request<ResumeDetail>(`/api/resumes/${resumeId}`),

//   uploadResume: (file: File) => {
//     const formData = new FormData();

//     formData.append("file", file);

//     return request<ResumeDetail>("/api/resumes/upload", {
//       method: "POST",
//       body: formData,
//     });
//   },

//   deleteResume: (resumeId: number) =>
//     request<DeleteResumeResponse>(
//       `/api/resumes/${resumeId}`,
//       {
//         method: "DELETE",
//       },
//     ),

//   /* -------------------------------------
//      SCHEDULER
//   ------------------------------------- */

//   getSchedulerStatus: () =>
//     request<SchedulerStatus>("/api/scheduler/status"),

//   getSchedulerRuns: () =>
//     request<unknown>("/api/scheduler/runs"),

//   /* -------------------------------------
//      PREFERENCES
//   ------------------------------------- */

//   getPreferences: () =>
//     request<unknown>("/api/preferences"),
// };



const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

/* =========================================
   TYPES
========================================= */

export type ApplicationStatus =
  | "DISCOVERED"
  | "ANALYZED"
  | "SHORTLISTED"
  | "READY_FOR_REVIEW"
  | "SUBMISSION_IN_PROGRESS"
  | "SUBMITTED"
  | "INTERVIEW"
  | "REJECTED"
  | "FAILED";

export type Job = {
  id: number;
  title: string;
  company: string;
  location?: string | null;
  description?: string | null;
  job_url?: string | null;
  source?: string | null;
  created_at?: string | null;
};

export type Application = {
  id: number;
  user_id?: number;
  job_id: number;
  resume_id: number;
  status: ApplicationStatus;
  application_url?: string | null;
  cover_letter_path?: string | null;
  submitted_at?: string | null;
  last_checked_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

export type ApplicationLog = {
  id: number;
  application_id: number;
  event_type: string;
  message: string;
  old_status?: string | null;
  new_status?: string | null;
  created_at: string;
};

export type ApplicationDetail = Application & {
  logs: ApplicationLog[];
};

export type ApplicationCreate = {
  job_id: number;
  resume_id: number;
  status: ApplicationStatus;
  application_url?: string | null;
  cover_letter_path?: string | null;
};

export type ApplicationUpdate = {
  status?: ApplicationStatus;
  resume_id?: number;
  application_url?: string | null;
  cover_letter_path?: string | null;
  last_checked_at?: string | null;
};

export type Resume = {
  id: number;
  filename: string;
  file_type: string;
  file_size: number;
  created_at: string;
};

export type ResumeDetail = Resume & {
  extracted_text: string;
};

export type ApplicationAnswer = { question: string; answer: string };
export type ApplicationMaterial = {
  id: number;
  application_id: number;
  version: number;
  tailored_resume: string;
  cover_letter: string;
  application_answers: ApplicationAnswer[];
  resume_improvements: string[];
  writing_style: "professional" | "concise" | "confident" | "friendly";
  created_at: string;
};

export type AutomationProfile = {
  full_name: string;
  email: string;
  phone: string;
  location: string;
  linkedin_url: string;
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

export type SchedulerStatus = {
  running: boolean;
  next_run: string | null;
  timezone?: string;
};

export type DeleteResumeResponse = {
  message: string;
};

/* =========================================
   MATCHING TYPES
========================================= */

export type MatchingAnalysis = {
  required_skills: string[];
  preferred_skills: string[];
  required_experience: string;
  relevant_resume_evidence: string[];
  missing_skills: string[];
  eligibility_concerns: string[];
  suitability_reasons: string[];
  overall_assessment: string;
};

export type MatchingResponse = {
  id: number;
  resume_id: number;
  job_id: number;
  semantic_similarity_score: number;
  ai_analysis: MatchingAnalysis | null;
  ai_analysis_status: "completed" | "failed";
  ai_analysis_error: string | null;
  created_at: string;
};

export type MatchingRequest = {
  resume_id: number;
  job_id: number;
};

/* =========================================
   COMMON API REQUEST FUNCTION
========================================= */

async function request<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const headers = new Headers(options.headers);

  const isFormData =
    typeof FormData !== "undefined" &&
    options.body instanceof FormData;

  if (isFormData) {
    headers.delete("Content-Type");
  } else if (!headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `API request failed (${response.status})`;

    try {
      const error = await response.json();

      if (typeof error.detail === "string") {
        message = error.detail;
      } else if (Array.isArray(error.detail)) {
        message = error.detail
          .map(
            (item: { loc?: unknown[]; msg?: string }) => {
              const location =
                item.loc?.join(" → ") || "Request";

              return `${location}: ${
                item.msg || "Invalid value"
              }`;
            },
          )
          .join("\n");
      } else if (typeof error.message === "string") {
        message = error.message;
      }
    } catch {
      // Keep default error message.
    }

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return response.json() as Promise<T>;
}

/* =========================================
   LIST RESPONSE NORMALIZER
========================================= */

export function normalizeList<T>(data: unknown): T[] {
  if (Array.isArray(data)) {
    return data as T[];
  }

  if (data && typeof data === "object") {
    const result = data as Record<string, unknown>;

    const possibleKeys = [
      "items",
      "results",
      "data",
      "jobs",
      "applications",
      "resumes",
    ];

    for (const key of possibleKeys) {
      if (Array.isArray(result[key])) {
        return result[key] as T[];
      }
    }
  }

  return [];
}

/* =========================================
   API METHODS
========================================= */

export const api = {
  /* JOBS */

  getJobs: () =>
    request<unknown>("/api/jobs"),

  getJob: (jobId: number) =>
    request<Job>(`/api/jobs/${jobId}`),

  /* MATCHING */

  runMatching: (data: MatchingRequest) =>
    request<MatchingResponse>("/api/matching/run", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  /* APPLICATIONS */

  getApplications: () =>
    request<unknown>("/api/applications"),

  createApplication: (data: ApplicationCreate) =>
    request<Application>("/api/applications", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  getApplication: (applicationId: number) =>
    request<ApplicationDetail>(
      `/api/applications/${applicationId}`,
    ),

  updateApplication: (
    applicationId: number,
    data: ApplicationUpdate,
  ) =>
    request<Application>(
      `/api/applications/${applicationId}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    ),

  generateApplicationMaterials: (applicationId: number, writingStyle: ApplicationMaterial["writing_style"], customQuestions: string[] = []) =>
    request<ApplicationMaterial>(`/api/applications/${applicationId}/materials/generate`, {
      method: "POST",
      body: JSON.stringify({ writing_style: writingStyle, custom_questions: customQuestions }),
    }),

  listApplicationMaterials: (applicationId: number) =>
    request<ApplicationMaterial[]>(`/api/applications/${applicationId}/materials`),

  getApplicationMaterialVersion: (applicationId: number, version: number) =>
    request<ApplicationMaterial>(`/api/applications/${applicationId}/materials/${version}`),

  saveApplicationMaterials: (applicationId: number, materials: Omit<ApplicationMaterial, "id" | "application_id" | "version" | "created_at">) =>
    request<ApplicationMaterial>(`/api/applications/${applicationId}/materials`, {
      method: "PUT",
      body: JSON.stringify(materials),
    }),

  prepareTestApplication: (applicationId: number, profile: AutomationProfile) =>
    request<{ success: boolean; test_mode: boolean; job: { title: string; company: string }; resume: { filename: string }; preview: Record<string, unknown> }>(`/api/applications/${applicationId}/prepare`, {
      method: "POST",
      body: JSON.stringify({ profile }),
    }),

  approveTestApplication: (applicationId: number) =>
    request<{ success: boolean; test_mode: boolean; application_status: ApplicationStatus; result: { confirmation: string } }>(`/api/applications/${applicationId}/approve-submit`, {
      method: "POST",
      body: JSON.stringify({ approved: true }),
    }),

  cancelPreparedApplication: (applicationId: number) =>
    request<{ success: boolean; application_status: ApplicationStatus }>(`/api/applications/${applicationId}/cancel-prepared`, {
      method: "POST",
    }),

  /* RESUMES */

  getResumes: () =>
    request<Resume[]>("/api/resumes"),

  getResume: (resumeId: number) =>
    request<ResumeDetail>(`/api/resumes/${resumeId}`),

  uploadResume: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);

    return request<ResumeDetail>("/api/resumes/upload", {
      method: "POST",
      body: formData,
    });
  },

  deleteResume: (resumeId: number) =>
    request<DeleteResumeResponse>(
      `/api/resumes/${resumeId}`,
      { method: "DELETE" },
    ),

  /* SCHEDULER */

  getSchedulerStatus: () =>
    request<SchedulerStatus>("/api/scheduler/status"),

  getSchedulerRuns: () =>
    request<unknown>("/api/scheduler/runs"),

  /* PREFERENCES */

  getPreferences: () =>
    request<unknown>("/api/preferences"),
};
