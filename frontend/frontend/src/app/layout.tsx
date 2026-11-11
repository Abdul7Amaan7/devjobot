
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "DevJobBot | AI Job Application Assistant",
  description:
    "Discover jobs, analyze resume matches, and manage job applications with AI.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
