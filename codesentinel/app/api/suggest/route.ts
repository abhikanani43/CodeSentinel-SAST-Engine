import { NextRequest, NextResponse } from "next/server";

// Uses Groq's free API (llama3-8b-8192) for AI-powered fix suggestions
// Set GROQ_API_KEY in .env.local — free at console.groq.com

export async function POST(req: NextRequest) {
  try {
    const { finding } = await req.json();
    if (!finding) return NextResponse.json({ error: "finding is required" }, { status: 400 });

    const GROQ_API_KEY = process.env.GROQ_API_KEY;

    // Fallback: if no API key, return enhanced static remediation
    if (!GROQ_API_KEY) {
      return NextResponse.json({
        suggestion: `## Static Remediation Advice\n\n${finding.remediation}\n\n**Note:** Add a free GROQ_API_KEY in .env.local for AI-powered suggestions.`,
        source: "static",
      });
    }

    const prompt = `You are a senior application security engineer. A SAST tool found the following vulnerability:

**Rule:** ${finding.ruleName} (${finding.ruleId})
**Severity:** ${finding.severity}
**CWE:** ${finding.cwe}
**OWASP:** ${finding.owasp}
**File:** ${finding.file} (Line ${finding.line})
**Vulnerable Code:**
\`\`\`
${finding.snippet}
\`\`\`
**Description:** ${finding.description}

Provide:
1. A clear explanation of WHY this is dangerous (2-3 sentences, specific to this code)
2. A concrete fixed code example showing the secure version
3. Any additional context a junior developer needs to understand the fix

Be concise and practical. Format with markdown.`;

    const response = await fetch("https://api.groq.com/openai/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: "llama3-8b-8192",
        messages: [{ role: "user", content: prompt }],
        max_tokens: 600,
        temperature: 0.3,
      }),
    });

    if (!response.ok) {
      const err = await response.text();
      throw new Error(`Groq API error: ${err}`);
    }

    const data = await response.json();
    const suggestion = data.choices?.[0]?.message?.content || "No suggestion available.";

    return NextResponse.json({ suggestion, source: "groq" });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "AI suggestion failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
