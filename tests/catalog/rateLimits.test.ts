import { describe, expect, it } from 'vitest';
import apisRaw from '../../src/data/fetchly-apis.json';
import {
  getRateLimitMetadata,
  isVagueLimitPlaceholder,
  NOT_PUBLISHED_LABEL,
} from '../../src/lib/rateLimits';
import type { ApiEntry } from '../../src/types/api';

const apis = apisRaw as ApiEntry[];

describe('rate limits, quota, and cache metadata', () => {
  it('flags vague placeholders cleanly', () => {
    expect(isVagueLimitPlaceholder('Public free tier')).toBe(true);
    expect(isVagueLimitPlaceholder('Free public tier')).toBe(true);
    expect(isVagueLimitPlaceholder('Free public access')).toBe(true);
    expect(isVagueLimitPlaceholder('Generous limits')).toBe(true);
    expect(isVagueLimitPlaceholder('Generous rate limit')).toBe(true);
    expect(isVagueLimitPlaceholder('Free')).toBe(true);
    expect(isVagueLimitPlaceholder('unverified')).toBe(true);
    expect(isVagueLimitPlaceholder('600 req/min')).toBe(false);
    expect(isVagueLimitPlaceholder('60 req/hr (unauthenticated)')).toBe(false);
  });

  it('prevents vague placeholders in catalog free_limit values', () => {
    const offenders: string[] = [];
    for (const api of apis) {
      if (api.free_limit && isVagueLimitPlaceholder(api.free_limit)) {
        offenders.push(`${api.id}: "${api.free_limit}"`);
      }
    }
    expect(offenders).toEqual([]);
  });

  it('formats Open-Meteo with exact documented limits and source URL', () => {
    const openMeteo = apis.find((a) => a.id === 'open-meteo');
    expect(openMeteo).toBeDefined();
    const meta = getRateLimitMetadata(openMeteo);
    expect(meta.hasDocumentedLimit).toBe(true);
    expect(meta.rateLimitLabel).toBe('600 req / minute');
    expect(meta.quotaLabel).toContain('10,000 / day');
    expect(meta.quotaLabel).toContain('300,000 / month');
    expect(meta.scopeLabel).toContain('per-IP');
    expect(meta.sourceUrl).toBe('https://open-meteo.com/en/terms');
    expect(meta.cacheLabel).toBe(NOT_PUBLISHED_LABEL);
  });

  it('returns "Not published by provider" when limits and cache TTL are missing', () => {
    const meta = getRateLimitMetadata({
      id: 'sample-api',
      free_limit: null,
    });
    expect(meta.hasDocumentedLimit).toBe(false);
    expect(meta.hasDocumentedCache).toBe(false);
    expect(meta.rateLimitLabel).toBe(NOT_PUBLISHED_LABEL);
    expect(meta.compactSummary).toBe(NOT_PUBLISHED_LABEL);
    expect(meta.quotaLabel).toBe(NOT_PUBLISHED_LABEL);
    expect(meta.resetLabel).toBe(NOT_PUBLISHED_LABEL);
    expect(meta.scopeLabel).toBe(NOT_PUBLISHED_LABEL);
    expect(meta.cacheLabel).toBe(NOT_PUBLISHED_LABEL);
  });

  it('exposes documented cache expiry when provided', () => {
    const frankfurter = apis.find((a) => a.id === 'frankfurter');
    expect(frankfurter).toBeDefined();
    const meta = getRateLimitMetadata(frankfurter);
    expect(meta.hasDocumentedCache).toBe(true);
    expect(meta.cacheLabel).toContain('16:00 CET');
  });

  it('keeps rateLimitRequests and rateLimitWindow paired when set', () => {
    const broken = apis
      .filter(
        (a) =>
          (typeof a.rateLimitRequests === 'number' && !a.rateLimitWindow) ||
          (a.rateLimitWindow && typeof a.rateLimitRequests !== 'number')
      )
      .map((a) => a.id);
    expect(broken).toEqual([]);
  });
});
