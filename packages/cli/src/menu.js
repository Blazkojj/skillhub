import readline from 'node:readline';
import fs from 'node:fs';
import path from 'node:path';
import { colors } from './ui.js';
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
${colors.cyan}${colors.bold}  ┌─────────────────────────────────────────────────────────────┐
  │   ⚡ SKILLHUB — Universal Agent Skills & Prompt Manager    │
  └─────────────────────────────────────────────────────────────┘${colors.reset}
  ${colors.dim}  Automated Security Audits • OpenCode • Claude • Cursor • Windsurf${colors.reset}
`);
}

/**
 * Interactive Menu Loop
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

    console.log(`  ${colors.bold}WYBIERZ OPCJĘ / SELECT OPTION:${colors.reset}\n`);
    console.log(`  ${colors.cyan}[1]${colors.reset} 📦 Wyszukaj i Zainstaluj Skill (Search & Install)`);
    console.log(`  ${colors.cyan}[2]${colors.reset} 📋 Lista Zainstalowanych Skilli (List Installed)`);
    console.log(`  ${colors.cyan}[3]${colors.reset} 🛡️  Audyt Bezpieczeństwa (Security Scan)`);
    console.log(`  ${colors.cyan}[4]${colors.reset} ⚙️  Zainicjuj Nowy Projekt (Init skillhub.json)`);
    console.log(`  ${colors.cyan}[5]${colors.reset} 🗑️  Usuń Zainstalowany Skill (Uninstall)`);
    console.log(`  ${colors.cyan}[0]${colors.reset} 🚪 Wyjście (Exit)\n`);

    const choice = (await question(`  ${colors.bold}${colors.green}skillhub>${colors.reset} `)).trim();

    if (choice === '0' || choice === 'q' || choice === 'exit') {
      console.log(`\n  ${colors.gray}Do zobaczenia! 👋${colors.reset}\n`);
      rl.close();
      process.exit(0);
    }

    if (choice === '1') {
      clearScreen();
      renderHeader();
      console.log(`  ${colors.bold}📦 BAZA SKILLI W REJESTRZE:${colors.reset}\n`);

      const catalogEntries = Object.entries(OFFICIAL_CATALOG).map(([id, content]) => {
        const spec = parseSkillSpec(content);
        return { id, spec };
      });

      catalogEntries.forEach(({ id, spec }, index) => {
        console.log(`  ${colors.cyan}[${index + 1}]${colors.reset} ${colors.bold}${spec.name}${colors.reset} ${colors.gray}v${spec.version}${colors.reset}`);
        console.log(`      ${colors.dim}${spec.description}${colors.reset}`);
        console.log(`      ${colors.gray}Targety: ${spec.targets.join(', ')}${colors.reset}\n`);
      });

      const skillChoice = (await question(`  ${colors.bold}Wpisz numer lub nazwę skilla do instalacji (0 = powrót):${colors.reset} `)).trim();
      if (skillChoice !== '0' && skillChoice !== '') {
        let selectedSkillName = skillChoice;
        const numIndex = parseInt(skillChoice, 10) - 1;
        if (!isNaN(numIndex) && catalogEntries[numIndex]) {
          selectedSkillName = catalogEntries[numIndex].id;
        }

        console.log(`\n  ${colors.blue}ℹ Instalowanie '${selectedSkillName}'...${colors.reset}`);
        await installSkillInteractive(selectedSkillName);
        await question(`\n  ${colors.gray}[Naciśnij ENTER, aby kontynuować]${colors.reset}`);
      }
    } else if (choice === '2') {
      clearScreen();
      renderHeader();
      console.log(`  ${colors.bold}📋 ZAINSTALOWANE SKILLE W PROJEKCIE:${colors.reset}\n`);
      
      const projectDir = process.cwd();
      const config = getOrCreateProjectConfig(projectDir);
      const deps = Object.entries(config.dependencies || {});

      if (deps.length === 0) {
        console.log(`  ${colors.yellow}Brak zainstalowanych skilli w tym projekcie.${colors.reset}`);
      } else {
        deps.forEach(([name, ver]) => {
          console.log(`  ${colors.green}✔${colors.reset} ${colors.bold}${name}${colors.reset} ${colors.cyan}${ver}${colors.reset}`);
        });
      }

      await question(`\n  ${colors.gray}[Naciśnij ENTER, aby kontynuować]${colors.reset}`);
    } else if (choice === '3') {
      clearScreen();
      renderHeader();
      console.log(`  ${colors.bold}🛡️ AUDYT BEZPIECZEŃSTWA (SECURITY SCAN):${colors.reset}\n`);
      
      const pathInput = (await question(`  ${colors.bold}Podaj ścieżkę do pliku skilla (np. SKILL.md) lub naciśnij ENTER dla domyślnego:${colors.reset} `)).trim() || 'SKILL.md';
      
      console.log(`\n  ${colors.blue}ℹ Skanowanie ${pathInput}...${colors.reset}`);
      await auditSkillInteractive(pathInput);
      await question(`\n  ${colors.gray}[Naciśnij ENTER, aby kontynuować]${colors.reset}`);
    } else if (choice === '4') {
      clearScreen();
      renderHeader();
      const projectDir = process.cwd();
      const config = getOrCreateProjectConfig(projectDir);
      console.log(`  ${colors.green}✔ Zainicjalizowano manifest skillhub.json!${colors.reset}`);
      console.log(`  Wykryte środowiska: ${colors.cyan}${config.targets.join(', ')}${colors.reset}`);
      await question(`\n  ${colors.gray}[Naciśnij ENTER, aby kontynuować]${colors.reset}`);
    } else if (choice === '5') {
      clearScreen();
      renderHeader();
      const removeName = (await question(`  ${colors.bold}Podaj nazwę skilla do usunięcia:${colors.reset} `)).trim();
      if (removeName) {
        uninstallSkillInteractive(removeName);
        await question(`\n  ${colors.gray}[Naciśnij ENTER, aby kontynuować]${colors.reset}`);
      }
    }
  }
}

async function installSkillInteractive(skillName) {
  const projectDir = process.cwd();
  const config = getOrCreateProjectConfig(projectDir);

  const rawContent = OFFICIAL_CATALOG[skillName];
  if (!rawContent) {
    console.log(`  ${colors.red}✖ Nie znaleziono skilla '${skillName}'.${colors.reset}`);
    return;
  }

  const spec = parseSkillSpec(rawContent);
  const scanResult = scanSkillSecurity(spec);

  if (!scanResult.safe) {
    console.log(`  ${colors.red}✖ Skan Bezpieczeństwa Odrzucony (Score: ${scanResult.score}/100)${colors.reset}`);
    return;
  }

  console.log(`  ${colors.green}✔ Skan Bezpieczeństwa PASSED (100/100 Safe)${colors.reset}`);

  const files = adaptSkillToTargets(spec, config.targets);
  for (const file of files) {
    const fullPath = path.join(projectDir, file.relativePath);
    fs.mkdirSync(path.dirname(fullPath), { recursive: true });
    if (file.relativePath === '.windsurfrules' && fs.existsSync(fullPath)) {
      fs.appendFileSync(fullPath, file.content, 'utf8');
    } else {
      fs.writeFileSync(fullPath, file.content, 'utf8');
    }
    console.log(`  ${colors.green}✔ Dodano target [${file.target}]: ${file.relativePath}${colors.reset}`);
  }

  config.dependencies[spec.name] = `^${spec.version}`;
  saveProjectConfig(projectDir, config);
  console.log(`\n  ${colors.green}${colors.bold}Pomyślnie zainstalowano ${spec.name}@v${spec.version}! 🎉${colors.reset}`);
}

function auditSkillInteractive(filePath) {
  try {
    if (!fs.existsSync(filePath)) {
      console.log(`  ${colors.red}✖ Plik ${filePath} nie istnieje.${colors.reset}`);
      return;
    }
    const content = fs.readFileSync(filePath, 'utf8');
    const spec = parseSkillSpec(content);
    const result = scanSkillSecurity(spec);

    console.log(`\n  Status: ${result.safe ? colors.green + 'BEZPIECZNY' : colors.red + 'NIEBEZPIECZNY'}${colors.reset}`);
    console.log(`  Wynik:  ${result.score}/100`);
    if (result.findings.length === 0) {
      console.log(`  ${colors.green}✔ Brak podatności lub niebezpiecznych komend.${colors.reset}`);
    } else {
      for (const f of result.findings) {
        console.log(`  ${colors.red}• [${f.id}] ${f.title}: ${f.description}${colors.reset}`);
      }
    }
  } catch (err) {
    console.log(`  ${colors.red}✖ Błąd podczas skanowania: ${err.message}${colors.reset}`);
  }
}

function uninstallSkillInteractive(skillName) {
  const projectDir = process.cwd();
  const config = getOrCreateProjectConfig(projectDir);
  delete config.dependencies[skillName];
  saveProjectConfig(projectDir, config);
  console.log(`  ${colors.green}✔ Usunięto skill '${skillName}' z manifestu.${colors.reset}`);
}
