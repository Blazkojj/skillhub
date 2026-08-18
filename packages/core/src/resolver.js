import fs from 'node:fs';
import path from 'node:path';

/**
 * @typedef {Object} SkillhubConfig
 * @property {string} name
 * @property {string} version
 * @property {string[]} targets
 * @property {Record<string, string>} dependencies
 */

/**
 * Detects which agent environments exist in a given project directory.
 * @param {string} projectDir
 * @returns {string[]}
 */
export function detectTargets(projectDir) {
  const targets = [];

  const check = (files, target) => {
    if (files.some(f => fs.existsSync(path.join(projectDir, f)))) {
      targets.push(target);
    }
  };

  check(['.opencode', 'opencode.json'], 'opencode');
  check(['.claude', 'CLAUDE.md'], 'claude-code');
  check(['.cursor', '.cursorrules'], 'cursor');
  check(['.windsurfrules', '.windsurf'], 'windsurf');
  check(['.roo', '.roorules'], 'roocode');
  check(['.github/copilot-instructions.md', '.github/copilot'], 'copilot');
  check(['.continue', '.continue/config.yaml', '.continue/config.json'], 'continue');
  check(['.codeium'], 'codeium');
  check(['.aider', '.aider.conf.yml'], 'aider');
  check(['.zed'], 'zed');
  check(['.void'], 'void');
  check(['.tabnine'], 'tabnine');
  check(['.gemini'], 'gemini');
  check(['.kilocode'], 'kilo-code');

  if (targets.length === 0) {
    targets.push('opencode', 'claude-code');
  }

  return Array.from(new Set(targets));
}

/**
 * Reads or initializes skillhub.json manifest in a project directory.
 * @param {string} projectDir
 * @returns {SkillhubConfig}
 */
export function getOrCreateProjectConfig(projectDir) {
  const configPath = path.join(projectDir, 'skillhub.json');

  if (fs.existsSync(configPath)) {
    try {
      const raw = fs.readFileSync(configPath, 'utf8');
      return JSON.parse(raw);
    } catch {
      // fall through to create a fresh config
    }
  }

  const defaultConfig = {
    name: path.basename(projectDir) || 'my-project',
    version: '1.0.0',
    targets: detectTargets(projectDir),
    dependencies: {}
  };

  fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2), 'utf8');
  return defaultConfig;
}

/**
 * Persists an updated skillhub.json manifest.
 * @param {string} projectDir
 * @param {SkillhubConfig} config
 */
export function saveProjectConfig(projectDir, config) {
  const configPath = path.join(projectDir, 'skillhub.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

/**
 * Writes a skillhub.lock file for reproducible installs.
 * @param {string} projectDir
 * @param {Record<string, any>} lockData
 */
export function saveLockfile(projectDir, lockData) {
  const lockPath = path.join(projectDir, 'skillhub.lock');
  fs.writeFileSync(lockPath, JSON.stringify(lockData, null, 2), 'utf8');
}
