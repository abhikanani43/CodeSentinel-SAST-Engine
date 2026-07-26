# CodeSentinel — Static Application Security Testing (SAST) Engine

A lightweight, in-memory **Static Application Security Testing (SAST)** engine built to scan public GitHub repositories for vulnerabilities. It matches source code patterns against security rules mapped to OWASP Top 10 categories and CWE IDs, and generates contextual code remediation suggestions using AI.

---

## Features

### Core Scanning Engine
* **Rule Engine**: 15+ built-in security rules covering SQL injection, Cross-Site Scripting (XSS), hardcoded secrets, insecure cryptography, SSRF, and path traversal.
* **AST-Aware Analysis**: Pattern-based scanning with negative matching support to reduce false positives.
* **Taint Flow Analysis**: Tracks user-controlled variables from HTTP request sources directly down to dangerous execution sinks.
* **Metrics & Reporting**: Calculates a normalized Risk Score (0-100) and aggregates findings by severity.

### AI-Powered Remediation
* **Contextual Fixes**: Integrated with Groq (Llama 3 API) to generate detailed, contextual explanations and secure code replacements for every vulnerability found.

### CI/CD & Integration
* **SARIF Export**: Exports scan results to the industry-standard Static Analysis Results Interchange Format (SARIF 2.1.0) to upload directly to GitHub's Security tab.
* **GitHub Actions**: Generates copy-pasteable CI/CD workflow configurations with customizable repository policies (e.g., exit with failure on critical findings).
* **HTML/PDF Reports**: Generate clean, print-friendly reports for development teams.

---

## Tech Stack

| Layer | Technology |
|---|---|
| **Framework** | Next.js 14 (App Router) |
| **Styling** | TailwindCSS + CSS Variables |
| **Git Operations** | simple-git (shallow cloning) |
| **AI Suggestions** | Groq API (Llama 3 inference) |
| **Reporting** | SARIF 2.1.0 & print-to-PDF |

---

## Local Setup

### 1. Clone the repository
```bash
git clone https://github.com/your-username/codesentinel.git
cd codesentinel
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environment variables
Create a `.env.local` file in the root directory:
```env
# Optional: Groq API Key (for AI-powered fix suggestions)
GROQ_API_KEY=your_groq_api_key_here
```
*Note: If `GROQ_API_KEY` is not provided, the app will degrade gracefully and show static remediation guidelines instead.*

### 4. Run the development server
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser to try it out.

---

## GitHub Actions CI Setup

To run CodeSentinel automatically on every Push or Pull Request:
1. Scan your repository using the web dashboard.
2. Navigate to the **GitHub Actions CI** tab.
3. Configure your branch, deployment URL, and failure threshold.
4. Copy the generated YAML configuration and save it as `.github/workflows/sast.yml` in your repository.
5. Push the workflow file. Automated scan results will populate your GitHub Security tab.

---

## Directory Structure

```
codesentinel/
├── app/
│   ├── page.tsx                  # Scanner landing page & inputs
│   ├── settings/                 # Configuration dashboard
│   └── api/
│       ├── scan/route.ts         # POST: Shallow clone + scan repo
│       ├── suggest/route.ts      # POST: Groq AI remediation suggestions
│       ├── report/route.ts       # POST: PDF/HTML report compilation
│       └── sarif/route.ts        # POST: SARIF format converter
├── components/
│   ├── Dashboard.tsx             # Interactive scan results UI
│   ├── RuleBuilder.tsx           # Custom security rule playground
│   └── GitHubActionsSetup.tsx    # CI/CD workflow generator
└── lib/
    └── sast/
        ├── rules.ts              # Built-in OWASP / CWE security patterns
        ├── scanner.ts            # File walker & AST regex executor
        └── git.ts                # GitHub cloning & parsing helper
```

---

## Disclaimer

This software is for educational, portfolio, and authorized security testing purposes only. Only scan repositories you own or have explicit permission to test.
