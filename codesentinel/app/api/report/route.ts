import { NextRequest, NextResponse } from "next/server";

// Generates a structured PDF security report
// Uses pdfmake (pure JS, no external services needed)

export async function POST(req: NextRequest) {
  try {
    const { result, target } = await req.json();
    if (!result) return NextResponse.json({ error: "result is required" }, { status: 400 });

    // Build HTML report (rendered as downloadable HTML since pdfmake needs browser)
    // For a pure server-side PDF, we return structured HTML that the client prints
    const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    const repoName = target?.replace("https://github.com/", "") || "Unknown Repository";

    const severityColor: Record<string, string> = {
      CRITICAL: "#ef4444",
      HIGH: "#f97316",
      MEDIUM: "#eab308",
      LOW: "#3b82f6",
      INFO: "#71717a",
    };

    const findingRows = result.findings
      .map(
        (f: any, i: number) => `
      <tr style="border-bottom: 1px solid #e5e7eb;">
        <td style="padding: 10px 8px; font-size: 12px; color: #6b7280;">${i + 1}</td>
        <td style="padding: 10px 8px;">
          <span style="background:${severityColor[f.severity]}22; color:${severityColor[f.severity]}; padding: 2px 8px; border-radius: 4px; font-size: 11px; font-weight: bold; font-family: monospace;">${f.severity}</span>
        </td>
        <td style="padding: 10px 8px; font-size: 13px; font-weight: 600;">${f.ruleName}</td>
        <td style="padding: 10px 8px; font-size: 11px; color: #6b7280; font-family: monospace;">${f.file}:${f.line}</td>
        <td style="padding: 10px 8px; font-size: 11px; color: #6b7280;">${f.cwe}</td>
      </tr>
      <tr style="background: #fafafa; border-bottom: 1px solid #f3f4f6;">
        <td colspan="5" style="padding: 8px 8px 12px 24px;">
          <div style="background: #f9fafb; border-left: 3px solid ${severityColor[f.severity]}; padding: 8px 12px; border-radius: 0 4px 4px 0; margin-bottom: 6px;">
            <code style="font-size: 11px; color: #374151;">${f.snippet}</code>
          </div>
          <div style="font-size: 12px; color: #059669;"><strong>Remediation:</strong> ${f.remediation}</div>
        </td>
      </tr>`
      )
      .join("");

    const riskColor = result.riskScore >= 70 ? "#ef4444" : result.riskScore >= 40 ? "#f97316" : result.riskScore >= 20 ? "#eab308" : "#22c55e";
    const riskLabel = result.riskScore >= 70 ? "HIGH RISK" : result.riskScore >= 40 ? "MEDIUM RISK" : result.riskScore >= 20 ? "LOW RISK" : "SECURE";

    const html = `<!DOCTYPE html>
<html>
<head>
<meta charset="UTF-8">
<title>CodeSentinel Security Report — ${repoName}</title>
<style>
  @import url('https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;600&family=Inter:wght@400;500;600;700&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Inter', sans-serif; color: #111827; background: white; }
  .header { background: #0a0a0f; color: white; padding: 40px 48px; }
  .header-top { display: flex; align-items: center; gap: 12px; margin-bottom: 24px; }
  .logo { width: 36px; height: 36px; background: #ef4444; border-radius: 8px; display: flex; align-items: center; justify-content: center; }
  .brand { font-family: 'JetBrains Mono', monospace; font-size: 20px; font-weight: 700; }
  .report-title { font-size: 28px; font-weight: 700; margin-bottom: 8px; }
  .report-meta { color: #9ca3af; font-size: 14px; font-family: 'JetBrains Mono', monospace; }
  .content { padding: 40px 48px; }
  .section { margin-bottom: 36px; }
  .section-title { font-size: 16px; font-weight: 700; color: #111827; margin-bottom: 16px; padding-bottom: 8px; border-bottom: 2px solid #f3f4f6; text-transform: uppercase; letter-spacing: 0.05em; font-family: 'JetBrains Mono', monospace; }
  .stats-grid { display: grid; grid-template-columns: repeat(5, 1fr); gap: 16px; margin-bottom: 32px; }
  .stat-card { border: 1px solid #e5e7eb; border-radius: 12px; padding: 16px; text-align: center; }
  .stat-value { font-size: 28px; font-weight: 700; font-family: 'JetBrains Mono', monospace; }
  .stat-label { font-size: 11px; color: #6b7280; margin-top: 4px; text-transform: uppercase; letter-spacing: 0.05em; }
  table { width: 100%; border-collapse: collapse; }
  th { background: #f9fafb; padding: 10px 8px; text-align: left; font-size: 11px; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: 0.05em; border-bottom: 2px solid #e5e7eb; }
  .footer { background: #f9fafb; padding: 24px 48px; margin-top: 40px; border-top: 1px solid #e5e7eb; display: flex; justify-content: space-between; align-items: center; }
  .footer-text { font-size: 12px; color: #9ca3af; font-family: 'JetBrains Mono', monospace; }
  @media print { .no-print { display: none; } }
</style>
</head>
<body>

<div class="header">
  <div class="header-top">
    <div class="logo">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2.5">
        <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>
        <path d="M9 12l2 2 4-4"/>
      </svg>
    </div>
    <span class="brand">CodeSentinel</span>
  </div>
  <div class="report-title">Security Scan Report</div>
  <div class="report-meta">
    Repository: ${repoName} &nbsp;·&nbsp; Generated: ${date} &nbsp;·&nbsp; Engine: v1.0.0
  </div>
</div>

<div class="content">

  <!-- Risk Summary -->
  <div class="section">
    <div class="section-title">Executive Summary</div>
    <div class="stats-grid">
      <div class="stat-card" style="border-color: ${riskColor}40; background: ${riskColor}08;">
        <div class="stat-value" style="color: ${riskColor};">${result.riskScore}</div>
        <div class="stat-label" style="color: ${riskColor};">${riskLabel}</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color: #ef4444;">${result.critical}</div>
        <div class="stat-label">Critical</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color: #f97316;">${result.high}</div>
        <div class="stat-label">High</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color: #eab308;">${result.medium}</div>
        <div class="stat-label">Medium</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color: #3b82f6;">${result.low}</div>
        <div class="stat-label">Low</div>
      </div>
    </div>
    <table>
      <tr>
        <td style="padding: 8px 0; font-size: 13px; color: #6b7280; width: 160px;">Files Scanned</td>
        <td style="padding: 8px 0; font-size: 13px; font-weight: 600;">${result.scannedFiles}</td>
        <td style="padding: 8px 0; font-size: 13px; color: #6b7280; width: 160px;">Total Findings</td>
        <td style="padding: 8px 0; font-size: 13px; font-weight: 600;">${result.totalFindings}</td>
        <td style="padding: 8px 0; font-size: 13px; color: #6b7280; width: 160px;">Scan Duration</td>
        <td style="padding: 8px 0; font-size: 13px; font-weight: 600;">${result.duration}ms</td>
      </tr>
    </table>
  </div>

  <!-- Findings -->
  <div class="section">
    <div class="section-title">Detailed Findings (${result.totalFindings})</div>
    ${result.totalFindings === 0
      ? `<div style="text-align:center; padding: 40px; color: #22c55e; font-size: 18px;">✅ No vulnerabilities detected</div>`
      : `<table>
          <thead>
            <tr>
              <th style="width:30px;">#</th>
              <th style="width:90px;">Severity</th>
              <th>Rule</th>
              <th>Location</th>
              <th>CWE</th>
            </tr>
          </thead>
          <tbody>${findingRows}</tbody>
        </table>`
    }
  </div>

</div>

<div class="footer">
  <div class="footer-text">CodeSentinel SAST Engine · Educational use only · Scan public repos only</div>
  <div class="footer-text">Generated ${date}</div>
</div>

<div class="no-print" style="position:fixed; bottom:24px; right:24px;">
  <button onclick="window.print()" style="background:#ef4444;color:white;border:none;padding:12px 24px;border-radius:10px;font-weight:700;font-size:14px;cursor:pointer;font-family:monospace;">
    🖨️ Print / Save as PDF
  </button>
</div>

</body>
</html>`;

    return new NextResponse(html, {
      headers: {
        "Content-Type": "text/html",
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Report generation failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
