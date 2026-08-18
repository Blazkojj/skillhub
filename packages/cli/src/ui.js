/**
 * Terminal UI primitives — colors, animations, and raw-mode input.
 */

import readline from 'node:readline';

// ─── ANSI color palette ───────────────────────────────────────────────────────

export const c = {
  reset:      '\x1b[0m',
  bold:       '\x1b[1m',
  dim:        '\x1b[2m',
  italic:     '\x1b[3m',

  teal:       '\x1b[38;2;45;212;191m',
  tealBright: '\x1b[38;2;94;234;212m',

  purple:     '\x1b[38;2;192;132;252m',
  blue:       '\x1b[38;2;96;165;250m',
  green:      '\x1b[38;2;74;222;128m',
  yellow:     '\x1b[38;2;250;204;21m',
  orange:     '\x1b[38;2;251;146;60m',
  red:        '\x1b[38;2;248;113;113m',

  white:      '\x1b[38;2;243;244;246m',
  gray:       '\x1b[38;2;156;163;175m',
  darkGray:   '\x1b[38;2;75;85;99m',
  muted:      '\x1b[38;2;55;65;81m',
};

export const colors = c;

// ─── Cursor / screen helpers ──────────────────────────────────────────────────

export const cursor = {
  hide:      () => process.stdout.write('\x1b[?25l'),
  show:      () => process.stdout.write('\x1b[?25h'),
  up:        (n = 1) => process.stdout.write(`\x1b[${n}A`),
  clearLine: () => process.stdout.write('\x1b[2K\r'),
  col:       (n = 0) => process.stdout.write(`\x1b[${n}G`),
};

export function clearScreen() {
  process.stdout.write('\x1Bc');
}

export function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// ─── Log helpers ──────────────────────────────────────────────────────────────

export function logSuccess(msg) {
  console.log(`  ${c.green}✔${c.reset} ${msg}`);
}

export function logInfo(msg) {
  console.log(`  ${c.tealBright}✦${c.reset} ${msg}`);
}

export function logWarn(msg) {
  console.log(`  ${c.yellow}▲${c.reset} ${c.yellow}${msg}${c.reset}`);
}

export function logError(msg) {
  console.log(`  ${c.red}✖${c.reset} ${c.red}${msg}${c.reset}`);
}

export function banner() {
  console.log(
    `\n${c.tealBright}${c.bold}  ╭─────────────────────────────────────────────────────────────╮\n` +
    `  │  ⚡  SkillHub CLI  ${c.dim}v1.0.0${c.reset}${c.tealBright}${c.bold}                                    │\n` +
    `  │  ${c.gray}Universal Package Manager for AI Coding Agent Environments${c.tealBright} │\n` +
    `  ╰─────────────────────────────────────────────────────────────╯${c.reset}\n`
  );
}

export function badge(text, color = c.teal) {
  return `${color}[${text}]${c.reset}`;
}

export function divider(label = '') {
  const line = '─'.repeat(label ? Math.max(0, 47 - label.length) : 61);
  if (label) {
    console.log(`  ${c.darkGray}── ${c.dim}${label}${c.reset} ${c.darkGray}${line}${c.reset}`);
  } else {
    console.log(`  ${c.darkGray}${line}${c.reset}`);
  }
}

export function formatTable(headers, rows) {
  const colWidths = headers.map((h, i) => {
    const maxRow = rows.reduce((mx, r) => Math.max(mx, (r[i] || '').length), 0);
    return Math.max(h.length, maxRow) + 2;
  });
  console.log('  ' + c.bold + c.white + headers.map((h, i) => h.padEnd(colWidths[i])).join(' ') + c.reset);
  console.log('  ' + c.darkGray + colWidths.map(w => '─'.repeat(w)).join(' ') + c.reset);
  for (const row of rows) {
    console.log('  ' + row.map((cell, i) => (cell || '').padEnd(colWidths[i])).join(' '));
  }
  console.log('');
}

