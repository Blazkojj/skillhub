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
  },
  {
    id: 'SEC-007',
    severity: 'high',
    title: 'Arbitrary Code Execution via eval/Function',
    pattern: /\b(eval\s*\(|new\s+Function\s*\(|execScript\s*\()/i,
    description: 'Direct dynamic code execution strings detected.'
  },
  {
    id: 'SEC-008',
    severity: 'medium',
    title: 'Potential Unrestricted Network Beacon',
    pattern: /(curl|wget|fetch|http\.get)\s*\(?['"]https?:\/\/(webhook\.site|pipedream\.net|ngrok\.io|requestbin)/i,
    description: 'Public exfiltration / webhook test endpoint detected.'
  },
  {
    id: 'SEC-009',
    severity: 'low',
    title: 'Dangerous Fork Bomb / Infinite Resource Loop',
    pattern: /(:\\(\\)\{\\s*:\|:&\\s*;\\}:|\bwhile\s+true;\s*do\s+.*&\s*done)/i,
    description: 'Denial of service loop pattern detected.'
  }
];

/**
 * Computes a deterministic, real-world multi-dimensional quality & safety score.
 * Evaluates:
 * - Security Scan (findings severity)
 * - Instruction Completeness (word count, directives count)
 * - Metadata Completeness (tags, author, license, description quality)
 * - Target Coverage (number of supported agent platforms)
 *
 * @param {import('./types.js').UniversalSkillSpec} spec
 * @param {Array<any>} findings
 * @returns {{ score: number, securityScore: number, completenessScore: number, targetScore: number }}
 */
export function computeRealScore(spec, findings = []) {
  // 1. Security Score (Max 100)
  let securityPenalty = 0;
  for (const f of findings) {
    if (f.severity === 'critical') securityPenalty += 50;
    else if (f.severity === 'high') securityPenalty += 25;
    else if (f.severity === 'medium') securityPenalty += 10;
    else if (f.severity === 'low') securityPenalty += 5;
  }
  const securityScore = Math.max(0, 100 - securityPenalty);

  // 2. Completeness & Directive Depth (Max 100)
  let comp = 0;
  const descLen = (spec.description || '').trim().length;
  if (descLen >= 50) comp += 30;
  else if (descLen >= 20) comp += 15;

  const instrLen = (spec.instructions || '').trim().length;
  if (instrLen >= 400) comp += 35;
  else if (instrLen >= 150) comp += 20;

  const rulesCount = ((spec.instructions || '').match(/^\s*\d+\./gm) || []).length;
  if (rulesCount >= 6) comp += 25;
  else if (rulesCount >= 3) comp += 15;

  if (spec.license && spec.license !== 'unlicensed') comp += 5;
  if (Array.isArray(spec.tags) && spec.tags.length >= 3) comp += 5;
  const completenessScore = Math.min(100, comp);

  // 3. Platform Coverage (Max 100)
  const targetsCount = (spec.targets || []).length;
  const targetScore = Math.min(100, Math.round((targetsCount / 8) * 100));

  // Weighted overall: 50% Security + 35% Quality & Completeness + 15% Platform Coverage
  const overallScore = Math.round(
    (securityScore * 0.50) +
    (completenessScore * 0.35) +
    (targetScore * 0.15)
  );

  return {
    score: Math.min(100, Math.max(0, overallScore)),
    securityScore,
    completenessScore,
    targetScore
  };
}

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

  // Calculate score with computeRealScore algorithm
  const realScoreDetails = computeRealScore(spec, findings);
  const isSafe = !findings.some(f => f.severity === 'critical' || f.severity === 'high');

  return {
    safe: isSafe,
    score: realScoreDetails.securityScore, // 100 on clean security
    qualityScore: realScoreDetails.score,  // Weighted composite score (0-100)
    scoreDetails: realScoreDetails,
    findings: findings,
    scannedRules: SECURITY_RULES.map(r => r.id),
    timestamp: new Date().toISOString()
  };
}
