import type { APIRoute } from 'astro';
import apisRaw from '../../data/fetchly-apis.json';
import { COLLECTIONS } from '../../data/collections';
import { slugifyCategory } from '../../lib/categories';
import type { ApiEntry } from '../../types/api';

const SITE_URL = 'https://fetchly.kamaal.online';

export const GET: APIRoute = () => {
  const apis = apisRaw as ApiEntry[];
  const noKeyCount = apis.filter((a) => a.auth === 'none').length;
  const keyRequiredCount = apis.length - noKeyCount;
  const corsReadyCount = apis.filter((a) => a.cors_expected === true).length;

  // Categories summary
  const catMap = new Map<string, { count: number; noKeyCount: number }>();
  for (const api of apis) {
    const cat = api.category || 'Other';
    const cur = catMap.get(cat) ?? { count: 0, noKeyCount: 0 };
    cur.count += 1;
    if (api.auth === 'none') cur.noKeyCount += 1;
    catMap.set(cat, cur);
  }

  const categories = Array.from(catMap.entries())
    .sort((a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0]))
    .map(([name, info]) => {
      const slug = slugifyCategory(name);
      return {
        name,
        slug,
        count: info.count,
        no_key_count: info.noKeyCount,
        url: `${SITE_URL}/categories/${slug}`,
      };
    });

  // Collections summary
  const collections = COLLECTIONS.map((col) => {
    const count = apis.filter(
      (a) => Array.isArray(a.collections) && a.collections.includes(col.id)
    ).length;
    return {
      id: col.id,
      name: col.name,
      count,
      url: `${SITE_URL}/explorer?collection=${col.id}`,
    };
  });

  // Compact machine-readable API records
  const catalogApis = apis.map((api) => ({
    id: api.id,
    name: api.name,
    category: api.category,
    category_slug: slugifyCategory(api.category || 'Other'),
    auth: api.auth,
    method: (api.method || 'GET').toUpperCase(),
    cors: api.cors_expected ?? null,
    endpoint: api.test_url || (api.host ? `https://${api.host}/` : null),
    docs: api.docs || null,
    free_limit: api.free_limit && api.free_limit !== 'unverified' ? api.free_limit : null,
    description: api.description || api.note || null,
    collections: api.collections || [],
    explorer_url: `${SITE_URL}/explorer/${api.id}`,
    compare_url: `${SITE_URL}/compare?ids=${encodeURIComponent(api.id)}`,
    postman_url: `${SITE_URL}/exports/${api.id}.postman.json`,
  }));

  const payload = {
    schema_version: '1.0',
    name: 'Fetchly Public APIs Catalog',
    site: SITE_URL,
    llms_txt: `${SITE_URL}/llms.txt`,
    llms_full_txt: `${SITE_URL}/llms-full.txt`,
    generated_at: new Date().toISOString(),
    stats: {
      total_apis: apis.length,
      no_key_apis: noKeyCount,
      key_required_apis: keyRequiredCount,
      cors_ready_apis: corsReadyCount,
      categories_count: categories.length,
      collections_count: collections.length,
    },
    collections,
    categories,
    apis: catalogApis,
  };

  return new Response(JSON.stringify(payload), {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': 'public, max-age=3600',
    },
  });
};
