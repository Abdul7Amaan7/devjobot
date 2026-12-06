
type JobEmptyStateProps = {
  title?: string;
  description?: string;
};

export default function JobEmptyState({
  title = "No jobs found",
  description = "Try changing your search or filters.",
}: JobEmptyStateProps) {
  return (
    <div className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center">
      <h2 className="text-lg font-semibold text-gray-900">
        {title}
      </h2>

      <p className="mt-2 text-sm text-gray-500">
        {description}
      </p>
    </div>
  );
}
