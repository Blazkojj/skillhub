import fs from 'node:fs';
import path from 'node:path';
import {
  c, clearScreen, cursor, sleep,
  withSpinner, progressBar, typewriter,
  selectMenu, textInput, pressEnter,
  skillCard, divider, logSuccess, logError, logWarn, logInfo
} from './ui.js';
import {
  parseSkillSpec,
  scanSkillSecurity,
  adaptSkillToTargets,
  getOrCreateProjectConfig,
  saveProjectConfig
} from '../../core/src/index.js';
import { OFFICIAL_CATALOG } from '../../registry-api/src/catalog.js';

// ─── Helpers ──────────────────────────────────────────────────────────────────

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
  let projectName = path.basename(projectDir);
  let numSkills = 0;
  let targets = [];

  if (fs.existsSync(configPath)) {
    try {
      const cfg = JSON.parse(fs.readFileSync(configPath, 'utf8'));
      projectName = cfg.name || projectName;
      numSkills   = Object.keys(cfg.dependencies || {}).length;
      targets     = cfg.targets || [];
    } catch { /**/ }
  }

  const targetBadges = targets.length
    ? targets.map(t => `${c.darkGray}[${t}]${c.reset}`).join(' ')
    : `${c.muted}(none detected)${c.reset}`;

  console.log(
    `  ${c.darkGray}Project:${c.reset} ${c.bold}${projectName}${c.reset}` +
    `   ${c.darkGray}Skills:${c.reset} ${c.tealBright}${numSkills}${c.reset}` +
    `   ${c.darkGray}Targets:${c.reset} ${targetBadges}`
  );
  divider();
}

// ─── Boot animation ───────────────────────────────────────────────────────────

async function runBootAnimation() {
  clearScreen();
  cursor.hide();

  // Slow typewriter reveal of the logo
  const lines = [
    `\n${c.tealBright}${c.bold}  ╭─────────────────────────────────────────────────────────────╮`,
    `  │  ⚡  SkillHub  ${c.dim}v1.0.0${c.reset}${c.tealBright}${c.bold}                                        │`,
    `  │  ${c.gray}Universal Package Manager for AI Coding Agent Environments${c.tealBright} │`,
    `  ╰─────────────────────────────────────────────────────────────╯${c.reset}`,
  ];

  for (const line of lines) {
    await typewriter(line + '\n', 4);
  }

  await sleep(120);

  // Quick tagline fade-in
  const tagline = `\n  ${c.dim}14 agent environments  ·  12 verified skills  ·  6 security rules${c.reset}\n`;
  await typewriter(tagline, 6);
  await sleep(200);
  cursor.show();
}

// ─── Main menu ────────────────────────────────────────────────────────────────

const MAIN_MENU = [
  { label: 'Explore & Install Skills',   description: 'Browse the verified registry catalog' },
  { label: 'List Installed Skills',      description: 'View active dependencies in this project' },
  { label: 'Run Security Scan',          description: 'Audit a SKILL.md for prompt injections & RCE' },
  { label: 'Initialize Manifest',        description: 'Create skillhub.json & auto-detect agents' },
  { label: 'Uninstall Skill',            description: 'Remove a skill and clean up target files' },
  { label: 'Exit',                       description: '' },
];

export async function launchInteractiveMenu() {
  await runBootAnimation();

  while (true) {
    clearScreen();
    renderHeader();
    renderStatusBar();
    console.log('');

    const choice = await selectMenu(MAIN_MENU, { title: 'WHAT WOULD YOU LIKE TO DO?' });

    if (choice === -1 || choice === 5) {
      clearScreen();
      console.log(`\n  ${c.dim}Goodbye. Happy building. ⚡${c.reset}\n`);
      process.exit(0);
    }

    if (choice === 0) await screenExplore();
    if (choice === 1) await screenList();
    if (choice === 2) await screenAudit();
    if (choice === 3) await screenInit();
    if (choice === 4) await screenUninstall();
  }
}

// ─── Screen: Explore & Install ────────────────────────────────────────────────

async function screenExplore() {
  const entries = Object.entries(OFFICIAL_CATALOG).map(([id, raw]) => ({
    id,
    spec: parseSkillSpec(raw),
  }));

  while (true) {
    clearScreen();
    renderHeader();
    divider('SKILL CATALOG');
    console.log('');

    const menuItems = entries.map(({ id, spec }) => ({
      label: spec.name,
      description: spec.description.length > 52
        ? spec.description.slice(0, 52) + '…'
        : spec.description,
    }));
    menuItems.push({ label: '← Back', description: '' });

    const choice = await selectMenu(menuItems, { title: `${entries.length} VERIFIED SKILLS AVAILABLE` });

    if (choice === -1 || choice === entries.length) return;

    await screenSkillDetail(entries[choice]);
  }
}

