import { stringifySkillSpec } from '../parser.js';

/**
 * @typedef {Object} InstalledSkillFile
 * @property {string} relativePath
 * @property {string} content
 * @property {string} target
 */

/**
 * Adapts a Universal Skill Spec for OpenCode environment
 * @param {import('../types.js').UniversalSkillSpec} spec 
 * @returns {InstalledSkillFile[]}
 */
export function adaptForOpenCode(spec) {
  return [
    {
      target: 'opencode',
      relativePath: `.opencode/skills/${spec.name}/SKILL.md`,
      content: stringifySkillSpec(spec)
    }
  ];
}

/**
 * Adapts a Universal Skill Spec for Claude Code environment
 * @param {import('../types.js').UniversalSkillSpec} spec 
 * @returns {InstalledSkillFile[]}
 */
export function adaptForClaudeCode(spec) {
  return [
    {
      target: 'claude-code',
      relativePath: `.claude/skills/${spec.name}/SKILL.md`,
      content: stringifySkillSpec(spec)
    }
  ];
}

/**
 * Adapts a Universal Skill Spec for Cursor (.mdc format)
 * @param {import('../types.js').UniversalSkillSpec} spec 
 * @returns {InstalledSkillFile[]}
 */
export function adaptForCursor(spec) {
  const mdcHeader = `---
description: ${spec.description || spec.name}
globs: *
---

# ${spec.name} (v${spec.version})

${spec.instructions}
`;
  return [
    {
      target: 'cursor',
      relativePath: `.cursor/rules/${spec.name}.mdc`,
      content: mdcHeader
    }
  ];
}

/**
 * Adapts a Universal Skill Spec for Windsurf (.windsurfrules)
 * @param {import('../types.js').UniversalSkillSpec} spec 
 * @returns {InstalledSkillFile[]}
 */
export function adaptForWindsurf(spec) {
  const content = `\n# --- SKILL: ${spec.name} (v${spec.version}) ---\n${spec.instructions}\n`;
  return [
    {
      target: 'windsurf',
      relativePath: `.windsurfrules`,
      content: content
    }
  ];
}

/**
 * Adapts a skill to all requested/auto-detected targets
 * @param {import('../types.js').UniversalSkillSpec} spec 
 * @param {string[]} selectedTargets 
 * @returns {InstalledSkillFile[]}
 */
export function adaptSkillToTargets(spec, selectedTargets = ['universal']) {
  const files = [];

  for (const target of selectedTargets) {
    switch (target) {
      case 'opencode':
        files.push(...adaptForOpenCode(spec));
        break;
      case 'claude-code':
        files.push(...adaptForClaudeCode(spec));
        break;
      case 'cursor':
        files.push(...adaptForCursor(spec));
        break;
      case 'windsurf':
        files.push(...adaptForWindsurf(spec));
        break;
      case 'universal':
      default:
        files.push({
          target: 'universal',
          relativePath: `.skills/${spec.name}/SKILL.md`,
          content: stringifySkillSpec(spec)
        });
        break;
    }
  }

  return files;
}
