
"use client";

import { useEffect, useState } from "react";
import { api, type Resume } from "@/lib/api";

type ResumePreviewProps = {
  resume: Resume | null;
  onClose: () => void;
};

export default function ResumePreview({
  resume,
  onClose,
}: ResumePreviewProps) {
  const [extractedText, setExtractedText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!resume) return;

    let isActive = true;

    async function loadResume() {
      try {
        setIsLoading(true);
        setError("");
        setExtractedText("");

        const result = await api.getResume(resume!.id);

        if (isActive) {
          setExtractedText(result.extracted_text);
        }
      } catch (err) {
        if (isActive) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load resume preview.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    loadResume();

    return () => {
      isActive = false;
    };
  }, [resume]);

  useEffect(() => {
    if (!resume) return;

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        onClose();
      }
    }

    window.addEventListener("keydown", handleEscape);

    return () => {
      window.removeEventListener("keydown", handleEscape);
    };
  }, [resume, onClose]);

  if (!resume) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) {
          onClose();
        }
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="resume-preview-title"
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl bg-white shadow-xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-200 p-5">
          <div className="min-w-0">
            <h2
              id="resume-preview-title"
              className="break-all text-lg font-semibold text-gray-900"
            >
              {resume.filename}
            </h2>

            <p className="mt-1 text-sm text-gray-500">
              Extracted resume text
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="shrink-0 rounded-lg px-3 py-1 text-xl text-gray-500 hover:bg-gray-100 hover:text-gray-900"
          >
            ×
          </button>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-6">
          {isLoading && (
            <p className="text-sm text-gray-500" role="status">
              Loading resume preview...
            </p>
          )}

          {error && (
            <p className="rounded-lg bg-red-50 p-4 text-sm text-red-700" role="alert">
              {error}
            </p>
          )}

          {!isLoading && !error && (
            <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-7 text-gray-700">
              {extractedText || "No extracted text is available."}
            </pre>
          )}
        </div>

        <div className="flex justify-end border-t border-gray-200 p-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800"
          >
            Close preview
          </button>
        </div>
      </section>
    </div>
  );
}
