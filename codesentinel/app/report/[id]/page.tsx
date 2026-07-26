"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";

const SEV_COLORS: Record<string, string> = {
  CRITICAL: "text-red-400 bg-red-500/10 border-red-500/30",
  HIGH:     "text-orange-400 bg-orange-500/10 border-orange-500/30",
  MEDIUM:   "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
  LOW:      "text-blue-400 bg-blue-500/10 border-blue-500/30",
};

function RiskRing({ score }: { score: number }) {
  const color = score >= 70 ? "#ef4444" : score >= 40 ? "#f97316" : score >= 20 ? "#eab308" : "#22c55e";
  const label = score >= 70 ? "HIGH RISK" : score >= 40 ? "MEDIUM RISK" : score >= 20 ? "LOW RISK" : "SECURE";
  const r = 54, circ = 2 * Math.PI * r;
  const dash = (score / 100) * circ;
  return (
    <div className="flex flex-col items-center gap-2">
      <svg width="140" height="140" viewBox="0 0 140 140">
        <circle cx="70" cy="70" r={r} fill="none" stroke="#27272a" strokeWidth="10"/>
        <circle cx="70" cy="70" r={r} fill="none" stroke={color} strokeWidth="10"
          strokeLinecap="round" strokeDasharray={`${dash} ${circ}`}
          transform="rotate(-90 70 70)" style={{ transition: "stroke-dasharray 1s ease" }}/>
        <text x="70" y="65" textAnchor="middle" fill="white" fontSize="28" fontWeight="bold" fontFamily="monospace">{score}</text>
        <text x="70" y="83" textAnchor="middle" fill="#71717a" fontSize="11" fontFamily="monospace">/ 100</text>
      </svg>
      <span className="text-xs font-mono font-bold" style={{ color }}>{label}</span>
    </div>
  );
}

