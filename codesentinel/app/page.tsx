"use client";

import { useState, useEffect } from "react";
import Dashboard from "@/components/Dashboard";
import Link from "next/link";

const SCAN_STEPS = [
  "Validating repository URL...",
  "Connecting to GitHub...",
  "Shallow cloning repository...",
  "Detecting languages...",
  "Walking file tree...",
  "Loading security rules...",
  "Running pattern analysis...",
  "Running taint flow analysis...",
  "Calculating risk score...",
  "Generating findings report...",
];

const DEMO_STATS = [
  { label: "Rules", value: "15+" },
  { label: "CWEs", value: "12" },
  { label: "OWASP", value: "A01–A10" },
  { label: "Languages", value: "JS · TS · Py" },
];

const FEATURE_CARDS = [
  {
    icon: "pattern",
    title: "Pattern Rules",
    desc: "15+ hand-crafted rules detecting SQLi, XSS, hardcoded secrets, insecure crypto, SSRF, path traversal and more."
  },
  {
    icon: "taint",
    title: "Taint Analysis",
    desc: "Traces user-controlled data from HTTP request sources through variable chains to dangerous execution sinks."
  },
  {
    icon: "ai",
    title: "AI Fix Suggestions",
    desc: "Groq Llama 3 explains each finding in context and shows you the exact secure code replacement."
  },
  {
    icon: "ci",
    title: "GitHub Actions CI",
    desc: "Auto-generates a workflow YAML. Every push triggers a scan. Results appear in GitHub Security tab via SARIF."
  },
  {
    icon: "report",
    title: "PDF Report Export",
    desc: "Export standard security audit reports directly as a clean PDF or HTML file for sharing with development teams."
  },
  {
    icon: "rules",
    title: "Custom Rule Builder",
    desc: "Interactively test and define your own security regex patterns in the built-in live playground."
  },
];

