import { type StatItem, StatItemSchema } from '../types/stats';
import { z } from 'zod';

const rawStats: StatItem[] = [
  { value: '160+', label: 'APIs curated' },
  { value: '111', label: 'need no API key' },
  { value: '22', label: 'categories' },
  { value: 'EN + AR', label: 'bilingual' },
];

export const statsData: StatItem[] = z.array(StatItemSchema).parse(rawStats);

