
"use client";

import type { Resume } from "@/lib/api";

type DeleteResumeDialogProps = {
  resume: Resume | null;
  isDeleting: boolean;
  error: string;
  onCancel: () => void;
  onConfirm: () => void;
};

export default function DeleteResumeDialog({
  resume,
  isDeleting,
  error,
  onCancel,
  onConfirm,
}: DeleteResumeDialogProps) {
  if (!resume) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <section
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="delete-resume-title"
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
      >
        <h2
          id="delete-resume-title"
          className="text-lg font-semibold text-gray-900"
        >
          Delete resume?
        </h2>

        <p className="mt-3 break-all text-sm text-gray-600">
          Are you sure you want to delete{" "}
          <strong>{resume.filename}</strong>?
        </p>

        <p className="mt-2 text-sm text-red-600">
          This permanently removes the resume file and its database record.
        </p>

        {error && (
          <p className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isDeleting}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={onConfirm}
            disabled={isDeleting}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isDeleting ? "Deleting..." : "Delete resume"}
          </button>
        </div>
      </section>
    </div>
  );
}
