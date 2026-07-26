import { NextRequest, NextResponse } from "next/server";

// SARIF 2.1.0 — Static Analysis Results Interchange Format
// Industry standard used by GitHub Code Scanning, VS Code, Azure DevOps
// Reference: https://docs.oasis-open.org/sarif/sarif/v2.1.0/

export async function POST(req: NextRequest) {
  try {
    const { result, target } = await req.json();
    if (!result) return NextResponse.json({ error: "result is required" }, { status: 400 });

    const repoName = target?.replace("https://github.com/", "") || "unknown/repo";
    const timestamp = new Date().toISOString();

    // Build unique rules list from findings
    const ruleMap = new Map<string, any>();
    for (const f of result.findings) {
      if (!ruleMap.has(f.ruleId)) {
        ruleMap.set(f.ruleId, {
          id: f.ruleId,
          name: f.ruleName,
          shortDescription: { text: f.ruleName },
          fullDescription: { text: f.description },
          helpUri: `https://cwe.mitre.org/data/definitions/${f.cwe.replace("CWE-", "")}.html`,
          properties: {
            tags: ["security", f.owasp],
            "security-severity": severityToScore(f.severity),
          },
          defaultConfiguration: {
            level: severityToSarifLevel(f.severity),
          },
          help: {
            text: f.remediation,
            markdown: `**Remediation:** ${f.remediation}\n\n**CWE:** [${f.cwe}](https://cwe.mitre.org/data/definitions/${f.cwe.replace("CWE-", "")}.html)\n\n**OWASP:** ${f.owasp}`,
          },
        });
      }
    }

    // Build results array
    const sarifResults = result.findings.map((f: any) => ({
      ruleId: f.ruleId,
      level: severityToSarifLevel(f.severity),
      message: {
        text: `${f.description} (${f.cwe})`,
      },
      locations: [
        {
          physicalLocation: {
            artifactLocation: {
              uri: f.file,
              uriBaseId: "%SRCROOT%",
            },
            region: {
              startLine: f.line,
              startColumn: f.column,
              snippet: {
                text: f.snippet,
              },
            },
          },
        },
      ],
      properties: {
        severity: f.severity,
        cwe: f.cwe,
        owasp: f.owasp,
        remediation: f.remediation,
      },
    }));

    // Full SARIF 2.1.0 document
    const sarif = {
      $schema: "https://raw.githubusercontent.com/oasis-tcs/sarif-spec/master/Schemata/sarif-schema-2.1.0.json",
      version: "2.1.0",
      runs: [
        {
          tool: {
            driver: {
              name: "CodeSentinel",
              version: "1.0.0",
              informationUri: "https://github.com/your-username/codesentinel",
              semanticVersion: "1.0.0",
              rules: Array.from(ruleMap.values()),
              properties: {
                comment: "Custom SAST engine — static security analysis",
              },
            },
          },
          invocations: [
            {
              executionSuccessful: true,
              endTimeUtc: timestamp,
              toolExecutionNotifications: [],
            },
          ],
          results: sarifResults,
          artifacts: result.filesSummary.map((f: any) => ({
            location: {
              uri: f.file,
              uriBaseId: "%SRCROOT%",
            },
          })),
          properties: {
            repoUrl: target,
            repoName,
            riskScore: result.riskScore,
            scannedFiles: result.scannedFiles,
            scanDurationMs: result.duration,
          },
        },
      ],
    };

    return new NextResponse(JSON.stringify(sarif, null, 2), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="codesentinel-${repoName.replace("/", "-")}.sarif"`,
      },
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "SARIF export failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function severityToSarifLevel(severity: string): string {
  switch (severity) {
    case "CRITICAL":
    case "HIGH":
      return "error";
    case "MEDIUM":
      return "warning";
    case "LOW":
    case "INFO":
      return "note";
    default:
      return "warning";
  }
}

function severityToScore(severity: string): string {
  // GitHub uses 0.0-10.0 scale for security-severity
  switch (severity) {
    case "CRITICAL": return "9.8";
    case "HIGH":     return "7.5";
    case "MEDIUM":   return "5.0";
    case "LOW":      return "2.5";
    default:         return "1.0";
  }
}
