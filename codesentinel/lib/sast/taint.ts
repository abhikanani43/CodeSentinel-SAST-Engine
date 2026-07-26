// ─────────────────────────────────────────────────────────────
//  CodeSentinel — Taint Analysis Engine (Phase 4)
//
//  Tracks data flow from user-controlled SOURCES to dangerous SINKS.
//  This goes beyond simple pattern matching — it traces variables
//  across assignment chains to detect second-order injections.
//
//  Example of what this catches that regex CANNOT:
//    const userInput = req.body.name;   // SOURCE
//    const query = "SELECT * FROM " + userInput;  // tainted
//    db.execute(query);                 // SINK — caught!
//
//  Architecture:
//  1. SOURCE detection: find lines that read user-controlled input
//  2. Variable tracking: follow assignment chains (taint propagation)
//  3. SINK detection: find dangerous function calls using tainted vars
// ─────────────────────────────────────────────────────────────

export interface TaintFinding {
  type: "TAINT_FLOW";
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

// ── SOURCE patterns — user-controlled input entry points ──────
const SOURCE_PATTERNS: Array<{ pattern: RegExp; description: string }> = [
  { pattern: /\b(\w+)\s*=\s*req\.(body|query|params|headers)\b/,        description: "Express.js request data" },
  { pattern: /\b(\w+)\s*=\s*request\.(body|GET|POST|args|form|data)\b/, description: "HTTP request data" },
  { pattern: /\b(\w+)\s*=\s*event\.(body|queryStringParameters)\b/,     description: "Lambda/serverless event" },
  { pattern: /\b(\w+)\s*=\s*ctx\.(query|body|params|request)\b/,        description: "Koa/Fastify context" },
  { pattern: /\b(\w+)\s*=.*?process\.argv\b/,                           description: "Command-line argument" },
  { pattern: /\b(\w+)\s*=.*?process\.env\[/,                            description: "Dynamic env variable lookup" },
  { pattern: /\b(\w+)\s*=\s*getParam|getUserInput|getInput\b/,          description: "User input helper" },
];

// ── SINK patterns — dangerous operations ─────────────────────
const SINK_PATTERNS: Array<{
  pattern: RegExp;
  description: string;
  cwe: string;
  owasp: string;
  remediation: string;
  severity: "CRITICAL" | "HIGH";
}> = [
  {
    pattern: /\b(query|execute|db\.query|connection\.query|pool\.query)\s*\(/,
    description: "SQL query execution with tainted variable",
    cwe: "CWE-89",
    owasp: "A03:2021 – Injection",
    remediation: "Use parameterized queries. Replace string concatenation with query parameters: db.query('SELECT * FROM users WHERE id = ?', [userId])",
    severity: "CRITICAL",
  },
  {
    pattern: /\b(exec|execSync|spawn|system|child_process)\s*\(/,
    description: "Shell command execution with tainted variable",
    cwe: "CWE-78",
    owasp: "A03:2021 – Injection",
    remediation: "Never pass tainted data to shell commands. Use execFile() with argument arrays, or refactor to avoid shell entirely.",
    severity: "CRITICAL",
  },
  {
    pattern: /\b(eval|Function)\s*\(/,
    description: "Dynamic code execution with tainted variable",
    cwe: "CWE-95",
    owasp: "A03:2021 – Injection",
    remediation: "Remove eval() entirely. Use JSON.parse() for JSON, or refactor to avoid dynamic code execution.",
    severity: "CRITICAL",
  },
  {
    pattern: /\.innerHTML\s*=/,
    description: "DOM XSS sink with tainted variable",
    cwe: "CWE-79",
    owasp: "A03:2021 – Injection",
    remediation: "Use textContent for plain text. If HTML is required, sanitize with DOMPurify first.",
    severity: "HIGH",
  },
  {
    pattern: /\b(readFile|writeFile|readFileSync|writeFileSync|createReadStream)\s*\(/,
    description: "File system access with tainted path",
    cwe: "CWE-22",
    owasp: "A01:2021 – Broken Access Control",
    remediation: "Validate and sanitize file paths. Use path.resolve() and verify it starts within the allowed base directory.",
    severity: "HIGH",
  },
  {
    pattern: /\b(fetch|axios|http\.get|https\.get|request\.get)\s*\(/,
    description: "HTTP request to tainted URL (potential SSRF)",
    cwe: "CWE-918",
    owasp: "A10:2021 – Server-Side Request Forgery",
    remediation: "Validate URLs against an allowlist of trusted domains. Block requests to internal IPs (10.x, 172.16.x, 169.254.x).",
    severity: "HIGH",
  },
  {
    pattern: /\b(render|res\.render|template\.render)\s*\(/,
    description: "Server-side template rendering with tainted data (potential SSTI)",
    cwe: "CWE-94",
    owasp: "A03:2021 – Injection",
    remediation: "Never pass raw user input to template engines. Sanitize and escape all user data before template rendering.",
    severity: "HIGH",
  },
];

// ── Variable assignment tracker ───────────────────────────────
function extractAssignedVariable(line: string, sourcePattern: RegExp): string | null {
  const match = sourcePattern.exec(line);
  if (match) {
    // Try to extract the variable name being assigned to
    const assignMatch = line.match(/(?:const|let|var)?\s*(\w+)\s*=/);
    return assignMatch ? assignMatch[1] : match[1] || null;
  }
  return null;
}

function isVariableUsedInLine(line: string, varName: string): boolean {
  // Check if varName appears in this line (as identifier, not substring)
  const varRegex = new RegExp(`\\b${varName}\\b`);
  return varRegex.test(line);
}

function trackTaintPropagation(lines: string[], sourceLine: number, sourceVar: string): Map<string, number> {
  // Returns map of tainted variable name → line number where it was assigned
  const tainted = new Map<string, number>();
  tainted.set(sourceVar, sourceLine);

  // Walk forward from source, detect re-assignments that spread taint
  for (let i = sourceLine; i < Math.min(lines.length, sourceLine + 60); i++) {
    const line = lines[i];
    // Look for: const newVar = ... sourceVar ...
    const assignMatch = line.match(/(?:const|let|var)?\s*(\w+)\s*=\s*(.+)/);
    if (assignMatch) {
      const [, newVar, rhs] = assignMatch;
      // Check if any tainted variable appears in the RHS
      for (const [taintedVar] of tainted) {
        const varRegex = new RegExp(`\\b${taintedVar}\\b`);
        if (varRegex.test(rhs) && newVar !== taintedVar) {
          tainted.set(newVar, i);
        }
      }
    }
  }

  return tainted;
}

// ── Main taint analysis function ─────────────────────────────
export function analyzeTaintFlow(content: string, filePath: string): TaintFinding[] {
  const findings: TaintFinding[] = [];
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];

    // 1. Detect sources
    for (const source of SOURCE_PATTERNS) {
      if (!source.pattern.test(line)) continue;

      const sourceVar = extractAssignedVariable(line, source.pattern);
      if (!sourceVar || sourceVar.length < 2) continue;

      // 2. Propagate taint forward from this source
      const taintedVars = trackTaintPropagation(lines, i, sourceVar);

      // 3. Check sinks in the following ~80 lines
      for (let j = i + 1; j < Math.min(lines.length, i + 80); j++) {
        const sinkLine = lines[j];

        for (const sink of SINK_PATTERNS) {
          if (!sink.pattern.test(sinkLine)) continue;

          // Check if any tainted variable is used at this sink
          for (const [taintedVar, taintLine] of taintedVars) {
            if (!isVariableUsedInLine(sinkLine, taintedVar)) continue;

            // Build flow path
            const flowPath: string[] = [
              `Line ${i + 1}: ${line.trim().slice(0, 80)} [SOURCE: ${source.description}]`,
            ];
            if (taintLine !== i) {
              flowPath.push(`Line ${taintLine + 1}: taint propagated to '${taintedVar}'`);
            }
            flowPath.push(`Line ${j + 1}: ${sinkLine.trim().slice(0, 80)} [SINK: ${sink.description}]`);

            findings.push({
              type: "TAINT_FLOW",
              severity: sink.severity,
              sourceFile: filePath,
              sourceLine: i + 1,
              sourceSnippet: line.trim().slice(0, 120),
              sourceDescription: source.description,
              sinkFile: filePath,
              sinkLine: j + 1,
              sinkSnippet: sinkLine.trim().slice(0, 120),
              sinkDescription: sink.description,
              taintedVariable: taintedVar,
              flowPath,
              cwe: sink.cwe,
              owasp: sink.owasp,
              remediation: sink.remediation,
            });
          }
        }
      }
    }
  }

  // Deduplicate: same sink line + same variable = same finding
  const seen = new Set<string>();
  return findings.filter((f) => {
    const key = `${f.sinkLine}-${f.taintedVariable}-${f.cwe}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