export function skillCard(spec, index) {
  const tags    = (spec.tags    || []).map(t => `${c.darkGray}[${t}]${c.reset}`).join(' ');
  const targets = (spec.targets || []).map(t => `${c.muted}${t}${c.reset}`).join(` ${c.darkGray}·${c.reset} `);
  const prefix  = index !== undefined ? `${c.tealBright}${c.bold}[${index + 1}]${c.reset} ` : '';

  console.log(`  ${prefix}${c.bold}${c.white}${spec.name}${c.reset}  ${c.darkGray}v${spec.version}${c.reset}  ${c.green}✔ 100/100${c.reset}`);
  console.log(`      ${c.gray}${spec.description}${c.reset}`);
  console.log(`      ${tags}`);
  console.log(`      ${c.dim}Targets:${c.reset} ${targets}`);
  console.log('');
}

// ─── Spinner ─────────────────────────────────────────────────────────────────

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

/**
 * Wraps an async task with a live spinner.
 * @template T
 * @param {string} label
 * @param {() => Promise<T>} task
 * @returns {Promise<T>}
 */
export async function withSpinner(label, task) {
  cursor.hide();
  let frame = 0;
  const iv = setInterval(() => {
    cursor.clearLine();
    process.stdout.write(`  ${c.tealBright}${SPINNER_FRAMES[frame % SPINNER_FRAMES.length]}${c.reset}  ${c.dim}${label}${c.reset}`);
    frame++;
  }, 80);

  try {
    const result = await task();
    clearInterval(iv);
    cursor.clearLine();
    process.stdout.write(`  ${c.green}✔${c.reset}  ${label}\n`);
    cursor.show();
    return result;
  } catch (err) {
    clearInterval(iv);
    cursor.clearLine();
    process.stdout.write(`  ${c.red}✖${c.reset}  ${label}\n`);
    cursor.show();
    throw err;
  }
}

// ─── Progress bar ─────────────────────────────────────────────────────────────

/**
 * Renders a single-line progress bar (overwrites current line).
 * @param {number} done
 * @param {number} total
 * @param {string} label
 */
export function progressBar(done, total, label = '') {
  const WIDTH = 28;
  const pct    = total === 0 ? 1 : done / total;
  const filled = Math.round(pct * WIDTH);
  const bar    = c.teal + '█'.repeat(filled) + c.darkGray + '░'.repeat(WIDTH - filled) + c.reset;
  const pctStr = String(Math.round(pct * 100)).padStart(3) + '%';
  cursor.clearLine();
  process.stdout.write(`  ${bar} ${c.bold}${pctStr}${c.reset}  ${c.dim}${label}${c.reset}`);
  if (done >= total) process.stdout.write('\n');
}

// ─── Typewriter ───────────────────────────────────────────────────────────────

/**
 * Prints text character-by-character with optional delay.
 * @param {string} text
 * @param {number} delay ms per character
 */
export async function typewriter(text, delay = 16) {
  for (const ch of text) {
    process.stdout.write(ch);
    await sleep(delay);
  }
}

// ─── Key sequence parser ──────────────────────────────────────────────────────

function parseSequence(seq) {
  const map = {
    '\x1b[A':  'up',
    '\x1b[B':  'down',
    '\x1b[C':  'right',
    '\x1b[D':  'left',
    '\x1b[5~': 'pageup',
    '\x1b[6~': 'pagedown',
    '\r':      'return',
    '\n':      'return',
    ' ':       'space',
    '\x7f':    'backspace',
    '\x1b':    'escape',
    '\x03':    'ctrl-c',
    '\x04':    'ctrl-d',
    '\t':      'tab',
  };

  if (map[seq]) return { name: map[seq], char: null, sequence: seq };
  if (seq.length === 1 && seq >= ' ') return { name: 'char', char: seq, sequence: seq };
  return { name: 'unknown', char: null, sequence: seq };
}

// ─── Arrow-key selector ───────────────────────────────────────────────────────

