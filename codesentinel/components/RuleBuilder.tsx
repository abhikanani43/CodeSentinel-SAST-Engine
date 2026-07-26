"use client";

import { useState } from "react";

interface CustomRule {
  id: string;
  name: string;
  severity: "CRITICAL" | "HIGH" | "MEDIUM" | "LOW";
  cwe: string;
  pattern: string;
  remediation: string;
}

const SEVERITY_COLORS = {
  CRITICAL: "text-red-400 bg-red-500/10 border-red-500/30",
  HIGH: "text-orange-400 bg-orange-500/10 border-orange-500/30",
  MEDIUM: "text-yellow-400 bg-yellow-500/10 border-yellow-500/30",
  LOW: "text-blue-400 bg-blue-500/10 border-blue-500/30",
};

const STARTER_RULES: CustomRule[] = [
  {
    id: "CUSTOM-001",
    name: "TODO Security Comment",
    severity: "LOW",
    cwe: "CWE-546",
    pattern: "TODO.*(?:auth|security|password|secret|token|vuln|fix)",
    remediation: "Resolve all security-related TODO comments before shipping to production.",
  },
  {
    id: "CUSTOM-002",
    name: "console.log with sensitive data",
    severity: "MEDIUM",
    cwe: "CWE-532",
    pattern: "console\\.log\\(.*(?:password|token|secret|key|auth)",
    remediation: "Never log sensitive data. Use a structured logger with data masking.",
  },
];

