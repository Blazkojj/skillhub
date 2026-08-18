import fs from 'node:fs';
import path from 'node:path';
import {
  c, clearScreen, cursor, sleep,
  withSpinner, progressBar,
  selectMenu, checkboxMenu, textInput, pressEnter,
  skillCard, divider, logSuccess, logError, logWarn, logInfo
} from './ui.js';
import {
  parseSkillSpec,
  scanSkillSecurity,
  adaptSkillToTargets,
  getOrCreateProjectConfig,
  saveProjectConfig,
  ALL_TARGETS
} from '../../core/src/index.js';
import { OFFICIAL_CATALOG } from '../../registry-api/src/catalog.js';

// ─── Environment Target Descriptions for Selection Menu ────────────────────────

const TARGET_DESCRIPTIONS = {
  'opencode':    'OpenCode Agent (.opencode/skills/<name>/SKILL.md)',
  'claude-code': 'Claude Code CLI (.claude/skills/<name>/SKILL.md)',
  'cursor':      'Cursor Editor (.cursor/rules/<name>.mdc)',
  'windsurf':    'Windsurf IDE (.windsurfrules appended)',
  'roocode':     'RooCode (.roo/rules-code/<name>.md)',
  'copilot':     'GitHub Copilot (.github/copilot-instructions.md)',
  'continue':    'Continue.dev (.continue/skillhub-<name>.yaml)',
  'codeium':     'Codeium (.codeium/instructions/<name>.md)',
  'aider':       'Aider (.aider/prompts/<name>.md)',
  'zed':         'Zed Editor (.zed/skillhub-<name>.md)',
  'void':        'Void Editor (.void/skills/<name>.md)',
  'tabnine':     'Tabnine (.tabnine/skills/<name>.md)',
  'gemini':      'Gemini Code Assist (.gemini/skillhub-<name>.md)',
  'kilo-code':   'Kilo Code (.kilocode/rules/<name>.md)',
  'universal':   'Universal Fallback (.skills/<name>/SKILL.md)',
};

// ─── Header & Status Bar ──────────────────────────────────────────────────────

function renderHeader() {
  process.stdout.write(
    `\n${c.tealBright}${c.bold}  ╭─────────────────────────────────────────────────────────────╮\n` +
    `  │  ⚡  SkillHub  ${c.dim}v1.0.0${c.reset}${c.tealBright}${c.bold}                                        │\n` +
    `  │  ${c.gray}Universal Package Manager for AI Coding Agent Environments${c.tealBright} │\n` +
    `  ╰─────────────────────────────────────────────────────────────╯${c.reset}\n\n`
  );
}

function renderStatusBar() {
  const projectDir = process.cwd();
  const configPath = path.join(projectDir, 'skillhub.json');
  let projectName  = path.basename(projectDir);
  let numSkills    = 0;
  let targets      = [];

  if (fs.existsSync(configPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      projectName = cfg.name || projectName;
      numSkills   = Object.keys(cfg.dependencies || {}).length;
      targets     = cfg.targets || [];
    } catch { /**/ }
  }

  const targetBadges = targets.length
    ? targets.map(t => `${c.tealBright}[${t}]${c.reset}`).join(' ')
    : `${c.muted}(none selected)${c.reset}`;

  console.log(
    `  ${c.darkGray}Project:${c.reset} ${c.bold}${c.white}${projectName}${c.reset}` +
    `   ${c.darkGray}Installed:${c.reset} ${c.tealBright}${numSkills} skills${c.reset}` +
    `   ${c.darkGray}Active Targets:${c.reset} ${targetBadges}`
  );
  divider();
}

// ─── Main Interactive Menu Loop ───────────────────────────────────────────────

const MAIN_MENU = [
  { label: 'Browse & Install Skills by Category', description: 'Explore 30+ skills across Frontend, Backend, Security, DevOps, etc.' },
  { label: 'List Installed Skills',               description: 'View active skills in this project and their file paths' },
  { label: 'Audit SKILL.md Security',            description: 'Scan any skill for prompt injections, RCE, and leaked keys' },
  { label: 'Configure Target AI Environments',    description: 'Select which agents (Claude Code, OpenCode, Cursor, etc.) to target' },
  { label: 'Initialize Manifest (skillhub.json)', description: 'Auto-detect AI environments and create project manifest' },
  { label: 'Uninstall Skill',                     description: 'Remove a skill and clean up provisioned target files' },
  { label: 'Exit',                                description: '' },
];

