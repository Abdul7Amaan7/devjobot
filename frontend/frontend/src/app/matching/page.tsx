
"use client";

import { useEffect, useMemo, useState } from "react";

import {
  api,
  normalizeList,
  type Job,
  type Resume,
  type MatchingResponse,
  type MatchingAnalysis,
} from "@/lib/api";

import { DashboardLayout } from "@/components/dashboard-layout";
import AddToApplicationsButton from "@/components/applications/AddToApplicationsButton";

/* =========================================
   TYPES
========================================= */

type MatchingResultItem = {
  job: Job;
  response?: MatchingResponse;
  error?: string;
};

/* =========================================
   HELPER FUNCTIONS
========================================= */

function getScoreColor(score: number) {
  if (score >= 75) return "text-green-700";
  if (score >= 50) return "text-amber-700";
  return "text-red-700";
}

function getScoreLabel(score: number) {
  if (score >= 75) return "Strong match";
  if (score >= 50) return "Moderate match";
  return "Low match";
}

function getRecommendations(analysis: MatchingAnalysis) {
  const recommendations: string[] = [];

  analysis.missing_skills.forEach((skill) => {
    recommendations.push(
      `If you have experience with ${skill}, make that evidence clearer in your resume.`,
    );
  });

  analysis.eligibility_concerns.forEach((concern) => {
    recommendations.push(
      `Review this eligibility concern before applying: ${concern}`,
    );
  });

  if (
    recommendations.length === 0 &&
    analysis.suitability_reasons.length > 0
  ) {
    recommendations.push(
      "Your analysis did not identify specific skill gaps or eligibility concerns. Review the suitability reasons before applying.",
    );
  }

  if (recommendations.length === 0) {
    recommendations.push(
      "The AI analysis did not identify enough information to generate specific next steps. Review the job description and resume manually.",
    );
  }

  return recommendations;
}

/* =========================================
   SMALL UI COMPONENTS
========================================= */

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-gray-200 bg-white p-5">
      <h3 className="mb-3 text-sm font-semibold text-gray-900">
        {title}
      </h3>

      {children}
    </section>
  );
}

function TextList({
  items,
  emptyText,
  color = "gray",
}: {
  items: string[];
  emptyText: string;
  color?: "gray" | "green" | "red" | "blue" | "amber";
}) {
  const colorClasses = {
    gray: "bg-gray-100 text-gray-700",
    green: "bg-green-50 text-green-800",
    red: "bg-red-50 text-red-800",
    blue: "bg-blue-50 text-blue-800",
    amber: "bg-amber-50 text-amber-800",
  };

  if (!items || items.length === 0) {
    return (
      <p className="text-sm text-gray-500">
        {emptyText}
      </p>
    );
  }

  return (
    <div className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <span
          key={`${item}-${index}`}
          className={`rounded-lg px-3 py-2 text-sm ${colorClasses[color]}`}
        >
          {item}
        </span>
      ))}
    </div>
  );
}

/* =========================================
   MATCHING RESULT CARD
========================================= */

