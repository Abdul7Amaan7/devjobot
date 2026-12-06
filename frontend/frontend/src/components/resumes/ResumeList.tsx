
"use client";

import type { Resume } from "@/lib/api";

type ResumeListProps = {
  resumes: Resume[];
  selectedResumeId: number | null;
  onSelect: (resumeId: number) => void;
  onPreview: (resume: Resume) => void;
  onDelete: (resume: Resume) => void;
};

function formatFileSize(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }

  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(date: string): string {
  const parsedDate = new Date(date);

  if (Number.isNaN(parsedDate.getTime())) {
    return "Unknown date";
  }

  return parsedDate.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export default function ResumeList({
  resumes,
  selectedResumeId,
  onSelect,
  onPreview,
  onDelete,
}: ResumeListProps) {
  if (resumes.length === 0) {
    return (
      <section className="rounded-xl border border-gray-200 bg-white p-8 text-center">
        <h2 className="text-lg font-semibold text-gray-900">
          No resumes uploaded
        </h2>

        <p className="mt-2 text-sm text-gray-500">
          Upload your first resume to start matching jobs.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white shadow-sm">
      <div className="border-b border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-gray-900">
          Your resumes
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          {resumes.length} resume{resumes.length === 1 ? "" : "s"} uploaded
        </p>
      </div>

      <div className="divide-y divide-gray-100">
        {resumes.map((resume) => {
          const isSelected = resume.id === selectedResumeId;

          return (
            <div
              key={resume.id}
              className={`p-5 transition ${
                isSelected ? "bg-blue-50/60" : "hover:bg-gray-50"
              }`}
            >
              <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="break-all font-medium text-gray-900">
                      {resume.filename}
                    </h3>

                    {isSelected && (
                      <span className="rounded-full bg-blue-100 px-2.5 py-1 text-xs font-medium text-blue-700">
                        Selected
                      </span>
                    )}
                  </div>

                  <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-gray-500">
                    <span>{resume.file_type}</span>
                    <span>{formatFileSize(resume.file_size)}</span>
                    <span>{formatDate(resume.created_at)}</span>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => onPreview(resume)}
                    className="rounded-lg border border-gray-300 px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100"
                  >
                    Preview
                  </button>

                  <button
                    type="button"
                    onClick={() => onSelect(resume.id)}
                    disabled={isSelected}
                    className={`rounded-lg px-3 py-2 text-sm font-medium ${
                      isSelected
                        ? "cursor-not-allowed bg-gray-100 text-gray-500"
                        : "bg-blue-600 text-white hover:bg-blue-700"
                    }`}
                  >
                    {isSelected ? "Selected" : "Use for applications"}
                  </button>

                  <button
                    type="button"
                    onClick={() => onDelete(resume)}
                    className="rounded-lg border border-red-200 px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