export async function launchInteractiveMenu() {
  while (true) {
    const choice = await selectMenu(MAIN_MENU, {
      title: 'SELECT AN ACTION',
      renderHeader: () => {
        renderHeader();
        renderStatusBar();
      }
    });

    if (choice === -1 || choice === 6) {
      clearScreen();
      console.log(`\n  ${c.tealBright}⚡ Goodbye. Build something great with AI.${c.reset}\n`);
      process.exit(0);
    }

    if (choice === 0) await screenCategoryBrowser();
    if (choice === 1) await screenList();
    if (choice === 2) await screenAudit();
    if (choice === 3) await screenConfigureTargets();
    if (choice === 4) await screenInit();
    if (choice === 5) await screenUninstall();
  }
}

// ─── Screen: Category Browser ────────────────────────────────────────────────

async function screenCategoryBrowser() {
  // Parse all catalog entries
  const allEntries = Object.entries(OFFICIAL_CATALOG).map(([id, raw]) => ({
    id,
    spec: parseSkillSpec(raw),
  }));

  // Group by category
  const categories = {};
  for (const entry of allEntries) {
    const cat = entry.spec.category || 'General';
    if (!categories[cat]) categories[cat] = [];
    categories[cat].push(entry);
  }

  const categoryNames = Object.keys(categories);

  while (true) {
    const menuItems = categoryNames.map(name => ({
      label: name,
      tag: `${categories[name].length} skills`,
      description: `Browse ${categories[name].map(e => e.spec.name).slice(0, 3).join(', ')}…`
    }));
    menuItems.push({ label: '← Back to Main Menu', description: '' });

    const choice = await selectMenu(menuItems, {
      title: 'EXPLORE SKILLS BY CATEGORY',
      renderHeader: () => {
        renderHeader();
        renderStatusBar();
      }
    });

    if (choice === -1 || choice === categoryNames.length) return;

    const selectedCat = categoryNames[choice];
    await screenSkillList(selectedCat, categories[selectedCat]);
  }
}

// ─── Screen: Skill List in Category ──────────────────────────────────────────

async function screenSkillList(categoryName, entries) {
  while (true) {
    const menuItems = entries.map(e => ({
      label: e.spec.name,
      tag: `v${e.spec.version}`,
      description: e.spec.description
    }));
    menuItems.push({ label: '← Back to categories', description: '' });

    const choice = await selectMenu(menuItems, {
      title: `${categoryName.toUpperCase()} SKILLS (${entries.length} AVAILABLE)`,
      renderHeader: () => {
        renderHeader();
        renderStatusBar();
      }
    });

    if (choice === -1 || choice === entries.length) return;

    await screenSkillDetail(entries[choice]);
  }
}

// ─── Screen: Detailed Skill View & Install Action ─────────────────────────────

async function screenSkillDetail(entry) {
  const spec = entry.spec;

  while (true) {
    clearScreen();
    renderHeader();
    renderStatusBar();
    console.log('');

    divider(`SKILL DETAILS: ${spec.name.toUpperCase()}`);
    console.log('');
    skillCard(spec);

    // Show preview of instruction responsibilities
    console.log(`  ${c.bold}${c.white}KEY RESPONSIBILITIES & RULES:${c.reset}`);
    const lines = spec.instructions.split('\n')
      .filter(l => l.trim().startsWith('1.') || l.trim().startsWith('2.') || l.trim().startsWith('3.') || l.trim().startsWith('4.') || l.trim().startsWith('5.'))
      .slice(0, 5);

    for (const l of lines) {
      console.log(`    ${c.gray}${l.trim()}${c.reset}`);
    }
    console.log('');

    const options = [
      { label: `Install ${spec.name}`, description: 'Choose target environments (Claude Code, OpenCode, Cursor...) & install' },
      { label: '← Back to list', description: '' },
    ];

    const choice = await selectMenu(options, { title: 'WHAT WOULD YOU LIKE TO DO?' });

    if (choice === 0) {
      const installed = await chooseTargetsAndInstall(entry.id, spec);
      if (installed) return;
    } else {
      return;
    }
  }
}

// ─── Interactive Target Selection Before Install ─────────────────────────────

async function chooseTargetsAndInstall(skillId, spec) {
  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);

  // Pre-select targets from config, or default to opencode + claude-code + cursor
  const defaultSelected = config.targets.length ? config.targets : ['opencode', 'claude-code', 'cursor'];

  const items = ALL_TARGETS.map(t => ({
    id: t,
    label: t,
    description: TARGET_DESCRIPTIONS[t] || t
  }));

  const selectedTargets = await checkboxMenu(items, {
    title: `CHOOSE AGENT TARGETS FOR ${spec.name.toUpperCase()}`,
    selectedIds: defaultSelected,
    renderHeader: () => {
      renderHeader();
      renderStatusBar();
    }
  });

  if (!selectedTargets || selectedTargets.length === 0) {
    logWarn('Installation cancelled (no targets selected).');
    await sleep(800);
    return false;
  }

  // Update project config with selected targets
  config.targets = selectedTargets;
  saveProjectConfig(projectDir, config);

  return await doInstall(skillId, spec, selectedTargets);
}

