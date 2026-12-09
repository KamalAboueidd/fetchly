import { type StatItem, StatItemSchema } from '../types/stats';
import { z } from 'zod';
import apisRaw from './fetchly-apis.json';

export const totalApis = apisRaw.length;
export const noKeyCount = (apisRaw as Array<{ auth?: string }>).filter(
  (api) => typeof api.auth === 'string' && api.auth.toLowerCase() === 'none'
).length;
export const categoriesCount = new Set(
  (apisRaw as Array<{ category?: string }>).map((api) => api.category).filter(Boolean)
).size;

const rawStats: StatItem[] = [
  { value: totalApis >= 1000 ? '+1000' : String(totalApis), label: 'APIs curated' },
  { value: String(noKeyCount), label: 'need no API key' },
  { value: String(categoriesCount), label: 'categories' },
  { value: '0', label: 'setup required' },
];

export const statsData: StatItem[] = z.array(StatItemSchema).parse(rawStats);
