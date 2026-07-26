import { NextRequest, NextResponse } from "next/server";
import { cloneRepository, cleanupRepository, parseGitHubUrl } from "@/lib/sast/git";
import { scanRepository } from "@/lib/sast/scanner";
// Supabase removed

export async function POST(req: NextRequest) {
  let repoPath: string | null = null;
  try {
    const body = await req.json();
    const { githubUrl } = body;
    if (!githubUrl || typeof githubUrl !== "string") {
      return NextResponse.json({ error: "githubUrl is required" }, { status: 400 });
    }

    const parsed = parseGitHubUrl(githubUrl);
    if (!parsed) return NextResponse.json({ error: "Invalid GitHub URL" }, { status: 400 });

    // 1. Clone
    repoPath = await cloneRepository(githubUrl);

    // 2. Scan
    const result = await scanRepository(repoPath);

    let savedId: string | null = null;

    return NextResponse.json({ success: true, data: result, savedId, historyEnabled: false });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Scan failed";
    return NextResponse.json({ error: message }, { status: 500 });
  } finally {
    if (repoPath) cleanupRepository(repoPath);
  }
}
