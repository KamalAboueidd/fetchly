import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const APIS_PATH = path.join(ROOT, 'src', 'data', 'fetchly-apis.json');
const README_PATH = path.join(ROOT, 'README.md');

const SITE = 'https://fetchly.kamaal.online';
const IDE_URL = `${SITE}/code/compiler/ide`;
const START_MARKER = '<!-- FETCHLY_CATALOG:START -->';
const END_MARKER = '<!-- FETCHLY_CATALOG:END -->';

const OFFICIAL_COLLECTIONS = [
  {
    id: 'booking',
    name: 'Booking & Travel Apps',
    description: 'Geocoding, route planning, live weather forecasts, holidays, and timezone data for travel and booking engines.',
  },
  {
    id: 'portfolio',
    name: 'Portfolio & Showcase',
    description: 'NASA imagery, GitHub stats, global datasets, and creative APIs to make developer portfolios stand out.',
  },
  {
    id: 'flutter',
    name: 'Flutter & Mobile Apps',
    description: 'Mobile-friendly, CORS-ready JSON endpoints for weather, food, media, prayer times, and shopping apps.',
  },
  {
    id: 'ecommerce',
    name: 'E-Commerce',
    description: 'Product catalogs, mock stores, carts, exchange rates, and payment sandboxes for storefront prototypes.',
  },
  {
    id: 'ai-chatbot',
    name: 'AI & Chatbots',
    description: 'Language tools, dictionaries, knowledge graphs, trivia, and text utilities for assistants and chatbots.',
  },
];

function slugifyCategory(category) {
  return String(category || 'Other')
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function escapeCell(text) {
  if (!text) return '—';
  return String(text)
    .replace(/\r?\n+/g, ' ')
    .replace(/\|/g, '\\|')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/\s+/g, ' ')
    .trim();
}

function truncateDesc(text, max = 140) {
  const clean = escapeCell(text);
  if (clean.length <= max) return clean;
  const cut = clean.slice(0, max - 1).replace(/\s+\S*$/, '');
  return `${cut}…`;
}

function formatAuth(auth) {
  const val = String(auth || '').toLowerCase();
  if (val === 'none') return '`No Key`';
  if (val === 'key') return '`API Key`';
  if (val === 'service') return '`Service`';
  return `\`${escapeCell(auth || 'Unknown')}\``;
}

function formatCors(api) {
  if (api.cors === true || api.cors_expected === true) return '`Yes`';
  if (api.cors === false || api.cors_expected === false) return '`Proxy`';
  return '`Unknown`';
}

function getDocsUrl(api) {
  if (api.docs && /^https?:\/\//i.test(api.docs.trim())) {
    return api.docs.trim();
  }
  if (api.host && typeof api.host === 'string' && api.host.trim()) {
    return `https://${api.host.trim().replace(/^https?:\/\//i, '')}`;
  }
  return null;
}