export default function RuleBuilder({ onRulesChange }: { onRulesChange?: (rules: CustomRule[]) => void }) {
  const [rules, setRules] = useState<CustomRule[]>(STARTER_RULES);
  const [editing, setEditing] = useState<CustomRule | null>(null);
  const [testInput, setTestInput] = useState("");
  const [testResults, setTestResults] = useState<{ ruleId: string; matched: boolean; line?: number }[]>([]);
  const [showForm, setShowForm] = useState(false);

  const emptyRule: CustomRule = {
    id: `CUSTOM-${String(rules.length + 1).padStart(3, "0")}`,
    name: "",
    severity: "MEDIUM",
    cwe: "",
    pattern: "",
    remediation: "",
  };

  function saveRule(rule: CustomRule) {
    if (!rule.name || !rule.pattern) return;
    const updated = editing && rules.find((r) => r.id === editing.id)
      ? rules.map((r) => (r.id === rule.id ? rule : r))
      : [...rules, { ...rule, id: `CUSTOM-${String(rules.length + 1).padStart(3, "0")}` }];
    setRules(updated);
    onRulesChange?.(updated);
    setEditing(null);
    setShowForm(false);
  }

  function deleteRule(id: string) {
    const updated = rules.filter((r) => r.id !== id);
    setRules(updated);
    onRulesChange?.(updated);
  }

  function testRules() {
    const lines = testInput.split("\n");
    const results = rules.map((rule) => {
      try {
        const regex = new RegExp(rule.pattern, "i");
        for (let i = 0; i < lines.length; i++) {
          if (regex.test(lines[i])) {
            return { ruleId: rule.id, matched: true, line: i + 1 };
          }
        }
        return { ruleId: rule.id, matched: false };
      } catch {
        return { ruleId: rule.id, matched: false };
      }
    });
    setTestResults(results);
  }

  const FormPanel = ({ initial }: { initial: CustomRule }) => {
    const [form, setForm] = useState(initial);
    const [patternError, setPatternError] = useState("");

    function validatePattern(p: string) {
      try {
        new RegExp(p);
        setPatternError("");
        return true;
      } catch (e: any) {
        setPatternError(e.message);
        return false;
      }
    }

    return (
      <div className="bg-zinc-900 border border-zinc-700 rounded-xl p-5 space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-white font-mono font-bold text-sm">{editing ? "Edit Rule" : "New Rule"}</h3>
          <button onClick={() => { setShowForm(false); setEditing(null); }} className="text-zinc-600 hover:text-white">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 6L6 18M6 6l12 12" /></svg>
          </button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-zinc-500 text-xs font-mono mb-1.5 block">Rule Name *</label>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Hardcoded Token"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-red-500/50" />
          </div>
          <div>
            <label className="text-zinc-500 text-xs font-mono mb-1.5 block">Severity *</label>
            <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as any })}
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-red-500/50">
              {["CRITICAL", "HIGH", "MEDIUM", "LOW"].map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
        </div>

        <div>
          <label className="text-zinc-500 text-xs font-mono mb-1.5 block">Regex Pattern *</label>
          <input value={form.pattern}
            onChange={(e) => { setForm({ ...form, pattern: e.target.value }); validatePattern(e.target.value); }}
            placeholder="e.g. (api_key|secret)\\s*=\\s*[A-Za-z0-9]{16,}"
            className={`w-full bg-zinc-950 border rounded-lg px-3 py-2 text-green-300 text-sm font-mono focus:outline-none transition-colors ${patternError ? "border-red-500/60" : "border-zinc-700 focus:border-red-500/50"}`} />
          {patternError && <div className="text-red-400 text-xs font-mono mt-1">{patternError}</div>}
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-zinc-500 text-xs font-mono mb-1.5 block">CWE ID</label>
            <input value={form.cwe} onChange={(e) => setForm({ ...form, cwe: e.target.value })}
              placeholder="e.g. CWE-798"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-red-500/50" />
          </div>
        </div>

        <div>
          <label className="text-zinc-500 text-xs font-mono mb-1.5 block">Remediation Advice</label>
          <textarea value={form.remediation} onChange={(e) => setForm({ ...form, remediation: e.target.value })}
            placeholder="What should a developer do to fix this?"
            rows={2}
            className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2 text-white text-sm font-mono focus:outline-none focus:border-red-500/50 resize-none" />
        </div>

        <div className="flex gap-2 pt-1">
          <button onClick={() => saveRule(form)} disabled={!form.name || !form.pattern || !!patternError}
            className="flex-1 bg-red-500 hover:bg-red-400 disabled:bg-zinc-700 disabled:text-zinc-500 text-white font-mono font-bold text-sm py-2.5 rounded-lg transition-all">
            Save Rule
          </button>
          <button onClick={() => { setShowForm(false); setEditing(null); }}
            className="px-4 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 font-mono text-sm rounded-lg transition-all">
            Cancel
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-white font-mono font-bold">Custom Rule Builder</h2>
          <p className="text-zinc-500 text-xs font-mono mt-0.5">{rules.length} rules · These run alongside built-in rules</p>
        </div>
        <button onClick={() => { setEditing(null); setShowForm(true); }}
          className="flex items-center gap-2 bg-red-500 hover:bg-red-400 text-white font-mono font-bold text-xs px-4 py-2 rounded-lg transition-all">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M12 5v14M5 12h14" /></svg>
          Add Rule
        </button>
      </div>

      {/* Form */}
      {(showForm || editing) && <FormPanel initial={editing || emptyRule} />}

      {/* Rules list */}
      <div className="space-y-2">
        {rules.map((rule) => {
          const testResult = testResults.find((r) => r.ruleId === rule.id);
          return (
            <div key={rule.id} className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex items-start gap-3">
              <span className={`text-xs font-mono font-bold px-2 py-1 rounded border flex-shrink-0 ${SEVERITY_COLORS[rule.severity]}`}>
                {rule.severity}
              </span>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-white text-sm font-semibold">{rule.name}</span>
                  {rule.cwe && <span className="text-zinc-600 text-xs font-mono">{rule.cwe}</span>}
                  {testResult && (
                    <span className={`text-xs font-mono px-2 py-0.5 rounded ${testResult.matched ? "bg-red-500/20 text-red-400" : "bg-green-500/20 text-green-400"}`}>
                      {testResult.matched ? `⚡ Match line ${testResult.line}` : "✓ No match"}
                    </span>
                  )}
                </div>
                <code className="text-green-400 text-xs font-mono block mt-1 truncate">{rule.pattern}</code>
              </div>
              <div className="flex gap-1.5 flex-shrink-0">
                <button onClick={() => { setEditing(rule); setShowForm(false); }}
                  className="p-1.5 text-zinc-500 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-lg transition-all">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" /><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" /></svg>
                </button>
                <button onClick={() => deleteRule(rule.id)}
                  className="p-1.5 text-zinc-500 hover:text-red-400 bg-zinc-800 hover:bg-red-500/10 rounded-lg transition-all">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3,6 5,6 21,6" /><path d="M19 6l-1 14H6L5 6" /><path d="M10 11v6M14 11v6" /><path d="M9 6V4h6v2" /></svg>
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Test Playground */}
      <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-5">
        <h3 className="text-white font-mono font-bold text-sm mb-3 flex items-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5L14.5 2z" /><polyline points="14,2 14,8 20,8" /></svg>
          Rule Playground — Test Against Code
        </h3>
        <textarea value={testInput} onChange={(e) => setTestInput(e.target.value)}
          placeholder={`Paste code here to test your rules...\n\nExample:\nconst api_key = "sk-abc123def456ghi789"\nconsole.log(password, token)\nconst hash = crypto.createHash('md5')`}
          rows={6}
          className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-3 text-green-300 text-xs font-mono focus:outline-none focus:border-red-500/50 resize-none mb-3" />
        <button onClick={testRules} disabled={!testInput.trim()}
          className="w-full bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white font-mono font-bold text-sm py-2.5 rounded-lg transition-all flex items-center justify-center gap-2">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polygon points="5,3 19,12 5,21 5,3" /></svg>
          Run All Rules Against Code
        </button>
      </div>
    </div>
  );
}
