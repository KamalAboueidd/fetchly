import { describe, it, expect } from 'vitest';
import { normalizeExplorerSearchText, matchesExplorerSearch } from '../../src/components/explorer/searchUtils';
import type { ExplorerApiItem } from '../../src/components/explorer/types';

const makeApi = (overrides: Partial<ExplorerApiItem> = {}): ExplorerApiItem => ({
  id: 'open-meteo',
  name: 'Open-Meteo Weather',
  category: 'Weather',
  collections: ['Booking & Travel'],
  auth: 'none',
  cors_expected: true,
  free_limit: '10,000 calls/day',
  test_url: 'https://api.open-meteo.com/v1/forecast',
  docs_url: 'https://open-meteo.com/en/docs',
  method: 'GET',
  note: 'Free hourly weather forecast without API key.',
  ...overrides,
});

describe('Explorer Search Normalization & Matching', () => {
  it('ignores uppercase vs lowercase differences across all letters (e.g. M vs m)', () => {
    expect(normalizeExplorerSearchText('Meteo')).toBe('meteo');
    expect(normalizeExplorerSearchText('OPEN-METEO')).toBe('openmeteo');
    expect(normalizeExplorerSearchText('mEtEo')).toBe('meteo');
  });

  it('ignores hyphens, underscores, dots, slashes, colons, and whitespace', () => {
    expect(normalizeExplorerSearchText('open-meteo')).toBe('openmeteo');
    expect(normalizeExplorerSearchText('open_meteo')).toBe('openmeteo');
    expect(normalizeExplorerSearchText('open.meteo/v1:test')).toBe('openmeteov1test');
    expect(normalizeExplorerSearchText('  Coin - Gecko & Co. ')).toBe('coingeckoco');
  });

  it('matches APIs regardless of case or separator symbols', () => {
    const api = makeApi();
    expect(matchesExplorerSearch(api, 'open-meteo')).toBe(true);
    expect(matchesExplorerSearch(api, 'OPENMETEO')).toBe(true);
    expect(matchesExplorerSearch(api, 'Open Meteo')).toBe(true);
    expect(matchesExplorerSearch(api, 'open_meteo')).toBe(true);
    expect(matchesExplorerSearch(api, 'mEtEo')).toBe(true);
  });

  it('matches across category, collections, and multi-word queries', () => {
    const api = makeApi();
    expect(matchesExplorerSearch(api, 'booking travel')).toBe(true);
    expect(matchesExplorerSearch(api, 'weather forecast')).toBe(true);
    expect(matchesExplorerSearch(api, 'crypto blockchain')).toBe(false);
  });

  it('matches notes only when normalized query length >= 3', () => {
    const api = makeApi({ note: 'Provides hourly precipitation data' });
    expect(matchesExplorerSearch(api, 'precipitation')).toBe(true);
    expect(matchesExplorerSearch(api, 'xy')).toBe(false);
  });
});
