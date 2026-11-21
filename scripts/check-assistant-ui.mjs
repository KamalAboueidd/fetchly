import fs from 'node:fs';
import path from 'node:path';

const UI_DIR = path.resolve('src/components/assistant');
const WORKER_SRC_DIR = path.resolve('workers/assistant/src');

function getAllFiles(dir, exts = ['.tsx', '.ts', '.jsx', '.js']) {
  const results = [];
  if (!fs.existsSync(dir)) return results;
  const list = fs.readdirSync(dir);
  for (const file of list) {
    const full = path.join(dir, file);
    const stat = fs.statSync(full);
    if (stat.isDirectory()) {
      results.push(...getAllFiles(full, exts));
    } else if (exts.some(ext => file.endsWith(ext))) {
      results.push(full);
    }
  }
  return results;
}

const uiFiles = getAllFiles(UI_DIR);
const workerFiles = getAllFiles(WORKER_SRC_DIR);
const allFiles = [...uiFiles, ...workerFiles];

let errors = [];

// 1. Check UI files for hex, rgb, hsl, tailwind colors, glow, shadow
const HEX_REGEX = /#(?:[0-9a-fA-F]{3,4}){1,2}\b/g;
const RGB_REGEX = /\brgba?\s*\(/gi;
const HSL_REGEX = /\bhsla?\s*\(/gi;
const TAILWIND_COLOR_REGEX = /\b(?:bg|text|border|ring|fill|stroke)-(?:red|blue|green|yellow|purple|indigo|pink|emerald|gray|slate|zinc|neutral|stone|amber|lime|teal|cyan|sky|violet|fuchsia|rose)-\d{2,3}\b/g;
const GLOW_SHADOW_REGEX = /\b(?:glow|drop-shadow|box-shadow|shadow-\[|drop-shadow-\[)\b/gi;

for (const f of uiFiles) {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, idx) => {
    // Skip comments
    if (line.trim().startsWith('//') || line.trim().startsWith('*')) return;

    if (HEX_REGEX.test(line)) {
      errors.push(`${f}:${idx + 1} Hex color found: ${line.trim()}`);
    }
    if (RGB_REGEX.test(line)) {
      errors.push(`${f}:${idx + 1} rgb/rgba color found: ${line.trim()}`);
    }
    if (HSL_REGEX.test(line)) {
      errors.push(`${f}:${idx + 1} hsl/hsla color found: ${line.trim()}`);
    }
    if (TAILWIND_COLOR_REGEX.test(line)) {
      errors.push(`${f}:${idx + 1} Tailwind palette color found: ${line.trim()}`);
    }
    if (GLOW_SHADOW_REGEX.test(line)) {
      errors.push(`${f}:${idx + 1} Glow or drop-shadow found: ${line.trim()}`);
    }
  });
}

// 2. Check all files for emoji characters
const EMOJI_REGEX = /[\p{Extended_Pictographic}\uFE0E\uFE0F\u200D]/gu;

for (const f of allFiles) {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');
  lines.forEach((line, idx) => {
    // Ignore regex definitions or emoji removal routines
    if (line.includes('Extended_Pictographic') || line.includes('stripEmoji') || line.includes('EMOJI_REGEX')) return;
    if (EMOJI_REGEX.test(line)) {
      errors.push(`${f}:${idx + 1} Emoji character found: ${line.trim()}`);
    }
  });
}

// 3. Check for forbidden words: verified, vetted, scanning, uptime (outside a forbidding instruction)
const FORBIDDEN_WORDS = ['verified', 'vetted', 'scanning', 'uptime'];

for (const f of allFiles) {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, idx) => {
    // Allow lines that forbid them
    if (line.includes('never write') || line.includes('forbids them') || line.includes('FORBIDDEN_WORDS') || line.includes('Do NOT use the words')) {
      return;
    }
    for (const word of FORBIDDEN_WORDS) {
      const reg = new RegExp(`\\b${word}\\b`, 'i');
      if (reg.test(line)) {
        errors.push(`${f}:${idx + 1} Forbidden word "${word}" found: ${line.trim()}`);
      }
    }
  });
}

// 4. Check for hard-coded number followed by "+ APIs" or "APIs"
const HARDCODED_COUNT_REGEX = /\b\d+\s*\+?\s*APIs\b/i;

for (const f of allFiles) {
  const content = fs.readFileSync(f, 'utf8');
  const lines = content.split('\n');

  lines.forEach((line, idx) => {
    if (line.includes('HARDCODED_COUNT_REGEX') || line.includes('rule forbids') || line.includes('No hard-coded counts')) {
      return;
    }
    if (HARDCODED_COUNT_REGEX.test(line)) {
      errors.push(`${f}:${idx + 1} Hard-coded count followed by APIs found: ${line.trim()}`);
    }
  });
}

console.log('--- Checking Assistant UI & Worker Compliance ---');
if (errors.length > 0) {
  console.error(`Found ${errors.length} compliance violation(s):`);
  errors.forEach(e => console.error(`  - ${e}`));
  process.exit(1);
} else {
  console.log('✓ All compliance checks PASSED. Zero off-token colors, zero emoji, zero forbidden words, zero hard-coded API counts.');
}
