
import type { Job } from "@/lib/api";
import JobCard from "./JobCard";
import JobEmptyState from "./JobEmptyState";

type JobListProps = {
  jobs: Job[];
};

export default function JobList({
  jobs,
}: JobListProps) {
  if (jobs.length === 0) {
    return <JobEmptyState />;
  }

  return (
    <div className="space-y-4">
      {jobs.map((job) => (
        <JobCard key={job.id} job={job} />
      ))}
    </div>
  );
}
