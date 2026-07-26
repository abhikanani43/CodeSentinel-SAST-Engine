"use client";

import { useState } from "react";

interface TaintFinding {
  severity: "CRITICAL" | "HIGH";
  sourceFile: string;
  sourceLine: number;
  sourceSnippet: string;
  sourceDescription: string;
  sinkFile: string;
  sinkLine: number;
  sinkSnippet: string;
  sinkDescription: string;
  taintedVariable: string;
  flowPath: string[];
  cwe: string;
  owasp: string;
  remediation: string;
}

const SEV_CFG = {
  CRITICAL: { badge: "bg-red-500/20 text-red-400 border-red-500/30", border: "border-red-500/30 bg-red-500/5", dot: "bg-red-500" },
  HIGH:     { badge: "bg-orange-500/20 text-orange-400 border-orange-500/30", border: "border-orange-500/30 bg-orange-500/5", dot: "bg-orange-500" },
};

export default function TaintPanel({ taintFindings }: { taintFindings: TaintFinding[] }) {
  const [expanded, setExpanded] = useState<number | null>(null);

  if (!taintFindings || taintFindings.length === 0) {
    return (
      <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8 text-center">
        <div className="text-3xl mb-3">🔒</div>
        <div className="text-white font-mono font-bold mb-1">No Taint Flow Issues</div>
        <p className="text-zinc-500 text-xs font-mono leading-relaxed max-w-md mx-auto">
          No user-controlled data flows into dangerous sinks were detected. This analysis traces variables from HTTP request sources to SQL, shell, XSS, and file I/O sinks.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-3 bg-purple-500/10 border border-purple-500/20 rounded-xl p-4">
        <svg width="16" height="16" className="text-purple-400 mt-0.5 flex-shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
        <div>
          <div className="text-purple-300 font-mono font-bold text-sm mb-1">Taint Analysis — Data Flow Tracking</div>
          <p className="text-purple-300/70 text-xs font-mono leading-relaxed">
            These findings trace user-controlled data from HTTP request sources through variable assignments to dangerous function sinks. This goes beyond simple pattern matching — it detects second-order injections that regex cannot catch.
          </p>
        </div>
      </div>

      {taintFindings.map((finding, i) => {
        const cfg = SEV_CFG[finding.severity] || SEV_CFG.HIGH;
        const isOpen = expanded === i;
        return (
          <div key={i} className={`border rounded-xl overflow-hidden ${cfg.border}`}>
            <button className="w-full text-left p-4" onClick={() => setExpanded(isOpen ? null : i)}>
              <div className="flex items-start gap-3">
                <div className={`w-2 h-2 rounded-full ${cfg.dot} mt-1.5 flex-shrink-0`} />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1.5">
                    <span className={`text-xs font-mono font-bold px-2 py-0.5 rounded border ${cfg.badge}`}>{finding.severity}</span>
                    <span className="text-white text-sm font-semibold">Taint Flow: {finding.sinkDescription}</span>
                  </div>
                  <div className="flex items-center gap-4 text-xs font-mono text-zinc-500 flex-wrap">
                    <span><span className="text-red-400 font-bold">Source:</span> <span className="text-zinc-300">{finding.sourceDescription}</span> (line {finding.sourceLine})</span>
                    <span>→</span>
                    <span><span className="text-orange-400 font-bold">Sink:</span> <span className="text-zinc-300">{finding.sinkFile}:{finding.sinkLine}</span></span>
                  </div>
                  <div className="mt-1.5 flex gap-2 flex-wrap">
                    <span className="text-xs font-mono px-1.5 py-0.5 bg-zinc-800 text-zinc-400 rounded">var: {finding.taintedVariable}</span>
                    <span className="text-xs font-mono px-1.5 py-0.5 bg-zinc-800 text-zinc-400 rounded">{finding.cwe}</span>
                  </div>
                </div>
                <svg className={`w-4 h-4 text-zinc-600 flex-shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="m6 9 6 6 6-6"/></svg>
              </div>
            </button>

            {isOpen && (
              <div className="border-t border-zinc-800/50 px-4 pb-4 pt-3 space-y-4">
                {/* Flow path */}
                <div>
                  <div className="text-zinc-400 text-xs font-mono font-bold mb-2 uppercase tracking-widest">Data Flow Path</div>
                  <div className="space-y-1.5">
                    {finding.flowPath.map((step, j) => (
                      <div key={j} className="flex items-start gap-2">
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center text-xs font-mono flex-shrink-0 mt-0.5 ${j === 0 ? "bg-blue-500/20 text-blue-400" : j === finding.flowPath.length - 1 ? "bg-red-500/20 text-red-400" : "bg-zinc-700 text-zinc-400"}`}>
                          {j === 0 ? "S" : j === finding.flowPath.length - 1 ? "⚡" : "→"}
                        </div>
                        <code className="text-xs font-mono text-zinc-300 leading-relaxed">{step}</code>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Source code */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <div className="text-blue-400 text-xs font-mono font-bold mb-1.5">🔵 Source (user input)</div>
                    <div className="bg-zinc-950 rounded-lg p-3">
                      <div className="text-zinc-600 text-xs font-mono mb-1">{finding.sourceFile}:{finding.sourceLine}</div>
                      <code className="text-blue-300 text-xs font-mono whitespace-pre-wrap break-all">{finding.sourceSnippet}</code>
                    </div>
                  </div>
                  <div>
                    <div className="text-red-400 text-xs font-mono font-bold mb-1.5">🔴 Sink (danger zone)</div>
                    <div className="bg-zinc-950 rounded-lg p-3">
                      <div className="text-zinc-600 text-xs font-mono mb-1">{finding.sinkFile}:{finding.sinkLine}</div>
                      <code className="text-red-300 text-xs font-mono whitespace-pre-wrap break-all">{finding.sinkSnippet}</code>
                    </div>
                  </div>
                </div>

                {/* Remediation */}
                <div className="bg-green-500/10 border border-green-500/20 rounded-lg p-3">
                  <div className="text-green-400 text-xs font-mono font-bold mb-1">🔧 Remediation</div>
                  <p className="text-green-300/80 text-xs font-mono leading-relaxed">{finding.remediation}</p>
                </div>

                <div className="flex gap-2">
                  <span className="text-xs font-mono px-2 py-1 bg-zinc-800 text-zinc-400 rounded">{finding.cwe}</span>
                  <span className="text-xs font-mono px-2 py-1 bg-zinc-800 text-zinc-400 rounded truncate">{finding.owasp}</span>
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
