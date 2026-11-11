import { DashboardLayout } from "@/components/dashboard-layout";

export default function MatchingPage() {
  return (
    <DashboardLayout>
      <section className="page-heading">
        <div>
          <span className="eyebrow">AI ENGINE</span>
          <h1>Job Matching</h1>
          <p>
            Compare your resume with discovered job descriptions.
          </p>
        </div>
      </section>

      <section className="panel">
        <h2>Resume and job analysis</h2>
        <p className="section-description">
          Your backend currently supports POST /api/matching/run.
          The next UI improvement will let you select a resume and job,
          start matching, and display the semantic similarity score
          and Qwen analysis.
        </p>
      </section>
    </DashboardLayout>
  );
}