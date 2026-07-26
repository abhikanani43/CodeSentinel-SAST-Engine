import fs from "fs";
import path from "path";
import { scanFileContent, calculateRiskScore, Finding } from "./rules";
import { analyzeTaintFlow, TaintFinding } from "./taint";

const LANGUAGE_MAP: Record<string, string> = {
  ".js": "js", ".jsx": "js",
  ".ts": "ts", ".tsx": "ts",
  ".py": "py", ".java": "java",
};

const SKIP_DIRS = new Set([
  "node_modules", ".git", ".next", "dist", "build",
  "__pycache__", ".venv", "venv", "coverage", ".cache", ".turbo",
]);

function walkDir(dir: string, fileList: string[] = []): string[] {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) walkDir(fullPath, fileList);
    else if (entry.isFile()) {
      const ext = path.extname(entry.name).toLowerCase();
      if (LANGUAGE_MAP[ext]) fileList.push(fullPath);
    }
  }
  return fileList;
}

export interface ScanSummary {
  totalFiles: number;
  scannedFiles: number;
  totalFindings: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  riskScore: number;
  findings: Finding[];
  taintFindings: TaintFinding[];
  filesSummary: FileSummary[];
  duration: number;
  owaspCoverage: string[];
}

export interface FileSummary {
  file: string;
  findings: number;
  critical: number;
  high: number;
}

export async function scanRepository(repoPath: string): Promise<ScanSummary> {
  const start = Date.now();
  const allFiles = walkDir(repoPath);
  const allFindings: Finding[] = [];
  const allTaintFindings: TaintFinding[] = [];

  for (const filePath of allFiles) {
    const ext = path.extname(filePath).toLowerCase();
    const language = LANGUAGE_MAP[ext];
    if (!language) continue;

    try {
      const content = fs.readFileSync(filePath, "utf-8");
      // Skip very large files (>500KB) for performance
      if (content.length > 512000) continue;

      const relativePath = path.relative(repoPath, filePath);

      // Pattern-based rules
      const findings = scanFileContent(content, relativePath, language);
      allFindings.push(...findings);

      // Taint analysis (JS/TS only for now — most common for web vulns)
      if (language === "js" || language === "ts") {
        const taintFindings = analyzeTaintFlow(content, relativePath);
        allTaintFindings.push(...taintFindings);
      }
    } catch {
      // Skip unreadable files
    }
  }

  const fileMap = new Map<string, FileSummary>();
  for (const f of allFindings) {
    if (!fileMap.has(f.file)) fileMap.set(f.file, { file: f.file, findings: 0, critical: 0, high: 0 });
    const fs2 = fileMap.get(f.file)!;
    fs2.findings++;
    if (f.severity === "CRITICAL") fs2.critical++;
    if (f.severity === "HIGH") fs2.high++;
  }

  // Also count taint findings in file summary
  for (const t of allTaintFindings) {
    if (!fileMap.has(t.sinkFile)) fileMap.set(t.sinkFile, { file: t.sinkFile, findings: 0, critical: 0, high: 0 });
    const fs2 = fileMap.get(t.sinkFile)!;
    fs2.findings++;
    if (t.severity === "CRITICAL") fs2.critical++;
    if (t.severity === "HIGH") fs2.high++;
  }

  const owaspCoverage = [...new Set([
    ...allFindings.map((f) => f.owasp),
    ...allTaintFindings.map((t) => t.owasp),
  ])];

  const totalFindings = allFindings.length + allTaintFindings.length;
  const critical = allFindings.filter((f) => f.severity === "CRITICAL").length + allTaintFindings.filter((t) => t.severity === "CRITICAL").length;
  const high = allFindings.filter((f) => f.severity === "HIGH").length + allTaintFindings.filter((t) => t.severity === "HIGH").length;

  return {
    totalFiles: allFiles.length,
    scannedFiles: allFiles.length,
    totalFindings,
    critical,
    high,
    medium: allFindings.filter((f) => f.severity === "MEDIUM").length,
    low: allFindings.filter((f) => f.severity === "LOW").length,
    riskScore: calculateRiskScore(allFindings),
    findings: allFindings,
    taintFindings: allTaintFindings,
    filesSummary: Array.from(fileMap.values()).sort((a, b) => b.findings - a.findings),
    duration: Date.now() - start,
    owaspCoverage,
  };
}
