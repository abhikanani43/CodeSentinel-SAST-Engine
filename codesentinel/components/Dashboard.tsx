"use client";

import { useState } from "react";
import RuleBuilder from "./RuleBuilder";
import GitHubActionsSetup from "./GitHubActionsSetup";
import TaintPanel from "./TaintPanel";
import Link from "next/link";

const SEV = {
  CRITICAL: { color: "text-red-400",    bg: "bg-red-500/10",    border: "border-red-500/30",    dot: "bg-red-500",    badge: "bg-red-500/20 text-red-300"    },
  HIGH:     { color: "text-orange-400", bg: "bg-orange-500/10", border: "border-orange-500/30", dot: "bg-orange-500", badge: "bg-orange-500/20 text-orange-300" },
  MEDIUM:   { color: "text-yellow-400", bg: "bg-yellow-500/10", border: "border-yellow-500/30", dot: "bg-yellow-500", badge: "bg-yellow-500/20 text-yellow-300" },
  LOW:      { color: "text-blue-400",   bg: "bg-blue-500/10",   border: "border-blue-500/30",   dot: "bg-blue-500",   badge: "bg-blue-500/20 text-blue-300"   },
  INFO:     { color: "text-zinc-400",   bg: "bg-zinc-500/10",   border: "border-zinc-500/30",   dot: "bg-zinc-500",   badge: "bg-zinc-500/20 text-zinc-300"   },
} as const;

function Spinner() {
  return <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="30 70"/></svg>;
}

function RiskGauge({ score }: { score: number }) {
  const color = score >= 70 ? "#ef4444" : score >= 40 ? "#f97316" : score >= 20 ? "#eab308" : "#22c55e";
  const label = score >= 70 ? "HIGH" : score >= 40 ? "MEDIUM" : score >= 20 ? "LOW" : "SECURE";
  const dashLen = (score / 100) * 188;
  const angle = (score / 100) * 180 - 90;
  return (
    <div className="flex flex-col items-center">
      <svg width="140" height="82" viewBox="0 0 140 82">
        <path d="M 10 76 A 60 60 0 0 1 130 76" fill="none" stroke="#27272a" strokeWidth="10" strokeLinecap="round" />
        <path d="M 10 76 A 60 60 0 0 1 130 76" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round"
          strokeDasharray={`${dashLen} 188`} style={{ transition: "stroke-dasharray 0.8s ease" }} />
        <g transform={`rotate(${angle}, 70, 76)`}>
          <line x1="70" y1="76" x2="70" y2="26" stroke="white" strokeWidth="2" strokeLinecap="round" />
          <circle cx="70" cy="76" r="4" fill="white" />
        </g>
        <text x="70" y="66" textAnchor="middle" fill="white" fontSize="22" fontWeight="bold" fontFamily="monospace">{score}</text>
      </svg>
      <span className="text-xs font-mono mt-0.5" style={{ color }}>{label} RISK</span>
    </div>
  );
}

function SparklesIcon({ className = "w-3.5 h-3.5" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
    </svg>
  );
}

function AISuggestion({ finding }: { finding: any }) {
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  async function getSuggestion() {
    setLoading(true);
    try {
      const res = await fetch("/api/suggest", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ finding }) });
      const data = await res.json();
      setSuggestion(data.suggestion || data.error);
    } catch { setSuggestion("Failed to get suggestion."); }
    finally { setLoading(false); }
  }
  if (suggestion) return (
    <div className="bg-purple-500/10 border border-purple-500/20 rounded-lg p-3 mt-2">
      <div className="text-purple-400 text-xs font-mono font-bold mb-2 flex items-center gap-1.5">
        <SparklesIcon />
        AI Fix Suggestion
      </div>
      <div className="text-purple-200/80 text-xs leading-relaxed whitespace-pre-wrap">{suggestion}</div>
    </div>
  );
  return (
    <button onClick={getSuggestion} disabled={loading}
      className="flex items-center gap-1.5 text-xs font-mono text-purple-400 hover:text-purple-300 bg-purple-500/10 hover:bg-purple-500/20 border border-purple-500/20 px-3 py-1.5 rounded-lg transition-all mt-2 disabled:opacity-50">
      {loading ? <Spinner /> : <SparklesIcon />}
      {loading ? "Getting AI fix..." : "Get AI Fix Suggestion"}
    </button>
  );
}

