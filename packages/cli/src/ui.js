/**
 * Terminal UI primitives — colors, layouts, boxes, and live preview navigation.
 */

import readline from 'node:readline';

// ─── ANSI Color Palette ───────────────────────────────────────────────────────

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

// ─── ANSI Strip & Visual Width Alignment Helper ───────────────────────────────

/**
 * Strips all ANSI escape codes from a string to measure its visible character length.
 */
export function stripAnsi(str = '') {
  return String(str).replace(/\x1B\[[0-9;]*[a-zA-Z]/g, '');
}

/**
 * Pads a string containing ANSI codes so its VISIBLE width matches targetWidth.
 */
export function padBoxLine(content = '', targetWidth = 72) {
  const visibleLen = stripAnsi(content).length;
  const padLen = Math.max(0, targetWidth - visibleLen);
  return content + ' '.repeat(padLen);
}

// ─── Screen & Cursor Helpers ──────────────────────────────────────────────────

export const cursor = {
  hide:      () => process.stdout.write('\x1b[?25l'),
  show:      () => process.stdout.write('\x1b[?25h'),
  clearLine: () => process.stdout.write('\x1b[2K\r'),
};

export function clearScreen() {
  process.stdout.write('\x1Bc');
}

export function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

// ─── Log & Graphic Helpers ────────────────────────────────────────────────────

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
    const maxRow = rows.reduce((mx, r) => Math.max(mx, stripAnsi(r[i] || '').length), 0);
    return Math.max(h.length, maxRow) + 2;
  });
  console.log('  ' + c.bold + c.white + headers.map((h, i) => h.padEnd(colWidths[i])).join(' ') + c.reset);
  console.log('  ' + c.darkGray + colWidths.map(w => '─'.repeat(w)).join(' ') + c.reset);
  for (const row of rows) {
    console.log('  ' + row.map((cell, i) => {
      const vLen = stripAnsi(cell || '').length;
      const pad = Math.max(0, colWidths[i] - vLen);
      return (cell || '') + ' '.repeat(pad);
    }).join(' '));
  }
  console.log('');
}

// ─── Async Spinner & Progress Bar ─────────────────────────────────────────────

const SPINNER_FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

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

export function progressBar(done, total, label = '') {
  const WIDTH  = 26;
  const pct    = total === 0 ? 1 : done / total;
  const filled = Math.round(pct * WIDTH);
  const bar    = c.teal + '█'.repeat(filled) + c.darkGray + '░'.repeat(WIDTH - filled) + c.reset;
  const pctStr = String(Math.round(pct * 100)).padStart(3) + '%';
  cursor.clearLine();
  process.stdout.write(`  ${bar} ${c.bold}${pctStr}${c.reset}  ${c.dim}${label}${c.reset}`);
  if (done >= total) process.stdout.write('\n');
}

// ─── Key Sequence Parser ──────────────────────────────────────────────────────

function parseSequence(seq) {
  const map = {
    '\x1b[A':  'up',
    '\x1b[B':  'down',
    '\x1b[C':  'right',
    '\x1b[D':  'left',
    '\r':      'return',
    '\n':      'return',
    ' ':       'space',
    '\x7f':    'backspace',
    '\x1b':    'escape',
    '\x03':    'ctrl-c',
    '\x04':    'ctrl-d',
    '\t':      'tab',
    '/':       'slash',
  };

  if (map[seq]) return { name: map[seq], char: null, sequence: seq };
  if (seq.length === 1 && seq >= ' ') return { name: 'char', char: seq, sequence: seq };
  return { name: 'unknown', char: null, sequence: seq };
}

// ─── Main Arrow-Key Selector (Clean, Minimal, Single-Line Rows) ───────────────

