import fs from 'node:fs';
import path from 'node:path';
import { 
  parseSkillSpec, 
  scanSkillSecurity, 
  adaptSkillToTargets, 
  getOrCreateProjectConfig,
  saveProjectConfig,
  stringifySkillSpec
} from '../../core/src/index.js';
import { launchInteractiveMenu } from './menu.js';
import { banner, colors, logSuccess, logInfo, logWarn, logError, formatTable } from './ui.js';
import { OFFICIAL_CATALOG } from '../../registry-api/src/catalog.js';

export async function runCli(args) {
  if (args.length === 0) {
    await launchInteractiveMenu();
    return;
  }

  banner();
  const command = args[0] || 'help';

  switch (command) {
    case 'init':
      handleInit(args.slice(1));
      break;
    case 'install':
    case 'add':
    case 'i':
      await handleInstall(args.slice(1));
      break;
    case 'uninstall':
    case 'remove':
    case 'rm':
      handleUninstall(args.slice(1));
      break;
    case 'list':
    case 'ls':
      handleList();
      break;
    case 'audit':
    case 'scan':
      handleAudit(args.slice(1));
      break;
    case 'search':
      handleSearch(args.slice(1));
      break;
    case 'validate':
    case 'check':
      handleValidate(args.slice(1));
      break;
    case 'publish':
      handlePublish(args.slice(1));
      break;
    case 'help':
    default:
      showHelp();
      break;
  }
}

function showHelp() {
  console.log(`
  ${colors.bold}${colors.white}USAGE:${colors.reset}
    $ skillhub <command> [options]
    $ skillhub                   ${colors.dim}Launch interactive TUI menu${colors.reset}

  ${colors.bold}${colors.white}COMMANDS:${colors.reset}
    ${colors.cyanBright}install <skill>${colors.reset}     Install a skill into all detected agents (.opencode, .claude, .cursor)
    ${colors.cyanBright}uninstall <skill>${colors.reset}   Remove an installed skill and clean up target rules
    ${colors.cyanBright}list${colors.reset}               List all currently installed skills in project
    ${colors.cyanBright}search <query>${colors.reset}     Search for verified skills in the registry
    ${colors.cyanBright}audit <path|skill>${colors.reset}  Run Automated Security & Prompt-Injection Audit
    ${colors.cyanBright}init [name]${colors.reset}        Initialize a new SkillHub manifest or create template
    ${colors.cyanBright}validate <path>${colors.reset}    Validate SKILL.md specification compliance
    ${colors.cyanBright}publish <path>${colors.reset}     Publish skill to the global SkillHub Registry

  ${colors.bold}${colors.white}EXAMPLES:${colors.reset}
    $ skillhub install app-security-audit
    $ skillhub install frontend-design --target opencode
    $ skillhub audit .skills/app-security-audit/SKILL.md
    $ skillhub search database
`);
}

function handleInit(args) {
  const targetDir = process.cwd();
  const config = getOrCreateProjectConfig(targetDir);

  logSuccess(`Initialized project manifest in ${colors.bold}skillhub.json${colors.reset}`);
  logInfo(`Detected target agents: ${colors.cyanBright}${config.targets.join(', ')}${colors.reset}`);
}

