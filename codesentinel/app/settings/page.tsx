"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

interface Settings {
  groqApiKey: string;
  failOnCritical: boolean;
  failOnHigh: boolean;
  maxFileSizeKb: number;
  enableTaintAnalysis: boolean;
}

const DEFAULT_SETTINGS: Settings = {
  groqApiKey: "",
  failOnCritical: true,
  failOnHigh: false,
  maxFileSizeKb: 512,
  enableTaintAnalysis: true,
};

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!checked)}
      className={`relative w-10 h-5 rounded-full transition-colors flex-shrink-0 ${checked ? "bg-red-500" : "bg-zinc-700"}`}>
      <span className={`absolute top-0.5 w-4 h-4 bg-white rounded-full shadow transition-transform ${checked ? "left-5.5 translate-x-0.5" : "left-0.5"}`} style={{ left: checked ? "calc(100% - 1.25rem - 0.125rem)" : "0.125rem" }} />
    </button>
  );
}

function Section({ title, description, children }: { title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="bg-zinc-900 border border-zinc-800 rounded-2xl overflow-hidden">
      <div className="px-6 py-4 border-b border-zinc-800">
        <h2 className="text-white font-mono font-bold">{title}</h2>
        <p className="text-zinc-500 text-xs font-mono mt-0.5">{description}</p>
      </div>
      <div className="p-6 space-y-5">{children}</div>
    </div>
  );
}

