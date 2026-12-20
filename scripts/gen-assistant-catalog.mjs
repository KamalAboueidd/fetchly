import fs from 'node:fs';
import path from 'node:path';

const apisPath = path.resolve('src/data/fetchly-apis.json');
const outputPath = path.resolve('workers/assistant/catalog.json');

const apis = JSON.parse(fs.readFileSync(apisPath, 'utf8'));

const NOT_PUBLISHED = 'Not published by provider';

const compact = apis.map(api => {
  const rateLimit =
    api.rateLimitRequests > 0 && api.rateLimitWindow
      ? `${api.rateLimitRequests.toLocaleString('en-US')} req / ${api.rateLimitWindow}`
      : (api.free_limit || NOT_PUBLISHED);
  const quotaParts = [];
  if (api.dailyQuota > 0) quotaParts.push(`${api.dailyQuota.toLocaleString('en-US')}/day`);
  if (api.monthlyQuota > 0) quotaParts.push(`${api.monthlyQuota.toLocaleString('en-US')}/mo`);
  const cache =
    api.cacheTtlSeconds > 0
      ? `${api.cacheTtlSeconds}s${api.cacheExpiry ? ` — ${api.cacheExpiry}` : ''}`
      : (api.cacheExpiry || NOT_PUBLISHED);

  return {
    id: api.id,
    name: api.name,
    category: api.category,
    auth: api.auth,
    cors_expected: api.cors_expected,
    collections: api.collections || [],
    docs: api.docs || null,
    free_limit: rateLimit,
    rateLimitRequests: api.rateLimitRequests ?? null,
    rateLimitWindow: api.rateLimitWindow ?? null,
    dailyQuota: api.dailyQuota ?? null,
    monthlyQuota: api.monthlyQuota ?? null,
    quota: quotaParts.length > 0 ? quotaParts.join(' · ') : NOT_PUBLISHED,
    quotaResetWindow: api.quotaResetWindow || NOT_PUBLISHED,
    rateLimitScope: api.rateLimitScope || NOT_PUBLISHED,
    cacheExpiry: cache,
    rateLimitSourceUrl: api.rateLimitSourceUrl ?? null,
    lastVerifiedAt: api.lastVerifiedAt ?? null,
    rateLimitNote: api.rateLimitNote ?? null,
    note: api.note ? api.note.split('\n')[0].slice(0, 160) : ''
  };
});

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(compact, null, 2), 'utf8');

const bytes = Buffer.byteLength(JSON.stringify(compact), 'utf8');
console.log(`Generated catalog at ${outputPath}`);
console.log(`Total APIs: ${compact.length}, Size: ${bytes} bytes (${(bytes / 1024).toFixed(2)} KB)`);
