
"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";

type ResourcePageProps = {
  title: string;
  description: string;
  endpoint: () => Promise<unknown>;
  columns: string[];
};

export function ResourcePage({
  title,
  description,
  endpoint,
  columns,
}: ResourcePageProps) {
  const [records, setRecords] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const result = await endpoint();

        if (active) {
          const data = Array.isArray(result)
            ? result
            : result && typeof result === "object"
              ? Object.values(result).find(Array.isArray) || []
              : [];

          setRecords(data as Record<string, unknown>[]);
        }
      } catch (err) {
        if (active) {
          setError(
            err instanceof Error ? err.message : "Unable to load records.",
          );
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    load();

    return () => {
      active = false;
    };
  }, [endpoint]);

  return (
    <DashboardLayout>
      <section className="page-heading">
        <div>
          <span className="eyebrow">WORKSPACE</span>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <span className="record-count">
          {records.length} records
        </span>
      </section>

      {error && <div className="error-banner">{error}</div>}

      <section className="panel">
        {loading ? (
          <div className="empty-state">Loading records...</div>
        ) : records.length === 0 ? (
          <div className="empty-state">No records found.</div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  {columns.map((column) => (
                    <th key={column}>{column.replaceAll("_", " ")}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {records.map((record, index) => (
                  <tr key={String(record.id ?? index)}>
                    {columns.map((column) => (
                      <td key={column}>
                        {record[column] === null ||
                        record[column] === undefined
                          ? "—"
                          : String(record[column])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </DashboardLayout>
  );
}
