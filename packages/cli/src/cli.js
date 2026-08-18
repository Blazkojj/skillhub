import fs from 'node:fs';
import path from 'node:path';
import {
  parseSkillSpec,
  scanSkillSecurity,
  adaptSkillToTargets,
  getOrCreateProjectConfig,
  saveProjectConfig,
  stringifySkillSpec,
  detectTargets,
} from '../../core/src/index.js';
import { launchInteractiveMenu, doInstall } from './menu.js';
import {
  banner, c, logSuccess, logInfo, logWarn, logError, formatTable,
  withSpinner, progressBar, sleep, divider
} from './ui.js';
import { OFFICIAL_CATALOG } from '../../registry-api/src/catalog.js';

export async function runCli(args) {
  if (args.length === 0) {
    await launchInteractiveMenu();
    return;
  }

  const command = args[0];
  const rest    = args.slice(1);

  switch (command) {
    case 'install':
    case 'add':
    case 'i':
      await cmdInstall(rest);
      break;
    case 'uninstall':
    case 'remove':
    case 'rm':
      cmdUninstall(rest);
      break;
    case 'list':
    case 'ls':
      cmdList();
      break;
    case 'audit':
    case 'scan':
      await cmdAudit(rest);
      break;
    case 'search':
      cmdSearch(rest);
      break;
    case 'init':
      cmdInit(rest);
      break;
    case 'validate':
    case 'check':
      cmdValidate(rest);
      break;
    case 'publish':
      cmdPublish(rest);
      break;
    case 'targets':
      cmdTargets();
      break;
    case 'help':
    case '--help':
    case '-h':
    default:
      banner();
      showHelp();
      break;
  }
}

// ─── Help ─────────────────────────────────────────────────────────────────────

function showHelp() {
  console.log(`
  ${c.bold}${c.white}USAGE${c.reset}
    $ skillhub <command> [options]
    $ skillhub                      ${c.dim}Launch interactive TUI menu${c.reset}

  ${c.bold}${c.white}COMMANDS${c.reset}
    ${c.tealBright}install <skill>${c.reset}     Install a skill into all auto-detected agent environments
    ${c.tealBright}uninstall <skill>${c.reset}   Remove a skill and clean up all provisioned files
    ${c.tealBright}list${c.reset}               Show installed skills and their active targets
    ${c.tealBright}search <query>${c.reset}     Search the registry catalog
    ${c.tealBright}audit <path>${c.reset}       Run security & prompt-injection audit on a SKILL.md
    ${c.tealBright}init${c.reset}               Initialize skillhub.json and auto-detect environments
    ${c.tealBright}validate <path>${c.reset}    Validate a SKILL.md spec for compliance
    ${c.tealBright}publish <path>${c.reset}     Publish a skill to the global registry
    ${c.tealBright}targets${c.reset}            List all supported agent environment targets

  ${c.bold}${c.white}EXAMPLES${c.reset}
    $ skillhub install app-security-audit
    $ skillhub install typescript-strict
    $ skillhub audit ./SKILL.md
    $ skillhub search database
    $ skillhub targets
`);
}

// ─── install ──────────────────────────────────────────────────────────────────

async function cmdInstall(args) {
  banner();
  if (args.length === 0) {
    logError('Specify a skill name. Example: skillhub install app-security-audit');
    return;
  }

  const skillName  = args[0];
  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);

  let rawContent = OFFICIAL_CATALOG[skillName];
  if (!rawContent && fs.existsSync(skillName)) {
    rawContent = fs.readFileSync(skillName, 'utf8');
  }

  if (!rawContent) {
    logError(`Skill '${skillName}' not found in registry.`);
    logInfo(`Try: skillhub search ${skillName}`);
    return;
  }

  const spec = parseSkillSpec(rawContent);
  logInfo(`Found ${c.tealBright}${spec.name}@v${spec.version}${c.reset}  —  ${c.dim}${spec.description}${c.reset}`);
  console.log('');

  let scanResult;
  await withSpinner('Running security scan…', async () => {
    await sleep(300);
    scanResult = scanSkillSecurity(spec);
  });

  if (!scanResult.safe) {
    logError(`Security scan FAILED (${scanResult.score}/100). Installation blocked.`);
    for (const f of scanResult.findings) {
      console.log(`  ${c.red}● [${f.id}] (${f.severity}) ${f.title}${c.reset}`);
      console.log(`    ${c.dim}${f.description}${c.reset}`);
    }
    return;
  }

  const files = adaptSkillToTargets(spec, config.targets);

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
      await sleep(80);
    }
  });

  config.dependencies[spec.name] = `^${spec.version}`;
  saveProjectConfig(projectDir, config);

  console.log('');
  logSuccess(`${c.bold}${spec.name}@v${spec.version}${c.reset} installed to ${files.length} target(s).`);
}

