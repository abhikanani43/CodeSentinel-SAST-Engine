"use client";

import { useState } from "react";

interface WorkflowConfig {
  deployUrl: string;
  failOnCritical: boolean;
  failOnHigh: boolean;
  branches: string;
  notifySlack: boolean;
  slackWebhook: string;
}

export default function GitHubActionsSetup() {
  const [config, setConfig] = useState<WorkflowConfig>({
    deployUrl: "https://your-codesentinel.vercel.app",
    failOnCritical: true,
    failOnHigh: false,
    branches: "main, develop",
    notifySlack: false,
    slackWebhook: "",
  });
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState<"workflow" | "action" | "setup">("setup");

  function generateWorkflow(): string {
    const branches = config.branches.split(",").map((b) => b.trim()).filter(Boolean);
    const failConditions = [];
    if (config.failOnCritical) failConditions.push('.critical > 0');
    if (config.failOnHigh) failConditions.push('.high > 0');
    const failCheck = failConditions.length
      ? `\n      - name: Fail on critical/high findings\n        run: |\n          CRITICAL=$(echo "$SCAN_RESULT" | jq '.data.critical')\n          HIGH=$(echo "$SCAN_RESULT" | jq '.data.high')\n          ${config.failOnCritical ? 'if [ "$CRITICAL" -gt "0" ]; then echo "❌ CRITICAL vulnerabilities found: $CRITICAL" && exit 1; fi' : ''}${config.failOnCritical && config.failOnHigh ? '\n          ' : ''}${config.failOnHigh ? 'if [ "$HIGH" -gt "0" ]; then echo "❌ HIGH vulnerabilities found: $HIGH" && exit 1; fi' : ''}`
      : '';

    const slackStep = config.notifySlack && config.slackWebhook
      ? `\n      - name: Notify Slack\n        if: always()\n        run: |\n          RISK=$(echo "$SCAN_RESULT" | jq '.data.riskScore')\n          FINDINGS=$(echo "$SCAN_RESULT" | jq '.data.totalFindings')\n          REPO="\${{ github.repository }}"\n          curl -s -X POST '${config.slackWebhook}' \\\n            -H 'Content-type: application/json' \\\n            --data "{\\"text\\":\\"🛡️ CodeSentinel scan: *$REPO* — Risk: $RISK/100, Findings: $FINDINGS\\"}"`
      : '';

    return `# ─────────────────────────────────────────────
# CodeSentinel SAST — GitHub Actions Workflow
# Drop this file into: .github/workflows/sast.yml
# ─────────────────────────────────────────────

name: CodeSentinel Security Scan

on:
  push:
    branches: [${branches.map((b) => `"${b}"`).join(", ")}]
  pull_request:
    branches: [${branches.map((b) => `"${b}"`).join(", ")}]
  workflow_dispatch: # Allow manual trigger

jobs:
  security-scan:
    name: SAST Security Scan
    runs-on: ubuntu-latest
    permissions:
      contents: read
      security-events: write  # Required to upload SARIF

    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Run CodeSentinel SAST Scan
        id: sast
        run: |
          REPO_URL="https://github.com/\${{ github.repository }}"
          echo "Scanning: $REPO_URL"

          SCAN_RESULT=$(curl -s -X POST "${config.deployUrl}/api/scan" \\
            -H "Content-Type: application/json" \\
            -d "{\\"githubUrl\\": \\"$REPO_URL\\"}")

          echo "SCAN_RESULT=$SCAN_RESULT" >> $GITHUB_ENV

          # Extract summary metrics
          RISK=$(echo "$SCAN_RESULT" | jq '.data.riskScore')
          TOTAL=$(echo "$SCAN_RESULT" | jq '.data.totalFindings')
          CRITICAL=$(echo "$SCAN_RESULT" | jq '.data.critical')
          HIGH=$(echo "$SCAN_RESULT" | jq '.data.high')

          echo "risk_score=$RISK" >> $GITHUB_OUTPUT
          echo "total_findings=$TOTAL" >> $GITHUB_OUTPUT
          echo "critical=$CRITICAL" >> $GITHUB_OUTPUT
          echo "high=$HIGH" >> $GITHUB_OUTPUT

          # Print summary to console
          echo "──────────────────────────────"
          echo "🛡️  CodeSentinel Scan Results"
          echo "──────────────────────────────"
          echo "Risk Score  : $RISK / 100"
          echo "Total       : $TOTAL findings"
          echo "Critical    : $CRITICAL"
          echo "High        : $HIGH"
          echo "──────────────────────────────"

      - name: Generate SARIF report
        if: always()
        run: |
          REPO_URL="https://github.com/\${{ github.repository }}"
          curl -s -X POST "${config.deployUrl}/api/sarif" \\
            -H "Content-Type: application/json" \\
            -d "{\\"result\\": $(echo $SCAN_RESULT | jq '.data'), \\"target\\": \\"$REPO_URL\\"}" \\
            -o codesentinel.sarif
          echo "SARIF report generated"

      - name: Upload SARIF to GitHub Security tab
        if: always()
        uses: github/codeql-action/upload-sarif@v3
        with:
          sarif_file: codesentinel.sarif
          category: codesentinel${failCheck}${slackStep}

      - name: Add scan summary to job
        if: always()
        run: |
          RISK=\${{ steps.sast.outputs.risk_score }}
          TOTAL=\${{ steps.sast.outputs.total_findings }}
          CRITICAL=\${{ steps.sast.outputs.critical }}
          HIGH=\${{ steps.sast.outputs.high }}
          echo "## 🛡️ CodeSentinel Security Scan" >> $GITHUB_STEP_SUMMARY
          echo "| Metric | Value |" >> $GITHUB_STEP_SUMMARY
          echo "|--------|-------|" >> $GITHUB_STEP_SUMMARY
          echo "| Risk Score | $RISK / 100 |" >> $GITHUB_STEP_SUMMARY
          echo "| Total Findings | $TOTAL |" >> $GITHUB_STEP_SUMMARY
          echo "| Critical | $CRITICAL |" >> $GITHUB_STEP_SUMMARY
          echo "| High | $HIGH |" >> $GITHUB_STEP_SUMMARY
`;
  }

  function copyWorkflow() {
    navigator.clipboard.writeText(generateWorkflow());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const tabs = [
    { id: "setup", label: "1. Configure" },
    { id: "workflow", label: "2. YAML File" },
    { id: "action", label: "3. Setup Guide" },
  ];

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-white font-mono font-bold text-lg">GitHub Actions Integration</h2>
        <p className="text-zinc-500 text-xs font-mono mt-1">Auto-scan every push and PR. View results in GitHub Security tab.</p>
      </div>

      {/* Tabs */}
      <div className="flex gap-0 border-b border-zinc-800">
        {tabs.map((t) => (
          <button key={t.id} onClick={() => setActiveTab(t.id as any)}
            className={`px-5 py-2.5 text-xs font-mono font-bold border-b-2 transition-all ${activeTab === t.id ? "border-red-500 text-white" : "border-transparent text-zinc-500 hover:text-zinc-300"}`}>
            {t.label}
          </button>
        ))}
      </div>

      {/* ── Configure Tab ── */}
      {activeTab === "setup" && (
        <div className="space-y-5 max-w-lg">
          <div>
            <label className="text-zinc-400 text-xs font-mono uppercase tracking-widest block mb-2">Your CodeSentinel Deploy URL</label>
            <input value={config.deployUrl} onChange={(e) => setConfig({ ...config, deployUrl: e.target.value })}
              placeholder="https://your-app.vercel.app"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-red-500/50" />
            <p className="text-zinc-600 text-xs font-mono mt-1.5">The URL where you deployed CodeSentinel on Vercel</p>
          </div>

          <div>
            <label className="text-zinc-400 text-xs font-mono uppercase tracking-widest block mb-2">Trigger Branches</label>
            <input value={config.branches} onChange={(e) => setConfig({ ...config, branches: e.target.value })}
              placeholder="main, develop"
              className="w-full bg-zinc-950 border border-zinc-700 rounded-xl px-4 py-3 text-white text-sm font-mono focus:outline-none focus:border-red-500/50" />
            <p className="text-zinc-600 text-xs font-mono mt-1.5">Comma-separated branch names to scan on push/PR</p>
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
            <div className="text-zinc-400 text-xs font-mono uppercase tracking-widest mb-1">Failure Policy</div>
            {[
              { key: "failOnCritical", label: "Fail CI on CRITICAL findings", desc: "Block merges if any critical severity found" },
              { key: "failOnHigh",     label: "Fail CI on HIGH findings",     desc: "Block merges if any high severity found" },
            ].map(({ key, label, desc }) => (
              <label key={key} className="flex items-start gap-3 cursor-pointer group">
                <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 mt-0.5 transition-colors ${(config as any)[key] ? "bg-red-500" : "bg-zinc-700"}`}
                  onClick={() => setConfig({ ...config, [key]: !(config as any)[key] })}>
                  {(config as any)[key] && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
                </div>
                <div>
                  <div className="text-white text-sm font-mono group-hover:text-zinc-300">{label}</div>
                  <div className="text-zinc-600 text-xs font-mono">{desc}</div>
                </div>
              </label>
            ))}
          </div>

          <div className="bg-zinc-900 border border-zinc-800 rounded-xl p-4 space-y-3">
            <label className="flex items-center gap-3 cursor-pointer">
              <div className={`w-5 h-5 rounded flex items-center justify-center flex-shrink-0 transition-colors ${config.notifySlack ? "bg-red-500" : "bg-zinc-700"}`}
                onClick={() => setConfig({ ...config, notifySlack: !config.notifySlack })}>
                {config.notifySlack && <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><path d="M20 6L9 17l-5-5"/></svg>}
              </div>
              <div className="text-white text-sm font-mono">Notify Slack on scan completion</div>
            </label>
            {config.notifySlack && (
              <input value={config.slackWebhook} onChange={(e) => setConfig({ ...config, slackWebhook: e.target.value })}
                placeholder="https://hooks.slack.com/services/..."
                className="w-full bg-zinc-950 border border-zinc-700 rounded-lg px-3 py-2.5 text-white text-sm font-mono focus:outline-none focus:border-red-500/50" />
            )}
          </div>

          <button onClick={() => setActiveTab("workflow")}
            className="w-full bg-red-500 hover:bg-red-400 text-white font-mono font-bold py-3 rounded-xl transition-all flex items-center justify-center gap-2">
            Generate YAML →
          </button>
        </div>
      )}

      {/* ── Workflow YAML Tab ── */}
      {activeTab === "workflow" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-zinc-400 text-xs font-mono">Save this file as:</p>
              <code className="text-green-400 text-sm font-mono">.github/workflows/sast.yml</code>
            </div>
            <button onClick={copyWorkflow}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-mono font-bold transition-all ${copied ? "bg-green-500/20 text-green-400 border border-green-500/30" : "bg-zinc-800 hover:bg-zinc-700 text-white"}`}>
              {copied
                ? <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M20 6L9 17l-5-5"/></svg>Copied!</>
                : <><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>Copy</>}
            </button>
          </div>
          <div className="bg-zinc-950 border border-zinc-800 rounded-2xl overflow-hidden">
            <div className="flex items-center gap-2 px-4 py-3 border-b border-zinc-800 bg-zinc-900">
              <div className="flex gap-1.5"><div className="w-3 h-3 rounded-full bg-red-500/60"/><div className="w-3 h-3 rounded-full bg-yellow-500/60"/><div className="w-3 h-3 rounded-full bg-green-500/60"/></div>
              <span className="text-zinc-500 text-xs font-mono">.github/workflows/sast.yml</span>
            </div>
            <pre className="overflow-x-auto p-5 text-xs font-mono text-green-300 leading-relaxed max-h-[500px] overflow-y-auto">
              {generateWorkflow()}
            </pre>
          </div>
        </div>
      )}

      {/* ── Setup Guide Tab ── */}
      {activeTab === "action" && (
        <div className="space-y-4 max-w-2xl">
          {[
            {
              step: "01",
              title: "Deploy CodeSentinel to Vercel",
              content: "Push this project to GitHub, connect it to Vercel (free). Your app URL will be https://your-app.vercel.app",
              code: "vercel --prod",
            },
            {
              step: "02",
              title: "Create the workflow file",
              content: "In your target repository (the one you want to scan), create the directory and file:",
              code: "mkdir -p .github/workflows\ntouch .github/workflows/sast.yml",
            },
            {
              step: "03",
              title: "Paste the generated YAML",
              content: 'Copy the YAML from the "YAML File" tab and paste it into .github/workflows/sast.yml',
              code: null,
            },
            {
              step: "04",
              title: "Enable GitHub Security tab (SARIF)",
              content: "Go to your repo → Settings → Code security → Enable Code Scanning. SARIF results will appear in the Security tab automatically.",
              code: null,
            },
            {
              step: "05",
              title: "Push and watch it run",
              content: "Push any commit to the configured branch. Go to Actions tab to see the scan running live.",
              code: "git add .github/workflows/sast.yml\ngit commit -m 'feat: add CodeSentinel SAST'\ngit push",
            },
          ].map(({ step, title, content, code }) => (
            <div key={step} className="flex gap-4">
              <div className="w-8 h-8 bg-red-500/20 border border-red-500/30 rounded-lg flex items-center justify-center flex-shrink-0 text-red-400 text-xs font-mono font-bold">{step}</div>
              <div className="flex-1 pb-4 border-b border-zinc-800 last:border-0">
                <div className="text-white font-mono font-semibold mb-1">{title}</div>
                <p className="text-zinc-400 text-xs leading-relaxed mb-2">{content}</p>
                {code && (
                  <div className="bg-zinc-950 rounded-lg p-3 font-mono text-xs text-green-400 whitespace-pre">{code}</div>
                )}
              </div>
            </div>
          ))}

          <div className="bg-blue-500/10 border border-blue-500/20 rounded-xl p-4">
            <div className="text-blue-400 text-xs font-mono font-bold mb-2">💡 What happens after setup?</div>
            <ul className="text-blue-300/70 text-xs font-mono space-y-1">
              <li>→ Every push triggers a SAST scan via the CodeSentinel API</li>
              <li>→ Results appear in GitHub Actions logs with a summary</li>
              <li>→ SARIF file is uploaded to GitHub Security tab automatically</li>
              <li>→ PRs are blocked if CRITICAL findings are found (if configured)</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}
