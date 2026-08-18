/**
 * High-craft Terminal UI Components inspired by Claude Code & OpenCode
 */

export const colors = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  italic: '\x1b[3m',
  underline: '\x1b[4m',
  
  // Accents
  cyan: '\x1b[38;2;45;212;191m',    // Teal-400
  cyanBright: '\x1b[38;2;94;234;212m', // Teal-300
  purple: '\x1b[38;2;192;132;252m', // Purple-400
  blue: '\x1b[38;2;96;165;250m',    // Blue-400
  green: '\x1b[38;2;74;222;128m',   // Green-400
  yellow: '\x1b[38;2;250;204;21m',  // Yellow-400
  red: '\x1b[38;2;248;113;113m',    // Red-400
  
  // Grayscale
  white: '\x1b[38;2;243;244;246m',
  gray: '\x1b[38;2;156;163;175m',
  darkGray: '\x1b[38;2;75;85;99m',
  bgDark: '\x1b[48;2;17;24;39m'
};

export function banner() {
  console.log(`
${colors.cyanBright}${colors.bold}  ╭─────────────────────────────────────────────────────────────╮
  │  ⚡  SkillHub CLI  ${colors.dim}v1.0.0${colors.reset}${colors.cyanBright}${colors.bold}                                    │
  │  ${colors.gray}The Universal Package & Skill Manager for AI Coding Agents${colors.cyanBright} │
  ╰─────────────────────────────────────────────────────────────╯${colors.reset}
`);
}

export function logSuccess(msg) {
  console.log(`  ${colors.green}✔${colors.reset} ${msg}`);
}

export function logInfo(msg) {
  console.log(`  ${colors.blue}✦${colors.reset} ${msg}`);
}

export function logWarn(msg) {
  console.log(`  ${colors.yellow}▲${colors.reset} ${colors.yellow}${msg}${colors.reset}`);
}

export function logError(msg) {
  console.log(`  ${colors.red}✖${colors.reset} ${colors.red}${msg}${colors.reset}`);
}

export function badge(text, color = colors.cyan) {
  return `${color}[${text}]${colors.reset}`;
}

export function formatTable(headers, rows) {
  const colWidths = headers.map((h, i) => {
    const maxRowLen = rows.reduce((max, row) => Math.max(max, (row[i] || '').length), 0);
    return Math.max(h.length, maxRowLen) + 2;
  });

  const headerStr = headers.map((h, i) => h.padEnd(colWidths[i])).join(' ');
  const sepStr = colWidths.map(w => '─'.repeat(w)).join(' ');

  console.log(`  ${colors.bold}${colors.white}${headerStr}${colors.reset}`);
  console.log(`  ${colors.darkGray}${sepStr}${colors.reset}`);
  for (const row of rows) {
    const rowStr = row.map((cell, i) => (cell || '').padEnd(colWidths[i])).join(' ');
    console.log(`  ${rowStr}`);
  }
  console.log('');
}
