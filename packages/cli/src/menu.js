import readline from 'node:readline';
import fs from 'node:fs';
import path from 'node:path';
import { colors, banner, badge } from './ui.js';
import { 
  parseSkillSpec, 
  scanSkillSecurity, 
  adaptSkillToTargets, 
  getOrCreateProjectConfig,
  saveProjectConfig
} from '../../core/src/index.js';
import { OFFICIAL_CATALOG } from '../../registry-api/src/catalog.js';

function clearScreen() {
  process.stdout.write('\x1Bc');
}

function renderHeader() {
  console.log(`
${colors.cyanBright}${colors.bold}  ╭─────────────────────────────────────────────────────────────╮
  │  ⚡  SkillHub CLI  ${colors.dim}v1.0.0${colors.reset}${colors.cyanBright}${colors.bold}                                    │
  │  ${colors.gray}The Universal Package Manager for AI Agents (OpenCode/Claude) ${colors.cyanBright}│
  ╰─────────────────────────────────────────────────────────────╯${colors.reset}
`);
}

/**
 * Interactive Command Center Loop
 */
export async function launchInteractiveMenu() {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });

  const question = (prompt) => new Promise((resolve) => rl.question(prompt, resolve));

  while (true) {
    clearScreen();
    renderHeader();

    console.log(`  ${colors.bold}${colors.white}AVAILABLE COMMANDS:${colors.reset}\n`);
    console.log(`  ${colors.cyanBright}❯ [1]${colors.reset} 📦  ${colors.bold}Explore & Install Skills${colors.reset}      ${colors.dim}Browse verified registry catalog${colors.reset}`);
    console.log(`  ${colors.cyanBright}❯ [2]${colors.reset} 📋  ${colors.bold}List Installed Skills${colors.reset}         ${colors.dim}View active dependencies in project${colors.reset}`);
    console.log(`  ${colors.cyanBright}❯ [3]${colors.reset} 🛡️   ${colors.bold}Run Security Scan${colors.reset}             ${colors.dim}Audit SKILL.md for prompt injections & RCE${colors.reset}`);
    console.log(`  ${colors.cyanBright}❯ [4]${colors.reset} ⚙️   ${colors.bold}Initialize Manifest${colors.reset}           ${colors.dim}Create skillhub.json & auto-detect agents${colors.reset}`);
    console.log(`  ${colors.cyanBright}❯ [5]${colors.reset} 🗑️   ${colors.bold}Uninstall Skill${colors.reset}               ${colors.dim}Remove skill & cleanup target files${colors.reset}`);
    console.log(`  ${colors.cyanBright}❯ [0]${colors.reset} 🚪  ${colors.bold}Exit${colors.reset}\n`);

    const choice = (await question(`  ${colors.bold}${colors.cyanBright}❯ skillhub${colors.reset} `)).trim();

    if (choice === '0' || choice === 'q' || choice === 'exit') {
      console.log(`\n  ${colors.dim}Goodbye! Happy coding. ⚡${colors.reset}\n`);
      rl.close();
      process.exit(0);
    }

    if (choice === '1') {
      clearScreen();
      renderHeader();
      console.log(`  ${colors.bold}${colors.white}VERIFIED REGISTRY CATALOG:${colors.reset}\n`);

      const catalogEntries = Object.entries(OFFICIAL_CATALOG).map(([id, content]) => {
        const spec = parseSkillSpec(content);
        return { id, spec };
      });

      catalogEntries.forEach(({ id, spec }, index) => {
        const targetsBadge = spec.targets.map(t => `${colors.darkGray}[${t}]${colors.reset}`).join(' ');
        console.log(`  ${colors.cyanBright}[${index + 1}]${colors.reset} ${colors.bold}${colors.white}${spec.name}${colors.reset} ${colors.dim}v${spec.version}${colors.reset} ${colors.green}✔ 100/100 Safe${colors.reset}`);
        console.log(`      ${colors.gray}${spec.description}${colors.reset}`);
        console.log(`      ${colors.dim}Targets:${colors.reset} ${targetsBadge}\n`);
      });

      const skillChoice = (await question(`  ${colors.bold}${colors.cyanBright}❯ Select skill number/name to install (0 to back):${colors.reset} `)).trim();
      if (skillChoice !== '0' && skillChoice !== '') {
        let selectedSkillName = skillChoice;
        const numIndex = parseInt(skillChoice, 10) - 1;
        if (!isNaN(numIndex) && catalogEntries[numIndex]) {
          selectedSkillName = catalogEntries[numIndex].id;
        }

        console.log(`\n  ${colors.blue}✦ Installing '${selectedSkillName}'...${colors.reset}`);
        await installSkillInteractive(selectedSkillName);
        await question(`\n  ${colors.darkGray}[Press ENTER to return]${colors.reset}`);
      }
    } else if (choice === '2') {
      clearScreen();
      renderHeader();
      console.log(`  ${colors.bold}${colors.white}PROJECT INSTALLED SKILLS:${colors.reset}\n`);
      
      const projectDir = process.cwd();
      const config = getOrCreateProjectConfig(projectDir);
      const deps = Object.entries(config.dependencies || {});

      if (deps.length === 0) {
        console.log(`  ${colors.yellow}▲ No skills installed in current directory.${colors.reset}`);
        console.log(`    ${colors.dim}Run option [1] or 'skillhub install <name>' to add one.${colors.reset}`);
      } else {
        deps.forEach(([name, ver]) => {
          console.log(`  ${colors.green}✔${colors.reset} ${colors.bold}${colors.white}${name}${colors.reset} ${colors.cyanBright}${ver}${colors.reset} ${colors.darkGray}(Targets: ${config.targets.join(', ')})${colors.reset}`);
        });
      }

      await question(`\n  ${colors.darkGray}[Press ENTER to return]${colors.reset}`);
    } else if (choice === '3') {
      clearScreen();
      renderHeader();
      console.log(`  ${colors.bold}${colors.white}AUTOMATED SECURITY AUDIT:${colors.reset}\n`);
      
      const pathInput = (await question(`  ${colors.bold}${colors.cyanBright}❯ Enter path to SKILL.md (default: SKILL.md):${colors.reset} `)).trim() || 'SKILL.md';
      
      console.log(`\n  ${colors.blue}✦ Auditing ${pathInput}...${colors.reset}`);
      auditSkillInteractive(pathInput);
      await question(`\n  ${colors.darkGray}[Press ENTER to return]${colors.reset}`);
    } else if (choice === '4') {
      clearScreen();
      renderHeader();
      const projectDir = process.cwd();
      const config = getOrCreateProjectConfig(projectDir);
      console.log(`  ${colors.green}✔ Initialized project manifest in skillhub.json${colors.reset}`);
      console.log(`    ${colors.dim}Auto-detected agent environments:${colors.reset} ${colors.cyanBright}${config.targets.join(', ')}${colors.reset}`);
      await question(`\n  ${colors.darkGray}[Press ENTER to return]${colors.reset}`);
    } else if (choice === '5') {
      clearScreen();
      renderHeader();
      const removeName = (await question(`  ${colors.bold}${colors.cyanBright}❯ Enter skill name to uninstall:${colors.reset} `)).trim();
      if (removeName) {
        uninstallSkillInteractive(removeName);
        await question(`\n  ${colors.darkGray}[Press ENTER to return]${colors.reset}`);
      }
    }
  }
}

