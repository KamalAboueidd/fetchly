import apisRaw from '../data/fetchly-apis.json';
import { ApisListSchema } from '../types/api';

export interface CategoryStat {
  category: string;
  count: number;
  heightPercentage: number;
}

export interface FeaturesData {
  categoryStats: CategoryStat[];
  featuredResponseTimeMs: number | null;
  needleAngleDegrees: number;
}

export function getFeaturesData(): FeaturesData {
  const apis = ApisListSchema.parse(apisRaw);

  // 1. Calculate real counts per category
  const countsMap = new Map<string, number>();
  for (const api of apis) {
    countsMap.set(api.category, (countsMap.get(api.category) ?? 0) + 1);
  }

  // Sort descending and get top 4 categories
  const sortedCategories = Array.from(countsMap.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4);

  const maxCount = sortedCategories.length > 0 ? Math.max(...sortedCategories.map((c) => c[1])) : 1;

  const categoryStats: CategoryStat[] = sortedCategories.map(([category, count]) => ({
    category,
    count,
    heightPercentage: Math.max(25, Math.round((count / maxCount) * 100)),
  }));

  // 2. Gauge Response Time
  // TODO: replace with real ms from verify-report.json
  const PLACEHOLDER_RESPONSE_TIME: number | null = null;

  // Gauge angle calculation (0ms = -90deg, 500ms = 90deg, default 140ms = -40deg)
  let needleAngleDegrees = -40;
  if (PLACEHOLDER_RESPONSE_TIME !== null) {
    const clampedMs = Math.min(Math.max(PLACEHOLDER_RESPONSE_TIME, 0), 500);
    needleAngleDegrees = -90 + (clampedMs / 500) * 180;
  }

  return {
    categoryStats,
    featuredResponseTimeMs: PLACEHOLDER_RESPONSE_TIME,
    needleAngleDegrees,
  };
}

