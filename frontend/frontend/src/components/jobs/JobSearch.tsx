
"use client";

type JobSearchProps = {
  value: string;
  onChange: (value: string) => void;
};

export default function JobSearch({
  value,
  onChange,
}: JobSearchProps) {
  return (
    <div className="w-full">
      <label
        htmlFor="job-search"
        className="mb-2 block text-sm font-medium text-gray-700"
      >
        Search jobs
      </label>

      <div className="relative">
        <input
          id="job-search"
          type="search"
          value={value}
          onChange={(event) =>
            onChange(event.target.value)
          }
          placeholder="Search title, company, location or keywords..."
          className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 pr-16 text-sm text-gray-900 outline-none transition placeholder:text-gray-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-100"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-sm font-medium text-gray-500 hover:text-gray-900"
          >
            Clear
          </button>
        )}
      </div>
    </div>
  );
}
