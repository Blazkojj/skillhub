/**
 * Terminal UI Helpers with Rich ANSI Colors
 */

export const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  magenta: '\x1b[35m',
  blue: '\x1b[34m',
  gray: '\x1b[90m'
};

export function banner() {
  console.log(`
${colors.cyan}${colors.bold}  ⚡ SkillHub${colors.reset} ${colors.gray}v1.0.0${colors.reset}
  ${colors.dim}The Universal Agent Skills & Prompt Package Manager${colors.reset}
`);
}

export function logSuccess(msg) {
  console.log(`  ${colors.green}✔${colors.reset} ${msg}`);
}

export function logInfo(msg) {
  console.log(`  ${colors.blue}ℹ${colors.reset} ${msg}`);
}

export function logWarn(msg) {
  console.log(`  ${colors.yellow}⚠${colors.reset} ${colors.yellow}${msg}${colors.reset}`);
}

export function logError(msg) {
  console.log(`  ${colors.red}✖${colors.reset} ${colors.red}${msg}${colors.reset}`);
}

export function formatTable(headers, rows) {
  const colWidths = headers.map((h, i) => {
    const maxRowLen = rows.reduce((max, row) => Math.max(max, (row[i] || '').length), 0);
    return Math.max(h.length, maxRowLen) + 2;
  });

  const headerStr = headers.map((h, i) => h.padEnd(colWidths[i])).join(' ');
  const sepStr = colWidths.map(w => '─'.repeat(w)).join(' ');

  console.log(`  ${colors.bold}${headerStr}${colors.reset}`);
  console.log(`  ${colors.gray}${sepStr}${colors.reset}`);
  for (const row of rows) {
    const rowStr = row.map((cell, i) => (cell || '').padEnd(colWidths[i])).join(' ');
    console.log(`  ${rowStr}`);
  }
  console.log('');
}
