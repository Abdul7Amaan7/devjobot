
"use client";

import { useEffect, useState } from "react";

import { api, type Resume, type ResumeDetail } from "@/lib/api";

import ResumeUpload from "@/components/resumes/ResumeUpload";
import ResumeList from "@/components/resumes/ResumeList";
import ResumePreview from "@/components/resumes/ResumePreview";
import DeleteResumeDialog from "@/components/resumes/DeleteResumeDialog";
import { DashboardLayout } from "@/components/dashboard-layout";

const SELECTED_RESUME_KEY = "devjobbot_selected_resume_id";

export default function ResumesPage() {
  const [resumes, setResumes] = useState<Resume[]>([]);

  const [selectedResumeId, setSelectedResumeId] = useState<number | null>(
    null,
  );

  const [isLoading, setIsLoading] = useState(true);
  const [pageError, setPageError] = useState("");

  const [previewResume, setPreviewResume] = useState<Resume | null>(null);

  const [resumeToDelete, setResumeToDelete] = useState<Resume | null>(
    null,
  );

  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  // Fetch resumes when the page first loads.
  useEffect(() => {
    let isActive = true;

    async function loadResumes() {
      try {
        setIsLoading(true);
        setPageError("");

        const data = await api.getResumes();

        if (!isActive) return;

        setResumes(data);

        // Restore the previously selected resume.
        const savedId = window.localStorage.getItem(
          SELECTED_RESUME_KEY,
        );

        if (savedId) {
          const parsedId = Number(savedId);

          const savedResumeExists = data.some(
            (resume) => resume.id === parsedId,
          );

          if (savedResumeExists) {
            setSelectedResumeId(parsedId);
          } else {
            window.localStorage.removeItem(SELECTED_RESUME_KEY);
            setSelectedResumeId(null);
          }
        }
      } catch (error) {
        if (isActive) {
          setPageError(
            error instanceof Error
              ? error.message
              : "Unable to load resumes.",
          );
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    }

    loadResumes();

    return () => {
      isActive = false;
    };
  }, []);

  // Select a resume and persist its ID in this browser.
  function handleSelectResume(resumeId: number) {
    setSelectedResumeId(resumeId);

    try {
      window.localStorage.setItem(
        SELECTED_RESUME_KEY,
        String(resumeId),
      );
    } catch {
      setPageError(
        "Resume selected, but browser storage is unavailable. Your selection may not persist after refresh.",
      );
    }
  }

  // Add a newly uploaded resume to the list.
  function handleUploaded(uploadedResume: ResumeDetail) {
    setResumes((currentResumes) => [
      uploadedResume,
      ...currentResumes.filter(
        (resume) => resume.id !== uploadedResume.id,
      ),
    ]);

    // Automatically select the first uploaded resume.
    if (selectedResumeId === null) {
      handleSelectResume(uploadedResume.id);
    }
  }

  // Open the delete confirmation dialog.
  function handleRequestDelete(resume: Resume) {
    setDeleteError("");
    setResumeToDelete(resume);
  }

  // Delete the selected resume.
  async function handleConfirmDelete() {
    if (!resumeToDelete) return;

    try {
      setIsDeleting(true);
      setDeleteError("");

      await api.deleteResume(resumeToDelete.id);

      setResumes((currentResumes) =>
        currentResumes.filter(
          (resume) => resume.id !== resumeToDelete.id,
        ),
      );

      if (selectedResumeId === resumeToDelete.id) {
        setSelectedResumeId(null);

        try {
          window.localStorage.removeItem(SELECTED_RESUME_KEY);
        } catch {
          // The deleted resume will be invalid on the next page load.
        }
      }

      if (previewResume?.id === resumeToDelete.id) {
        setPreviewResume(null);
      }

      setResumeToDelete(null);
    } catch (error) {
      setDeleteError(
        error instanceof Error
          ? error.message
          : "Unable to delete resume.",
      );
    } finally {
      setIsDeleting(false);
    }
  }

  const selectedResume = resumes.find(
    (resume) => resume.id === selectedResumeId,
  );

  return (
    <DashboardLayout>
      <main className="mx-auto w-full max-w-6xl space-y-6 p-6">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-gray-900">
          Resume Management
        </h1>

        <p className="mt-2 text-sm text-gray-500">
          Upload, manage, preview, and select resumes for your job applications.
        </p>
      </header>

      {pageError && (
        <div
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
          role="alert"
        >
          {pageError}
        </div>
      )}

      {/* Selected resume information */}
      <section className="rounded-xl border border-blue-200 bg-blue-50 p-5">
        <p className="text-sm font-medium text-blue-700">
          Resume selected for applications
        </p>

        {selectedResume ? (
          <div className="mt-2">
            <p className="break-all font-semibold text-gray-900">
              {selectedResume.filename}
            </p>

            <p className="mt-1 text-sm text-gray-600">
              This resume is selected in this browser.
            </p>
          </div>
        ) : (
          <p className="mt-2 text-sm text-gray-600">
            No resume selected. Upload a resume or select one from your list.
          </p>
        )}
      </section>

      {/* Upload section */}
      <ResumeUpload onUploaded={handleUploaded} />

      {/* Resume list section */}
      <section className="space-y-4">
        {isLoading ? (
          <div
            className="rounded-xl border border-gray-200 bg-white p-8 text-center text-sm text-gray-500"
            role="status"
          >
            Loading your resumes...
          </div>
        ) : (
          <ResumeList
            resumes={resumes}
            selectedResumeId={selectedResumeId}
            onSelect={handleSelectResume}
            onPreview={setPreviewResume}
            onDelete={handleRequestDelete}
          />
        )}
      </section>

      <p className="text-xs leading-5 text-gray-500">
        Note: The selected resume is currently saved in this browser only.
        Deleting a resume may affect existing application records, so only
        delete resumes you no longer need.
      </p>

      {/* Preview dialog */}
      <ResumePreview
        resume={previewResume}
        onClose={() => setPreviewResume(null)}
      />

      {/* Delete confirmation dialog */}
      <DeleteResumeDialog
        resume={resumeToDelete}
        isDeleting={isDeleting}
        error={deleteError}
        onCancel={() => {
          if (!isDeleting) {
            setResumeToDelete(null);
            setDeleteError("");
          }
        }}
        onConfirm={handleConfirmDelete}
      />
    </main>
    </DashboardLayout>
  );
}