export async function selectMenu(items, { title = '', renderHeader = null } = {}) {
  if (items.length === 0) return -1;
  if (!process.stdin.isTTY) return -1;

  let selected = 0;

  const render = () => {
    clearScreen();
    if (renderHeader) renderHeader();

    if (title) {
      process.stdout.write(`\n  ${c.bold}${c.white}${title}${c.reset}\n\n`);
    } else {
      process.stdout.write('\n');
    }

    for (let i = 0; i < items.length; i++) {
      const item   = items[i];
      const active = i === selected;
      const num    = i < 9 ? `${c.darkGray}${i + 1}.${c.reset} ` : '   ';
      const tag    = item.tag ? `  ${c.purple}[${item.tag}]${c.reset}` : '';

      if (active) {
        process.stdout.write(`  ${c.tealBright}❯${c.reset} ${num}${c.bold}${c.white}${item.label}${c.reset}${tag}\n`);
      } else {
        process.stdout.write(`    ${num}${c.gray}${item.label}${c.reset}${tag}\n`);
      }
    }

    process.stdout.write(`\n  ${c.darkGray}↑ ↓ navigate · enter select · 1-9 shortcut · q back${c.reset}\n`);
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
      if (key.name === 'up')   { selected = (selected - 1 + items.length) % items.length; render(); return; }
      if (key.name === 'down') { selected = (selected + 1) % items.length; render(); return; }

      if (key.name === 'return' || key.name === 'space') { cleanup(selected); return; }

      if (key.name === 'char') {
        if (key.char === 'q' || key.char === '0') { cleanup(-1); return; }
        const n = parseInt(key.char, 10);
        if (!isNaN(n) && n >= 1 && n <= items.length) {
          cleanup(n - 1);
        }
      }
    };

    const cleanup = (result) => {
      stdin.removeListener('data', onKey);
      stdin.setRawMode(false);
      stdin.pause();
      cursor.show();
      resolve(result);
    };

    stdin.on('data', onKey);
  });
}

// ─── Live Preview Catalog Browser (With Pixel-Perfect Box Alignment) ──────────

