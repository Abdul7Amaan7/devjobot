"use client";

import { useEffect, useState } from "react";
import { DashboardLayout } from "@/components/dashboard-layout";
import { api } from "@/lib/api";

export default function SettingsPage() {
  const [preferences, setPreferences] = useState<unknown>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    api.getPreferences()
      .then(setPreferences)
      .catch((err) => {
        setError(
          err instanceof Error ? err.message : "Unable to load preferences.",
        );
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout>
      <section className="page-heading">
        <div>
          <span className="eyebrow">CONFIGURATION</span>
          <h1>Settings</h1>
          <p>Review your job search preferences.</p>
        </div>
      </section>

      <section className="panel">
        <h2>Job preferences</h2>

        {loading ? (
          <p className="section-description">Loading preferences...</p>
        ) : error ? (
          <p className="section-description">{error}</p>
        ) : (
          <pre className="settings-data">
            {JSON.stringify(preferences, null, 2)}
          </pre>
        )}
      </section>
    </DashboardLayout>
  );
}