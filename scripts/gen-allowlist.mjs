import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');

const apisPath = path.join(rootDir, 'src', 'data', 'fetchly-apis.json');
const outputPath = path.join(rootDir, 'workers', 'proxy', 'allowlist.json');

const apis = JSON.parse(fs.readFileSync(apisPath, 'utf8'));

const hosts = new Set();
for (const entry of apis) {
  const authNone = typeof entry.auth === 'string' && entry.auth.trim().toLowerCase() === 'none';
  const testableNotFalse = entry.testable !== false;
  const hasTestUrl = typeof entry.test_url === 'string' && entry.test_url.trim().length > 0;

  if (authNone && testableNotFalse && hasTestUrl) {
    try {
      const u = new URL(entry.test_url);
      if (u.hostname) {
        hosts.add(u.hostname);
      }
    } catch {
      // ignore invalid URL
    }
  }
}

const sortedHosts = Array.from(hosts).sort();

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(sortedHosts, null, 2) + '\n', 'utf8');

console.log(`Allowlist count: ${sortedHosts.length}`);
console.log(JSON.stringify(sortedHosts, null, 2));

