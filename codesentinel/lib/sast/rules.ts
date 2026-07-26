// ─────────────────────────────────────────────────────────────
//  CodeSentinel — SAST Rule Engine
//  Each rule defines: id, name, severity, CWE, OWASP category,
//  detection logic (regex + AST hints), and remediation advice.
// ─────────────────────────────────────────────────────────────

export type Severity = "CRITICAL" | "HIGH" | "MEDIUM" | "LOW" | "INFO";

export interface Rule {
  id: string;
  name: string;
  description: string;
  severity: Severity;
  cwe: string;
  owasp: string;
  languages: string[];
  pattern: RegExp;
  negativePattern?: RegExp; // if match → skip (reduce false positives)
  remediation: string;
}

export const RULES: Rule[] = [
  // ── SECRETS & HARDCODED CREDENTIALS ──────────────────────────
  {
    id: "CS-001",
    name: "Hardcoded API Key / Secret",
    description: "A high-entropy string is assigned to a variable whose name suggests it is a secret key or token.",
    severity: "CRITICAL",
    cwe: "CWE-798",
    owasp: "A02:2021 – Cryptographic Failures",
    languages: ["js", "ts", "py", "java"],
    pattern: /(api_key|apikey|api_secret|secret_key|access_token|auth_token|private_key)\s*[=:]\s*['"`][A-Za-z0-9+/=_\-]{16,}['"`]/i,
    remediation: "Move secrets to environment variables or a secrets manager (e.g. AWS Secrets Manager, HashiCorp Vault). Never commit credentials to source control.",
  },
  {
    id: "CS-002",
    name: "Hardcoded Password",
    description: "A plaintext password is directly assigned in source code.",
    severity: "CRITICAL",
    cwe: "CWE-259",
    owasp: "A02:2021 – Cryptographic Failures",
    languages: ["js", "ts", "py", "java"],
    pattern: /(password|passwd|pwd)\s*[=:]\s*['"`][^'"`\s]{4,}['"`]/i,
    negativePattern: /process\.env|os\.environ|getenv|config\[/i,
    remediation: "Never hardcode passwords. Use environment variables or a vault. Hash passwords with bcrypt/argon2 before storage.",
  },
  {
    id: "CS-003",
    name: "AWS Credentials Exposed",
    description: "AWS Access Key ID pattern detected in source code.",
    severity: "CRITICAL",
    cwe: "CWE-798",
    owasp: "A02:2021 – Cryptographic Failures",
    languages: ["js", "ts", "py", "java"],
    pattern: /AKIA[0-9A-Z]{16}/,
    remediation: "Immediately rotate the AWS key. Use IAM roles or environment variables. Enable AWS CloudTrail to audit usage of the exposed key.",
  },

  // ── INJECTION ─────────────────────────────────────────────────
  {
    id: "CS-004",
    name: "SQL Injection via String Concatenation",
    description: "User-controlled input appears to be concatenated directly into a SQL query string.",
    severity: "CRITICAL",
    cwe: "CWE-89",
    owasp: "A03:2021 – Injection",
    languages: ["js", "ts", "py", "java"],
    pattern: /(query|sql|execute|cursor\.execute)\s*\(?\s*['"`].*\+\s*(req\.|request\.|params|body|query|user_input)/i,
    remediation: "Use parameterized queries or prepared statements. Never concatenate user input into SQL strings. Use an ORM like Prisma, SQLAlchemy, or Hibernate.",
  },
  {
    id: "CS-005",
    name: "Dangerous eval() Usage",
    description: "eval() executes arbitrary code and is a common vector for code injection attacks.",
    severity: "HIGH",
    cwe: "CWE-95",
    owasp: "A03:2021 – Injection",
    languages: ["js", "ts"],
    pattern: /\beval\s*\(/,
    negativePattern: /\/\/.*eval|\/\*.*eval/,
    remediation: "Replace eval() with safer alternatives: JSON.parse() for JSON, Function() only with fully controlled input, or refactor logic to avoid dynamic code execution entirely.",
  },
  {
    id: "CS-006",
    name: "Command Injection Risk",
    description: "User input passed to shell execution functions without sanitization.",
    severity: "CRITICAL",
    cwe: "CWE-78",
    owasp: "A03:2021 – Injection",
    languages: ["js", "ts", "py"],
    pattern: /(exec|execSync|spawn|system|popen|subprocess\.call|os\.system)\s*\(.*\+|f['"`].*{/i,
    remediation: "Never pass user input to shell commands. Use allow-lists for valid inputs. Prefer library APIs over shell execution. Use child_process.execFile() with argument arrays instead of execSync with strings.",
  },

  // ── XSS ───────────────────────────────────────────────────────
  {
    id: "CS-007",
    name: "Cross-Site Scripting (XSS) via innerHTML",
    description: "Assigning user-controlled data to innerHTML can execute malicious scripts.",
    severity: "HIGH",
    cwe: "CWE-79",
    owasp: "A03:2021 – Injection",
    languages: ["js", "ts"],
    pattern: /\.innerHTML\s*=\s*(?!['"`]<)/,
    remediation: "Use textContent instead of innerHTML for plain text. If HTML is needed, sanitize with DOMPurify before assignment. Use templating engines with auto-escaping.",
  },
  {
    id: "CS-008",
    name: "dangerouslySetInnerHTML in React",
    description: "React's dangerouslySetInnerHTML bypasses XSS protections if unsanitized input is used.",
    severity: "HIGH",
    cwe: "CWE-79",
    owasp: "A03:2021 – Injection",
    languages: ["js", "ts"],
    pattern: /dangerouslySetInnerHTML\s*=\s*\{\s*\{\s*__html/,
    remediation: "Sanitize HTML with DOMPurify before passing to dangerouslySetInnerHTML. Consider using a markdown renderer with sanitization built in.",
  },

  // ── CRYPTOGRAPHY ─────────────────────────────────────────────
  {
    id: "CS-009",
    name: "Weak Hashing Algorithm (MD5/SHA1)",
    description: "MD5 and SHA-1 are cryptographically broken and should not be used for security purposes.",
    severity: "HIGH",
    cwe: "CWE-327",
    owasp: "A02:2021 – Cryptographic Failures",
    languages: ["js", "ts", "py", "java"],
    pattern: /createHash\(['"`](md5|sha1)['"`]\)|hashlib\.(md5|sha1)\s*\(/i,
    remediation: "Use SHA-256 or SHA-3 for hashing. For passwords, use bcrypt, scrypt, or Argon2. Never use MD5 or SHA-1 for security-sensitive operations.",
  },
  {
    id: "CS-010",
    name: "Insecure Random Number Generation",
    description: "Math.random() is not cryptographically secure and must not be used for tokens, IDs, or security decisions.",
    severity: "MEDIUM",
    cwe: "CWE-338",
    owasp: "A02:2021 – Cryptographic Failures",
    languages: ["js", "ts"],
    pattern: /Math\.random\s*\(\)/,
    remediation: "Use crypto.randomBytes() (Node.js) or crypto.getRandomValues() (browser) for security-sensitive random values like tokens, session IDs, or OTPs.",
  },

  // ── AUTHENTICATION & SESSION ──────────────────────────────────
  {
    id: "CS-011",
    name: "JWT Algorithm 'none' Vulnerability",
    description: "Accepting 'none' as a JWT algorithm allows attackers to forge tokens without a signature.",
    severity: "CRITICAL",
    cwe: "CWE-347",
    owasp: "A07:2021 – Identification and Authentication Failures",
    languages: ["js", "ts"],
    pattern: /algorithms\s*:\s*\[.*['"`]none['"`]/i,
    remediation: "Explicitly whitelist only strong algorithms (RS256, ES256). Never include 'none' in the allowed algorithms list. Validate the algorithm field on every token verification.",
  },
  {
    id: "CS-012",
    name: "Insecure Cookie (Missing HttpOnly/Secure flags)",
    description: "Cookies set without HttpOnly and Secure flags are vulnerable to XSS theft and MITM attacks.",
    severity: "MEDIUM",
    cwe: "CWE-1004",
    owasp: "A05:2021 – Security Misconfiguration",
    languages: ["js", "ts"],
    pattern: /res\.cookie\s*\([^)]+\)/,
    negativePattern: /httpOnly\s*:\s*true/i,
    remediation: "Always set { httpOnly: true, secure: true, sameSite: 'strict' } on session cookies. Never expose session tokens to JavaScript.",
  },

  // ── PATH TRAVERSAL ────────────────────────────────────────────
  {
    id: "CS-013",
    name: "Path Traversal Risk",
    description: "User-supplied input used in file path operations without sanitization.",
    severity: "HIGH",
    cwe: "CWE-22",
    owasp: "A01:2021 – Broken Access Control",
    languages: ["js", "ts", "py"],
    pattern: /(readFile|writeFile|readFileSync|open|fopen)\s*\(.*\+|f['"`].*{.*path/i,
    remediation: "Sanitize file paths using path.resolve() and verify the result starts with the intended base directory. Use an allow-list of permitted filenames/directories.",
  },

  // ── SSRF ──────────────────────────────────────────────────────
  {
    id: "CS-014",
    name: "Potential SSRF (Server-Side Request Forgery)",
    description: "User-controlled URL passed to HTTP fetch/request without validation.",
    severity: "HIGH",
    cwe: "CWE-918",
    owasp: "A10:2021 – Server-Side Request Forgery",
    languages: ["js", "ts", "py"],
    pattern: /(fetch|axios\.get|requests\.get|http\.get)\s*\(\s*(req\.|request\.|params|body|query)/i,
    remediation: "Validate URLs against an allow-list of permitted domains. Block requests to internal IP ranges (169.254.x.x, 10.x.x.x, 172.16.x.x). Use a dedicated HTTP client with SSRF protections.",
  },

  // ── INSECURE DESERIALIZATION ──────────────────────────────────
  {
    id: "CS-015",
    name: "Insecure Deserialization",
    description: "Deserializing untrusted data can lead to remote code execution.",
    severity: "CRITICAL",
    cwe: "CWE-502",
    owasp: "A08:2021 – Software and Data Integrity Failures",
    languages: ["js", "ts", "py"],
    pattern: /(pickle\.loads|yaml\.load\s*\([^,)]*\)|unserialize|deserialize)\s*\(/i,
    negativePattern: /yaml\.safe_load/,
    remediation: "Use yaml.safe_load() instead of yaml.load(). Avoid pickle for untrusted data. Use JSON for serialization where possible. Implement integrity checks before deserialization.",
  },
];

export const SEVERITY_WEIGHT: Record<Severity, number> = {
  CRITICAL: 10,
  HIGH: 7,
  MEDIUM: 4,
  LOW: 2,
  INFO: 1,
};

export function calculateRiskScore(findings: Finding[]): number {
  if (findings.length === 0) return 0;
  const raw = findings.reduce((sum, f) => sum + SEVERITY_WEIGHT[f.severity], 0);
  return Math.min(100, Math.round((raw / (findings.length * 10)) * 100));
}

export interface Finding {
  ruleId: string;
  ruleName: string;
  severity: Severity;
  cwe: string;
  owasp: string;
  file: string;
  line: number;
  column: number;
  snippet: string;
  remediation: string;
  description: string;
}

export function scanFileContent(content: string, filePath: string, language: string): Finding[] {
  const findings: Finding[] = [];
  const lines = content.split("\n");

  const applicableRules = RULES.filter(
    (r) => r.languages.includes(language) || r.languages.includes("*")
  );

  for (const rule of applicableRules) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (rule.pattern.test(line)) {
        // Skip if negative pattern matches
        if (rule.negativePattern && rule.negativePattern.test(line)) continue;

        const match = rule.pattern.exec(line);
        findings.push({
          ruleId: rule.id,
          ruleName: rule.name,
          severity: rule.severity,
          cwe: rule.cwe,
          owasp: rule.owasp,
          file: filePath,
          line: i + 1,
          column: match ? match.index + 1 : 1,
          snippet: line.trim().slice(0, 120),
          remediation: rule.remediation,
          description: rule.description,
        });
      }
    }
  }

  return findings;
}
