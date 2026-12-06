
"use client";

import { useRef, useState } from "react";
import { api, type ResumeDetail } from "@/lib/api";

type ResumeUploadProps = {
  onUploaded: (resume: ResumeDetail) => void;
};

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_EXTENSIONS = [".pdf", ".docx"];

export default function ResumeUpload({
  onUploaded,
}: ResumeUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isUploading, setIsUploading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  function validateFile(file: File): string | null {
    const extension = file.name
      .slice(file.name.lastIndexOf("."))
      .toLowerCase();

    if (!ALLOWED_EXTENSIONS.includes(extension)) {
      return "Only PDF and DOCX files are supported.";
    }

    if (file.size === 0) {
      return "The selected file is empty.";
    }

    if (file.size > MAX_FILE_SIZE) {
      return "Resume file cannot exceed 5 MB.";
    }

    return null;
  }

  async function handleFileChange(
    event: React.ChangeEvent<HTMLInputElement>,
  ) {
    const file = event.target.files?.[0];

    setError("");
    setSuccess("");

    if (!file) return;

    const validationError = validateFile(file);

    if (validationError) {
      setError(validationError);
      event.target.value = "";
      return;
    }

    try {
      setIsUploading(true);

      const uploadedResume = await api.uploadResume(file);

      setSuccess("Resume uploaded successfully.");

      onUploaded(uploadedResume);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to upload resume.",
      );
    } finally {
      setIsUploading(false);

      // Allows the user to select the same file again.
      event.target.value = "";
    }
  }

  return (
    <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="mb-4">
        <h2 className="text-lg font-semibold text-gray-900">
          Upload a resume
        </h2>

        <p className="mt-1 text-sm text-gray-500">
          Upload your resume in PDF or DOCX format.
          Maximum file size is 5 MB.
        </p>
      </div>

      <div className="rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-8 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-blue-100 text-xl font-semibold text-blue-700">
          +
        </div>

        <p className="font-medium text-gray-800">
          Choose a resume from your computer
        </p>

        <p className="mt-1 text-sm text-gray-500">
          PDF or DOCX · Maximum 5 MB
        </p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleFileChange}
          disabled={isUploading}
          className="hidden"
          id="resume-upload"
        />

        <label
          htmlFor="resume-upload"
          className={`mt-5 inline-flex cursor-pointer items-center justify-center rounded-lg px-5 py-2.5 text-sm font-medium text-white transition ${
            isUploading
              ? "cursor-not-allowed bg-gray-400"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {isUploading ? "Uploading..." : "Choose file"}
        </label>
      </div>

      {isUploading && (
        <p
          className="mt-3 text-sm text-blue-600"
          role="status"
        >
          Uploading and processing your resume...
        </p>
      )}

      {error && (
        <p
          className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
          role="alert"
        >
          {error}
        </p>
      )}

      {success && (
        <p
          className="mt-3 rounded-lg bg-green-50 p-3 text-sm text-green-700"
          role="status"
        >
          {success}
        </p>
      )}
    </section>
  );
}