async function screenSkillDetail(entry) {
  clearScreen();
  renderHeader();
  divider('SKILL DETAILS');
  console.log('');
  skillCard(entry.spec);

  const options = [
    { label: `Install  ${entry.id}`, description: 'Provision files to all detected agent environments' },
    { label: '← Back to catalog',   description: '' },
  ];

  const choice = await selectMenu(options);
  if (choice === 0) await doInstall(entry.id, entry.spec);
}

// ─── Screen: List ─────────────────────────────────────────────────────────────

async function screenList() {
  clearScreen();
  renderHeader();
  divider('INSTALLED SKILLS');
  console.log('');

  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);
  const deps       = Object.entries(config.dependencies || {});

  if (deps.length === 0) {
    logWarn('No skills installed. Use "Explore & Install Skills" to add one.');
  } else {
    for (const [name, ver] of deps) {
      console.log(`  ${c.green}✔${c.reset} ${c.bold}${c.white}${name}${c.reset}  ${c.tealBright}${ver}${c.reset}`);
    }
  }

  await pressEnter();
}

// ─── Screen: Security Audit ───────────────────────────────────────────────────

async function screenAudit() {
  clearScreen();
  renderHeader();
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
    await sleep(300);
    const content = fs.readFileSync(filePath, 'utf8');
    spec = parseSkillSpec(content);
  });

  let result;
  await withSpinner('Running 6 security guardrails…', async () => {
    await sleep(400);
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

// ─── Screen: Init ─────────────────────────────────────────────────────────────

async function screenInit() {
  clearScreen();
  renderHeader();
  divider('INITIALIZE MANIFEST');
  console.log('');

  const projectDir = process.cwd();

  await withSpinner('Detecting agent environments…', async () => {
    await sleep(500);
  });

  const config = getOrCreateProjectConfig(projectDir);

  console.log('');
  logSuccess(`Created ${c.bold}skillhub.json${c.reset} in ${c.dim}${projectDir}${c.reset}`);
  console.log('');
  console.log(`  ${c.bold}${c.white}Project:${c.reset}  ${config.name}`);
  console.log(`  ${c.bold}${c.white}Targets:${c.reset}  ${config.targets.map(t => `${c.tealBright}${t}${c.reset}`).join(`  `)}`);
  console.log('');

  await pressEnter();
}

// ─── Screen: Uninstall ────────────────────────────────────────────────────────

async function screenUninstall() {
  clearScreen();
  renderHeader();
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

  const menuItems = deps.map(name => ({ label: name, description: config.dependencies[name] }));
  menuItems.push({ label: '← Back', description: '' });

  const choice = await selectMenu(menuItems, { title: 'SELECT SKILL TO UNINSTALL' });
  if (choice === -1 || choice === deps.length) return;

  const skillName = deps[choice];

  await withSpinner(`Removing ${skillName}…`, async () => {
    await sleep(400);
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

// ─── Install logic (shared by explore screen and cli.js) ─────────────────────

export async function doInstall(skillName, specOverride) {
  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);

  const raw = OFFICIAL_CATALOG[skillName] ?? (fs.existsSync(skillName) ? fs.readFileSync(skillName, 'utf8') : null);

  if (!raw) {
    console.log('');
    logError(`Skill '${skillName}' not found in registry.`);
    await pressEnter();
    return false;
  }

  const spec = specOverride ?? parseSkillSpec(raw);

  console.log('');

  let scanResult;
  await withSpinner('Running security scan…', async () => {
    await sleep(300);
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

  const files = adaptSkillToTargets(spec, config.targets);

  await withSpinner(`Provisioning ${files.length} target file(s)…`, async () => {
    for (let i = 0; i < files.length; i++) {
      const file = files[i];
      const fullPath = path.join(projectDir, file.relativePath);
      fs.mkdirSync(path.dirname(fullPath), { recursive: true });
      if (file.relativePath === '.windsurfrules' && fs.existsSync(fullPath)) {
        fs.appendFileSync(fullPath, file.content, 'utf8');
      } else {
        fs.writeFileSync(fullPath, file.content, 'utf8');
      }
      progressBar(i + 1, files.length, file.relativePath);
      await sleep(120);
    }
  });

  config.dependencies[spec.name] = `^${spec.version}`;
  saveProjectConfig(projectDir, config);

  console.log('');
  logSuccess(`${c.bold}${spec.name}@v${spec.version}${c.reset} installed across ${files.length} target(s).`);

  await pressEnter();
  return true;
}
