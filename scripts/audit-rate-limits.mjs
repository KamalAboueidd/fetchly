import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve('src/data/fetchly-apis.json');
const apis = JSON.parse(fs.readFileSync(file, 'utf8'));
const today = '2026-12-20';

const VAGUE = [
  /^public\s+free\s+tier$/i,
  /^free\s+public\s+(tier|access)$/i,
  /^generous(\s+(limits?|rate\s+limits?|developer\s+tier|cdn\s+cache))?$/i,
  /^free$/i,
  /^free\s+(tier|testing|trial|plan)$/i,
  /^free\s+trial\s*\/\s*dev\s+keys$/i,
  /^unverified$/i,
  /^unknown$/i,
  /^not\s+reviewed(\s+yet)?$/i,
  /^static\s+cdn\s+cache$/i,
  /^unlimited$/i,
  /^unlimited\s+public\s+models$/i,
  /^free\s+tier\s*\(key\s*['"]?\w+['"]?\)$/i,
];

const VERIFIED = {
  'open-meteo': {
    rateLimitRequests: 600,
    rateLimitWindow: 'minute',
    dailyQuota: 10000,
    monthlyQuota: 300000,
    quotaResetWindow: 'Rolling 1-minute (600), 1-hour (5,000), daily (10,000), and monthly (300,000) windows',
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-IP (non-commercial free tier)',
    rateLimitSourceUrl: 'https://open-meteo.com/en/terms',
    lastVerifiedAt: today,
    rateLimitNote: 'Large multi-variable or >2-week queries can count fractionally as multiple calls. Provider recommends ~1h (3600s) client caching.',
    free_limit: '600 req/min · 5,000/hr · 10,000/day · 300,000/mo',
  },
  'github-rest': {
    rateLimitRequests: 60,
    rateLimitWindow: 'hour',
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: '1-hour window (see x-ratelimit-reset UTC epoch header)',
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-IP (unauthenticated)',
    rateLimitSourceUrl: 'https://docs.github.com/en/rest/using-the-rest-api/rate-limits-for-the-rest-api',
    lastVerifiedAt: today,
    rateLimitNote: 'Authenticated requests with a token allow 5,000 req/hr per account.',
    free_limit: '60 req/hr (unauthenticated)',
  },
  'coingecko': {
    rateLimitRequests: 100,
    rateLimitWindow: 'minute',
    dailyQuota: null,
    monthlyQuota: 10000,
    quotaResetWindow: 'Rolling 1-minute rate window; monthly credit quota resets each billing cycle',
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-key (free Demo plan)',
    rateLimitSourceUrl: 'https://docs.coingecko.com/docs/common-errors-rate-limit',
    lastVerifiedAt: today,
    rateLimitNote: 'Free Demo API key required (x_cg_demo_api_key). 4xx/5xx responses also count toward RPM.',
    free_limit: '100 req/min · 10,000/mo (Demo plan)',
  },
  'weatherapi': {
    rateLimitRequests: 10,
    rateLimitWindow: 'second',
    dailyQuota: null,
    monthlyQuota: 100000,
    quotaResetWindow: 'Per-second throttle (Retry-After header); monthly quota resets each billing month',
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-account (shared across keys)',
    rateLimitSourceUrl: 'https://www.weatherapi.com/pricing.aspx',
    lastVerifiedAt: today,
    rateLimitNote: 'Free tier includes 3-day forecasts and 1-day history; HTTP 429 does not consume monthly quota.',
    free_limit: '10 req/s · 100,000/mo',
  },
  'nasa-apod': {
    rateLimitRequests: 30,
    rateLimitWindow: 'hour',
    dailyQuota: 50,
    monthlyQuota: null,
    quotaResetWindow: 'Rolling hourly and daily windows (X-RateLimit-Remaining header)',
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-IP (DEMO_KEY)',
    rateLimitSourceUrl: 'https://api.nasa.gov/',
    lastVerifiedAt: today,
    rateLimitNote: 'DEMO_KEY is capped at 30/hr and 50/day. Registering a free personal key raises the limit to 1,000 req/hr.',
    free_limit: '30 req/hr · 50/day (DEMO_KEY)',
  },
  'tvmaze': {
    rateLimitRequests: 20,
    rateLimitWindow: '10 seconds',
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: 'Rolling 10-second window (HTTP 429 when exceeded)',
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-IP',
    rateLimitSourceUrl: 'https://www.tvmaze.com/api',
    lastVerifiedAt: today,
    rateLimitNote: 'No API key required; rate limit enforced per originating IP.',
    free_limit: '20 req / 10 seconds',
  },
  'pokeapi': {
    rateLimitRequests: null,
    rateLimitWindow: null,
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: null,
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'fair use (static REST host)',
    rateLimitSourceUrl: 'https://pokeapi.co/docs/v2',
    lastVerifiedAt: today,
    rateLimitNote: 'Hard rate limit removed for REST v2; fair-use rule requires local caching. GraphQL beta is capped at 100 req/hr per IP.',
    free_limit: null,
  },
  'binance-market-data': {
    rateLimitRequests: 6000,
    rateLimitWindow: 'minute (request weight)',
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: '1-minute window (X-MBX-USED-WEIGHT-1M header; HTTP 418 IP ban on repeat 429s)',
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-IP (weight-based)',
    rateLimitSourceUrl: 'https://developers.binance.com/docs/binance-spot-api-docs/rest-api/limits',
    lastVerifiedAt: today,
    rateLimitNote: 'Endpoints carry different weights (check /api/v3/exchangeInfo). Repeat violations escalate bans from 2m to 3d.',
    free_limit: '6,000 weight/min',
  },
  'bitfinex-ticker': {
    rateLimitRequests: 90,
    rateLimitWindow: 'minute',
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: '1-minute window (60s IP block if exceeded)',
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-IP / per-endpoint',
    rateLimitSourceUrl: 'https://docs.bitfinex.com/docs/requirements-and-limitations',
    lastVerifiedAt: today,
    rateLimitNote: 'Endpoint-specific limits range from 10 to 90 req/min (some stats endpoints are 15 req/min).',
    free_limit: '10–90 req/min (endpoint-dependent)',
  },
  'dummyjson': {
    rateLimitRequests: null,
    rateLimitWindow: null,
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: null,
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'per-IP (infrastructure best-effort)',
    rateLimitSourceUrl: 'https://dummyjson.com/docs',
    lastVerifiedAt: today,
    rateLimitNote: 'No hard request cap published; free mock API for prototyping and testing.',
    free_limit: null,
  },
  'frankfurter': {
    rateLimitRequests: null,
    rateLimitWindow: null,
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: null,
    cacheTtlSeconds: null,
    cacheExpiry: 'Rates update once per business day (~16:00 CET for ECB); permanent local storage allowed',
    rateLimitScope: 'per-IP (abuse protection)',
    rateLimitSourceUrl: 'https://frankfurter.dev/',
    lastVerifiedAt: today,
    rateLimitNote: 'No hard daily/monthly quota published; MIT-licensed for self-hosting.',
    free_limit: null,
  },
  'themealdb': {
    rateLimitRequests: null,
    rateLimitWindow: null,
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: null,
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'public test key ("1")',
    rateLimitSourceUrl: 'https://www.themealdb.com/api.php',
    lastVerifiedAt: today,
    rateLimitNote: 'No numeric request limit published on free test key "1"; commercial app store publishing requires supporter tier.',
    free_limit: null,
  },
  'thecocktaildb': {
    rateLimitRequests: null,
    rateLimitWindow: null,
    dailyQuota: null,
    monthlyQuota: null,
    quotaResetWindow: null,
    cacheTtlSeconds: null,
    cacheExpiry: null,
    rateLimitScope: 'public test key ("1")',
    rateLimitSourceUrl: 'https://www.thecocktaildb.com/api.php',
    lastVerifiedAt: today,
    rateLimitNote: 'No numeric request limit published on free test key "1"; commercial app store publishing requires supporter tier.',
    free_limit: null,
  },
};

let cleanedVague = 0;
let verifiedApplied = 0;
let parsedNumeric = 0;

for (const a of apis) {
  if (VERIFIED[a.id]) {
    Object.assign(a, VERIFIED[a.id]);
    verifiedApplied++;
    continue;
  }

  const raw = typeof a.free_limit === 'string' ? a.free_limit.trim() : '';
  if (!raw || VAGUE.some((re) => re.test(raw))) {
    if (raw) {
      if (/static\s+cdn/i.test(raw)) a.rateLimitNote = 'Served via static CDN; no numeric rate limit published.';
      else if (/unlimited/i.test(raw)) a.rateLimitNote = 'Provider notes no published hard cap; standard fair-use applies.';
      else if (/key\s*['"]?1['"]?/i.test(raw)) a.rateLimitNote = 'Uses public test key 1; no numeric request cap published.';
      cleanedVague++;
    }
    a.free_limit = null;
    continue;
  }

  // Parse unambiguous numeric limits into structured fields
  const m = raw.match(/^([\d,]+)\s*(?:req|requests|calls)\s*\/\s*(sec|second|min|minute|hr|hour|day|month|mo)\b/i);
  if (m) {
    const n = Number(m[1].replace(/,/g, ''));
    const unit = m[2].toLowerCase();
    if (n > 0) {
      if (unit === 'day') {
        a.dailyQuota = n;
      } else if (unit === 'month' || unit === 'mo') {
        a.monthlyQuota = n;
      } else {
        a.rateLimitRequests = n;
        a.rateLimitWindow = unit === 'sec' ? 'second' : unit === 'min' ? 'minute' : unit === 'hr' ? 'hour' : unit;
      }
      parsedNumeric++;
    }
  }
}

fs.writeFileSync(file, JSON.stringify(apis, null, 2) + '\n', 'utf8');

const withNumeric = apis.filter(
  (a) => (a.rateLimitRequests > 0 && a.rateLimitWindow) || a.dailyQuota > 0 || a.monthlyQuota > 0 || (a.free_limit && /\d/.test(a.free_limit))
).length;
const notPublished = apis.length - withNumeric;
const withCache = apis.filter((a) => a.cacheTtlSeconds > 0 || (a.cacheExpiry && a.cacheExpiry.trim())).length;

console.log(JSON.stringify({
  total: apis.length,
  verifiedApplied,
  cleanedVague,
  parsedNumeric,
  withDocumentedLimit: withNumeric,
  notPublished,
  withDocumentedCache: withCache,
}, null, 2));