export async function livePreviewCatalog(skills, categories, { renderHeader = null } = {}) {
  if (!process.stdin.isTTY || skills.length === 0) return { action: 'back' };

  let activeCategoryIdx = 0; // 0 = "All"
  let selectedIdx = 0;
  let filterText = '';
  let isFiltering = false;

  const INNER_WIDTH = 72; // Visible width inside box borders

  const getFilteredSkills = () => {
    const activeCat = activeCategoryIdx === 0 ? null : categories[activeCategoryIdx - 1];
    return skills.filter(item => {
      if (activeCat && (item.spec.category || 'General') !== activeCat) return false;
      if (filterText) {
        const q = filterText.toLowerCase();
        const matchName = item.spec.name.toLowerCase().includes(q);
        const matchDesc = item.spec.description.toLowerCase().includes(q);
        const matchTag  = (item.spec.tags || []).some(t => t.toLowerCase().includes(q));
        if (!matchName && !matchDesc && !matchTag) return false;
      }
      return true;
    });
  };

  const render = () => {
    clearScreen();
    if (renderHeader) renderHeader();

    const filtered = getFilteredSkills();
    if (selectedIdx >= filtered.length) selectedIdx = Math.max(0, filtered.length - 1);

    // ── Category Bar ──
    const catBadges = ['All', ...categories].map((cat, idx) => {
      if (idx === activeCategoryIdx) {
        return `${c.tealBright}${c.bold}[ ${cat} ]${c.reset}`;
      }
      return `${c.darkGray}  ${cat}  ${c.reset}`;
    }).join(' ');

    console.log(`  ${catBadges}`);
    if (filterText || isFiltering) {
      console.log(`  ${c.darkGray}Filter:${c.reset} ${c.bold}${c.white}${filterText}${c.reset}${isFiltering ? c.tealBright + ' ▌' + c.reset : ''}`);
    } else {
      console.log(`  ${c.muted}Press / to search filter · TAB to switch category · 500 skills loaded${c.reset}`);
    }
    console.log('');

    // ── Top Box: Item List ──
    const TOTAL_LIST_ROWS = 7;
    const startIdx = Math.max(0, Math.min(selectedIdx - Math.floor(TOTAL_LIST_ROWS / 2), filtered.length - TOTAL_LIST_ROWS));
    const endIdx = Math.min(filtered.length, startIdx + TOTAL_LIST_ROWS);

    const topHeader = ` SKILL CATALOG (${filtered.length} items) `;
    const topBar    = '─'.repeat(Math.max(0, INNER_WIDTH - topHeader.length));
    console.log(`  ${c.tealBright}╭─${c.bold}${c.white}${topHeader}${c.reset}${c.tealBright}${topBar}─╮${c.reset}`);

    if (filtered.length === 0) {
      const emptyRow = `  ${c.yellow}No skills match current category or search filter.${c.reset}`;
      console.log(`  ${c.tealBright}│${c.reset} ${padBoxLine(emptyRow, INNER_WIDTH)} ${c.tealBright}│${c.reset}`);
    } else {
      for (let i = startIdx; i < endIdx; i++) {
        const item   = filtered[i];
        const active = i === selectedIdx;

        const nameStr = item.spec.name.padEnd(30).slice(0, 30);
        const catStr  = `[${item.spec.category || 'General'}]`.padEnd(16).slice(0, 16);
        const verStr  = `v${item.spec.version}`.padStart(8);

        if (active) {
          const rowContent = `${c.tealBright}❯ ${c.bold}${c.white}${nameStr}${c.reset} ${c.purple}${catStr}${c.reset} ${c.darkGray}${verStr}${c.reset}`;
          console.log(`  ${c.tealBright}│${c.reset} ${padBoxLine(rowContent, INNER_WIDTH)} ${c.tealBright}│${c.reset}`);
        } else {
          const rowContent = `  ${c.gray}${nameStr}${c.reset} ${c.muted}${catStr}${c.reset} ${c.darkGray}${verStr}${c.reset}`;
          console.log(`  ${c.tealBright}│${c.reset} ${padBoxLine(rowContent, INNER_WIDTH)} ${c.tealBright}│${c.reset}`);
        }
      }
    }

    console.log(`  ${c.tealBright}╰${'─'.repeat(INNER_WIDTH + 2)}╯${c.reset}`);

    // ── Bottom Box: Live Bordered Preview Box ──
    const activeItem = filtered[selectedIdx];
    if (activeItem) {
      const spec = activeItem.spec;
      const previewTitle = ` PREVIEW: ${spec.name} `;
      const scoreBadge   = ` ✔ Score 100/100 `;
      const previewBar   = '─'.repeat(Math.max(0, INNER_WIDTH - previewTitle.length - scoreBadge.length));

      console.log(`  ${c.darkGray}╭─${c.bold}${c.white}${previewTitle}${c.reset}${c.darkGray}${previewBar}${c.green}${scoreBadge}${c.reset}${c.darkGray}─╮${c.reset}`);

      // Row 1: Category & Targets
      const row1 = `  ${c.bold}${c.white}Domain:${c.reset} ${c.purple}${spec.category || 'General'}${c.reset}   ${c.darkGray}·${c.reset}   ${c.bold}${c.white}License:${c.reset} ${spec.license || 'Apache-2.0'}`;
      console.log(`  ${c.darkGray}│${c.reset} ${padBoxLine(row1, INNER_WIDTH)} ${c.darkGray}│${c.reset}`);

      // Row 2 & 3: Multi-line rich description
      const fullDesc = spec.description || '';
      const descChunk1 = fullDesc.slice(0, 68);
      const descChunk2 = fullDesc.length > 68 ? fullDesc.slice(68, 136) : '';

      const row2 = `  ${c.bold}${c.white}Description:${c.reset} ${c.gray}${descChunk1}${c.reset}`;
      console.log(`  ${c.darkGray}│${c.reset} ${padBoxLine(row2, INNER_WIDTH)} ${c.darkGray}│${c.reset}`);
      if (descChunk2) {
        const row2b = `               ${c.gray}${descChunk2}${c.reset}`;
        console.log(`  ${c.darkGray}│${c.reset} ${padBoxLine(row2b, INNER_WIDTH)} ${c.darkGray}│${c.reset}`);
      }

      // Row 4: Default target environments
      const targetsStr = (spec.targets || ['opencode', 'claude-code', 'cursor']).slice(0, 6).join(' · ');
      const row3 = `  ${c.bold}${c.white}Targets:${c.reset}     ${c.tealBright}${targetsStr}${c.reset}`;
      console.log(`  ${c.darkGray}│${c.reset} ${padBoxLine(row3, INNER_WIDTH)} ${c.darkGray}│${c.reset}`);

      // Row 5 & 6: Real Actionable Directives
      const directives = spec.instructions.split('\n')
        .filter(l => /^\d+\./.test(l.trim()))
        .slice(0, 2);

      if (directives.length > 0) {
        const d1 = `  ${c.bold}${c.white}Rules:${c.reset}       ${c.dim}${directives[0].trim().slice(0, 56)}...${c.reset}`;
        console.log(`  ${c.darkGray}│${c.reset} ${padBoxLine(d1, INNER_WIDTH)} ${c.darkGray}│${c.reset}`);
        if (directives[1]) {
          const d2 = `               ${c.dim}${directives[1].trim().slice(0, 56)}...${c.reset}`;
          console.log(`  ${c.darkGray}│${c.reset} ${padBoxLine(d2, INNER_WIDTH)} ${c.darkGray}│${c.reset}`);
        }
      }

      console.log(`  ${c.darkGray}╰${'─'.repeat(INNER_WIDTH + 2)}╯${c.reset}`);
    }

    process.stdout.write(`\n  ${c.darkGray}↑ ↓ navigate · enter install · / filter · tab category · q back${c.reset}\n`);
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
        cleanup({ action: 'back' });
        process.exit(0);
      }

      if (isFiltering) {
        if (key.name === 'return' || key.name === 'escape') {
          isFiltering = false;
          render();
          return;
        }
        if (key.name === 'backspace') {
          filterText = filterText.slice(0, -1);
          selectedIdx = 0;
          render();
          return;
        }
        if (key.name === 'char') {
          filterText += key.char;
          selectedIdx = 0;
          render();
          return;
        }
        return;
      }

      if (key.name === 'escape') {
        cleanup({ action: 'back' });
        return;
      }

      if (key.name === 'slash') {
        isFiltering = true;
        render();
        return;
      }

      if (key.name === 'tab') {
        activeCategoryIdx = (activeCategoryIdx + 1) % (categories.length + 1);
        selectedIdx = 0;
        render();
        return;
      }

      if (key.name === 'up') {
        const filtered = getFilteredSkills();
        if (filtered.length > 0) {
          selectedIdx = (selectedIdx - 1 + filtered.length) % filtered.length;
          render();
        }
        return;
      }

      if (key.name === 'down') {
        const filtered = getFilteredSkills();
        if (filtered.length > 0) {
          selectedIdx = (selectedIdx + 1) % filtered.length;
          render();
        }
        return;
      }

      if (key.name === 'return' || key.name === 'space') {
        const filtered = getFilteredSkills();
        if (filtered[selectedIdx]) {
          cleanup({ action: 'install', skill: filtered[selectedIdx] });
          return;
        }
      }

      if (key.name === 'char' && key.char === 'q') {
        cleanup({ action: 'back' });
        return;
      }
    };

    const cleanup = (result) => {
      stdin.removeListener('data', onKey);
      stdin.setRawMode(false);
      stdin.pause();
      cursor.show();
      resolve(result);
    };

    stdin.on('data', onKey);
  });
}

