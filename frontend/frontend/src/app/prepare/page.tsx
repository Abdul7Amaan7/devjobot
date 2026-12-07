"use client";

import { useEffect, useMemo, useState } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { api, normalizeList, type Application, type ApplicationMaterial, type Job, type Resume } from "@/lib/api";

type DocumentTab = "resume" | "cover_letter" | "answers";
const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000";

export default function PreparePage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobId, setJobId] = useState("");
  const [resumeId, setResumeId] = useState("");
  const [applicationId, setApplicationId] = useState<number | null>(null);
  const [materials, setMaterials] = useState<ApplicationMaterial | null>(null);
  const [versions, setVersions] = useState<ApplicationMaterial[]>([]);
  const [tab, setTab] = useState<DocumentTab>("resume");
  const [style, setStyle] = useState<ApplicationMaterial["writing_style"]>("professional");
  const [customQuestions, setCustomQuestions] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api.getJobs(), api.getResumes(), api.getApplications()])
      .then(([jobData, resumeData, applicationData]) => {
        setJobs(normalizeList<Job>(jobData));
        setResumes(resumeData);
        setApplications(normalizeList<Application>(applicationData));
      })
      .catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to load preparation data."));
  }, []);

  const selectedJob = jobs.find((job) => String(job.id) === jobId);
  const currentText = useMemo(() => {
    if (!materials) return "";
    if (tab === "resume") return materials.tailored_resume;
    if (tab === "cover_letter") return materials.cover_letter;
    return materials.application_answers.map((item) => `${item.question}\n${item.answer}`).join("\n\n");
  }, [materials, tab]);

  async function prepare(generate: boolean) {
    if (!jobId || !resumeId) {
      setError("Select a job and resume first.");
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      let application = applications.find((item) => item.job_id === Number(jobId));
      if (!application) {
        application = await api.createApplication({ job_id: Number(jobId), resume_id: Number(resumeId), status: "SHORTLISTED" });
        setApplications((current) => [application!, ...current]);
      } else if (application.resume_id !== Number(resumeId)) {
        application = await api.updateApplication(application.id, { resume_id: Number(resumeId) });
      }
      setApplicationId(application.id);
      if (generate) {
        const result = await api.generateApplicationMaterials(application.id, style, customQuestions.split("\n").map((value) => value.trim()).filter(Boolean));
        setMaterials(result);
        const history = await api.listApplicationMaterials(application.id);
        setVersions(history);
        setMessage("Draft generated. Review and edit every section before using it.");
      } else {
        const versions = await api.listApplicationMaterials(application.id);
        setVersions(versions);
        setMaterials(versions[0] || null);
        setMessage(versions.length ? "Latest saved draft loaded." : "Application created. Generate a draft when ready.");
      }
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to prepare materials.");
    } finally {
      setBusy(false);
    }
  }

  function editText(value: string) {
    if (!materials) return;
    if (tab === "resume") setMaterials({ ...materials, tailored_resume: value });
    else if (tab === "cover_letter") setMaterials({ ...materials, cover_letter: value });
    else {
      const lines = value.split(/\n\n+/);
      setMaterials({ ...materials, application_answers: materials.application_answers.map((answer, index) => {
        const block = lines[index] || "";
        const split = block.indexOf("\n");
        return split < 0 ? answer : { question: block.slice(0, split), answer: block.slice(split + 1) };
      }) });
    }
  }

  async function save() {
    if (!materials || !applicationId) return;
    setBusy(true); setError(""); setMessage("");
    try {
      const saved = await api.saveApplicationMaterials(applicationId, {
        tailored_resume: materials.tailored_resume,
        cover_letter: materials.cover_letter,
        application_answers: materials.application_answers,
        resume_improvements: materials.resume_improvements,
        writing_style: materials.writing_style,
      });
      setMaterials(saved);
      setVersions((current) => [saved, ...current.filter((item) => item.version !== saved.version)]);
      setMessage(`Saved as version ${saved.version}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to save edits.");
    } finally { setBusy(false); }
  }

  return <DashboardLayout><main className="mx-auto w-full max-w-6xl space-y-6 p-6">
    <header><h1 className="text-2xl font-bold text-gray-900">Application Preparation</h1>
      <p className="mt-2 text-sm text-gray-500">Create job-specific drafts from your selected resume. Generated content is editable and saved as versions.</p></header>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {message && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{message}</p>}
    <section className="grid gap-4 rounded-xl border border-gray-200 bg-white p-5 md:grid-cols-3">
      <label className="text-sm font-medium">Job<select value={jobId} onChange={(event) => { setJobId(event.target.value); setMaterials(null); }} className="mt-2 block w-full rounded-lg border border-gray-300 bg-white p-2.5">
        <option value="">Select a job</option>{jobs.map((job) => <option key={job.id} value={job.id}>{job.title} — {job.company}</option>)}</select></label>
      <label className="text-sm font-medium">Source resume<select value={resumeId} onChange={(event) => setResumeId(event.target.value)} className="mt-2 block w-full rounded-lg border border-gray-300 bg-white p-2.5">
        <option value="">Select a resume</option>{resumes.map((resume) => <option key={resume.id} value={resume.id}>{resume.filename}</option>)}</select></label>
      <label className="text-sm font-medium">Writing style<select value={style} onChange={(event) => setStyle(event.target.value as typeof style)} className="mt-2 block w-full rounded-lg border border-gray-300 bg-white p-2.5">
        {(["professional", "concise", "confident", "friendly"] as const).map((item) => <option key={item} value={item}>{item}</option>)}</select></label>
      <label className="text-sm font-medium md:col-span-3">Additional application questions <span className="font-normal text-gray-500">(one per line)</span><textarea value={customQuestions} onChange={(event) => setCustomQuestions(event.target.value)} rows={3} maxLength={4000} placeholder="What interests you about our team?" className="mt-2 block w-full rounded-lg border border-gray-300 p-3 text-sm" /></label>
      <div className="md:col-span-3 flex flex-wrap gap-3">
        <button disabled={busy} onClick={() => void prepare(true)} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Working…" : "Generate tailored materials"}</button>
        <button disabled={busy} onClick={() => void prepare(false)} className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-semibold disabled:opacity-50">Load saved draft</button>
      </div>
    </section>
    {selectedJob && <section className="rounded-xl border border-gray-200 bg-white p-5"><h2 className="font-semibold">{selectedJob.title} at {selectedJob.company}</h2><p className="mt-2 max-h-40 overflow-y-auto whitespace-pre-wrap text-sm text-gray-600">{selectedJob.description || "No job description is available."}</p></section>}
    {materials && applicationId && <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5">
      <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold">Draft editor and preview</h2><p className="text-xs text-gray-500">Version {materials.version}. Editing creates a new saved version.</p></div><button disabled={busy} onClick={() => void save()} className="rounded-lg bg-gray-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50">Save edits</button></div>
      {versions.length > 1 && <label className="block text-sm">Restore an earlier saved version<select value={materials.version} onChange={(event) => {
        const chosen = versions.find((item) => item.version === Number(event.target.value));
        if (chosen) setMaterials(chosen);
      }} className="ml-2 rounded-lg border border-gray-300 bg-white p-2">{versions.map((item) => <option key={item.version} value={item.version}>Version {item.version}</option>)}</select><span className="ml-2 text-xs text-gray-500">Save to create a new version from this draft.</span></label>}
      <div className="flex flex-wrap gap-2" role="tablist">{(["resume", "cover_letter", "answers"] as const).map((item) => <button key={item} role="tab" aria-selected={tab === item} onClick={() => setTab(item)} className={`rounded-lg px-3 py-2 text-sm ${tab === item ? "bg-blue-100 text-blue-900" : "bg-gray-100 text-gray-700"}`}>{item === "cover_letter" ? "Cover letter" : item === "answers" ? "Application answers" : "Tailored resume"}</button>)}</div>
      <textarea aria-label={`Edit ${tab.replaceAll("_", " ")}`} value={currentText} onChange={(event) => editText(event.target.value)} rows={20} className="w-full rounded-lg border border-gray-300 p-4 font-mono text-sm leading-6 text-gray-900" />
      <div className="flex flex-wrap gap-3 text-sm"><a className="font-medium text-blue-700 underline" href={`${API_BASE}/api/applications/${applicationId}/materials/${materials.version}/download/resume`}>Download resume (.txt)</a><a className="font-medium text-blue-700 underline" href={`${API_BASE}/api/applications/${applicationId}/materials/${materials.version}/download/cover-letter`}>Download cover letter (.txt)</a></div>
      {materials.resume_improvements.length > 0 && <details><summary className="cursor-pointer text-sm font-medium">Resume improvement suggestions</summary><ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-gray-600">{materials.resume_improvements.map((item, index) => <li key={index}>{item}</li>)}</ul></details>}
    </section>}
  </main></DashboardLayout>;
}
