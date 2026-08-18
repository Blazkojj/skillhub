import { stringifySkillSpec } from '../parser.js';

/**
 * @typedef {Object} InstalledSkillFile
 * @property {string} relativePath
 * @property {string} content
 * @property {string} target
 */

// ─── OpenCode ────────────────────────────────────────────────────────────────

export function adaptForOpenCode(spec) {
  return [{
    target: 'opencode',
    relativePath: `.opencode/skills/${spec.name}/SKILL.md`,
    content: stringifySkillSpec(spec)
  }];
}

// ─── Claude Code ─────────────────────────────────────────────────────────────

export function adaptForClaudeCode(spec) {
  return [{
    target: 'claude-code',
    relativePath: `.claude/skills/${spec.name}/SKILL.md`,
    content: stringifySkillSpec(spec)
  }];
}

// ─── Cursor (.mdc rules format) ──────────────────────────────────────────────

export function adaptForCursor(spec) {
  return [{
    target: 'cursor',
    relativePath: `.cursor/rules/${spec.name}.mdc`,
    content: `---\ndescription: ${spec.description || spec.name}\nglobs: *\nalwaysApply: false\n---\n\n# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── Windsurf (.windsurfrules append) ────────────────────────────────────────

export function adaptForWindsurf(spec) {
  return [{
    target: 'windsurf',
    relativePath: `.windsurfrules`,
    content: `\n# --- SKILL: ${spec.name} v${spec.version} ---\n${spec.instructions}\n`
  }];
}

// ─── RooCode (.roo/rules-code/) ──────────────────────────────────────────────

export function adaptForRooCode(spec) {
  return [{
    target: 'roocode',
    relativePath: `.roo/rules-code/${spec.name}.md`,
    content: `# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── GitHub Copilot (.github/copilot-instructions.md) ────────────────────────

export function adaptForCopilot(spec) {
  return [{
    target: 'copilot',
    relativePath: `.github/copilot-instructions.md`,
    content: `<!-- skillhub: ${spec.name} v${spec.version} -->\n\n${spec.instructions}\n`
  }];
}

// ─── Continue.dev (.continue/config.yaml rules block) ────────────────────────

export function adaptForContinue(spec) {
  const yaml = `# skillhub: ${spec.name} v${spec.version}
rules:
  - name: "${spec.name}"
    description: "${spec.description}"
    rule: |
${spec.instructions.split('\n').map(l => '      ' + l).join('\n')}
`;
  return [{
    target: 'continue',
    relativePath: `.continue/skillhub-${spec.name}.yaml`,
    content: yaml
  }];
}

// ─── Codeium / Windsurf-Pro (same rules file, separate marker) ───────────────

export function adaptForCodeium(spec) {
  return [{
    target: 'codeium',
    relativePath: `.codeium/instructions/${spec.name}.md`,
    content: `# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── Aider (.aider.conf.yml convention + prompt files) ───────────────────────

export function adaptForAider(spec) {
  return [{
    target: 'aider',
    relativePath: `.aider/prompts/${spec.name}.md`,
    content: `# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── Zed (zed settings rules) ────────────────────────────────────────────────

export function adaptForZed(spec) {
  return [{
    target: 'zed',
    relativePath: `.zed/skillhub-${spec.name}.md`,
    content: `# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── Void Editor ─────────────────────────────────────────────────────────────

export function adaptForVoid(spec) {
  return [{
    target: 'void',
    relativePath: `.void/skills/${spec.name}.md`,
    content: `# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── Tabnine (.tabnine/instructions/) ────────────────────────────────────────

export function adaptForTabnine(spec) {
  return [{
    target: 'tabnine',
    relativePath: `.tabnine/skills/${spec.name}.md`,
    content: `# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── Gemini Code Assist (gemini-context.md convention) ───────────────────────

export function adaptForGemini(spec) {
  return [{
    target: 'gemini',
    relativePath: `.gemini/skillhub-${spec.name}.md`,
    content: `# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── Kilo Code ───────────────────────────────────────────────────────────────

export function adaptForKiloCode(spec) {
  return [{
    target: 'kilo-code',
    relativePath: `.kilocode/rules/${spec.name}.md`,
    content: `# ${spec.name} (v${spec.version})\n\n${spec.instructions}\n`
  }];
}

// ─── Universal fallback ───────────────────────────────────────────────────────

export function adaptForUniversal(spec) {
  return [{
    target: 'universal',
    relativePath: `.skills/${spec.name}/SKILL.md`,
    content: stringifySkillSpec(spec)
  }];
}

// ─── Dispatch table ───────────────────────────────────────────────────────────

const TARGET_ADAPTERS = {
  'opencode':    adaptForOpenCode,
  'claude-code': adaptForClaudeCode,
  'cursor':      adaptForCursor,
  'windsurf':    adaptForWindsurf,
  'roocode':     adaptForRooCode,
  'copilot':     adaptForCopilot,
  'continue':    adaptForContinue,
  'codeium':     adaptForCodeium,
  'aider':       adaptForAider,
  'zed':         adaptForZed,
  'void':        adaptForVoid,
  'tabnine':     adaptForTabnine,
  'gemini':      adaptForGemini,
  'kilo-code':   adaptForKiloCode,
  'universal':   adaptForUniversal,
};

export const ALL_TARGETS = Object.keys(TARGET_ADAPTERS);

/**
 * Adapts a skill spec to all requested target environments.
 * @param {import('../types.js').UniversalSkillSpec} spec
 * @param {string[]} selectedTargets
 * @returns {InstalledSkillFile[]}
 */
export function adaptSkillToTargets(spec, selectedTargets = ['universal']) {
  const files = [];
  for (const target of selectedTargets) {
    const adapter = TARGET_ADAPTERS[target] ?? adaptForUniversal;
    files.push(...adapter(spec));
  }
  return files;
}