// ─── Screen: List Installed ───────────────────────────────────────────────────

async function screenList() {
  clearScreen();
  renderHeader();
  renderStatusBar();
  divider('INSTALLED SKILLS');
  console.log('');

  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);
  const deps       = Object.entries(config.dependencies || {});

  if (deps.length === 0) {
    logWarn('No skills installed in this project yet.');
    logInfo('Use "Browse & Install Skills" to discover and add skills.');
  } else {
    for (const [name, ver] of deps) {
      console.log(`  ${c.green}✔${c.reset} ${c.bold}${c.white}${name}${c.reset}  ${c.tealBright}${ver}${c.reset}  ${c.darkGray}(Targets: ${config.targets.join(', ') || 'default'})${c.reset}`);
    }
  }

  await pressEnter();
}

// ─── Screen: Configure Targets ────────────────────────────────────────────────

async function screenConfigureTargets() {
  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);

  const items = ALL_TARGETS.map(t => ({
    id: t,
    label: t,
    description: TARGET_DESCRIPTIONS[t] || t
  }));

  const selectedTargets = await checkboxMenu(items, {
    title: 'SELECT TARGET AI AGENT ENVIRONMENTS FOR THIS PROJECT',
    selectedIds: config.targets,
    renderHeader: () => {
      renderHeader();
      renderStatusBar();
    }
  });

  if (selectedTargets) {
    config.targets = selectedTargets;
    saveProjectConfig(projectDir, config);
    clearScreen();
    renderHeader();
    renderStatusBar();
    console.log('');
    logSuccess(`Saved ${selectedTargets.length} active target(s) to ${c.bold}skillhub.json${c.reset}`);
    await pressEnter();
  }
}

// ─── Screen: Security Audit ───────────────────────────────────────────────────

async function screenAudit() {
  clearScreen();
  renderHeader();
  renderStatusBar();
  divider('SECURITY AUDIT');
  console.log('');

  const filePath = await textInput('Path to SKILL.md', 'SKILL.md');

  if (!fs.existsSync(filePath)) {
    console.log('');
    logError(`File not found: ${filePath}`);
    await pressEnter();
    return;
  }

  let spec;
  await withSpinner('Parsing skill specification…', async () => {
    await sleep(200);
    const content = fs.readFileSync(filePath, 'utf8');
    spec = parseSkillSpec(content);
  });

  let result;
  await withSpinner('Running 6 security guardrails…', async () => {
    await sleep(300);
    result = scanSkillSecurity(spec);
  });

  console.log('');
  divider('AUDIT REPORT');
  console.log('');
  console.log(`  ${c.bold}${c.white}Skill:${c.reset}   ${spec.name}  ${c.darkGray}v${spec.version}${c.reset}`);
  console.log(`  ${c.bold}${c.white}Status:${c.reset}  ${result.safe ? c.green + 'SAFE' : c.red + 'UNSAFE'}${c.reset}`);
  console.log(`  ${c.bold}${c.white}Score:${c.reset}   ${result.score}/100`);
  console.log('');

  if (result.findings.length === 0) {
    logSuccess('Zero vulnerabilities detected across all 6 security rules.');
  } else {
    logWarn(`${result.findings.length} alert(s) found:`);
    console.log('');
    for (const f of result.findings) {
      console.log(`  ${c.red}● [${f.id}]${c.reset} ${c.bold}${f.title}${c.reset}  ${c.darkGray}(${f.severity})${c.reset}`);
      console.log(`    ${c.dim}${f.description}${c.reset}`);
      console.log('');
    }
  }

  await pressEnter();
}

// ─── Screen: Init Manifest ────────────────────────────────────────────────────

async function screenInit() {
  clearScreen();
  renderHeader();
  renderStatusBar();
  divider('INITIALIZE MANIFEST');
  console.log('');

  const projectDir = process.cwd();

  await withSpinner('Auto-detecting environment and setting up skillhub.json…', async () => {
    await sleep(300);
  });

  const config = getOrCreateProjectConfig(projectDir);

  console.log('');
  logSuccess(`Created ${c.bold}skillhub.json${c.reset} in ${c.dim}${projectDir}${c.reset}`);
  console.log('');
  console.log(`  ${c.bold}${c.white}Project Name:${c.reset}  ${config.name}`);
  console.log(`  ${c.bold}${c.white}Active Targets:${c.reset} ${config.targets.map(t => `${c.tealBright}${t}${c.reset}`).join(', ')}`);
  console.log('');

  await pressEnter();
}