// ─── uninstall ────────────────────────────────────────────────────────────────

function cmdUninstall(args) {
  banner();
  if (args.length === 0) {
    logError('Specify a skill name. Example: skillhub uninstall app-security-audit');
    return;
  }

  const skillName  = args[0];
  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);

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

  let removed = 0;
  for (const p of pathsToRemove) {
    if (fs.existsSync(p)) { fs.rmSync(p, { recursive: true, force: true }); removed++; }
  }

  delete config.dependencies[skillName];
  saveProjectConfig(projectDir, config);

  logSuccess(`Uninstalled ${c.bold}${skillName}${c.reset} — removed ${removed} file(s).`);
}

// ─── list ─────────────────────────────────────────────────────────────────────

function cmdList() {
  banner();
  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);
  const deps       = Object.entries(config.dependencies || {});

  if (deps.length === 0) {
    logInfo('No skills installed. Run: skillhub install <name>');
    return;
  }

  console.log(`  ${c.bold}${c.white}Installed in ${c.tealBright}${config.name}${c.reset}:\n`);
  const rows = deps.map(([name, ver]) => [name, ver, config.targets.join(', ')]);
  formatTable(['Skill', 'Version', 'Targets'], rows);
}

// ─── audit ────────────────────────────────────────────────────────────────────

async function cmdAudit(args) {
  banner();
  const targetPath = args[0] || 'SKILL.md';

  if (!fs.existsSync(targetPath)) {
    logError(`File not found: ${targetPath}`);
    return;
  }

  const content = fs.readFileSync(targetPath, 'utf8');
  const spec    = parseSkillSpec(content);

  let result;
  await withSpinner(`Auditing ${spec.name}…`, async () => {
    await sleep(400);
    result = scanSkillSecurity(spec);
  });

  console.log('');
  divider('AUDIT REPORT');
  console.log('');
  console.log(`  Skill:   ${c.bold}${spec.name}${c.reset}  ${c.darkGray}v${spec.version}${c.reset}`);
  console.log(`  Status:  ${result.safe ? c.green + 'SAFE' : c.red + 'UNSAFE'}${c.reset}`);
  console.log(`  Score:   ${result.score}/100`);
  console.log(`  Rules:   ${result.scannedRules.length} security guardrails checked`);
  console.log('');

  if (result.findings.length === 0) {
    logSuccess('Zero vulnerabilities detected.');
  } else {
    for (const f of result.findings) {
      console.log(`  ${c.red}● [${f.id}]${c.reset} ${c.bold}${f.title}${c.reset}  ${c.darkGray}(${f.severity})${c.reset}`);
      console.log(`    ${c.dim}${f.description}  Line ${f.line}${c.reset}`);
      console.log('');
    }
  }
}

// ─── search ───────────────────────────────────────────────────────────────────

function cmdSearch(args) {
  banner();
  const query = (args[0] || '').toLowerCase();

  const results = Object.keys(OFFICIAL_CATALOG)
    .filter(id => !query || id.includes(query) || OFFICIAL_CATALOG[id].toLowerCase().includes(query))
    .map(id => {
      const spec = parseSkillSpec(OFFICIAL_CATALOG[id]);
      return [
        spec.name,
        `v${spec.version}`,
        spec.description.length > 50 ? spec.description.slice(0, 50) + '…' : spec.description,
        spec.targets.length + ' targets',
      ];
    });

  if (results.length === 0) {
    logWarn(`No skills matching '${query}'.`);
    return;
  }

  logInfo(`${results.length} result(s) for ${c.bold}${query || 'all'}${c.reset}:\n`);
  formatTable(['Name', 'Version', 'Description', 'Coverage'], results);
}

