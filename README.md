# CodeSentinel - SAST Engine

Scans a public GitHub repo for security issues: hardcoded secrets, injection flaws, insecure crypto, SSRF, path traversal, and more. Regex-based rule matching plus a taint-flow pass for JS/TS, with optional AI-written fix suggestions.

The actual app lives in `codesentinel/` — that's where you `cd` and run everything.

---

## Setup

```bash
git clone https://github.com/abhikanani43/CodeSentinel-SAST-Engine.git
cd CodeSentinel-SAST-Engine/codesentinel
npm install
```

`.env.local` (optional):

```env
GROQ_API_KEY=your_key_here
```

Without it, findings still show up — you just get static remediation text instead of AI-generated fix suggestions.

```bash
npm run dev
```

Open `http://localhost:3000`, paste a public GitHub repo URL, run the scan.

---

## How scanning works

1. Repo is shallow-cloned (`git clone --depth 1`) into a temp directory.
2. Every `.js`, `.jsx`, `.ts`, `.tsx`, `.py`, `.java` file is walked (`node_modules`, `.git`, `.next`, `dist`, `build`, and similar dirs are skipped).
3. Each file is checked against 15 built-in rules — plain regex patterns mapped to CWE IDs and OWASP Top 10 categories, with negative-match patterns to cut false positives.
4. JS/TS files additionally run through a taint-flow pass that traces user-controlled input from request sources to dangerous sinks. Python and Java are covered by the rule engine but not the taint pass.
5. Temp clone is deleted after the scan. Nothing is persisted — there's no database, no scan history. Every run starts clean.

Rule categories: hardcoded secrets/credentials, SQL injection, XSS, SSRF, path traversal, insecure crypto, among others. Full list in `lib/sast/rules.ts`.

---

## AI suggestions

Optional. If `GROQ_API_KEY` is set, each finding can be sent to Groq (`llama3-8b-8192`) for a specific explanation and fixed code example. If not set, you get the rule's static remediation text instead — the app doesn't block on this.

---

## Output formats

- **Dashboard** — findings grouped by severity/file, with a computed 0–100 risk score.
- **SARIF 2.1.0 export** — upload straight to GitHub's Security tab.
- **GitHub Actions YAML generator** — paste-ready CI workflow with a configurable failure threshold.
- **HTML report** — printable summary for sharing outside the dashboard.

---

## Known issues

- **Command injection risk in `lib/sast/git.ts`.** The owner/repo parsed from the input URL is passed into `execSync` shell commands with no character allowlist beyond a loose regex. Don't point this at untrusted input without hardening that first.
- **"AST-aware" is inaccurate** — detection is regex-only, there's no actual AST parser in the codebase.
- `simple-git` and `@anthropic-ai/sdk` are listed in `package.json` but never used — dead dependencies.
- No scan history or persistence — results exist only for the current session.
- Root `.gitignore` still has a leftover unrelated rule (`Important things.docx`) from another project.

---

## Structure

```
CodeSentinel-SAST-Engine/
├── .gitignore
└── codesentinel/
    ├── app/
    │   ├── page.tsx                 # scanner input page
    │   ├── settings/page.tsx        # configuration
    │   ├── report/[id]/page.tsx     # report view
    │   └── api/
    │       ├── scan/route.ts        # clone + run the scan
    │       ├── suggest/route.ts     # Groq AI fix suggestions
    │       ├── sarif/route.ts       # SARIF 2.1.0 export
    │       └── report/route.ts      # HTML report generation
    ├── components/
    │   ├── Dashboard.tsx
    │   ├── RuleBuilder.tsx
    │   ├── TaintPanel.tsx
    │   └── GitHubActionsSetup.tsx
    ├── lib/sast/
    │   ├── rules.ts                 # 15 regex-based detection rules
    │   ├── scanner.ts               # file walker + rule executor
    │   ├── taint.ts                 # taint-flow analysis (JS/TS only)
    │   └── git.ts                   # clone/cleanup helper
    └── package.json