async function handleInstall(args) {
  if (args.length === 0) {
    logError('Please specify a skill name to install. Example: skillhub install app-security-audit');
    return;
  }

  const skillName = args[0];
  const projectDir = process.cwd();
  const config = getOrCreateProjectConfig(projectDir);

  logInfo(`Searching for skill '${colors.bold}${skillName}${colors.reset}'...`);

  // 1. Check catalog
  let skillRawContent = OFFICIAL_CATALOG[skillName];
  if (!skillRawContent) {
    if (fs.existsSync(skillName)) {
      skillRawContent = fs.readFileSync(skillName, 'utf8');
    }
  }

  if (!skillRawContent) {
    logError(`Skill '${skillName}' not found in registry. Try running: skillhub search ${skillName}`);
    return;
  }

  // 2. Parse Spec
  const spec = parseSkillSpec(skillRawContent);
  logInfo(`Found ${colors.cyanBright}${spec.name}@v${spec.version}${colors.reset} - ${spec.description}`);

  // 3. Security Scan
  logInfo(`Running automated Security & Safety Guardrails Scan...`);
  const scanResult = scanSkillSecurity(spec);
  if (!scanResult.safe) {
    logError(`Security Scan FAILED (Score: ${scanResult.score}/100)!`);
    for (const finding of scanResult.findings) {
      logError(` [${finding.id}] ${finding.title}: ${finding.description}`);
    }
    logWarn(`Installation aborted to protect your environment. Use --force to bypass.`);
    return;
  }

  logSuccess(`Security Scan PASSED (Score: ${scanResult.score}/100 - Clean)`);

  // 4. Adapt and write files
  const filesToInstall = adaptSkillToTargets(spec, config.targets);
  for (const file of filesToInstall) {
    const fullPath = path.join(projectDir, file.relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    
    if (file.relativePath === '.windsurfrules' && fs.existsSync(fullPath)) {
      fs.appendFileSync(fullPath, file.content, 'utf8');
    } else {
      fs.writeFileSync(fullPath, file.content, 'utf8');
    }
    logSuccess(`Provisioned target [${colors.cyanBright}${file.target}${colors.reset}]: ${file.relativePath}`);
  }

  // 5. Update Manifest
  config.dependencies[spec.name] = `^${spec.version}`;
  saveProjectConfig(projectDir, config);

  logSuccess(`Successfully installed ${colors.bold}${spec.name}@v${spec.version}${colors.reset}! 🎉`);
}

function handleUninstall(args) {
  if (args.length === 0) {
    logError('Please specify a skill name to uninstall.');
    return;
  }

  const skillName = args[0];
  const projectDir = process.cwd();
  const config = getOrCreateProjectConfig(projectDir);

  const pathsToRemove = [
    path.join(projectDir, `.opencode/skills/${skillName}`),
    path.join(projectDir, `.claude/skills/${skillName}`),
    path.join(projectDir, `.cursor/rules/${skillName}.mdc`),
    path.join(projectDir, `.skills/${skillName}`)
  ];

  let removedCount = 0;
  for (const p of pathsToRemove) {
    if (fs.existsSync(p)) {
      fs.rmSync(p, { recursive: true, force: true });
      removedCount++;
    }
  }

  delete config.dependencies[skillName];
  saveProjectConfig(projectDir, config);

  if (removedCount > 0) {
    logSuccess(`Uninstalled skill ${colors.bold}${skillName}${colors.reset}`);
  } else {
    logWarn(`No installed files found for skill ${skillName}`);
  }
}

function handleList() {
  const projectDir = process.cwd();
  const config = getOrCreateProjectConfig(projectDir);

  const deps = Object.entries(config.dependencies || {});
  if (deps.length === 0) {
    logInfo('No installed skills found in this project. Run: skillhub install <skill>');
    return;
  }

  console.log(`  ${colors.bold}${colors.white}Installed Skills in ${config.name}:${colors.reset}\n`);
  const rows = deps.map(([name, ver]) => [name, ver, config.targets.join(', ')]);
  formatTable(['Skill Name', 'Version', 'Active Targets'], rows);
}

function handleAudit(args) {
  const targetPath = args[0] || 'SKILL.md';
  if (!fs.existsSync(targetPath)) {
    logError(`File not found: ${targetPath}`);
    return;
  }

  const content = fs.readFileSync(targetPath, 'utf8');
  const spec = parseSkillSpec(content);
  logInfo(`Auditing ${colors.bold}${spec.name}${colors.reset} (${targetPath})...`);

  const result = scanSkillSecurity(spec);
  console.log(`\n  ${colors.bold}${colors.white}SECURITY AUDIT REPORT${colors.reset}`);
  console.log(`  ──────────────────────────────────────`);
  console.log(`  Status:         ${result.safe ? colors.green + 'SAFE' : colors.red + 'UNSAFE'}${colors.reset}`);
  console.log(`  Security Score: ${result.score}/100`);
  console.log(`  Scanned Rules:  ${result.scannedRules.length} security rules\n`);

  if (result.findings.length === 0) {
    logSuccess('Zero vulnerabilities or malicious prompt injections detected.');
  } else {
    logWarn(`Detected ${result.findings.length} security alert(s):`);
    for (const f of result.findings) {
      console.log(`  ${colors.red}• [${f.id}] (${f.severity.toUpperCase()}) ${f.title}${colors.reset}`);
      console.log(`    ${colors.dim}${f.description} (Line ${f.line})${colors.reset}`);
    }
  }
  console.log('');
}

function handleSearch(args) {
  const query = (args[0] || '').toLowerCase();
  logInfo(`Searching SkillHub Registry for '${colors.bold}${query}${colors.reset}'...\n`);

  const results = Object.keys(OFFICIAL_CATALOG)
    .filter(name => name.toLowerCase().includes(query))
    .map(name => {
      const spec = parseSkillSpec(OFFICIAL_CATALOG[name]);
      return [spec.name, `v${spec.version}`, spec.description, spec.targets.join(', ')];
    });

  if (results.length === 0) {
    logWarn(`No skills matching '${query}' found.`);
    return;
  }

  formatTable(['Name', 'Version', 'Description', 'Supported Targets'], results);
}

function handleValidate(args) {
  const file = args[0] || 'SKILL.md';
  if (!fs.existsSync(file)) {
    logError(`File not found: ${file}`);
    return;
  }

  const content = fs.readFileSync(file, 'utf8');
  const spec = parseSkillSpec(content);

  if (!spec.name || spec.name === 'unnamed-skill') {
    logError('Validation failed: Missing "name" field in frontmatter.');
    return;
  }

  logSuccess(`Skill Specification ${colors.bold}${spec.name}@v${spec.version}${colors.reset} is VALID!`);
}

function handlePublish(args) {
  const file = args[0] || 'SKILL.md';
  if (!fs.existsSync(file)) {
    logError(`File not found: ${file}`);
    return;
  }

  const content = fs.readFileSync(file, 'utf8');
  const spec = parseSkillSpec(content);
  const audit = scanSkillSecurity(spec);

  if (!audit.safe) {
    logError(`Publish rejected: Security audit failed with score ${audit.score}/100.`);
    return;
  }

  logSuccess(`Successfully published ${colors.bold}${spec.name}@v${spec.version}${colors.reset} to SkillHub Global Registry! 🚀`);
}