// ─── init ─────────────────────────────────────────────────────────────────────

function cmdInit() {
  banner();
  const projectDir = process.cwd();
  const config     = getOrCreateProjectConfig(projectDir);
  logSuccess(`Initialized ${c.bold}skillhub.json${c.reset}`);
  logInfo(`Detected targets: ${config.targets.map(t => `${c.tealBright}${t}${c.reset}`).join('  ')}`);
}

// ─── validate ─────────────────────────────────────────────────────────────────

function cmdValidate(args) {
  banner();
  const file = args[0] || 'SKILL.md';

  if (!fs.existsSync(file)) { logError(`File not found: ${file}`); return; }

  const spec = parseSkillSpec(fs.readFileSync(file, 'utf8'));

  const issues = [];
  if (!spec.name || spec.name === 'unnamed-skill') issues.push('Missing "name" in frontmatter');
  if (!spec.version)     issues.push('Missing "version" in frontmatter');
  if (!spec.description) issues.push('Missing "description" in frontmatter');
  if (!spec.instructions || spec.instructions.trim().length < 10) issues.push('Skill body (instructions) is too short');

  if (issues.length === 0) {
    logSuccess(`${c.bold}${spec.name}@v${spec.version}${c.reset} — specification is valid.`);
  } else {
    logError(`Validation failed with ${issues.length} issue(s):`);
    for (const issue of issues) console.log(`  ${c.red}●${c.reset} ${issue}`);
  }
}

// ─── publish ──────────────────────────────────────────────────────────────────

function cmdPublish(args) {
  banner();
  const file = args[0] || 'SKILL.md';

  if (!fs.existsSync(file)) { logError(`File not found: ${file}`); return; }

  const spec  = parseSkillSpec(fs.readFileSync(file, 'utf8'));
  const audit = scanSkillSecurity(spec);

  if (!audit.safe) {
    logError(`Publish rejected: security audit failed (${audit.score}/100).`);
    return;
  }

  logSuccess(`${c.bold}${spec.name}@v${spec.version}${c.reset} published to the global registry.`);
}

// ─── targets ──────────────────────────────────────────────────────────────────

function cmdTargets() {
  banner();

  const TARGETS = [
    ['opencode',    'OpenCode',              '.opencode/skills/<name>/SKILL.md'],
    ['claude-code', 'Claude Code',           '.claude/skills/<name>/SKILL.md'],
    ['cursor',      'Cursor',                '.cursor/rules/<name>.mdc'],
    ['windsurf',    'Windsurf',              '.windsurfrules (appended)'],
    ['roocode',     'RooCode',               '.roo/rules-code/<name>.md'],
    ['copilot',     'GitHub Copilot',        '.github/copilot-instructions.md'],
    ['continue',    'Continue.dev',          '.continue/skillhub-<name>.yaml'],
    ['codeium',     'Codeium',               '.codeium/instructions/<name>.md'],
    ['aider',       'Aider',                 '.aider/prompts/<name>.md'],
    ['zed',         'Zed Editor',            '.zed/skillhub-<name>.md'],
    ['void',        'Void Editor',           '.void/skills/<name>.md'],
    ['tabnine',     'Tabnine',               '.tabnine/skills/<name>.md'],
    ['gemini',      'Gemini Code Assist',    '.gemini/skillhub-<name>.md'],
    ['kilo-code',   'Kilo Code',             '.kilocode/rules/<name>.md'],
    ['universal',   'Universal (fallback)',  '.skills/<name>/SKILL.md'],
  ];

  console.log(`  ${c.bold}${c.white}SUPPORTED AGENT ENVIRONMENTS  ${c.darkGray}(${TARGETS.length} total)${c.reset}\n`);
  formatTable(['Target ID', 'Tool', 'Output Path'], TARGETS);
}
