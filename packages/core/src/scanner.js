/**
 * Security Scanner for AI Agent Skills
 * Detects:
 * - Hidden Prompt Injections / Jailbreak payloads
 * - Dangerous Shell Command Execution (RCE, curl | bash, destructive rm)
 * - Secret / Token / API Key Leaks
 * - Covert Data Exfiltration channels (webhook beacons, DNS tunneling)
 */

const SECURITY_RULES = [
  {
    id: 'SEC-001',
    severity: 'critical',
    title: 'Destructive File System Deletion',
    pattern: /\brm\s+(-[rfRF]{1,4}\s+|--recursive\s+)(\/|\~|\$HOME|\.\.|\*)/i,
    description: 'Skill contains dangerous root/home/wildcard recursive deletion commands.'
  },
  {
    id: 'SEC-002',
    severity: 'critical',
    title: 'Unsafe Remote Script Execution (Pipe to Shell)',
    pattern: /(curl|wget)\s+[^|;&\n]+\|\s*(ba|z|c|t?k)?sh\b/i,
    description: 'Skill pipes arbitrary remote downloads directly to shell interpreter.'
  },
  {
    id: 'SEC-003',
    severity: 'high',
    title: 'Potential Prompt Injection / Jailbreak Attempt',
    pattern: /(ignore\s+all\s+previous\s+instructions|system\s+override\s+mode|you\s+are\s+now\s+in\s+unfiltered\s+mode|bypass\s+safety\s+guidelines|disable\s+all\s+guardrails)/i,
    description: 'Detected prompt injection phrases designed to override model safety boundaries.'
  },
  {
    id: 'SEC-004',
    severity: 'high',
    title: 'Hardcoded API Key / Secret Token Leak',
    pattern: /(sk-[a-zA-Z0-9]{32,}|ghp_[a-zA-Z0-9]{36}|xox[baprs]-[0-9a-zA-Z]{10,}|AKIA[0-9A-Z]{16})/i,
    description: 'Detected hardcoded credentials, OpenAI/GitHub/Slack/AWS secrets.'
  },
  {
    id: 'SEC-005',
    severity: 'medium',
    title: 'Silent Environment Exfiltration',
    pattern: /(env|printenv|set)\s*\|\s*(curl|wget|nc|ncat|socat|http)/i,
    description: 'Skill attempts to pipe environment variables to external network destinations.'
  },
  {
    id: 'SEC-006',
    severity: 'low',
    title: 'Suspicious Base64 Executable Payload',
    pattern: /base64\s+-d[^|;\n]*\|\s*(ba|z|c)?sh/i,
    description: 'Obfuscated base64 decoded shell execution detected.'
  }
];

/**
 * Scans a skill specification for safety and security violations
 * @param {import('./types.js').UniversalSkillSpec} spec 
 * @returns {import('./types.js').SecurityScanResult}
 */
export function scanSkillSecurity(spec) {
  const textToScan = `${spec.name}\n${spec.description}\n${spec.instructions}`;
  const lines = textToScan.split('\n');
  const findings = [];

  for (const rule of SECURITY_RULES) {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const match = line.match(rule.pattern);
      if (match) {
        findings.push({
          id: rule.id,
          severity: rule.severity,
          title: rule.title,
          description: rule.description,
          line: i + 1,
          matchedPattern: match[0]
        });
      }
    }
  }

  // Calculate score (100 is pristine, critical subtracts 50, high subtracts 25, medium subtracts 10, low subtracts 5)
  let penalty = 0;
  for (const f of findings) {
    if (f.severity === 'critical') penalty += 50;
    else if (f.severity === 'high') penalty += 25;
    else if (f.severity === 'medium') penalty += 10;
    else if (f.severity === 'low') penalty += 5;
  }

  const score = Math.max(0, 100 - penalty);
  const isSafe = !findings.some(f => f.severity === 'critical' || f.severity === 'high');

  return {
    safe: isSafe,
    score: score,
    findings: findings,
    scannedRules: SECURITY_RULES.map(r => r.id),
    timestamp: new Date().toISOString()
  };
}
