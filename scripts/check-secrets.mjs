import fs from 'node:fs';
import path from 'node:path';

const IGNORED_DIRS = new Set(['node_modules', 'dist', 'dist-ssr', '.git', '.astro']);
const SECRET_REGEXES = [
  { name: 'gsk_', regex: /gsk_[a-zA-Z0-9]{20,}/ },
  { name: 'sk-', regex: /sk-[a-zA-Z0-9]{20,}/ },
  { name: 'AIza', regex: /AIza[0-9A-Za-z\-_]{35}/ },
  { name: 'Bearer token', regex: /Bearer\s+[a-zA-Z0-9\-_]{25,}/ },
];

let violations = [];

function scan(dir) {
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const entry of entries) {
    if (IGNORED_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      scan(fullPath);
    } else if (entry.isFile()) {
      // Don't scan binary files or this check script itself
      if (entry.name === 'check-secrets.mjs') continue;
      const ext = path.extname(entry.name).toLowerCase();
      if (['.png', '.jpg', '.jpeg', '.webp', '.ico', '.svg', '.woff2', '.ttf'].includes(ext)) continue;
      
      try {
        const content = fs.readFileSync(fullPath, 'utf8');
        for (const { name, regex } of SECRET_REGEXES) {
          if (regex.test(content)) {
            violations.push({ file: fullPath, pattern: name });
          }
        }
      } catch (err) {
        // Skip unreadable files
      }
    }
  }
}

scan('.');

if (violations.length > 0) {
  console.error('FAIL: Leaked secret patterns found in repository:');
  for (const v of violations) {
    console.error(` - [${v.pattern}] in ${v.file}`);
  }
  process.exit(1);
} else {
  console.log('PASS: No leaked secret patterns found across repository.');
  process.exit(0);
}