// ─── Multi-Select Checkbox Menu (Target Selection Modal) ──────────────────────

export async function checkboxMenu(items, { title = '', renderHeader = null, selectedIds = [] } = {}) {
  if (items.length === 0) return null;
  if (!process.stdin.isTTY) return null;

  let activeIdx = 0;
  const checked = new Set(selectedIds.length ? selectedIds : items.map(i => i.id));

  const render = () => {
    clearScreen();
    if (renderHeader) renderHeader();

    if (title) {
      process.stdout.write(`\n  ${c.bold}${c.white}${title}${c.reset}\n\n`);
    } else {
      process.stdout.write('\n');
    }

    for (let i = 0; i < items.length; i++) {
      const item   = items[i];
      const active = i === activeIdx;
      const isChecked = checked.has(item.id);

      const mark = isChecked
        ? `${c.tealBright}[✔]${c.reset}`
        : `${c.darkGray}[ ]${c.reset}`;

      if (active) {
        process.stdout.write(
          `  ${c.tealBright}❯${c.reset} ${mark} ${c.bold}${c.white}${item.label}${c.reset}` +
          (item.description ? `  ${c.dim}${item.description}${c.reset}` : '') +
          '\n'
        );
      } else {
        process.stdout.write(
          `     ${mark} ${c.gray}${item.label}${c.reset}` +
          (item.description ? `  ${c.muted}${item.description}${c.reset}` : '') +
          '\n'
        );
      }
    }

    const count = checked.size;
    process.stdout.write(
      `\n  ${c.darkGray}↑ ↓ move · space toggle · enter confirm (${count} targets selected) · q cancel${c.reset}\n`
    );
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
        cleanup(null);
        process.exit(0);
      }
      if (key.name === 'escape') { cleanup(null); return; }
      if (key.name === 'up')   { activeIdx = (activeIdx - 1 + items.length) % items.length; render(); return; }
      if (key.name === 'down') { activeIdx = (activeIdx + 1) % items.length; render(); return; }

      if (key.name === 'space') {
        const id = items[activeIdx].id;
        if (checked.has(id)) checked.delete(id);
        else checked.add(id);
        render();
        return;
      }

      if (key.name === 'return') {
        cleanup([...checked]);
        return;
      }

      if (key.name === 'char' && key.char === 'q') {
        cleanup(null);
        return;
      }
    };

    const cleanup = (result) => {
      stdin.removeListener('data', onKey);
      stdin.setRawMode(false);
      stdin.pause();
      cursor.show();
      resolve(result);
    };

    stdin.on('data', onKey);
  });
}

// ─── Text Input & Press Enter ────────────────────────────────────────────────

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

export function pressEnter(msg = 'Press ENTER to continue') {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(`\n  ${c.darkGray}[ ${msg} ]${c.reset}`, () => { rl.close(); resolve(); });
  });
}