// ─── Screen: Uninstall ────────────────────────────────────────────────────────

async function screenUninstall() {
  clearScreen();
  renderHeader();
  renderStatusBar();
  divider('UNINSTALL SKILL');
  console.log('');

  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);
  const deps       = Object.keys(config.dependencies || {});

  if (deps.length === 0) {
    logWarn('No installed skills to remove.');
    await pressEnter();
    return;
  }

  const menuItems = deps.map(name => ({ label: name, description: `v${config.dependencies[name]}` }));
  menuItems.push({ label: '← Back to main menu', description: '' });

  const choice = await selectMenu(menuItems, {
    title: 'SELECT SKILL TO UNINSTALL',
    renderHeader: () => {
      renderHeader();
      renderStatusBar();
    }
  });

  if (choice === -1 || choice === deps.length) return;

  const skillName = deps[choice];

  await withSpinner(`Uninstalling ${skillName} and cleaning up target files…`, async () => {
    await sleep(300);
    const pathsToRemove = [
      path.join(projectDir, `.opencode/skills/${skillName}`),
      path.join(projectDir, `.claude/skills/${skillName}`),
      path.join(projectDir, `.cursor/rules/${skillName}.mdc`),
      path.join(projectDir, `.roo/rules-code/${skillName}.md`),
      path.join(projectDir, `.continue/skillhub-${skillName}.yaml`),
      path.join(projectDir, `.codeium/instructions/${skillName}.md`),
      path.join(projectDir, `.aider/prompts/${skillName}.md`),
      path.join(projectDir, `.zed/skillhub-${skillName}.md`),
      path.join(projectDir, `.void/skills/${skillName}.md`),
      path.join(projectDir, `.tabnine/skills/${skillName}.md`),
      path.join(projectDir, `.gemini/skillhub-${skillName}.md`),
      path.join(projectDir, `.kilocode/rules/${skillName}.md`),
      path.join(projectDir, `.skills/${skillName}`),
    ];
    for (const p of pathsToRemove) {
      if (fs.existsSync(p)) fs.rmSync(p, { recursive: true, force: true });
    }
    delete config.dependencies[skillName];
    saveProjectConfig(projectDir, config);
  });

  console.log('');
  logSuccess(`Uninstalled ${c.bold}${skillName}${c.reset} and cleaned up all target files.`);
  await pressEnter();
}

// ─── Shared Installation Core ─────────────────────────────────────────────────

export async function doInstall(skillName, specOverride, targetsOverride = null) {
  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);

  const raw = OFFICIAL_CATALOG[skillName] ?? (fs.existsSync(skillName) ? fs.readFileSync(skillName, 'utf8') : null);

  if (!raw) {
    console.log('');
    logError(`Skill '${skillName}' not found in registry catalog.`);
    await pressEnter();
    return false;
  }

  const spec = specOverride ?? parseSkillSpec(raw);
  const targets = targetsOverride ?? (config.targets.length ? config.targets : ['opencode', 'claude-code', 'cursor']);

  console.log('');

  let scanResult;
  await withSpinner('Running 6 security guardrails…', async () => {
    await sleep(200);
    scanResult = scanSkillSecurity(spec);
  });

  if (!scanResult.safe) {
    logError(`Security scan FAILED (${scanResult.score}/100). Installation blocked.`);
    for (const f of scanResult.findings) {
      console.log(`  ${c.red}● [${f.id}] ${f.title}${c.reset}`);
    }
    await pressEnter();
    return false;
  }

  const files = adaptSkillToTargets(spec, targets);

  await withSpinner(`Provisioning ${files.length} target file(s)…`, async () => {
    for (let i = 0; i < files.length; i++) {
      const file     = files[i];
      const fullPath = path.join(projectDir, file.relativePath);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      if (file.relativePath === '.windsurfrules' && fs.existsSync(fullPath)) {
        fs.appendFileSync(fullPath, file.content, 'utf8');
      } else {
        fs.writeFileSync(fullPath, file.content, 'utf8');
      }
      progressBar(i + 1, files.length, file.relativePath);
      await sleep(60);
    }
  });

  config.dependencies[spec.name] = `^${spec.version}`;
  config.targets = [...new Set([...config.targets, ...targets])];
  saveProjectConfig(projectDir, config);

  console.log('');
  logSuccess(`${c.bold}${spec.name}@v${spec.version}${c.reset} successfully installed across ${files.length} target environment(s).`);

  await pressEnter();
  return true;
}
