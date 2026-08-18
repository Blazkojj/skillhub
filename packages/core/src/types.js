/**
 * @typedef {'opencode' | 'claude-code' | 'cursor' | 'windsurf' | 'gemini-cli' | 'copilot' | 'universal'} TargetAgent
 */

/**
 * @typedef {'critical' | 'high' | 'medium' | 'low' | 'info'} SecuritySeverity
 */

/**
 * @typedef {Object} SecurityFinding
 * @property {string} id
 * @property {SecuritySeverity} severity
 * @property {string} title
 * @property {string} description
 * @property {number} [line]
 * @property {string} [matchedPattern]
 */

/**
 * @typedef {Object} SecurityScanResult
 * @property {boolean} safe
 * @property {number} score - 0 to 100 (100 is completely safe)
 * @property {SecurityFinding[]} findings
 * @property {string[]} scannedRules
 * @property {string} timestamp
 */

/**
 * @typedef {Object} SkillPermissions
 * @property {string[]} [bash_allowed]
 * @property {string[]} [bash_denied]
 * @property {boolean} [network]
 * @property {boolean} [filesystem_read]
 * @property {boolean} [filesystem_write]
 * @property {string[]} [env_vars]
 */

/**
 * @typedef {Object} UniversalSkillSpec
 * @property {string} name
 * @property {string} version
 * @property {string} description
 * @property {string} [author]
 * @property {string} [license]
 * @property {string[]} [tags]
 * @property {TargetAgent[]} [targets]
 * @property {Record<string, string>} [dependencies]
 * @property {SkillPermissions} [permissions]
 * @property {string} instructions
 * @property {Record<string, string>} [resources]
 */

export const SUPPORTED_TARGETS = [
  'opencode',
  'claude-code',
  'cursor',
  'windsurf',
  'gemini-cli',
  'copilot',
  'universal'
];
