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
 * Reads or initializes skillhub.json manifest in a project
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
      // Fallback
    }
  }

  // Auto-detect project targets
  const targets = [];
  if (fs.existsSync(path.join(projectDir, '.opencode')) || fs.existsSync(path.join(projectDir, 'opencode.json'))) {
    targets.push('opencode');
  }
  if (fs.existsSync(path.join(projectDir, '.claude')) || fs.existsSync(path.join(projectDir, 'CLAUDE.md'))) {
    targets.push('claude-code');
  }
  if (fs.existsSync(path.join(projectDir, '.cursor')) || fs.existsSync(path.join(projectDir, '.cursorrules'))) {
    targets.push('cursor');
  }
  if (targets.length === 0) {
    targets.push('opencode', 'claude-code');
  }

  const defaultConfig = {
    name: path.basename(projectDir) || 'my-agent-project',
    version: '1.0.0',
    targets: Array.from(new Set(targets)),
    dependencies: {}
  };

  fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2), 'utf8');
  return defaultConfig;
}

/**
 * Updates skillhub.json manifest
 * @param {string} projectDir 
 * @param {SkillhubConfig} config 
 */
export function saveProjectConfig(projectDir, config) {
  const configPath = path.join(projectDir, 'skillhub.json');
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2), 'utf8');
}

/**
 * Saves a skillhub.lock file
 * @param {string} projectDir 
 * @param {Record<string, any>} lockData 
 */
export function saveLockfile(projectDir, lockData) {
  const lockPath = path.join(projectDir, 'skillhub.lock');
  fs.writeFileSync(lockPath, JSON.stringify(lockData, null, 2), 'utf8');
}
