import { execSync } from "child_process";
import fs from "fs";
import path from "path";
import os from "os";

export function parseGitHubUrl(url: string): { owner: string; repo: string } | null {
  try {
    const cleaned = url.replace(/\.git$/, "").trim();
    const match = cleaned.match(/github\.com[/:]([^/]+)\/([^/]+)/);
    if (!match) return null;
    return { owner: match[1], repo: match[2] };
  } catch {
    return null;
  }
}

export async function cloneRepository(githubUrl: string): Promise<string> {
  const parsed = parseGitHubUrl(githubUrl);
  if (!parsed) throw new Error("Invalid GitHub URL. Use format: https://github.com/owner/repo");

  const cloneUrl = `https://github.com/${parsed.owner}/${parsed.repo}.git`;
  const tmpDir = path.join(os.tmpdir(), `codesentinel_${parsed.owner}_${parsed.repo}_${Date.now()}`);

  // Check if repo is accessible first (avoid long hanging clones)
  try {
    execSync(`git ls-remote ${cloneUrl} HEAD`, {
      timeout: 10000,
      stdio: "pipe",
    });
  } catch {
    throw new Error(`Repository not found or is private: ${cloneUrl}`);
  }

  // Shallow clone for speed (only latest commit, no full history)
  execSync(`git clone --depth 1 --single-branch ${cloneUrl} ${tmpDir}`, {
    timeout: 60000,
    stdio: "pipe",
  });

  return tmpDir;
}

export function cleanupRepository(dirPath: string): void {
  try {
    if (dirPath && dirPath.includes("codesentinel_") && fs.existsSync(dirPath)) {
      fs.rmSync(dirPath, { recursive: true, force: true });
    }
  } catch {
    // Non-critical cleanup failure
  }
}
