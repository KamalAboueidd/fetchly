import apisRaw from '../data/fetchly-apis.json';

export interface CatalogApi {
  id: string;
  name: string;
  category: string;
  description?: string;
  auth?: string;
  cors?: boolean;
  cors_expected?: boolean | null;
  method?: string;
  free_limit?: string | null;
  note?: string | null;
  test_url?: string | null;
  docs?: string | null;
  collections?: string[];
  status?: string;
}

export interface CategoryGroup {
  name: string;
  slug: string;
  apis: CatalogApi[];
  count: number;
  noKeyCount: number;
}

export function slugifyCategory(category: string): string {
  return category
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const allApis = apisRaw as CatalogApi[];

const categoryMap = new Map<string, CatalogApi[]>();
for (const api of allApis) {
  const cat = (api.category || 'Other').trim();
  if (!categoryMap.has(cat)) {
    categoryMap.set(cat, []);
  }
  categoryMap.get(cat)!.push(api);
}

export const allCategories: CategoryGroup[] = Array.from(categoryMap.entries())
  .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
  .map(([name, apis]) => ({
    name,
    slug: slugifyCategory(name),
    apis,
    count: apis.length,
    noKeyCount: apis.filter((a) => (a.auth || '').toLowerCase() === 'none').length,
  }));

export function getCategoryBySlug(slug: string): CategoryGroup | undefined {
  return allCategories.find((c) => c.slug === slug);
}

export function getCategoryByName(name: string): CategoryGroup | undefined {
  return allCategories.find((c) => c.name === name);
}

const POPULAR_API_IDS = [
  'open-meteo',
  'github-rest',
  'nasa-apod',
  'jsonplaceholder',
  'pokeapi',
  'rest-countries',
  'dummyjson',
  'randomuser',
  'coingecko',
  'dictionaryapi',
  'opentdb',
  'spacex-api',
];

export function getPopularApis(limit = 10): CatalogApi[] {
  const byId = new Map(allApis.map((a) => [a.id, a]));
  const picked: CatalogApi[] = [];
  for (const id of POPULAR_API_IDS) {
    const found = byId.get(id);
    if (found) picked.push(found);
    if (picked.length >= limit) break;
  }
  if (picked.length < limit) {
    for (const api of allApis) {
      if (!picked.some((p) => p.id === api.id)) {
        picked.push(api);
        if (picked.length >= limit) break;
      }
    }
  }
  return picked;
}

export function getRelatedApis(api: CatalogApi, limit = 5): CatalogApi[] {
  const sameCategory = allApis.filter(
    (a) => a.category === api.category && a.id !== api.id
  );
  return sameCategory.slice(0, limit);
}

export function fitLength(text: string, min: number, max: number): string {
  if (text.length <= max) return text;
  const trimmed = text.slice(0, max - 1).replace(/\s+\S*$/, '');
  return trimmed.length >= min ? `${trimmed}.` : `${text.slice(0, max - 3).trim()}...`;
}

export function buildApiTitle(name: string): string {
  const full = `Free ${name} API – Fetchly`;
  if (full.length <= 60) return full;
  const maxNameLen = 60 - 'Free  API – Fetchly'.length;
  const shortened = name.slice(0, Math.max(10, maxNameLen - 1)).trim();
  return `Free ${shortened} API – Fetchly`;
}

export function buildApiDescription(api: CatalogApi): string {
  const cat = api.category || 'Public';
  const authText =
    (api.auth || '').toLowerCase() === 'none'
      ? 'No API key required'
      : 'API key required';
  const corsVal = api.cors_expected ?? api.cors;
  const corsText =
    corsVal === true
      ? 'CORS enabled'
      : corsVal === false
      ? 'CORS proxy supported'
      : 'Browser-testable';
  const rawDesc = (api.description || '').trim().replace(/\s+/g, ' ');
  const summary = rawDesc
    ? rawDesc.replace(/\.$/, '')
    : `Explore ${api.name} (${cat}) endpoints and live responses`;

  let candidate = `${summary}. ${cat} API: ${authText}, ${corsText}, with live examples on Fetchly.`;
  if (candidate.length < 140) {
    candidate = `${summary}. ${cat} API (${authText}, ${corsText}). Test endpoints live and copy code snippets on Fetchly.`;
  }
  return fitLength(candidate, 120, 160);
}