export default function PublicReportPage() {
  const params = useParams();
  const id = params?.id as string;
  const [scan, setScan] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<"overview" | "findings" | "taint">("overview");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!id) return;
    fetch(`/api/history?id=${id}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setScan(data.scan);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);

  function copyLink() {
    navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <svg className="animate-spin w-8 h-8 text-red-500" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="30 70"/></svg>
        <span className="text-zinc-500 font-mono text-sm">Loading report...</span>
      </div>
    </div>
  );

  if (error || !scan) return (
    <div className="min-h-screen bg-[#0a0a0f] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="text-5xl">🔍</div>
        <div className="text-white font-mono font-bold text-xl">Report Not Found</div>
        <p className="text-zinc-500 font-mono text-sm">This report may have expired or doesn&apos;t exist.</p>
        <Link href="/" className="inline-block bg-red-500 hover:bg-red-400 text-white font-mono font-bold px-5 py-2.5 rounded-xl transition-all">
          Run a New Scan →
        </Link>
      </div>
    </div>
  );

  const findings = JSON.parse(scan.findings_json || "[]");
  const date = new Date(scan.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit" });

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <div className="fixed inset-0 bg-[linear-gradient(rgba(255,59,48,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,59,48,0.02)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 border-b border-zinc-800 bg-zinc-900/90 backdrop-blur">
        <div className="max-w-5xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-7 h-7 bg-red-500 rounded-lg flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>
              </svg>
            </div>
            <span className="font-mono font-bold group-hover:text-red-400 transition-colors">CodeSentinel</span>
          </Link>
          <div className="flex items-center gap-2">
            <button onClick={copyLink}
              className={`flex items-center gap-1.5 text-xs font-mono px-3 py-2 rounded-lg transition-all ${copied ? "bg-green-500/20 text-green-400 border border-green-500/30" : "bg-zinc-800 hover:bg-zinc-700 text-zinc-300"}`}>
              {copied
                ? <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>Link copied!</>
                : <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>Share Report</>}
            </button>
            <Link href="/" className="flex items-center gap-1.5 text-xs font-mono text-white bg-red-500 hover:bg-red-400 px-3 py-2 rounded-lg transition-all">
              Scan a Repo →
            </Link>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-5xl mx-auto px-6 py-8">

        {/* Repo + date */}
        <div className="mb-8">
          <div className="flex items-center gap-2 mb-2">
            <svg width="16" height="16" className="text-zinc-500" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
            </svg>
            <a href={scan.repo_url} target="_blank" rel="noopener noreferrer" className="text-white font-mono font-bold text-xl hover:text-red-400 transition-colors">{scan.repo_name}</a>
          </div>
          <p className="text-zinc-500 text-xs font-mono">Scanned on {date} · {scan.scanned_files} files · {scan.duration_ms}ms · Engine v1.0.0</p>
        </div>

        {/* Score + Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4 mb-8">
          <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-6 flex items-center justify-center">
            <RiskRing score={scan.risk_score} />
          </div>
          <div className="lg:col-span-3 grid grid-cols-2 gap-3">
            {[
              { label: "Total Findings", value: scan.total_findings, color: "text-white" },
              { label: "Files Scanned",  value: scan.scanned_files,  color: "text-white" },
              { label: "Critical",       value: scan.critical,       color: "text-red-400" },
              { label: "High",           value: scan.high,           color: "text-orange-400" },
              { label: "Medium",         value: scan.medium,         color: "text-yellow-400" },
              { label: "Low",            value: scan.low,            color: "text-blue-400" },
            ].map((s) => (
              <div key={s.label} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4">
                <div className={`text-3xl font-bold font-mono ${s.color}`}>{s.value}</div>
                <div className="text-zinc-500 text-xs font-mono mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-0 border-b border-zinc-800 mb-5">
          {[
            { id: "overview",  label: "Overview" },
            { id: "findings",  label: `Findings (${findings.length})` },
          ].map((t) => (
            <button key={t.id} onClick={() => setActiveTab(t.id as any)}
              className={`px-5 py-3 text-xs font-mono font-bold border-b-2 transition-all ${activeTab === t.id ? "border-red-500 text-white" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Overview tab */}
        {activeTab === "overview" && (
          <div className="space-y-5">
            {/* OWASP breakdown */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h3 className="text-white font-mono font-bold text-sm mb-4">OWASP Top 10 Coverage</h3>
              <div className="space-y-3">
                {[...new Set<string>(findings.map((f: any) => f.owasp as string))].map((owasp) => {
                  const count = findings.filter((f: any) => f.owasp === owasp).length;
                  const pct = scan.total_findings ? Math.min(100, (count / scan.total_findings) * 100) : 0;
                  return (
                    <div key={owasp}>
                      <div className="flex justify-between mb-1">
                        <span className="text-zinc-300 text-xs font-mono">{owasp}</span>
                        <span className="text-zinc-500 text-xs font-mono">{count} findings</span>
                      </div>
                      <div className="bg-zinc-800 rounded-full h-1.5">
                        <div className="bg-red-500 h-1.5 rounded-full transition-all" style={{ width: `${pct}%` }}/>
                      </div>
                    </div>
                  );
                })}
                {findings.length === 0 && <p className="text-zinc-600 font-mono text-sm text-center py-4">✅ No vulnerabilities detected</p>}
              </div>
            </div>

            {/* Severity breakdown */}
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
              <h3 className="text-white font-mono font-bold text-sm mb-4">Severity Breakdown</h3>
              <div className="space-y-2">
                {[
                  { label: "Critical", count: scan.critical, color: "#ef4444", w: scan.total_findings ? (scan.critical / scan.total_findings) * 100 : 0 },
                  { label: "High",     count: scan.high,     color: "#f97316", w: scan.total_findings ? (scan.high / scan.total_findings) * 100 : 0 },
                  { label: "Medium",   count: scan.medium,   color: "#eab308", w: scan.total_findings ? (scan.medium / scan.total_findings) * 100 : 0 },
                  { label: "Low",      count: scan.low,      color: "#3b82f6", w: scan.total_findings ? (scan.low / scan.total_findings) * 100 : 0 },
                ].map((s) => (
                  <div key={s.label} className="flex items-center gap-3">
                    <span className="text-zinc-400 text-xs font-mono w-14">{s.label}</span>
                    <div className="flex-1 bg-zinc-800 rounded-full h-2">
                      <div className="h-2 rounded-full transition-all" style={{ width: `${s.w}%`, background: s.color }}/>
                    </div>
                    <span className="text-zinc-400 text-xs font-mono w-5 text-right">{s.count}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* CTA */}
            <div className="bg-red-500/10 border border-red-500/20 rounded-2xl p-6 text-center">
              <div className="text-white font-mono font-bold mb-2">Scan your own repository</div>
              <p className="text-zinc-400 text-xs font-mono mb-4">CodeSentinel is free. No signup required. Runs 15+ security rules in seconds.</p>
              <Link href="/" className="inline-block bg-red-500 hover:bg-red-400 text-white font-mono font-bold px-6 py-2.5 rounded-xl transition-all">
                Start Scanning →
              </Link>
            </div>
          </div>
        )}

        {/* Findings tab */}
        {activeTab === "findings" && (
          <div className="space-y-2">
            {findings.length === 0 ? (
              <div className="text-center py-16 text-zinc-600 font-mono text-sm">✅ No vulnerabilities found in this repository</div>
            ) : findings.map((f: any, i: number) => (
              <div key={i} className={`border rounded-xl p-4 ${SEV_COLORS[f.severity] || "bg-zinc-800 border-zinc-700 text-zinc-400"}`}>
                <div className="flex items-start gap-3">
                  <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border flex-shrink-0 ${SEV_COLORS[f.severity]}`}>{f.severity}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-white text-sm font-semibold">{f.ruleName}</div>
                    <div className="text-zinc-500 text-xs font-mono mt-1 flex flex-wrap gap-3">
                      <span>📄 {f.file}:{f.line}</span>
                      <span>{f.cwe}</span>
                    </div>
                    <div className="bg-black/30 rounded-lg p-2 mt-2 font-mono text-xs text-red-300 truncate">{f.snippet}</div>
                    <p className="text-green-300/70 text-xs mt-2 font-mono leading-relaxed">🔧 {f.remediation}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