function buildCatalogMarkdown(apis) {
  const totalApis = apis.length;
  const totalNoKey = apis.filter((a) => String(a.auth || '').toLowerCase() === 'none').length;

  // Group by category
  const categoryMap = new Map();
  for (const api of apis) {
    const cat = String(api.category || 'Other').trim();
    if (!categoryMap.has(cat)) categoryMap.set(cat, []);
    categoryMap.get(cat).push(api);
  }

  const categories = Array.from(categoryMap.entries())
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([name, list]) => {
      const sorted = [...list].sort((a, b) => String(a.name || '').localeCompare(String(b.name || ''), undefined, { sensitivity: 'base' }));
      return {
        name,
        slug: slugifyCategory(name),
        apis: sorted,
        count: sorted.length,
        noKeyCount: sorted.filter((a) => String(a.auth || '').toLowerCase() === 'none').length,
      };
    });

  const lines = [];

  lines.push(START_MARKER);
  lines.push('');
  lines.push(`## Complete API Catalog (${totalApis.toLocaleString('en-US')} APIs · ${OFFICIAL_COLLECTIONS.length} Collections · ${categories.length} Categories)`);
  lines.push('');
  lines.push(
    `Browse every public API in Fetchly directly from this README — **${totalApis.toLocaleString('en-US')} curated APIs** (**${totalNoKey.toLocaleString('en-US')} requiring no API key**) organized across **${OFFICIAL_COLLECTIONS.length} curated collections** and **${categories.length} categories**. Every entry includes direct links to its **Official Reference**, **Fetchly Explorer** (live runner + docs + Build with AI), and the **Fetchly Online IDE**.`
  );
  lines.push('');
  lines.push(
    `> **Quick Jump:** [API Explorer](${SITE}/explorer) · [Online IDE](${IDE_URL}) · [Collections](${SITE}/collections) · [Compare APIs](${SITE}/compare) · [Live Status](${SITE}/status) · [Project Ideas](${SITE}/ideas) · [Guide](${SITE}/guide)`
  );
  lines.push('');

  // 1. Curated Collections Table (compact 3-column mobile-friendly layout)
  lines.push(`### Curated Project Collections (${OFFICIAL_COLLECTIONS.length} Stacks)`);
  lines.push('');
  lines.push('| Collection | APIs | Links |');
  lines.push('| :--- | :---: | :--- |');

  for (const col of OFFICIAL_COLLECTIONS) {
    const colApis = apis.filter((a) => Array.isArray(a.collections) && a.collections.includes(col.id));
    const colNoKey = colApis.filter((a) => String(a.auth || '').toLowerCase() === 'none').length;
    const explorerColUrl = `${SITE}/explorer?collection=${encodeURIComponent(col.id)}`;
    lines.push(
      `| <sub>**[${col.name}](${explorerColUrl})**<br>${escapeCell(col.description)}</sub> | <sub>**${colApis.length}** (${colNoKey} no-key)</sub> | <sub>[Explorer](${explorerColUrl}) · [Collections](${SITE}/collections) · [IDE](${IDE_URL})</sub> |`
    );
  }

  lines.push('');

  // 2. Categories Index Table (compact 3-column mobile-friendly layout)
  lines.push(`### Categories Index (${categories.length} Categories)`);
  lines.push('');
  lines.push('<sub>Click any category to jump to its APIs below, or open it live on Fetchly.</sub>');
  lines.push('');
  lines.push('| Category | APIs | Links |');
  lines.push('| :--- | :---: | :--- |');

  categories.forEach((cat) => {
    const catPageUrl = `${SITE}/categories/${cat.slug}`;
    const explorerCatUrl = `${SITE}/explorer?category=${encodeURIComponent(cat.name)}`;
    lines.push(
      `| <sub>[**${escapeCell(cat.name)}**](#cat-${cat.slug})</sub> | <sub>**${cat.count}** (${cat.noKeyCount} no-key)</sub> | <sub>[Page](${catPageUrl}) · [Explorer](${explorerCatUrl})</sub> |`
    );
  });

  lines.push('');

  // 3. Full Collapsible API Tables by Category (compact small-font 2-column table)
  lines.push(`### All ${totalApis.toLocaleString('en-US')} APIs by Category`);
  lines.push('');
  lines.push('<sub>Expand any category below to view every API with auth, CORS, summary, and direct links.</sub>');
  lines.push('');

  for (const cat of categories) {
    const catPageUrl = `${SITE}/categories/${cat.slug}`;
    lines.push(`<a id="cat-${cat.slug}"></a>`);
    lines.push('<details>');
    lines.push(
      `<summary><strong>${escapeCell(cat.name)}</strong> — <sub>${cat.count} APIs (${cat.noKeyCount} No Key) · <a href="${catPageUrl}">Browse ↗</a></sub></summary>`
    );
    lines.push('');
    lines.push('| API | Details & Links |');
    lines.push('| :--- | :--- |');

    for (const api of cat.apis) {
      const name = escapeCell(api.name || api.id);
      const desc = truncateDesc(api.description, 100);
      const auth = formatAuth(api.auth);
      const cors = formatCors(api);
      const explorerUrl = `${SITE}/explorer/${encodeURIComponent(api.id)}`;
      const docsUrl = getDocsUrl(api);

      const linkParts = [
        `[Explorer](${explorerUrl})`,
        `[IDE](${IDE_URL})`,
      ];
      if (docsUrl) {
        linkParts.push(`[Docs ↗](${docsUrl})`);
      }

      const detailText = [
        `${auth} · CORS ${cors}`,
        desc && desc !== '—' ? desc : null,
        linkParts.join(' · '),
      ]
        .filter(Boolean)
        .join(' — ');

      lines.push(`| <sub>**${name}**</sub> | <sub>${detailText}</sub> |`);
    }

    lines.push('');
    lines.push('</details>');
    lines.push('');
  }

  lines.push(`*Catalog auto-synced from [\`src/data/fetchly-apis.json\`](src/data/fetchly-apis.json) via [\`scripts/gen-readme-catalog.mjs\`](scripts/gen-readme-catalog.mjs).*`);
  lines.push('');
  lines.push(END_MARKER);

  return lines.join('\n');
}

function main() {
  const apis = JSON.parse(fs.readFileSync(APIS_PATH, 'utf8'));
  const catalogBlock = buildCatalogMarkdown(apis);
  let readme = fs.readFileSync(README_PATH, 'utf8');

  const startIdx = readme.indexOf(START_MARKER);
  const endIdx = readme.indexOf(END_MARKER);

  if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
    readme =
      readme.slice(0, startIdx) +
      catalogBlock +
      readme.slice(endIdx + END_MARKER.length);
  } else {
    const anchor = '## Running Locally';
    const anchorIdx = readme.indexOf(anchor);
    if (anchorIdx === -1) {
      throw new Error(`Could not find insertion anchor "${anchor}" in README.md`);
    }
    readme =
      readme.slice(0, anchorIdx) +
      catalogBlock +
      '\n\n---\n\n' +
      readme.slice(anchorIdx);
  }

  fs.writeFileSync(README_PATH, readme, 'utf8');
  const sizeBytes = Buffer.byteLength(readme, 'utf8');
  const sizeKb = (sizeBytes / 1024).toFixed(1);
  console.log(`Updated README.md with ${apis.length} APIs (${sizeKb} KB / ${sizeBytes} bytes).`);
}

main();
