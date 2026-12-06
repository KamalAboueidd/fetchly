import fs from 'node:fs';
import path from 'node:path';
import { COMPARE_ROWS_READY } from '../config';
import apisRaw from '../data/fetchly-apis.json';

export interface CompareRow {
  key: keyof typeof COMPARE_ROWS_READY;
  label: string;
  fetchly: string;
  typical: string;
  isReady: boolean;
}

export function getCompareRowsData(): CompareRow[] {
  // Row 1 Truth check: requires every entry in fetchly-apis.json to have a non-empty free_limit
  if (COMPARE_ROWS_READY.limits) {
    const missing = (apisRaw as any[]).filter((a) => !a.free_limit || typeof a.free_limit !== 'string' || !a.free_limit.trim());
    if (missing.length > 0) {
      throw new Error(`Build failed: Row 1 (limits) requires every entry in fetchly-apis.json to have a non-empty free_limit. Missing in: ${missing.map(m => m.id).join(', ')}`);
    }
  }

  // Row 2 Truth check: requires a valid auth field on every entry
  if (COMPARE_ROWS_READY.keys) {
    const missing = (apisRaw as any[]).filter((a) => !a.auth || typeof a.auth !== 'string' || !a.auth.trim());
    if (missing.length > 0) {
      throw new Error(`Build failed: Row 2 (keys) requires a valid auth field on every entry in fetchly-apis.json. Missing in: ${missing.map(m => m.id).join(', ')}`);
    }
  }

  // Row 3 Truth check: requires a non-empty graveyard array
  if (COMPARE_ROWS_READY.deadFlagged) {
    let hasGraveyard = false;
    const graveyardPath = path.resolve(process.cwd(), 'src/data/graveyard.json');
    if (fs.existsSync(graveyardPath)) {
      try {
        const parsed = JSON.parse(fs.readFileSync(graveyardPath, 'utf8'));
        if (Array.isArray(parsed) && parsed.length > 0) {
          hasGraveyard = true;
        }
      } catch {
        hasGraveyard = false;
      }
    }
    if (!hasGraveyard) {
      throw new Error(`Build failed: Row 3 (deadFlagged) requires a non-empty graveyard array in src/data/graveyard.json.`);
    }
  }

  const rows: CompareRow[] = [
    {
      key: 'limits',
      label: 'Free-tier limits per API',
      fetchly: 'Included on every entry',
      typical: 'Varies by list',
      isReady: COMPARE_ROWS_READY.limits,
    },
    {
      key: 'keys',
      label: 'Key requirement per API',
      fetchly: 'Shown on every entry',
      typical: 'Varies by list',
      isReady: COMPARE_ROWS_READY.keys,
    },
    {
      key: 'deadFlagged',
      label: 'Dead and unreliable APIs',
      fetchly: 'Flagged, with replacements',
      typical: 'Can go stale between clean-ups',
      isReady: COMPARE_ROWS_READY.deadFlagged,
    },
    {
      key: 'readyCode',
      label: 'Ready code & typed models',
      fetchly: 'JS, Python, Flutter, cURL + TS/Zod',
      typical: 'Usually a link to the docs',
      isReady: COMPARE_ROWS_READY.readyCode,
    },
    {
      key: 'tryIt',
      label: 'Try it from the page',
      fetchly: 'Live request & JSON response',
      typical: 'Usually not available',
      isReady: COMPARE_ROWS_READY.tryIt,
    },
    {
      key: 'corsProxy',
      label: 'CORS-blocked APIs',
      fetchly: 'Cloudflare Edge GET proxy',
      typical: 'Blocked in the browser',
      isReady: COMPARE_ROWS_READY.corsProxy,
    },
    {
      key: 'collections',
      label: 'Starter collections & Postman',
      fetchly: '5 stacks + Postman 2.1 export',
      typical: 'Plain markdown links',
      isReady: COMPARE_ROWS_READY.collections,
    },
    {
      key: 'ideAndCompare',
      label: 'In-browser IDE & Compare',
      fetchly: 'Multi-language IDE + 3-way compare',
      typical: 'Not included',
      isReady: COMPARE_ROWS_READY.ideAndCompare,
    },
  ];

  console.log('--- COMPARE SECTION ROWS & RENDERED STATE ---');
  for (const r of rows) {
    console.log(`[CompareRow] ${r.key}: flag=${COMPARE_ROWS_READY[r.key]} -> rendered=${r.isReady ? 'FILLED (Ready)' : 'HOLLOW + Soon'}`);
  }

  return rows;
}