function MatchingResultCard({
  item,
}: {
  item: MatchingResultItem;
}) {
  const { job, response, error } = item;

  if (error || !response) {
    return (
      <div className="rounded-xl border border-red-200 bg-white p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-gray-900">
              {job.title}
            </h3>

            <p className="mt-1 text-sm text-gray-600">
              {job.company}
            </p>
          </div>

          <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-medium text-red-700">
            Failed
          </span>
        </div>

        <p className="mt-4 whitespace-pre-wrap text-sm text-red-700">
          {error || "Matching could not be completed."}
        </p>
      </div>
    );
  }

  const score = response.semantic_similarity_score;
  const analysis = response.ai_analysis;

  return (
    <article className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
      {/* JOB HEADER */}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-gray-900">
            {job.title}
          </h3>

          <p className="mt-1 text-sm text-gray-600">
            {job.company}
          </p>

          <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500">
            {job.location && (
              <span>{job.location}</span>
            )}

            {job.source && (
              <span>Source: {job.source}</span>
            )}
          </div>
        </div>

        {job.job_url && (
          <a
            href={job.job_url}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm font-medium text-blue-700 hover:underline"
          >
            Original posting ↗
          </a>
        )}
      </div>

      {/* SEMANTIC SCORE */}

      <div className="rounded-xl bg-gray-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium text-gray-600">
              Semantic similarity score
            </p>

            <p className={`mt-1 text-3xl font-bold ${getScoreColor(score)}`}>
              {score.toFixed(2)}%
            </p>

            <p className="mt-1 text-xs text-gray-500">
              {getScoreLabel(score)}
            </p>
          </div>

          <div className="w-full max-w-xs">
            <div className="h-3 overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{
                  width: `${Math.min(100, Math.max(0, score))}%`,
                }}
              />
            </div>

            <div className="mt-2 flex justify-between text-xs text-gray-500">
              <span>0%</span>
              <span>100%</span>
            </div>
          </div>
        </div>
      </div>

      {/* AI ANALYSIS */}

      {!analysis ? (
        <div className="rounded-lg border border-amber-200 bg-amber-50 p-4">
          <h4 className="text-sm font-semibold text-amber-900">
            AI analysis unavailable
          </h4>

          <p className="mt-1 text-sm text-amber-800">
            Semantic matching was completed, but Qwen analysis failed.
          </p>

          {response.ai_analysis_error && (
            <p className="mt-2 whitespace-pre-wrap text-xs text-amber-800">
              {response.ai_analysis_error}
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {/* ASSESSMENT */}

          <Section title="Overall AI assessment">
            <p className="whitespace-pre-wrap text-sm leading-6 text-gray-700">
              {analysis.overall_assessment}
            </p>

            <div className="mt-3 flex flex-wrap gap-2 text-xs">
              <span className="rounded-full bg-green-50 px-3 py-1 text-green-800">
                Qwen analysis completed
              </span>

              <span className="rounded-full bg-gray-100 px-3 py-1 text-gray-600">
                Required experience: {analysis.required_experience}
              </span>
            </div>
          </Section>

          {/* SKILLS */}

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <Section title="Required skills">
              <TextList
                items={analysis.required_skills}
                emptyText="No required skills identified."
                color="blue"
              />
            </Section>

            <Section title="Preferred skills">
              <TextList
                items={analysis.preferred_skills}
                emptyText="No preferred skills identified."
                color="gray"
              />
            </Section>

            <Section title="Missing skills">
              <TextList
                items={analysis.missing_skills}
                emptyText="No missing skills identified by the AI."
                color="red"
              />
            </Section>

            <Section title="Relevant resume evidence">
              <TextList
                items={analysis.relevant_resume_evidence}
                emptyText="No relevant resume evidence identified."
                color="green"
              />
            </Section>
          </div>

          {/* SUITABILITY */}

          <Section title="Why you may be suitable">
            <TextList
              items={analysis.suitability_reasons}
              emptyText="No specific suitability reasons provided."
              color="green"
            />
          </Section>

          {/* ELIGIBILITY */}

          <Section title="Eligibility concerns">
            <TextList
              items={analysis.eligibility_concerns}
              emptyText="No eligibility concerns identified by the AI."
              color="amber"
            />
          </Section>

          {/* RECOMMENDATIONS */}

          <Section title="Recommended next steps">
            <ul className="space-y-3">
              {getRecommendations(analysis).map(
                (recommendation, index) => (
                  <li
                    key={index}
                    className="flex gap-3 text-sm leading-6 text-gray-700"
                  >
                    <span className="font-semibold text-blue-700">
                      {index + 1}.
                    </span>

                    <span>{recommendation}</span>
                  </li>
                ),
              )}
            </ul>
          </Section>
        </div>
      )}

      <p className="text-xs text-gray-400">
        Matching result ID: {response.id} ·{" "}
        {new Date(response.created_at).toLocaleString()}
      </p>
    </article>
  );
}

/* =========================================
   MAIN MATCHING PAGE
========================================= */

