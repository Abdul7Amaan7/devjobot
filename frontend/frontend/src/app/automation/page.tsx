"use client";

import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { api, normalizeList, type Application, type Job, type AutomationProfile } from "@/lib/api";

const emptyProfile: AutomationProfile = { full_name: "", email: "", phone: "", location: "", linkedin_url: "" };

export default function AutomationPage() {
  const [applications, setApplications] = useState<Application[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applicationId, setApplicationId] = useState("");
  const [profile, setProfile] = useState(emptyProfile);
  const [prepared, setPrepared] = useState<Record<string, unknown> | null>(null);
  const [result, setResult] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    Promise.all([api.getApplications(), api.getJobs()]).then(([apps, jobData]) => {
      setApplications(normalizeList<Application>(apps));
      setJobs(normalizeList<Job>(jobData));
    }).catch((reason: unknown) => setError(reason instanceof Error ? reason.message : "Unable to load applications."));
  }, []);

  const eligible = applications.filter((item) => !["SUBMITTED", "REJECTED", "SUBMISSION_IN_PROGRESS"].includes(item.status));
  const selected = eligible.find((item) => String(item.id) === applicationId);
  const selectedJob = selected && jobs.find((job) => job.id === selected.job_id);

  async function prepare(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    setBusy(true); setError(""); setResult(""); setPrepared(null);
    try {
      const response = await api.prepareTestApplication(selected.id, profile);
      setPrepared(response.preview);
      setResult(`Prepared the local test form for ${response.job.title} at ${response.job.company}.`);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to prepare the test form.");
    } finally { setBusy(false); }
  }

  async function approve() {
    if (!selected || !window.confirm("Approve submitting this application to the local DevJobBot test form? This is not a real employer website.")) return;
    setBusy(true); setError(""); setResult("");
    try {
      const response = await api.approveTestApplication(selected.id);
      setResult(`Test submission confirmed: ${response.result.confirmation}`);
      setPrepared(null);
      setApplications((items) => items.map((item) => item.id === selected.id ? { ...item, status: response.application_status } : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Test submission did not complete.");
    } finally { setBusy(false); }
  }

  async function cancelPrepared() {
    if (!selected) return;
    setBusy(true); setError(""); setResult("");
    try {
      await api.cancelPreparedApplication(selected.id);
      setPrepared(null);
      setResult("Prepared test session cancelled before approval.");
      setApplications((items) => items.map((item) => item.id === selected.id ? { ...item, status: "SHORTLISTED" } : item));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Unable to cancel the test session.");
    } finally { setBusy(false); }
  }

  return <DashboardLayout><main className="mx-auto w-full max-w-4xl space-y-6 p-6">
    <header><h1 className="text-2xl font-bold text-gray-900">Playwright Automation Test</h1><p className="mt-2 text-sm text-gray-500">Prepare the existing local demonstration form and approve its test submission.</p></header>
    <aside className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950"><strong>Local test workflow only.</strong> The current backend automation is hard-wired to DevJobBot’s test form. It does not support arbitrary job URLs or employer websites. Profile values are entered here because the app has no personal profile fields.</aside>
    {error && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
    {result && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{result}</p>}
    <form onSubmit={(event) => void prepare(event)} className="space-y-5 rounded-xl border border-gray-200 bg-white p-5">
      <label className="block text-sm font-medium">Application<select required value={applicationId} onChange={(event) => { setApplicationId(event.target.value); setPrepared(null); }} className="mt-2 block w-full rounded-lg border border-gray-300 bg-white p-2.5"><option value="">Select an application</option>{eligible.map((item) => { const job = jobs.find((entry) => entry.id === item.job_id); return <option key={item.id} value={item.id}>#{item.id} · {job?.title || `Job ${item.job_id}`} at {job?.company || "Company"}</option>; })}</select></label>
      {selectedJob && <div className="rounded-lg bg-gray-50 p-3 text-sm"><strong>{selectedJob.title} — {selectedJob.company}</strong><p className="mt-1 text-gray-600">Resume selected in tracker: #{selected?.resume_id}</p></div>}
      <fieldset className="grid gap-4 md:grid-cols-2"><legend className="mb-3 text-sm font-semibold">Verified information for this test run</legend>
        {([ ["full_name", "Full name"], ["email", "Email"], ["phone", "Phone"], ["location", "Location"], ["linkedin_url", "LinkedIn URL"] ] as const).map(([key, label]) => <label key={key} className="text-sm">{label}<input required={key !== "linkedin_url"} type={key === "email" ? "email" : key === "linkedin_url" ? "url" : "text"} value={profile[key]} onChange={(event) => setProfile({ ...profile, [key]: event.target.value })} className="mt-1 block w-full rounded-lg border border-gray-300 p-2.5" /></label>)}
      </fieldset>
      <button disabled={busy || !selected} className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{busy ? "Preparing…" : "Open and fill test form"}</button>
    </form>
    {prepared && <section className="space-y-4 rounded-xl border border-gray-200 bg-white p-5"><h2 className="font-semibold">Review before test submission</h2><p className="text-sm text-gray-600">The local form was validated and the selected resume file was attached. Confirm the values below; no submit action has occurred.</p><dl className="grid gap-3 sm:grid-cols-2">{Object.entries(profile).map(([key, value]) => <div key={key} className="rounded-lg bg-gray-50 p-3"><dt className="text-xs text-gray-500">{key.replaceAll("_", " ")}</dt><dd className="break-words text-sm font-medium">{value || "Not provided"}</dd></div>)}</dl><div className="flex flex-wrap gap-3"><button disabled={busy} onClick={() => void approve()} className="rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50">Approve and submit test form</button><button disabled={busy} onClick={() => void cancelPrepared()} className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm">Cancel prepared session</button></div></section>}
  </main></DashboardLayout>;
}
