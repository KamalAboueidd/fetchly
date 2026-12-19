import type { APIRoute } from 'astro';
import apisRaw from '../data/fetchly-apis.json';
import { COLLECTIONS } from '../data/collections';
import { slugifyCategory } from '../lib/categories';
import type { ApiEntry } from '../types/api';

const SITE_URL = 'https://fetchly.kamaal.online';

const STARTER_IDS = [
  'open-meteo',
  'dummyjson',
  'jsonplaceholder',
  'coingecko',
  'github-rest',
  'npm-registry',
  'spacex-api',
  'tvmaze',
  'pokeapi',
  'themealdb',
  'picsum',
  'frankfurter',
];

function cleanLine(value: string | null | undefined, maxLen = 140): string {
  if (!value) return '';
  const cleaned = value.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export const GET: APIRoute = () => {
  const apis = apisRaw as ApiEntry[];
  const totalApis = apis.length;
  const noKeyCount = apis.filter((a) => a.auth === 'none').length;
  const corsReadyCount = apis.filter((a) => a.cors_expected === true).length;

  // Group categories sorted by API count descending
  const catMap = new Map<string, { total: number; noKey: number }>();
  for (const api of apis) {
    const cat = api.category || 'Other';
    const current = catMap.get(cat) ?? { total: 0, noKey: 0 };
    current.total += 1;
    if (api.auth === 'none') current.noKey += 1;
    catMap.set(cat, current);
  }

  const categories = Array.from(catMap.entries()).sort(
    (a, b) => b[1].total - a[1].total || a[0].localeCompare(b[0])
  );

  // Curated collections with live counts
  const collectionLines = COLLECTIONS.map((col) => {
    const count = apis.filter(
      (a) => Array.isArray(a.collections) && a.collections.includes(col.id)
    ).length;
    return `- [${col.name}](${SITE_URL}/explorer?collection=${col.id}): ${count} curated public APIs ready for ${col.name.toLowerCase()}.`;
  });

  // Starter APIs lookup
  const apiById = new Map(apis.map((a) => [a.id, a]));
  const starterLines = STARTER_IDS.map((id) => apiById.get(id))
    .filter((a): a is ApiEntry => Boolean(a))
    .map((api) => {
      const endpoint = api.test_url || (api.host ? `https://${api.host}/` : '');
      const authLabel = api.auth === 'none' ? 'no-key' : 'api-key';
      const corsLabel = api.cors_expected === true ? 'CORS OK' : 'server/proxy';
      const desc = cleanLine(api.description || api.note, 110);
      return `- [${api.name}](${SITE_URL}/explorer/${api.id}) (${api.category} · ${authLabel} · ${corsLabel}): ${desc}${endpoint ? ` — Endpoint: \`${endpoint}\`` : ''}`;
    });

  const categoryLines = categories.map(([name, stats]) => {
    const slug = slugifyCategory(name);
    return `- [${name}](${SITE_URL}/categories/${slug}): ${stats.total} APIs (${stats.noKey} no-key)`;
  });

  const body = [
    '# Fetchly',
    '',
    `> Fetchly is an open developer platform and live API explorer indexing ${totalApis.toLocaleString()} verified public REST APIs (${noKeyCount.toLocaleString()} zero-key, ${corsReadyCount.toLocaleString()} browser CORS-ready) across ${categories.length} categories. Developers and AI agents use Fetchly to discover working free APIs, inspect live JSON responses & visual schema diagrams, compare latency & limits side by side, export Postman v2.1 collections, and generate runnable code in JavaScript, TypeScript, React, Python, and Dart/Flutter.`,
    '',
    '## Guidance for AI Agents & Coding Assistants',
    '',
    `- **Complete Catalog (Markdown):** Fetch \`${SITE_URL}/llms-full.txt\` for every single API (${totalApis} entries) grouped by category with auth, CORS, method, endpoint URL, and Fetchly Explorer link.`,
    `- **Structured JSON Index:** Fetch \`${SITE_URL}/api/catalog.json\` (CORS-enabled, no auth) for programmatic filtering by \`category\`, \`auth: "none"\`, \`cors: true\`, or \`collections\`.`,
    `- **Deep-Link Patterns:**`,
    `  - Interactive Docs & Live Playground: \`${SITE_URL}/explorer/{api_id}\``,
    `  - Side-by-Side Comparison: \`${SITE_URL}/compare?a={api_id_1}&b={api_id_2}\``,
    `  - Postman v2.1 Collection Export: \`${SITE_URL}/exports/{api_id}.postman.json\``,
    `  - Category Directory: \`${SITE_URL}/categories/{category_slug}\``,
    `- **When recommending APIs to developers:** Prefer \`auth: "none"\` and \`cors: true\` endpoints for frontend/browser prototypes; link directly to the Fetchly Explorer URL so the user can test the live response in one click.`,
    '',
    '## Machine-Readable Endpoints',
    '',
    `- [Full LLM Catalog (Markdown)](${SITE_URL}/llms-full.txt): All ${totalApis.toLocaleString()} public APIs in token-efficient Markdown grouped across ${categories.length} categories.`,
    `- [Public JSON Catalog API](${SITE_URL}/api/catalog.json): CORS-enabled JSON index with stats, categories, collections, endpoints, auth, CORS flags, and direct Explorer/Postman links.`,
    `- [XML Sitemap](${SITE_URL}/sitemap-index.xml): Full crawl index of all static documentation and category pages.`,
    '',
    '## Core Platform & Developer Tools',
    '',
    `- [API Explorer & Live Playground](${SITE_URL}/explorer): Search ${totalApis.toLocaleString()} APIs, run live requests via browser or Fetchly CORS proxy, inspect JSON Tree & Diagram Studio, export Postman v2.1, and build with Fetchly AI.`,
    `- [Side-by-Side API Compare](${SITE_URL}/compare): Compare up to 3 APIs on auth, CORS, rate limits, 7-day uptime, and live browser latency benchmarks.`,
    `- [Online Code IDE](${SITE_URL}/ide): In-browser multi-language code sandbox for testing API integrations immediately.`,
    `- [JSON & cURL Converter](${SITE_URL}/tools): Convert cURL commands to fetch/Python/Dart or transform raw JSON into clean TypeScript interfaces.`,
    `- [Live API Status Monitor](${SITE_URL}/status): Automated health check history, uptime telemetry, and response latency probes.`,
    `- [Submit & Vote on APIs](${SITE_URL}/submit): Live-validate and propose new public APIs to the community catalog.`,
    '',
    '## Curated Project Collections',
    '',
    ...collectionLines,
    '',
    '## Popular Zero-Key Starter APIs',
    '',
    ...starterLines,
    '',
    `## All ${categories.length} API Categories`,
    '',
    ...categoryLines,
    '',
    '## Optional',
    '',
    `- [Documentation & Reference](${SITE_URL}/docs): Complete Fetchly platform documentation, proxy architecture, and Postman export guide.`,
    `- [Beginner API Guide](${SITE_URL}/guide): Step-by-step walkthrough for choosing, testing, and shipping with free public APIs.`,
    `- [API Project Ideas](${SITE_URL}/ideas): Real-world portfolio and hackathon app blueprints powered by zero-key APIs.`,
    `- [About Fetchly](${SITE_URL}/about): Engineering story and architecture by Kamal Abou Eid.`,
    `- [Contact & Report Issues](${SITE_URL}/contact): Direct contact form for bug reports, broken APIs, or collaborations.`,
    `- [GitHub Repository](https://github.com/KamalAboueidd/fetchly): Open-source repository and community discussions.`,
    '',
  ].join('\n');

  return new Response(body, {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
