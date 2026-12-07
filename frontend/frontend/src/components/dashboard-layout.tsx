
"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const navigation = [
  { label: "Overview", href: "/", icon: "◫" },
  { label: "Resumes", href: "/resumes", icon: "▤" },
  { label: "Jobs", href: "/jobs", icon: "⌕" },
  { label: "Matching", href: "/matching", icon: "◎" },
  { label: "Applications", href: "/applications", icon: "▣" },
  { label: "Prepare Application", href: "/prepare", icon: "✎" },
  { label: "Automation Test", href: "/automation", icon: "▷" },
  { label: "Tracker", href: "/tracker", icon: "▥" },
  { label: "Settings", href: "/settings", icon: "⚙" },
];

export function DashboardLayout({
  children,
}: {
  children: ReactNode;
}) {
  const pathname = usePathname();

  return (
    <div className="dashboard-shell">
      <aside className="sidebar">
        <Link href="/" className="brand">
          <span className="brand-mark">D</span>
          <span>
            <strong>DevJobBot</strong>
            <small>AI Career Assistant</small>
          </span>
        </Link>

        <div className="nav-label">WORKSPACE</div>

        <nav className="navigation">
          {navigation.map((item) => {
            const active =
  pathname === item.href ||
  pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`nav-item ${active ? "active" : ""}`}
              >
                <span className="nav-icon">{item.icon}</span>
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="sidebar-bottom">
          <div className="system-status">
            <span className="status-dot" />
            <span>Local AI system</span>
          </div>
          <p>DevJobBot v1.0</p>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div>
            <span className="topbar-label">PERSONAL WORKSPACE</span>
            <p>AI-powered job search</p>
          </div>

          <div className="profile-avatar">A</div>
        </header>

        <div className="page-content">{children}</div>
      </main>
    </div>
  );
}