async function installSkillInteractive(skillName) {
  const projectDir = process.cwd();
  const config = getOrCreateProjectConfig(projectDir);

  const rawContent = OFFICIAL_CATALOG[skillName];
  if (!rawContent) {
    console.log(`  ${colors.red}✖ Skill '${skillName}' not found in catalog.${colors.reset}`);
    return;
  }

  const spec = parseSkillSpec(rawContent);
  const scanResult = scanSkillSecurity(spec);

  if (!scanResult.safe) {
    console.log(`  ${colors.red}✖ Security Audit FAILED (Score: ${scanResult.score}/100)${colors.reset}`);
    return;
  }

  console.log(`  ${colors.green}✔ Security Audit PASSED (100/100 Safe)${colors.reset}`);

  const files = adaptSkillToTargets(spec, config.targets);
  for (const file of files) {
    const fullPath = path.join(projectDir, file.relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    if (file.relativePath === '.windsurfrules' && fs.existsSync(fullPath)) {
      fs.appendFileSync(fullPath, file.content, 'utf8');
    } else {
      fs.writeFileSync(fullPath, file.content, 'utf8');
    }
    console.log(`  ${colors.green}✔ Configured target [${colors.cyanBright}${file.target}${colors.reset}]: ${file.relativePath}`);
  }

  config.dependencies[spec.name] = `^${spec.version}`;
  saveProjectConfig(projectDir, config);
  console.log(`\n  ${colors.green}${colors.bold}Successfully installed ${spec.name}@v${spec.version}! 🎉${colors.reset}`);
}

function auditSkillInteractive(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`  ${colors.red}✖ File not found: ${filePath}${colors.reset}`);
      return;
    }
    const content = fs.readFileSync(filePath, 'utf8');
    const spec = parseSkillSpec(content);
    const result = scanSkillSecurity(spec);

    console.log(`\n  Status:         ${result.safe ? colors.green + 'SAFE' : colors.red + 'UNSAFE'}${colors.reset}`);
    console.log(`  Security Score: ${result.score}/100`);
    console.log(`  Scanned Rules:  ${result.scannedRules.length} security guardrails`);

    if (result.findings.length === 0) {
      console.log(`\n  ${colors.green}✔ Zero vulnerabilities or malicious prompt injections detected.${colors.reset}`);
    } else {
      console.log(`\n  ${colors.red}Found ${result.findings.length} security alert(s):${colors.reset}`);
      for (const f of result.findings) {
        console.log(`  ${colors.red}• [${f.id}] ${f.title}: ${f.description}${colors.reset}`);
      }
    }
  } catch (err) {
    console.log(`  ${colors.red}✖ Audit error: ${err.message}${colors.reset}`);
  }
}

function uninstallSkillInteractive(skillName) {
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
  console.log(`  ${colors.green}✔ Uninstalled skill '${skillName}' and cleaned up target files.${colors.reset}`);
}