/**
 * Interactive arrow-key driven menu.
 * Returns selected index or -1 if cancelled.
 *
 * @param {Array<{label: string, description?: string}>} items
 * @param {{ title?: string }} opts
 * @returns {Promise<number>}
 */
export async function selectMenu(items, { title = '' } = {}) {
  if (items.length === 0) return -1;

  // Guard: non-TTY environments (piped stdin) fall back to -1
  if (!process.stdin.isTTY) return -1;

  let selected = 0;
  const ROWS = items.length + (title ? 3 : 1);

  // Print placeholder lines
  process.stdout.write('\n'.repeat(ROWS));

  const render = () => {
    cursor.up(ROWS);
    cursor.clearLine();

    if (title) {
      process.stdout.write(`\n  ${c.bold}${c.white}${title}${c.reset}\n\n`);
    } else {
      process.stdout.write('\n');
    }

    for (let i = 0; i < items.length; i++) {
      cursor.clearLine();
      const item = items[i];
      const active = i === selected;
      const num = i < 9 ? `${c.darkGray}${i + 1}.${c.reset} ` : '   ';

      if (active) {
        process.stdout.write(
          `  ${c.tealBright}❯${c.reset} ${num}${c.bold}${c.white}${item.label}${c.reset}` +
          (item.description ? `  ${c.dim}${item.description}${c.reset}` : '') +
          '\n'
        );
      } else {
        process.stdout.write(
          `  ${c.muted} ${c.reset} ${num}${c.gray}${item.label}${c.reset}` +
          (item.description ? `  ${c.muted}${item.description}${c.reset}` : '') +
          '\n'
        );
      }
    }

    cursor.clearLine();
    process.stdout.write(`  ${c.darkGray}↑ ↓ navigate · enter select · 0/q cancel${c.reset}\n`);
  };

  cursor.hide();
  render();

  return new Promise((resolve) => {
    const { stdin } = process;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    const onKey = (seq) => {
      const key = parseSequence(seq);

      if (key.name === 'ctrl-c' || key.name === 'ctrl-d') {
        cleanup(-1);
        process.exit(0);
      }
      if (key.name === 'escape') { cleanup(-1); return; }
      if (key.name === 'up')     { selected = (selected - 1 + items.length) % items.length; render(); return; }
      if (key.name === 'down')   { selected = (selected + 1) % items.length; render(); return; }

      if (key.name === 'return' || key.name === 'space') { cleanup(selected); return; }

      if (key.name === 'char') {
        if (key.char === '0' || key.char === 'q') { cleanup(-1); return; }
        const n = parseInt(key.char, 10);
        if (!isNaN(n) && n >= 1 && n <= items.length) {
          selected = n - 1;
          render();
          cleanup(selected);
        }
      }
    };

    const cleanup = (result) => {
      stdin.removeListener('data', onKey);
      stdin.setRawMode(false);
      stdin.pause();
      cursor.show();
      process.stdout.write('\n');
      resolve(result);
    };

    stdin.on('data', onKey);
  });
}

// ─── Text input ───────────────────────────────────────────────────────────────

/**
 * Single-line styled text prompt.
 * @param {string} prompt
 * @param {string} [placeholder]
 * @returns {Promise<string>}
 */
export function textInput(prompt, placeholder = '') {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    const display = placeholder
      ? `  ${c.tealBright}❯${c.reset} ${c.bold}${prompt}${c.reset} ${c.muted}(${placeholder})${c.reset}: `
      : `  ${c.tealBright}❯${c.reset} ${c.bold}${prompt}${c.reset}: `;

    rl.question(display, (answer) => {
      rl.close();
      resolve(answer.trim() || placeholder);
    });
  });
}

/**
 * Waits for user to press ENTER.
 * @param {string} [msg]
 */
export function pressEnter(msg = 'Press ENTER to continue') {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(`\n  ${c.darkGray}[ ${msg} ]${c.reset}`, () => { rl.close(); resolve(); });
  });
}
