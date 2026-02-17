#!/usr/bin/env node

const { execSync } = require('child_process');
const { readFileSync } = require('fs');
const { join } = require('path');

const POLL_MS = 1000;
const SHORTCUTS_PATH = join(__dirname, 'shortcuts.json');

// ANSI helpers
const RESET = '\x1b[0m';
const BOLD = '\x1b[1m';
const DIM = '\x1b[2m';
const CYAN = '\x1b[36m';
const YELLOW = '\x1b[33m';
const GREEN = '\x1b[32m';
const WHITE = '\x1b[37m';

function loadShortcuts() {
  return JSON.parse(readFileSync(SHORTCUTS_PATH, 'utf8'));
}

function getFrontmostApp() {
  try {
    return execSync(
      `osascript -e 'tell application "System Events" to get name of first application process whose frontmost is true'`,
      { encoding: 'utf8', timeout: 3000 }
    ).trim();
  } catch {
    return null;
  }
}

function render(appName, shortcuts) {
  const lines = [];

  if (!shortcuts[appName]) {
    lines.push(`${BOLD}${YELLOW}  No shortcuts for: ${WHITE}${appName}${RESET}`);
    lines.push('');
    lines.push(`${DIM}  Add an entry to shortcuts.json to see shortcuts here.${RESET}`);
    return lines.join('\n');
  }

  const categories = shortcuts[appName];
  lines.push(`${BOLD}${GREEN}  ${appName}${RESET}`);
  lines.push(`${DIM}  ${'─'.repeat(50)}${RESET}`);

  for (const [category, entries] of Object.entries(categories)) {
    lines.push('');
    lines.push(`  ${BOLD}${CYAN}${category}${RESET}`);

    // Find max key width for alignment
    const maxKey = Math.max(...entries.map(([k]) => k.length));
    const padded = Math.min(maxKey + 2, 30);

    for (const [key, action] of entries) {
      lines.push(`  ${YELLOW}${key.padEnd(padded)}${RESET}${WHITE}${action}${RESET}`);
    }
  }

  return lines.join('\n');
}

function main() {
  let lastApp = null;
  let shortcuts = loadShortcuts();

  // Reload shortcuts.json on each app change (so edits are picked up)
  function poll() {
    const app = getFrontmostApp();
    if (app && app !== lastApp) {
      try { shortcuts = loadShortcuts(); } catch {}
      lastApp = app;
      process.stdout.write('\x1b[2J\x1b[H'); // clear screen
      console.log(render(app, shortcuts));
    }
  }

  poll();
  setInterval(poll, POLL_MS);
}

main();
