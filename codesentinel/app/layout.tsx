import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CodeSentinel — SAST Security Scanner",
  description: "Free static application security testing engine. Scans GitHub repos for vulnerabilities using 15+ rules mapped to OWASP Top 10 and CWE IDs. Built from scratch.",
  keywords: ["SAST", "security scanner", "vulnerability scanner", "AppSec", "OWASP", "CWE", "static analysis"],
  authors: [{ name: "CodeSentinel" }],
  openGraph: {
    title: "CodeSentinel — SAST Security Scanner",
    description: "Scan any public GitHub repo for security vulnerabilities. Free, no signup, built from scratch.",
    type: "website",
    url: "https://your-app.vercel.app",
  },
  twitter: {
    card: "summary_large_image",
    title: "CodeSentinel — SAST Security Scanner",
    description: "Free vulnerability scanner for GitHub repos. 15+ rules, taint analysis, AI fix suggestions.",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