export default function MatchingPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);

  const [selectedResumeId, setSelectedResumeId] =
    useState<number | "">("");

  const [selectedJobIds, setSelectedJobIds] =
    useState<number[]>([]);

  const [search, setSearch] = useState("");

  const [loading, setLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [running, setRunning] = useState(false);
  const [progress, setProgress] = useState({
    completed: 0,
    total: 0,
    currentJob: "",
  });

  const [results, setResults] = useState<MatchingResultItem[]>([]);

  /* -------------------------------------
     LOAD RESUMES AND JOBS
  ------------------------------------- */

  useEffect(() => {
    let cancelled = false;

    async function loadData() {
      try {
        setLoading(true);
        setPageError("");

        const [resumeData, jobData] = await Promise.all([
          api.getResumes(),
          api.getJobs(),
        ]);

        if (cancelled) return;

        const loadedResumes = normalizeList<Resume>(resumeData);
        const loadedJobs = normalizeList<Job>(jobData);

        setResumes(loadedResumes);
        setJobs(loadedJobs);

        if (loadedResumes.length > 0) {
          setSelectedResumeId(loadedResumes[0].id);
        }
      } catch (error) {
        if (!cancelled) {
          setPageError(
            error instanceof Error
              ? error.message
              : "Unable to load resumes and jobs.",
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      cancelled = true;
    };
  }, []);

  /* -------------------------------------
     FILTER JOBS
  ------------------------------------- */

  const filteredJobs = useMemo(() => {
    const query = search.trim().toLowerCase();

    if (!query) return jobs;

    return jobs.filter((job) => {
      const searchableText = [
        job.title,
        job.company,
        job.location,
        job.source,
        job.description,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return searchableText.includes(query);
    });
  }, [jobs, search]);

  /* -------------------------------------
     JOB SELECTION
  ------------------------------------- */

  function toggleJob(jobId: number) {
    setSelectedJobIds((previous) =>
      previous.includes(jobId)
        ? previous.filter((id) => id !== jobId)
        : [...previous, jobId],
    );
  }

  function toggleAllVisibleJobs() {
    const visibleIds = filteredJobs.map((job) => job.id);

    const allSelected = visibleIds.every((id) =>
      selectedJobIds.includes(id),
    );

    if (allSelected) {
      setSelectedJobIds((previous) =>
        previous.filter((id) => !visibleIds.includes(id)),
      );
    } else {
      setSelectedJobIds((previous) =>
        Array.from(new Set([...previous, ...visibleIds])),
      );
    }
  }

  const allVisibleSelected =
    filteredJobs.length > 0 &&
    filteredJobs.every((job) =>
      selectedJobIds.includes(job.id),
    );

  /* -------------------------------------
     RUN MATCHING
  ------------------------------------- */

  async function handleRunMatching() {
    if (!selectedResumeId) {
      setPageError("Please select a resume first.");
      return;
    }

    if (selectedJobIds.length === 0) {
      setPageError("Please select at least one job.");
      return;
    }

    const selectedJobs = jobs.filter((job) =>
      selectedJobIds.includes(job.id),
    );

    if (selectedJobs.length === 0) {
      setPageError("No valid selected jobs were found.");
      return;
    }

    setPageError("");
    setResults([]);
    setRunning(true);

    setProgress({
      completed: 0,
      total: selectedJobs.length,
      currentJob: "",
    });

    const completedResults: MatchingResultItem[] = [];

    try {
      for (const job of selectedJobs) {
        setProgress((previous) => ({
          ...previous,
          currentJob: job.title,
        }));

        try {
          const response = await api.runMatching({
            resume_id: selectedResumeId,
            job_id: job.id,
          });

          completedResults.push({
            job,
            response,
          });
        } catch (error) {
          completedResults.push({
            job,
            error:
              error instanceof Error
                ? error.message
                : "Matching failed for this job.",
          });
        }

        setResults([...completedResults]);

        setProgress((previous) => ({
          ...previous,
          completed: previous.completed + 1,
        }));
      }
    } finally {
      setRunning(false);

      setProgress((previous) => ({
        ...previous,
        currentJob: "",
      }));
    }
  }

  /* -------------------------------------
     LOADING STATE
  ------------------------------------- */

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
        <p className="text-sm text-gray-600">
          Loading resumes and discovered jobs...
        </p>
      </div>
    );
  }

  /* -------------------------------------
     MAIN UI
  ------------------------------------- */

  return (
    <DashboardLayout>
      <div className="space-y-6">
      {/* PAGE HEADER */}

      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Resume & Job Matching
        </h1>

        <p className="mt-1 text-sm text-gray-500">
          Compare your resume with discovered jobs using semantic
          similarity and Qwen AI analysis.
        </p>
      </div>

      {/* ERROR */}

      {pageError && (
        <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-4">
          <p className="whitespace-pre-wrap text-sm text-red-700">
            {pageError}
          </p>

          <button
            type="button"
            onClick={() => setPageError("")}
            className="text-sm font-semibold text-red-700"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* RESUME SELECTOR */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4">
          <h2 className="font-semibold text-gray-900">
            1. Select resume
          </h2>

          <p className="mt-1 text-sm text-gray-500">
            Choose the resume you want to compare against the jobs.
          </p>
        </div>

        {resumes.length === 0 ? (
          <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
            No resumes found. Upload a resume from the Resumes page
            before running matching.
          </div>
        ) : (
          <select
            value={selectedResumeId}
            onChange={(event) =>
              setSelectedResumeId(
                event.target.value
                  ? Number(event.target.value)
                  : "",
              )
            }
            disabled={running}
            className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm text-gray-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
          >
            <option value="">Select a resume</option>

            {resumes.map((resume) => (
              <option key={resume.id} value={resume.id}>
                {resume.filename}
              </option>
            ))}
          </select>
        )}
      </section>

      {/* JOB SELECTOR */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-semibold text-gray-900">
              2. Select jobs
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Select one or multiple jobs to compare with your resume.
            </p>
          </div>

          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-medium text-blue-700">
            {selectedJobIds.length} selected
          </span>
        </div>

        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Search by job title, company, location..."
          disabled={running}
          className="mb-4 w-full rounded-lg border border-gray-300 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        <div className="mb-3 flex items-center justify-between border-b border-gray-100 pb-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-gray-700">
            <input
              type="checkbox"
              checked={allVisibleSelected}
              onChange={toggleAllVisibleJobs}
              disabled={running || filteredJobs.length === 0}
              className="h-4 w-4 rounded border-gray-300"
            />

            Select all visible jobs
          </label>

          <span className="text-xs text-gray-500">
            {filteredJobs.length} jobs shown
          </span>
        </div>

        {jobs.length === 0 ? (
          <div className="rounded-lg bg-amber-50 p-4 text-sm text-amber-800">
            No discovered jobs found. Run your job discovery process
            first.
          </div>
        ) : filteredJobs.length === 0 ? (
          <p className="py-8 text-center text-sm text-gray-500">
            No jobs match your search.
          </p>
        ) : (
          <div className="max-h-[460px] space-y-2 overflow-y-auto">
            {filteredJobs.map((job) => {
              const checked = selectedJobIds.includes(job.id);

              return (
                <label
                  key={job.id}
                  className={`flex cursor-pointer items-start gap-3 rounded-lg border p-4 transition ${
                    checked
                      ? "border-blue-300 bg-blue-50"
                      : "border-gray-200 hover:bg-gray-50"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleJob(job.id)}
                    disabled={running}
                    className="mt-1 h-4 w-4 rounded border-gray-300"
                  />

                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-gray-900">
                      {job.title}
                    </p>

                    <p className="mt-1 text-sm text-gray-600">
                      {job.company}
                    </p>

                    <div className="mt-2 flex flex-wrap gap-2 text-xs text-gray-500">
                      {job.location && (
                        <span>{job.location}</span>
                      )}

                      {job.source && (
                        <span>Source: {job.source}</span>
                      )}

                      <span>Job ID: {job.id}</span>
                    </div>
                  </div>
                </label>
              );
            })}
          </div>
        )}
      </section>

      {/* RUN BUTTON */}

      <section className="rounded-xl border border-gray-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-semibold text-gray-900">
              3. Run matching
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Semantic similarity and Qwen AI analysis will run for
              each selected job.
            </p>
          </div>

          <button
            type="button"
            onClick={handleRunMatching}
            disabled={
              running ||
              !selectedResumeId ||
              selectedJobIds.length === 0 ||
              resumes.length === 0
            }
            className="rounded-lg bg-blue-600 px-6 py-3 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-gray-400"
          >
            {running ? "Analyzing jobs..." : "Run Matching"}
          </button>
        </div>

        {running && (
          <div className="mt-5 rounded-lg bg-blue-50 p-4">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-medium text-blue-900">
                Matching in progress
              </span>

              <span className="text-blue-800">
                {progress.completed} / {progress.total} completed
              </span>
            </div>

            <div className="mt-3 h-2 overflow-hidden rounded-full bg-blue-100">
              <div
                className="h-full rounded-full bg-blue-600 transition-all"
                style={{
                  width: `${
                    progress.total > 0
                      ? (progress.completed / progress.total) * 100
                      : 0
                  }%`,
                }}
              />
            </div>

            {progress.currentJob && (
              <p className="mt-3 text-xs text-blue-800">
                Currently analyzing: {progress.currentJob}
              </p>
            )}

            <p className="mt-2 text-xs text-blue-700">
              Please keep this page open while the analysis is running.
            </p>
          </div>
        )}
      </section>

      {/* RESULTS */}

      {results.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold text-gray-900">
                Matching results
              </h2>

              <p className="mt-1 text-sm text-gray-500">
                Results for the selected resume and jobs.
              </p>
            </div>

            <span className="rounded-full bg-gray-100 px-3 py-1 text-sm text-gray-700">
              {results.filter((item) => item.response).length} successful ·{" "}
              {results.filter((item) => item.error).length} failed
            </span>
          </div>

          {results.map((item) => (
            <MatchingResultCard
              key={item.job.id}
              item={item}
            />
          ))}
        </section>
      )}
    </div>
    </DashboardLayout>
  );
}
