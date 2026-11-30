import { describe, it, expect, beforeEach } from 'vitest';
import { explorerStore, explorerActions } from '../../src/components/explorer/store';
import type { ExplorerApiItem, ExplorerGroupItem } from '../../src/components/explorer/types';

const sampleApis: Record<string, ExplorerApiItem> = {
  'open-meteo': {
    id: 'open-meteo',
    name: 'Open-Meteo',
    category: 'Weather',
    collections: ['Booking & Travel'],
    auth: 'none',
    cors_expected: true,
    free_limit: '10k/day',
    test_url: 'https://api.open-meteo.com/v1/forecast',
    docs_url: 'https://open-meteo.com',
  },
  'stripe-test': {
    id: 'stripe-test',
    name: 'Stripe Test',
    category: 'Finance',
    collections: ['E-Commerce'],
    auth: 'key',
    cors_expected: false,
    free_limit: 'Test mode',
    test_url: 'https://api.stripe.com',
    docs_url: 'https://stripe.com/docs',
  },
};

const sampleCollections: ExplorerGroupItem[] = [
  { id: 'booking', name: 'Booking & Travel', count: 1, apiIds: ['open-meteo'] },
];
const sampleCategories: ExplorerGroupItem[] = [
  { id: 'weather', name: 'Weather', count: 1, apiIds: ['open-meteo'] },
];

describe('Explorer Store & Actions', () => {
  beforeEach(() => {
    explorerStore.openTabs = [];
    explorerStore.activeTab = null;
    explorerActions.clearFilters();
  });

  it('updates and toggles auth & CORS filters cleanly', () => {
    explorerActions.setSearchQuery('meteo');
    explorerActions.toggleAuthFilter('none');
    explorerActions.toggleCorsFilter();

    expect(explorerStore.searchQuery).toBe('meteo');
    expect(explorerStore.authFilter).toBe('none');
    expect(explorerStore.corsFilter).toBe(true);

    // Toggling the same auth filter resets to 'all'
    explorerActions.toggleAuthFilter('none');
    expect(explorerStore.authFilter).toBe('all');

    explorerActions.clearFilters();
    expect(explorerStore.searchQuery).toBe('');
    expect(explorerStore.authFilter).toBe('all');
    expect(explorerStore.corsFilter).toBe(false);
  });

  it('opens APIs into tabs without duplicates and closes tabs gracefully', () => {
    explorerActions.openApi('open-meteo', false, sampleApis, sampleCollections, sampleCategories);
    explorerActions.openApi('open-meteo', false, sampleApis, sampleCollections, sampleCategories);
    explorerActions.openApi('stripe-test', false, sampleApis, sampleCollections, sampleCategories);

    expect(explorerStore.openTabs).toEqual(['open-meteo', 'stripe-test']);
    expect(explorerStore.activeTab).toBe('stripe-test');

    explorerActions.closeTab('stripe-test');
    expect(explorerStore.openTabs).toEqual(['open-meteo']);
    expect(explorerStore.activeTab).toBe('open-meteo');
  });
});