export default function Dashboard({ result, target, savedId, onReset }: { result: any; target: string; savedId?: string | null; onReset: () => void }) {
  const [activeTab, setActiveTab] = useState<"findings" | "taint" | "rules" | "ci" | "report">("findings");
  const [activeFilter, setActiveFilter] = useState("ALL");
  const [expandedFinding, setExpandedFinding] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [exportingReport, setExportingReport] = useState(false);
  const [exportingSarif, setExportingSarif] = useState(false);

  const repoName = target.replace("https://github.com/", "");

  const filtered = result.findings.filter((f: any) => {
    const matchesSev = activeFilter === "ALL" || f.severity === activeFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || f.ruleName.toLowerCase().includes(q) || f.file.toLowerCase().includes(q) || f.cwe.toLowerCase().includes(q);
    return matchesSev && matchesSearch;
  });

  async function exportReport() {
    setExportingReport(true);
    try {
      const res = await fetch("/api/report", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ result, target }) });
      const html = await res.text();
      const blob = new Blob([html], { type: "text/html" });
      const url = URL.createObjectURL(blob);
      const win = window.open(url, "_blank");
      if (!win) { const a = document.createElement("a"); a.href = url; a.download = "codesentinel-report.html"; a.click(); }
    } catch { alert("Report generation failed"); }
    finally { setExportingReport(false); }
  }

  async function exportSarif() {
    setExportingSarif(true);
    try {
      const res = await fetch("/api/sarif", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ result, target }) });
      const sarif = await res.text();
      const blob = new Blob([sarif], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `codesentinel-${repoName.replace("/", "-")}.sarif`;
      a.click();
    } catch { alert("SARIF export failed"); }
    finally { setExportingSarif(false); }
  }

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <div className="fixed inset-0 bg-[linear-gradient(rgba(255,59,48,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,59,48,0.02)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />

      {/* Header */}
      <header className="relative z-10 border-b border-zinc-800 bg-zinc-900/90 backdrop-blur sticky top-0">
        <div className="max-w-7xl mx-auto px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-7 h-7 bg-red-500 rounded-lg flex items-center justify-center">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
            </div>
            <span className="font-mono font-bold">CodeSentinel</span>
            <span className="text-zinc-600 font-mono text-sm hidden sm:block">/ {repoName}</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={exportSarif} disabled={exportingSarif}
              className="flex items-center gap-1.5 text-xs font-mono text-zinc-300 bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg transition-all disabled:opacity-50">
              {exportingSarif ? <Spinner /> : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>}
              SARIF
            </button>
            <button onClick={exportReport} disabled={exportingReport}
              className="flex items-center gap-1.5 text-xs font-mono text-zinc-300 bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg transition-all disabled:opacity-50">
              {exportingReport ? <Spinner /> : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>}
              PDF
            </button>
            <button onClick={onReset}
              className="flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg transition-all">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
              New Scan
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="max-w-7xl mx-auto px-6 flex border-t border-zinc-800 overflow-x-auto">
          {[
            { id: "findings", label: "Findings", count: result.totalFindings },
            { id: "taint",    label: "Taint Analysis", count: result.taintFindings?.length ?? 0 },
            { id: "rules",    label: "Rule Builder", count: null },
            { id: "ci",       label: "GitHub Actions CI", count: null },
            { id: "report",   label: "Summary", count: null },
          ].map((tab) => (
            <button key={tab.id} onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-5 py-3 text-xs font-mono font-bold border-b-2 transition-all whitespace-nowrap ${activeTab === tab.id ? "border-red-500 text-white" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
              {tab.label}
              {tab.count !== null && <span className={`px-1.5 py-0.5 rounded text-xs ${activeTab === tab.id ? "bg-red-500/20 text-red-300" : "bg-zinc-800 text-zinc-500"}`}>{tab.count}</span>}
            </button>
          ))}
        </div>
      </header>

      <div className="relative z-10 max-w-7xl mx-auto px-6 py-6">

        {/* ── FINDINGS TAB ── */}
        {activeTab === "findings" && (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-6">
              <div className="lg:col-span-2 bg-zinc-900 border border-zinc-800 rounded-2xl p-5 flex items-center gap-5">
                <RiskGauge score={result.riskScore} />
                <div>
                  <div className="text-zinc-500 text-xs font-mono uppercase tracking-widest mb-1">Scan Complete</div>
                  <div className="text-2xl font-bold font-mono">{result.totalFindings} <span className="text-zinc-600 text-sm">findings</span></div>
                  <div className="text-zinc-600 text-xs font-mono mt-1">{result.scannedFiles} files · {result.duration}ms</div>
                </div>
              </div>
              {[
                { label: "CRITICAL", count: result.critical, c: "text-red-400",    b: "bg-red-500/10 border-red-500/20"       },
                { label: "HIGH",     count: result.high,     c: "text-orange-400", b: "bg-orange-500/10 border-orange-500/20" },
                { label: "MEDIUM",   count: result.medium,   c: "text-yellow-400", b: "bg-yellow-500/10 border-yellow-500/20" },
                { label: "LOW",      count: result.low,      c: "text-blue-400",   b: "bg-blue-500/10 border-blue-500/20"     },
              ].map((s) => (
                <div key={s.label} className={`${s.b} border rounded-2xl p-4 flex flex-col justify-between cursor-pointer hover:opacity-80 transition-opacity`}
                  onClick={() => setActiveFilter(activeFilter === s.label ? "ALL" : s.label)}>
                  <div className={`text-xs font-mono uppercase tracking-widest ${s.c}`}>{s.label}</div>
                  <div className={`text-4xl font-bold font-mono ${s.c}`}>{s.count}</div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 mb-3">
                  <div className="flex gap-1.5 flex-wrap">
                    {["ALL","CRITICAL","HIGH","MEDIUM","LOW"].map((f) => (
                      <button key={f} onClick={() => setActiveFilter(f)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${activeFilter === f ? "bg-red-500 text-white" : "bg-zinc-800 text-zinc-400 hover:bg-zinc-700"}`}>{f}</button>
                    ))}
                  </div>
                  <div className="relative flex-1 min-w-[160px]">
                    <svg className="absolute left-2.5 top-1/2 -translate-y-1/2 text-zinc-600" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
                    <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search rules, files, CWE..."
                      className="w-full bg-zinc-900 border border-zinc-800 rounded-lg pl-7 pr-3 py-1.5 text-xs font-mono text-white placeholder:text-zinc-600 focus:outline-none focus:border-zinc-600" />
                  </div>
                  <span className="text-xs font-mono text-zinc-600 flex-shrink-0">{filtered.length} results</span>
                </div>

                <div className="space-y-2 max-h-[65vh] overflow-y-auto pr-1">
                  {filtered.length === 0 ? (
                    <div className="text-center py-16 text-zinc-600 font-mono text-sm">
                      {result.totalFindings === 0 ? "✅ No vulnerabilities found — clean repo!" : "No findings match filter"}
                    </div>
                  ) : filtered.map((finding: any, i: number) => {
                    const cfg = SEV[finding.severity as keyof typeof SEV] || SEV.INFO;
                    const key = `${finding.ruleId}-${i}`;
                    const isOpen = expandedFinding === key;
                    return (
                      <div key={key} className={`${cfg.bg} border ${cfg.border} rounded-xl overflow-hidden`}>
                        <button className="w-full text-left p-4" onClick={() => setExpandedFinding(isOpen ? null : key)}>
                          <div className="flex items-start gap-3">
                            <div className={`w-2 h-2 rounded-full ${cfg.dot} mt-1.5 flex-shrink-0`} />
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded ${cfg.badge}`}>{finding.severity}</span>
                                <span className="text-white text-sm font-semibold">{finding.ruleName}</span>
                                <span className="text-zinc-600 text-xs font-mono">{finding.ruleId}</span>
                              </div>
                              <div className="mt-1 flex items-center gap-3 text-xs font-mono text-zinc-500">
                                <span className="truncate max-w-[200px]">📄 {finding.file}</span>
                                <span>line {finding.line}</span>
                                <span className="text-zinc-600">{finding.cwe}</span>
                              </div>
                            </div>
                            <svg className={`w-4 h-4 text-zinc-600 flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
                          </div>
                        </button>
                        {isOpen && (
                          <div className="border-t border-zinc-800/50 px-4 pb-4 pt-3 space-y-3">
                            <p className="text-zinc-400 text-xs leading-relaxed">{finding.description}</p>
                            <div className="bg-zinc-950 rounded-lg p-3 font-mono text-xs overflow-x-auto">
                              <div className="text-zinc-600 mb-1">📍 {finding.file}:{finding.line}</div>
                              <code className="text-red-300 whitespace-pre-wrap break-all">{finding.snippet}</code>
                            </div>
                            <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
                              <div className="text-green-400 text-xs font-mono font-bold mb-1">🔧 Remediation</div>
                              <p className="text-green-300/80 text-xs leading-relaxed">{finding.remediation}</p>
                            </div>
                            <div className="flex gap-2 flex-wrap">
                              <span className="text-xs font-mono px-2 py-1 bg-zinc-800 text-zinc-400 rounded">{finding.cwe}</span>
                              <span className="text-xs font-mono px-2 py-1 bg-zinc-800 text-zinc-400 rounded truncate max-w-[220px]">{finding.owasp}</span>
                            </div>
                            <AISuggestion finding={finding} />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Sidebar */}
              <div className="space-y-4">
                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                  <h3 className="text-white font-mono font-bold text-sm mb-4">Files at Risk</h3>
                  <div className="space-y-2">
                    {result.filesSummary.slice(0, 8).map((f: any) => (
                      <div key={f.file} className="flex items-center justify-between gap-2">
                        <span className="text-zinc-400 text-xs font-mono truncate flex-1">{f.file.split("/").pop()}</span>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {f.critical > 0 && <span className="text-xs font-mono text-red-400 bg-red-500/10 px-1.5 py-0.5 rounded">{f.critical}C</span>}
                          {f.high > 0 && <span className="text-xs font-mono text-orange-400 bg-orange-500/10 px-1.5 py-0.5 rounded">{f.high}H</span>}
                          <span className="text-xs font-mono text-zinc-600 w-4 text-right">{f.findings}</span>
                        </div>
                      </div>
                    ))}
                    {result.filesSummary.length === 0 && <p className="text-zinc-600 text-xs font-mono">No vulnerable files found</p>}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                  <h3 className="text-white font-mono font-bold text-sm mb-4">OWASP Coverage</h3>
                  <div className="space-y-2.5">
                    {[...new Set<string>(result.findings.map((f: any) => f.owasp as string))].slice(0, 6).map((owasp) => {
                      const count = result.findings.filter((f: any) => f.owasp === owasp).length;
                      const pct = result.totalFindings ? Math.min(100, (count / result.totalFindings) * 100) : 0;
                      return (
                        <div key={owasp}>
                          <div className="flex justify-between mb-1">
                            <span className="text-zinc-500 text-xs font-mono truncate">{owasp.split("–")[0]?.trim()}</span>
                            <span className="text-zinc-600 text-xs font-mono">{count}</span>
                          </div>
                          <div className="bg-zinc-800 rounded-full h-1"><div className="bg-red-500 h-1 rounded-full" style={{ width: `${pct}%` }} /></div>
                        </div>
                      );
                    })}
                    {result.findings.length === 0 && <p className="text-zinc-600 text-xs font-mono">No OWASP categories triggered</p>}
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                  <h3 className="text-white font-mono font-bold text-sm mb-3">Exports</h3>
                  <div className="space-y-2">
                    <button onClick={exportSarif} disabled={exportingSarif}
                      className="w-full flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white font-mono text-xs py-2.5 px-3 rounded-lg transition-all">
                      {exportingSarif ? <Spinner /> : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>}
                      Download SARIF (GitHub Security)
                    </button>
                    <button onClick={exportReport} disabled={exportingReport}
                      className="w-full flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white font-mono text-xs py-2.5 px-3 rounded-lg transition-all">
                      {exportingReport ? <Spinner /> : <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>}
                      Download PDF Report
                    </button>
                    <button onClick={() => setActiveTab("ci")}
                      className="w-full flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white font-mono text-xs py-2.5 px-3 rounded-lg transition-all">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
                      Setup GitHub Actions CI
                    </button>
                  </div>
                </div>

                <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5">
                  <h3 className="text-white font-mono font-bold text-sm mb-3">Scan Metadata</h3>
                  {[["Repository", repoName], ["Files Scanned", result.scannedFiles], ["Duration", `${result.duration}ms`], ["Engine", "v1.0.0"], ["Rules Applied", "15+"]].map(([k, v]) => (
                    <div key={k} className="flex justify-between py-1.5 border-b border-zinc-800 last:border-0">
                      <span className="text-zinc-500 text-xs font-mono">{k}</span>
                      <span className="text-zinc-300 text-xs font-mono truncate ml-2 max-w-[120px] text-right">{v}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </>
        )}

        {/* ── TAINT ANALYSIS TAB ── */}
        {activeTab === "taint" && (
          <div className="max-w-3xl">
            <TaintPanel taintFindings={result.taintFindings || []} />
          </div>
        )}

        {/* ── RULE BUILDER TAB ── */}
        {activeTab === "rules" && (
          <div className="max-w-3xl">
            <div className="bg-yellow-500/10 border border-yellow-500/20 rounded-xl p-4 mb-6 flex items-start gap-3">
              <svg width="16" height="16" className="text-yellow-400 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
              <p className="text-yellow-300/80 text-xs font-mono leading-relaxed">Custom rules run alongside the 15 built-in rules on your <strong>next scan</strong>. Use the playground to test patterns first.</p>
            </div>
            <RuleBuilder />
          </div>
        )}

        {/* ── CI/CD TAB ── */}
        {activeTab === "ci" && (
          <div className="max-w-3xl">
            <GitHubActionsSetup />
          </div>
        )}

        {/* ── REPORT TAB ── */}
        {activeTab === "report" && (
          <div className="max-w-3xl space-y-5">
            <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-6">
              <h2 className="text-white font-mono font-bold mb-1">Security Posture Summary</h2>
              <p className="text-zinc-500 text-xs font-mono mb-5">Auto-generated assessment for <span className="text-zinc-300">{repoName}</span></p>

              <div className="flex items-center gap-6 mb-6 pb-6 border-b border-zinc-800">
                <RiskGauge score={result.riskScore} />
                <div className="flex-1">
                  {result.riskScore >= 70 && (
                    <div className="text-red-400 font-mono font-bold mb-2 flex items-center gap-1.5">
                      <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                        <line x1="12" y1="9" x2="12" y2="13"/>
                        <line x1="12" y1="17" x2="12.01" y2="17"/>
                      </svg>
                      Critical security issues require immediate attention
                    </div>
                  )}
                  {result.riskScore >= 40 && result.riskScore < 70 && (
                    <div className="text-orange-400 font-mono font-bold mb-2 flex items-center gap-1.5">
                      <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                        <line x1="12" y1="9" x2="12" y2="13"/>
                        <line x1="12" y1="17" x2="12.01" y2="17"/>
                      </svg>
                      Significant vulnerabilities — remediate before production
                    </div>
                  )}
                  {result.riskScore > 0 && result.riskScore < 40 && (
                    <div className="text-yellow-400 font-mono font-bold mb-2 flex items-center gap-1.5">
                      <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <circle cx="12" cy="12" r="10"/>
                        <line x1="12" y1="8" x2="12" y2="12"/>
                        <line x1="12" y1="16" x2="12.01" y2="16"/>
                      </svg>
                      Minor issues detected — review and fix low-risk findings
                    </div>
                  )}
                  {result.riskScore === 0 && (
                    <div className="text-green-400 font-mono font-bold mb-2 flex items-center gap-1.5">
                      <svg className="w-4 h-4 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                        <polyline points="22 4 12 14.01 9 11.01"/>
                      </svg>
                      No vulnerabilities detected by automated rules
                    </div>
                  )}
                  <p className="text-zinc-400 text-xs leading-relaxed">Automated SAST scan detected <strong className="text-white">{result.totalFindings} findings</strong> across {result.scannedFiles} scanned files. Manual security review is recommended for logic flaws and business-layer vulnerabilities.</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 mb-6">
                {[["Critical", result.critical, "#ef4444"], ["High", result.high, "#f97316"], ["Medium", result.medium, "#eab308"], ["Low", result.low, "#3b82f6"]].map(([label, count, color]) => (
                  <div key={label as string} className="flex items-center gap-3 bg-zinc-950 rounded-xl p-3">
                    <div className="w-2 h-8 rounded-full" style={{ background: color as string }} />
                    <div>
                      <div className="font-mono font-bold text-xl" style={{ color: color as string }}>{count}</div>
                      <div className="text-zinc-500 text-xs font-mono">{label} severity</div>
                    </div>
                  </div>
                ))}
              </div>

              {result.findings.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-zinc-400 font-mono text-xs uppercase tracking-widest">Top Vulnerability Categories</h3>
                  {[...new Set<string>(result.findings.map((f: any) => f.owasp as string))].slice(0, 5).map((owasp) => {
                    const items = result.findings.filter((f: any) => f.owasp === owasp);
                    return (
                      <div key={owasp} className="bg-zinc-950 rounded-xl p-4">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-white text-sm font-semibold">{owasp}</span>
                          <span className="text-zinc-500 text-xs font-mono">{items.length} findings</span>
                        </div>
                        <div className="flex flex-wrap gap-1.5">
                          {[...new Set<string>(items.map((f: any) => f.ruleName as string))].map((r) => (
                            <span key={r} className="text-xs font-mono px-2 py-0.5 bg-zinc-800 text-zinc-400 rounded">{r}</span>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <button onClick={exportReport} disabled={exportingReport}
                className="flex items-center justify-center gap-2 bg-red-500 hover:bg-red-400 disabled:opacity-50 text-white font-mono font-bold py-3.5 rounded-xl transition-all">
                {exportingReport ? <Spinner /> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7,10 12,15 17,10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>}
                Download PDF Report
              </button>
              <button onClick={exportSarif} disabled={exportingSarif}
                className="flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white font-mono font-bold py-3.5 rounded-xl transition-all">
                {exportingSarif ? <Spinner /> : <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/></svg>}
                Download SARIF
              </button>
            </div>

            {/* Share + Badge section */}
            {savedId && (
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-4">
                <h3 className="text-white font-mono font-bold text-sm flex items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/></svg>
                  Share This Report
                </h3>

                {/* Public report link */}
                <div>
                  <label className="text-zinc-500 text-xs font-mono uppercase tracking-widest block mb-2">Public Report Link</label>
                  <div className="flex gap-2">
                    <div className="flex-1 bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-zinc-400 text-xs font-mono truncate">
                      {typeof window !== "undefined" ? `${window.location.origin}/report/${savedId}` : `/report/${savedId}`}
                    </div>
                    <button onClick={() => {
                      const url = `${window.location.origin}/report/${savedId}`;
                      navigator.clipboard.writeText(url);
                    }} className="flex-shrink-0 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-2 rounded-lg text-xs font-mono transition-all flex items-center gap-1.5">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                      Copy
                    </button>
                    <Link href={`/report/${savedId}`} target="_blank"
                      className="flex-shrink-0 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 px-3 py-2 rounded-lg text-xs font-mono transition-all">
                      Open ↗
                    </Link>
                  </div>
                </div>

                {/* README badge */}
                <div>
                  <label className="text-zinc-500 text-xs font-mono uppercase tracking-widest block mb-2">README Badge</label>
                  <div className="bg-zinc-950 border border-zinc-700 rounded-lg p-3 font-mono text-xs">
                    <div className="text-zinc-500 mb-1">Markdown:</div>
                    <div className="text-green-400 break-all">
                      {typeof window !== "undefined"
                        ? `[![CodeSentinel](${window.location.origin}/api/badge?id=${savedId})](${window.location.origin}/report/${savedId})`
                        : `[![CodeSentinel](/api/badge?id=${savedId})](/report/${savedId})`}
                    </div>
                  </div>
                  <button onClick={() => {
                    const md = `[![CodeSentinel](${window.location.origin}/api/badge?id=${savedId})](${window.location.origin}/report/${savedId})`;
                    navigator.clipboard.writeText(md);
                  }} className="mt-2 text-xs font-mono text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-3 py-1.5 rounded-lg transition-all flex items-center gap-1.5">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                    Copy badge markdown
                  </button>
                </div>

                {/* Compare link */}
                <div>
                  <label className="text-zinc-500 text-xs font-mono uppercase tracking-widest block mb-2">Compare With Another Scan</label>
                  <Link href={`/compare?base=${savedId}`}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-zinc-300 bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg transition-all">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>
                    Open in Comparison Tool →
                  </Link>
                </div>
              </div>
            )}

            {!savedId && (
              <div className="bg-zinc-900/50 border border-dashed border-zinc-700 rounded-2xl p-4 text-center">
                <p className="text-zinc-600 text-xs font-mono">Configure Supabase to enable shareable report links, badges, and scan comparison.</p>
              </div>
            )}
          </div>
        )}

      </div>
    </div>
  );
}
