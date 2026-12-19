import type { APIRoute } from 'astro';
import apisRaw from '../data/fetchly-apis.json';
import { COLLECTIONS } from '../data/collections';
import { slugifyCategory } from '../lib/categories';
import type { ApiEntry } from '../types/api';

const SITE_URL = 'https://fetchly.kamaal.online';

function cleanText(value: string | null | undefined, maxLen = 140): string {
  if (!value) return '';
  const cleaned = value.replace(/[\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  return `${cleaned.slice(0, maxLen - 1).trimEnd()}…`;
}

export const GET: APIRoute = () => {
  const apis = apisRaw as ApiEntry[];
  const totalApis = apis.length;
  const noKeyCount = apis.filter((a) => a.auth === 'none').length;
  const corsReadyCount = apis.filter((a) => a.cors_expected === true).length;

  // Group APIs by category sorted by count desc
  const grouped = new Map<string, ApiEntry[]>();
  for (const api of apis) {
    const cat = api.category || 'Other';
    if (!grouped.has(cat)) grouped.set(cat, []);
    grouped.get(cat)!.push(api);
  }

  const sortedCategories = Array.from(grouped.entries()).sort(
    (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0])
  );

  const lines: string[] = [
    '# Fetchly — Full Public APIs Catalog (llms-full.txt)',
    '',
    `> Complete machine-readable catalog of ${totalApis.toLocaleString()} verified public REST APIs indexed by Fetchly (${noKeyCount.toLocaleString()} zero-key, ${corsReadyCount.toLocaleString()} CORS-ready across ${sortedCategories.length} categories).`,
    '',
    `- **Main Site:** ${SITE_URL}`,
    `- **Summary Index:** ${SITE_URL}/llms.txt`,
    `- **JSON Catalog:** ${SITE_URL}/api/catalog.json`,
    `- **Explorer Pattern:** ${SITE_URL}/explorer/{id}`,
    `- **Compare Pattern:** ${SITE_URL}/compare?a={id1}&b={id2}`,
    `- **Postman Export Pattern:** ${SITE_URL}/exports/{id}.postman.json`,
    '',
    '## Curated Collections',
    '',
    ...COLLECTIONS.map((col) => {
      const count = apis.filter(
        (a) => Array.isArray(a.collections) && a.collections.includes(col.id)
      ).length;
      return `- **${col.name}** (\`${col.id}\`, ${count} APIs): ${SITE_URL}/explorer?collection=${col.id}`;
    }),
    '',
    '## Legend',
    '',
    'Each line follows: `- **Name** (`id`) | auth | cors | METHOD endpoint | limit | summary | [Explorer](url)`',
    '',
  ];

  for (const [category, list] of sortedCategories) {
    const slug = slugifyCategory(category);
    const catNoKey = list.filter((a) => a.auth === 'none').length;
    lines.push(`## ${category} (${list.length} APIs · ${catNoKey} no-key)`);
    lines.push(`Category page: ${SITE_URL}/categories/${slug}`);
    lines.push('');

    // Sort no-key + CORS-ready APIs first inside each category for best agent recall
    const sortedList = [...list].sort((a, b) => {
      const scoreA = (a.auth === 'none' ? 2 : 0) + (a.cors_expected === true ? 1 : 0);
      const scoreB = (b.auth === 'none' ? 2 : 0) + (b.cors_expected === true ? 1 : 0);
      return scoreB - scoreA || a.name.localeCompare(b.name);
    });

    for (const api of sortedList) {
      const auth = api.auth === 'none' ? 'no-key' : api.auth === 'key' ? 'api-key' : api.auth;
      const cors =
        api.cors_expected === true
          ? 'cors-ok'
          : api.cors_expected === false
          ? 'server-only'
          : 'cors-unverified';
      const method = (api.method || 'GET').toUpperCase();
      const endpoint = api.test_url || (api.host ? `https://${api.host}/` : '');
      const limit =
        api.free_limit && api.free_limit !== 'unverified'
          ? cleanText(api.free_limit, 48)
          : 'public-free';
      const summary = cleanText(api.description || api.note, 110);
      const parts = [
        `- **${api.name}** (\`${api.id}\`)`,
        auth,
        cors,
        endpoint ? `${method} \`${endpoint}\`` : method,
        limit,
      ];
      if (summary) parts.push(summary);
      parts.push(`[Explorer](${SITE_URL}/explorer/${api.id})`);
      lines.push(parts.join(' | '));
    }

    lines.push('');
  }

  return new Response(lines.join('\n'), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