export default function Home() {
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<any>(null);
  const [scanTarget, setScanTarget] = useState("");
  const [savedId, setSavedId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [completedSteps, setCompletedSteps] = useState<number[]>([]);

  useEffect(() => {
    if (!loading) { setStepIndex(0); setCompletedSteps([]); return; }
    const interval = setInterval(() => {
      setCompletedSteps((prev) => {
        const next = prev.length < SCAN_STEPS.length - 1 ? [...prev, prev.length] : prev;
        setStepIndex(next.length);
        return next;
      });
    }, 2800);
    return () => clearInterval(interval);
  }, [loading]);

  async function handleScan() {
    if (!url.trim()) return;
    setLoading(true);
    setError("");
    setResult(null);
    setCompletedSteps([]);
    setStepIndex(0);
    try {
      const res = await fetch("/api/scan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ githubUrl: url.trim() }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Scan failed");
      setScanTarget(url.trim());
      setResult(json.data);
      setSavedId(json.savedId || null);
    } catch (e: any) {
      setError(e.message || "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  if (result) {
    return <Dashboard result={result} target={scanTarget} savedId={savedId} onReset={() => { setResult(null); setSavedId(null); }} />;
  }

  return (
    <main className="min-h-screen bg-[#0a0a0f] text-white overflow-x-hidden">

      {/* Grid background */}
      <div className="fixed inset-0 bg-[linear-gradient(rgba(255,59,48,0.03)_1px,transparent_1px),linear-gradient(90deg,rgba(255,59,48,0.03)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />

      {/* Top glow */}
      <div className="fixed top-0 left-1/2 -translate-x-1/2 w-[600px] h-[300px] bg-red-500/10 rounded-full blur-[120px] pointer-events-none" />

      {/* Nav */}
      <nav className="relative z-10 border-b border-zinc-800/60 bg-zinc-950/80 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 bg-red-500 rounded-lg flex items-center justify-center shadow-lg shadow-red-500/30">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="M9 12l2 2 4-4" />
              </svg>
            </div>
            <span className="font-mono font-bold text-lg tracking-tight">CodeSentinel</span>
            <span className="hidden sm:inline text-zinc-600 font-mono text-xs px-2 py-0.5 bg-zinc-900 border border-zinc-800 rounded-full">v1.0.0</span>
          </div>
          <div className="flex items-center gap-2">
            <Link href="/settings" className="text-xs font-mono text-zinc-400 hover:text-white px-3 py-2 rounded-lg hover:bg-zinc-800 transition-all">Settings</Link>
            <a href="https://github.com" target="_blank" rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs font-mono text-zinc-300 bg-zinc-800 hover:bg-zinc-700 border border-zinc-700 px-3 py-2 rounded-lg transition-all">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor"><path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/></svg>
              GitHub
            </a>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pt-20 pb-16 text-center">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-red-400 bg-red-500/10 border border-red-500/20 px-3 py-1.5 rounded-full mb-6">
          <span className="w-1.5 h-1.5 bg-red-500 rounded-full animate-pulse" />
          Open Source · 100% Free · No Signup Required
        </div>

        <h1 className="text-5xl sm:text-6xl font-bold tracking-tight mb-6 leading-tight">
          Security Scanner
        </h1>

        <p className="text-zinc-400 text-lg max-w-2xl mx-auto mb-10 leading-relaxed">
          A production-grade SAST engine with taint analysis, AI fix suggestions, SARIF export, GitHub Actions CI, and scan history — all free, no black boxes.
        </p>

        {/* Scanner input */}
        <div className="max-w-2xl mx-auto mb-6">
          <div className="bg-zinc-900/90 border border-zinc-700 rounded-2xl p-5 backdrop-blur shadow-2xl shadow-black/40">
            <div className="flex gap-3">
              <div className="flex-1 relative">
                <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-500">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0 0 24 12c0-6.63-5.37-12-12-12z"/>
                  </svg>
                </span>
                <input
                  type="text"
                  value={url}
                  onChange={(e) => setUrl(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleScan()}
                  placeholder="https://github.com/owner/repo"
                  className="w-full bg-zinc-950 border border-zinc-700 rounded-xl pl-10 pr-4 py-3.5 text-white text-sm font-mono placeholder:text-zinc-600 focus:outline-none focus:border-red-500/60 focus:ring-1 focus:ring-red-500/20 transition-all"
                />
              </div>
              <button
                onClick={handleScan}
                disabled={loading || !url.trim()}
                className="px-7 py-3.5 bg-red-500 hover:bg-red-400 disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-mono font-bold text-sm rounded-xl transition-all shadow-lg shadow-red-500/20 disabled:shadow-none flex items-center gap-2 whitespace-nowrap"
              >
                {loading ? (
                  <><svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="30 70" /></svg>Scanning</>
                ) : (
                  <><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>Scan Now</>
                )}
              </button>
            </div>

            {error && (
              <div className="mt-3 flex items-center gap-2 text-red-400 text-xs font-mono bg-red-500/10 border border-red-500/20 rounded-lg px-3 py-2">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></svg>
                {error}
              </div>
            )}

            {/* Live scan log */}
            {loading && (
              <div className="mt-4 border-t border-zinc-800 pt-4 space-y-1.5 font-mono text-xs">
                {SCAN_STEPS.map((step, i) => {
                  const isDone = completedSteps.includes(i);
                  const isActive = i === stepIndex;
                  return (
                    <div key={i} className={`flex items-center gap-2.5 transition-all duration-300 ${isDone ? "text-green-400" : isActive ? "text-white" : "text-zinc-700"}`}>
                      {isDone ? (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5" /></svg>
                      ) : isActive ? (
                        <svg className="animate-spin w-3 h-3" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="30 70" /></svg>
                      ) : (
                        <span className="w-3 h-3 flex items-center justify-center text-zinc-700">·</span>
                      )}
                      {step}
                    </div>
                  );
                })}
              </div>
            )}

            {!loading && (
              <p className="mt-3 text-center text-zinc-600 text-xs font-mono">
                Only scans public repositories · Analysis runs entirely in memory
              </p>
            )}
          </div>

          {/* Try examples */}
          <div className="flex items-center justify-center gap-2 mt-4 flex-wrap">
            <span className="text-zinc-600 text-xs font-mono">Try:</span>
            {[
              "https://github.com/OWASP/NodeGoat",
              "https://github.com/juice-shop/juice-shop",
              "https://github.com/webgoat/WebGoat",
            ].map((exUrl) => (
              <button key={exUrl} onClick={() => setUrl(exUrl)}
                className="text-xs font-mono text-zinc-500 hover:text-red-400 bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 px-2.5 py-1 rounded-lg transition-all truncate max-w-[200px]">
                {exUrl.replace("https://github.com/", "")}
              </button>
            ))}
          </div>
        </div>

        {/* Stats row */}
        <div className="flex items-center justify-center gap-0 flex-wrap">
          {DEMO_STATS.map((s, i) => (
            <div key={s.label} className="flex items-center">
              <div className="px-5 py-2 text-center">
                <div className="text-white font-mono font-bold text-lg">{s.value}</div>
                <div className="text-zinc-600 text-xs font-mono">{s.label}</div>
              </div>
              {i < DEMO_STATS.length - 1 && <div className="w-px h-8 bg-zinc-800" />}
            </div>
          ))}
        </div>
      </section>

      {/* Feature grid */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-20">
        <div className="text-center mb-10">
          <h2 className="text-2xl font-bold font-mono mb-2">Key Features</h2>
          <p className="text-zinc-500 text-sm font-mono">Comprehensive security analysis suite</p>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURE_CARDS.map((f) => {
            const Icon = {
              pattern: (
                <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
                </svg>
              ),
              taint: (
                <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="5" cy="6" r="3"/><circle cx="19" cy="18" r="3"/><path d="M5 9v5a2 2 0 0 0 2 2h10"/>
                </svg>
              ),
              ai: (
                <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
                </svg>
              ),
              ci: (
                <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                </svg>
              ),
              report: (
                <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/>
                </svg>
              ),
              rules: (
                <svg className="w-5 h-5 text-red-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>
                </svg>
              )
            }[f.icon as keyof typeof Icon];
            return (
              <div key={f.title} className="bg-zinc-900/60 border border-zinc-800 hover:border-zinc-700 rounded-2xl p-5 transition-all group">
                <div className="mb-3">{Icon}</div>
                <div className="text-white font-mono font-bold text-sm mb-2 group-hover:text-red-400 transition-colors">{f.title}</div>
                <p className="text-zinc-500 text-xs leading-relaxed">{f.desc}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* How it works */}
      <section className="relative z-10 max-w-6xl mx-auto px-6 pb-20">
        <div className="bg-zinc-900/60 border border-zinc-800 rounded-2xl p-8">
          <h2 className="text-xl font-bold font-mono mb-6 text-center">How CodeSentinel Works</h2>
          <div className="grid grid-cols-1 sm:grid-cols-4 gap-6">
            {[
              { step: "01", title: "Clone",   desc: "Shallow-clones the repo to a temp dir. No full history needed.",        icon: "clone" },
              { step: "02", title: "Parse",   desc: "Walks the file tree, detects languages, reads each source file.",        icon: "parse" },
              { step: "03", title: "Analyze", desc: "Runs 15+ pattern rules AND taint flow analysis in parallel.",             icon: "analyze" },
              { step: "04", title: "Report",  desc: "Scores findings by severity, maps to OWASP/CWE, generates report.",      icon: "report" },
            ].map((s, i) => {
              const StepIcon = {
                clone: (
                  <svg className="w-5 h-5 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/>
                    <polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/>
                  </svg>
                ),
                parse: (
                  <svg className="w-5 h-5 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2z"/>
                    <path d="M6 18H2v3a2 2 0 0 0 2 2h2"/>
                  </svg>
                ),
                analyze: (
                  <svg className="w-5 h-5 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
                  </svg>
                ),
                report: (
                  <svg className="w-5 h-5 text-red-500" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
                  </svg>
                )
              }[s.icon as keyof typeof StepIcon];
              return (
                <div key={s.step} className="relative">
                  {i < 3 && <div className="hidden sm:block absolute top-5 left-full w-full h-px bg-gradient-to-r from-zinc-700 to-transparent z-10" />}
                  <div className="mb-3">{StepIcon}</div>
                  <div className="text-red-500 text-xs font-mono font-bold mb-1">{s.step}</div>
                  <div className="text-white font-mono font-bold text-sm mb-1">{s.title}</div>
                  <p className="text-zinc-500 text-xs leading-relaxed">{s.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative z-10 border-t border-zinc-800 py-8">
        <div className="max-w-6xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-red-500 rounded flex items-center justify-center">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
            </div>
            <span className="text-zinc-500 text-xs font-mono">CodeSentinel — Open Source Security Scanner</span>
          </div>
          <div className="flex items-center gap-4">
            <Link href="/settings" className="text-zinc-600 hover:text-zinc-400 text-xs font-mono transition-colors">Settings</Link>
            <span className="text-zinc-700 text-xs font-mono">For educational use only</span>
          </div>
        </div>
      </footer>
    </main>
  );
}
