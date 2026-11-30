import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ExplorerSearchModal } from '../../src/components/explorer/ExplorerSearchModal';
import { explorerStore, explorerActions } from '../../src/components/explorer/store';
import type { ExplorerApiItem, ExplorerGroupItem } from '../../src/components/explorer/types';

const apis: Record<string, ExplorerApiItem> = {
  'open-meteo': {
    id: 'open-meteo',
    name: 'Open-Meteo',
    category: 'Weather',
    collections: ['Booking'],
    auth: 'none',
    cors_expected: true,
    free_limit: '10k/day',
    test_url: 'https://api.open-meteo.com/v1/forecast',
    docs_url: 'https://open-meteo.com',
  },
  'coin-gecko': {
    id: 'coin-gecko',
    name: 'Coin-Gecko',
    category: 'Crypto',
    collections: ['Finance'],
    auth: 'key',
    cors_expected: false,
    free_limit: '30 req/min',
    test_url: 'https://api.coingecko.com',
    docs_url: 'https://coingecko.com',
  },
};

const collections: ExplorerGroupItem[] = [];
const categories: ExplorerGroupItem[] = [];

describe('ExplorerSearchModal UI', () => {
  beforeEach(() => {
    explorerStore.openTabs = [];
    explorerStore.activeTab = null;
    explorerActions.setSearchModalOpen(true);
  });

  it('filters APIs ignoring case and hyphens (e.g. COINGECKO matches Coin-Gecko)', () => {
    render(<ExplorerSearchModal apis={apis} collections={collections} categories={categories} />);

    const input = screen.getByPlaceholderText(/search apis by name/i);
    fireEvent.change(input, { target: { value: 'COINGECKO' } });

    expect(screen.getByText('Coin-Gecko')).toBeInTheDocument();
    expect(screen.queryByText('Open-Meteo')).not.toBeInTheDocument();
  });

  it('filters by No Key and CORS pills', () => {
    render(<ExplorerSearchModal apis={apis} collections={collections} categories={categories} />);

    fireEvent.click(screen.getByRole('button', { name: /cors/i }));
    expect(screen.getByText('Open-Meteo')).toBeInTheDocument();
    expect(screen.queryByText('Coin-Gecko')).not.toBeInTheDocument();
  });
});
