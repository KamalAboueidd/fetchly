import { z } from 'zod';
import apisRaw from '../data/fetchly-apis.json';
import { ApisListSchema, type ApiEntry } from '../types/api';

// 1. Validate all APIs list
const apis = ApisListSchema.parse(apisRaw);

// 2. Strict Zod check for the 6 required API IDs in Part A
export const REQUIRED_STRIP_IDS = [
  'open-meteo',
  'github-rest',
  'nasa-apod',
  'wikipedia-rest',
  'stripe-test',
  'supabase',
] as const;

export type RequiredStripId = (typeof REQUIRED_STRIP_IDS)[number];

const StripValidationSchema = z.array(z.string()).superRefine((items, ctx) => {
  const existingIds = new Set(apis.map((a) => a.id));
  for (const reqId of REQUIRED_STRIP_IDS) {
    if (!existingIds.has(reqId)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: `Missing required strip API ID in fetchly-apis.json: "${reqId}"`,
      });
    }
  }
});

// Run check at build time (fails build if any id is missing)
StripValidationSchema.parse(REQUIRED_STRIP_IDS);

export interface StripItem {
  id: RequiredStripId;
  name: string;
  href: string;
}

export function getLogoStripData(): StripItem[] {
  const apisMap = new Map(apis.map((a) => [a.id, a.name]));

  return REQUIRED_STRIP_IDS.map((id) => ({
    id,
    name: apisMap.get(id) ?? id,
    href: `/api/${id}`,
  }));
}

export interface ProductCardsData {
  collectionsCount: number;
  flutterApisCount: number;
  openMeteoSnippetHtml: string;
}

export async function getProductCardsData(): Promise<ProductCardsData> {
  // Compute distinct collections (N) and flutter APIs count (F) dynamically at build time
  const collectionsSet = new Set<string>();
  let flutterCount = 0;

  for (const api of apis) {
    const list = api.collections ?? [];
    for (const c of list) {
      collectionsSet.add(c);
    }
    if (list.some((c) => c.toLowerCase().includes('flutter'))) {
      flutterCount++;
    }
  }

  const N = collectionsSet.size;
  const F = flutterCount;
  console.log(`collections N=${N} F=${F}`);
  console.log('distinct collection names:', Array.from(collectionsSet));

  // Pre-highlight 3-line JavaScript fetch snippet for Open-Meteo overlay card
  const { createHighlighter } = await import('shiki');
  const highlighter = await createHighlighter({
    themes: ['vitesse-dark'],
    langs: ['javascript'],
  });

  const featuredApi = apis.find((a) => a.id === 'open-meteo');
  if (!featuredApi) {
    throw new Error('Build failed: open-meteo API entry missing in fetchly-apis.json');
  }

  const snippetJs = `const res = await fetch("${featuredApi.test_url}");\nconst data = await res.json();\nconsole.log(data);`;

  const openMeteoSnippetHtml = highlighter.codeToHtml(snippetJs, {
    lang: 'javascript',
    theme: 'vitesse-dark',
    structure: 'classic',
  });

  if (!openMeteoSnippetHtml || !openMeteoSnippetHtml.includes('fetch')) {
    throw new Error('Build failed: failed to generate code snippet for Explorer card');
  }

  return {
    collectionsCount: N,
    flutterApisCount: F,
    openMeteoSnippetHtml,
  };
}

