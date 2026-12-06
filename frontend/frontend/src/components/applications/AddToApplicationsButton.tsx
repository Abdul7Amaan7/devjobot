
"use client";

import { useState } from "react";
import { api, Resume } from "@/lib/api";

type Props = {
  jobId: number;
  jobTitle: string;
  company: string;
  onAdded?: () => void;
};

export default function AddToApplicationsButton({
  jobId,
  jobTitle,
  company,
  onAdded,
}: Props) {
  const [open, setOpen] = useState(false);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [resumeId, setResumeId] = useState("");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function openDialog() {
    setOpen(true);
    setLoading(true);
    setError("");
    setSuccess("");

    try {
      const result = await api.getResumes();

      setResumes(result);
      setResumeId(result.length ? String(result[0].id) : "");
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load resumes.",
      );
    } finally {
      setLoading(false);
    }
  }

  async function addApplication() {
    if (!resumeId) {
      setError("Please select a resume.");
      return;
    }

    setSaving(true);
    setError("");

    try {
      await api.createApplication({
        job_id: jobId,
        resume_id: Number(resumeId),
        status: "SHORTLISTED",
      });

      setSuccess("Job added to your applications.");
      onAdded?.();

      setTimeout(() => {
        setOpen(false);
        setSuccess("");
      }, 1000);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to add this job.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
      >
        Add to Applications
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl dark:bg-gray-900">
            <div className="mb-5">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
                Add to Applications
              </h2>

              <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
                {jobTitle} at {company}
              </p>
            </div>

            <label className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">
              Select Resume
            </label>

            {loading ? (
              <p className="text-sm text-gray-500">
                Loading resumes...
              </p>
            ) : resumes.length === 0 ? (
              <p className="text-sm text-red-600">
                No resumes found. Upload a resume first.
              </p>
            ) : (
              <select
                value={resumeId}
                onChange={(event) =>
                  setResumeId(event.target.value)
                }
                className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              >
                {resumes.map((resume) => (
                  <option
                    key={resume.id}
                    value={resume.id}
                  >
                    {resume.filename}
                  </option>
                ))}
              </select>
            )}

            {error && (
              <p className="mt-3 whitespace-pre-line text-sm text-red-600">
                {error}
              </p>
            )}

            {success && (
              <p className="mt-3 text-sm text-green-600">
                {success}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="rounded-lg border border-gray-300 px-4 py-2 text-sm text-gray-700 dark:border-gray-700 dark:text-gray-300"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={addApplication}
                disabled={
                  loading ||
                  saving ||
                  resumes.length === 0
                }
                className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {saving ? "Adding..." : "Add Job"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