function Field({ label, description, type = "text", value, onChange, placeholder, masked }: {
  label: string; description?: string; type?: string;
  value: string; onChange: (v: string) => void; placeholder?: string; masked?: boolean;
}) {
  const [show, setShow] = useState(false);
  return (
    <div>
      <label className="text-zinc-300 text-sm font-mono font-semibold block mb-1">{label}</label>
      {description && <p className="text-zinc-500 text-xs font-mono mb-2">{description}</p>}
      <div className="relative">
        <input
          type={masked && !show ? "password" : type}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2.5 text-white text-sm font-mono placeholder:text-zinc-600 focus:outline-none focus:border-red-500/50 pr-10"
        />
        {masked && (
          <button onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300 transition-colors">
            {show
              ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>
              : <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>}
          </button>
        )}
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [saved, setSaved] = useState(false);
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    try {
      const stored = localStorage.getItem("codesentinel_settings");
      if (stored) setSettings({ ...DEFAULT_SETTINGS, ...JSON.parse(stored) });
    } catch { /* ignore */ }
  }, []);

  function save() {
    try {
      localStorage.setItem("codesentinel_settings", JSON.stringify(settings));
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch { /* ignore */ }
  }

  function reset() {
    setSettings(DEFAULT_SETTINGS);
    localStorage.removeItem("codesentinel_settings");
  }

  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setSettings((prev) => ({ ...prev, [key]: value }));
  }

  const envFileContent = `# .env.local — paste these values from Settings
GROQ_API_KEY=${settings.groqApiKey || "your_groq_key_here"}`;

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white">
      <div className="fixed inset-0 bg-[linear-gradient(rgba(255,59,48,0.02)_1px,transparent_1px),linear-gradient(90deg,rgba(255,59,48,0.02)_1px,transparent_1px)] bg-[size:64px_64px] pointer-events-none" />

      <header className="relative z-10 border-b border-zinc-800 bg-zinc-900/90 backdrop-blur sticky top-0">
        <div className="max-w-4xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Link href="/" className="flex items-center gap-2 group">
              <div className="w-7 h-7 bg-red-500 rounded-lg flex items-center justify-center">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>
              </div>
              <span className="font-mono font-bold group-hover:text-red-400 transition-colors">CodeSentinel</span>
            </Link>
            <span className="text-zinc-600 font-mono text-sm">/ Settings</span>
          </div>
          <div className="flex items-center gap-2">
            <button onClick={reset} className="text-xs font-mono text-zinc-500 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-3 py-2 rounded-lg transition-all">Reset</button>
            <button onClick={save}
              className={`flex items-center gap-1.5 text-xs font-mono font-bold px-4 py-2 rounded-lg transition-all ${saved ? "bg-green-500/20 text-green-400 border border-green-500/30" : "bg-red-500 hover:bg-red-400 text-white"}`}>
              {saved ? <><svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>Saved!</> : "Save Settings"}
            </button>
          </div>
        </div>
      </header>

      <div className="relative z-10 max-w-4xl mx-auto px-6 py-8 space-y-5">

        <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl px-4 py-3 flex items-start gap-3">
          <svg width="15" height="15" className="text-blue-400 flex-shrink-0 mt-0.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <p className="text-blue-300/80 text-xs font-mono leading-relaxed">
            Settings are saved to <strong>browser localStorage</strong> for reference. To actually use these keys, copy them into your <code>.env.local</code> file — the server cannot read localStorage.
          </p>
        </div>

        {/* AI Settings */}
        <Section title="AI Fix Suggestions" description="Groq provides free Llama 3 inference for contextual vulnerability explanations">
          <Field label="Groq API Key" description="Free at console.groq.com — no credit card required"
            value={settings.groqApiKey} onChange={(v) => update("groqApiKey", v)}
            placeholder="gsk_..." masked />
          <div className="flex items-start gap-3 bg-zinc-950 border border-zinc-800 rounded-xl p-3">
            <div>
              <div className="text-zinc-300 text-xs font-mono font-bold mb-1">How to get a free Groq key</div>
              <ol className="text-zinc-500 text-xs font-mono space-y-0.5 list-decimal list-inside">
                <li>Go to console.groq.com</li>
                <li>Sign up (free, no credit card)</li>
                <li>Go to API Keys → Create API Key</li>
                <li>Copy key above → Save → Add to .env.local</li>
              </ol>
            </div>
          </div>
        </Section>



        {/* Scan Preferences */}
        <Section title="Scan Preferences" description="Control scanner behavior and CI failure policies">
          <div className="space-y-4">
            {[
              { key: "failOnCritical" as keyof Settings, label: "Fail CI on CRITICAL findings", desc: "GitHub Actions workflow exits with code 1 if any critical severity finding is detected" },
              { key: "failOnHigh" as keyof Settings,     label: "Fail CI on HIGH findings",     desc: "GitHub Actions workflow exits with code 1 if any high severity finding is detected" },
              { key: "enableTaintAnalysis" as keyof Settings, label: "Enable Taint Flow Analysis", desc: "Track user-controlled data from HTTP sources to dangerous execution sinks (JS/TS only)" },
            ].map(({ key, label, desc }) => (
              <div key={key} className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-zinc-300 text-sm font-mono font-semibold">{label}</div>
                  <div className="text-zinc-500 text-xs font-mono mt-0.5">{desc}</div>
                </div>
                <Toggle checked={settings[key] as boolean} onChange={(v) => update(key, v as any)} />
              </div>
            ))}
          </div>
          <div>
            <label className="text-zinc-300 text-sm font-mono font-semibold block mb-1">Max File Size (KB)</label>
            <p className="text-zinc-500 text-xs font-mono mb-2">Files larger than this are skipped to prevent timeouts on huge repos</p>
            <input type="number" value={settings.maxFileSizeKb} onChange={(e) => update("maxFileSizeKb", Number(e.target.value))}
              min={64} max={2048} step={64}
              className="w-32 bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-red-500/50" />
            <span className="text-zinc-500 text-xs font-mono ml-2">KB (current: {settings.maxFileSizeKb} KB)</span>
          </div>
        </Section>

        {/* .env.local generator */}
        <Section title=".env.local Generator" description="Copy this into your project root to activate all features">
          <div className="bg-zinc-950 border border-zinc-800 rounded-xl overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2.5 border-b border-zinc-800 bg-zinc-900">
              <span className="text-zinc-400 text-xs font-mono">.env.local</span>
              <button onClick={() => { navigator.clipboard.writeText(envFileContent); }}
                className="flex items-center gap-1.5 text-xs font-mono text-zinc-400 hover:text-white bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 rounded-lg transition-all">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>
                Copy
              </button>
            </div>
            <pre className="px-4 py-4 text-xs font-mono text-green-400 whitespace-pre overflow-x-auto leading-relaxed">{envFileContent}</pre>
          </div>
        </Section>

        {/* About */}
        <Section title="About CodeSentinel" description="Project info and engine specifications">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {[
              { label: "Engine Version",  value: "v1.0.0" },
              { label: "Security Rules",  value: "15 built-in" },
              { label: "CWEs Covered",    value: "CWE-22, 78, 79, 89, 95, 259, 327, 338, 347, 502, 798, 918" },
              { label: "OWASP Coverage",  value: "A01 through A10 (2021)" },
              { label: "Languages",       value: "JavaScript, TypeScript, Python" },
              { label: "Taint Analysis",  value: "Source → Propagation → Sink" },
            ].map(({ label, value }) => (
              <div key={label} className="flex flex-col gap-0.5">
                <span className="text-zinc-500 text-xs font-mono">{label}</span>
                <span className="text-zinc-200 text-xs font-mono">{value}</span>
              </div>
            ))}
          </div>


        </Section>

      </div>
    </div>
  );
}
