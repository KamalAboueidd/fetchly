import fs from 'node:fs';
import path from 'node:path';

const apisPath = path.resolve('src/data/fetchly-apis.json');
const outputPath = path.resolve('workers/assistant/catalog.json');

const apis = JSON.parse(fs.readFileSync(apisPath, 'utf8'));

const compact = apis.map(api => ({
  id: api.id,
  name: api.name,
  category: api.category,
  auth: api.auth,
  cors_expected: api.cors_expected,
  collections: api.collections || [],
  docs: api.docs || null,
  free_limit: api.free_limit === 'unverified' ? 'Not reviewed yet' : (api.free_limit || 'Not reviewed yet'),
  note: api.note ? api.note.split('\n')[0].slice(0, 160) : ''
}));

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(compact, null, 2), 'utf8');

const bytes = Buffer.byteLength(JSON.stringify(compact), 'utf8');
console.log(`Generated catalog at ${outputPath}`);
console.log(`Total APIs: ${compact.length}, Size: ${bytes} bytes (${(bytes / 1024).toFixed(2)} KB)`);
