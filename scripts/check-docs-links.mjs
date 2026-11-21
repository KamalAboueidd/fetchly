import fs from 'node:fs';
import path from 'node:path';

const catalogPath = path.resolve(process.cwd(), 'src/data/fetchly-apis.json');
const raw = fs.readFileSync(catalogPath, 'utf8');
const apis = JSON.parse(raw);

const tasks = [];

for (const api of apis) {
  if (api.docs) {
    tasks.push({ id: api.id, field: 'docs', url: api.docs });
  }
  if (api.key_signup_url) {
    tasks.push({ id: api.id, field: 'key_signup_url', url: api.key_signup_url });
  }
}

console.log(`Starting check of ${tasks.length} URLs (concurrency: 3, timeout: 15s)...`);
console.log('id | field | URL | final status | final URL | class');
console.log('---|---|---|---|---|---');

const USER_AGENT = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 FetchlyDocsBot/1.0';

async function checkUrlWithRedirects(initialUrl, maxRedirects = 5) {
  let currentUrl = initialUrl;
  let redirectsCount = 0;

  for (let i = 0; i <= maxRedirects; i++) {
    try {
      const response = await fetch(currentUrl, {
        method: 'GET',
        headers: {
          'User-Agent': USER_AGENT,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        },
        redirect: 'manual',
        signal: AbortSignal.timeout(15000),
      });

      const status = response.status;
      if (status >= 300 && status < 400) {
        const location = response.headers.get('location');
        if (!location) {
          return { status, finalUrl: currentUrl, redirectsCount };
        }
        currentUrl = new URL(location, currentUrl).href;
        redirectsCount++;
        continue;
      }

      return { status, finalUrl: currentUrl, redirectsCount };
    } catch (err) {
      return { status: null, finalUrl: currentUrl, error: err.name || err.message, redirectsCount };
    }
  }

  return { status: 310, finalUrl: currentUrl, error: 'Too many redirects', redirectsCount };
}

function classifyResult(status, error, redirectsCount) {
  if (error || status === null) {
    return 'NETWORK';
  }
  if (status === 403 || status === 429) {
    return 'BLOCKED?';
  }
  if (status >= 200 && status < 300) {
    return redirectsCount > 0 ? 'REDIRECT-OK' : 'OK';
  }
  if (status >= 400 && status < 500) {
    return 'CLIENT-ERROR';
  }
  if (status >= 500 && status < 600) {
    return 'SERVER-ERROR';
  }
  return 'UNKNOWN';
}

const CONCURRENCY = 3;
let index = 0;

async function worker() {
  while (index < tasks.length) {
    const item = tasks[index++];
    const res = await checkUrlWithRedirects(item.url, 5);
    const classification = classifyResult(res.status, res.error, res.redirectsCount);
    const statusDisplay = res.status !== null ? String(res.status) : (res.error || 'ERR');
    console.log(`${item.id} | ${item.field} | ${item.url} | ${statusDisplay} | ${res.finalUrl} | ${classification}`);
  }
}

const workers = Array.from({ length: CONCURRENCY }, () => worker());
await Promise.all(workers);
console.log(`\nFinished checking ${tasks.length} URLs.`);

