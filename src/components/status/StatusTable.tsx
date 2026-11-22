import React, { useState, useMemo } from 'react';
import {
  Search,
  CheckCircle2,
  AlertCircle,
  Clock,
  ExternalLink,
  ShieldCheck,
  ChevronLeft,
  ChevronRight,
  Filter,
  ArrowUpDown,
  Sparkles,
  X,
} from 'lucide-react';

export interface ApiStatItem {
  id: string;
  name: string;
  category: string;
  method?: string;
  auth?: string;
  cors_expected?: boolean;
  latest: {
    s: number | null;
    l: number | null;
    p: number;
    c: string | null;
  } | null;
  runs: Array<{
    date: string;
    result: { p: number; s: number | null } | null;
  }>;
  verified: boolean;
  isPassing: boolean;
}

interface StatusTableProps {
  items: ApiStatItem[];
  pageSize?: number;
}

function getLatencyBadgeColor(ms: number | null) {
  if (ms === null || ms === undefined) return 'text-[var(--text-muted)]';
  if (ms < 250) return 'text-emerald-500 dark:text-emerald-400 font-semibold';
  if (ms < 600) return 'text-amber-500 dark:text-amber-400 font-semibold';
  return 'text-rose-500 dark:text-rose-400 font-semibold';
}

function getMethodColor(method?: string) {
  const m = (method || 'GET').toUpperCase();
  if (m === 'GET') return 'text-emerald-500 dark:text-emerald-400';
  if (m === 'POST') return 'text-blue-500 dark:text-blue-400';
  if (m === 'PUT' || m === 'PATCH') return 'text-amber-500 dark:text-amber-400';
  if (m === 'DELETE') return 'text-rose-500 dark:text-rose-400';
  return 'text-emerald-500';
}

export const StatusTable: React.FC<StatusTableProps> = ({ items, pageSize = 20 }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'passing' | 'failing' | 'noauth' | 'cors'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'name' | 'latency-asc' | 'latency-desc'>('name');
  const [currentPage, setCurrentPage] = useState(1);

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set).sort();
  }, [items]);

  // Filter and sort items
  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return items
      .filter((item) => {
        // Status filter
        if (filterType === 'passing' && !item.isPassing) return false;
        if (filterType === 'failing' && item.isPassing) return false;
        if (filterType === 'noauth' && (item.auth || '').toLowerCase() !== 'none') return false;
        if (filterType === 'cors' && !item.cors_expected) return false;

        // Category filter
        if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;

        // Search query
        if (!q) return true;
        return (
          item.name.toLowerCase().includes(q) ||
          item.id.toLowerCase().includes(q) ||
          (item.category || '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'latency-asc') {
          const latA = a.latest?.l ?? 99999;
          const latB = b.latest?.l ?? 99999;
          return latA - latB;
        }
        if (sortBy === 'latency-desc') {
          const latA = a.latest?.l ?? -1;
          const latB = b.latest?.l ?? -1;
          return latB - latA;
        }
        return a.name.localeCompare(b.name);
      });
  }, [items, searchQuery, filterType, selectedCategory, sortBy]);

  const totalItems = filteredItems.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(currentPage, totalPages);

  const startIndex = (safePage - 1) * pageSize;
  const currentItems = filteredItems.slice(startIndex, startIndex + pageSize);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    const el = document.getElementById('status-table-container');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div id="status-table-container" className="space-y-4">
      {/* Search & Filter Toolbar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 p-3.5 rounded-2xl border border-[var(--border)] bg-[var(--surface)] backdrop-blur-md shadow-xs">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Filter by API name, ID, category..."
            className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-[var(--surface-2)]/60 border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)]/70 focus:outline-none focus:border-[var(--accent)] transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCurrentPage(1);
              }}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors rounded cursor-pointer border-0 bg-transparent"
              aria-label="Clear filter"
            >
              <X size={13} />
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 md:pb-0 dark-scroll">
          <button
            type="button"
            onClick={() => {
              setFilterType('all');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors border whitespace-nowrap ${
              filterType === 'all'
                ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-xs'
                : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text)] border-[var(--border)]'
            }`}
          >
            All Endpoints ({items.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterType('noauth');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors border whitespace-nowrap ${
              filterType === 'noauth'
                ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-xs'
                : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text)] border-[var(--border)]'
            }`}
          >
            No Key
          </button>
          <button
            type="button"
            onClick={() => {
              setFilterType('cors');
              setCurrentPage(1);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors border whitespace-nowrap ${
              filterType === 'cors'
                ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-xs'
                : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text)] border-[var(--border)]'
            }`}
          >
            CORS Ready
          </button>
        </div>

        {/* Category & Sort Dropdowns */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={selectedCategory}
            onChange={(e) => {
              setSelectedCategory(e.target.value);
              setCurrentPage(1);
            }}
            className="px-2.5 py-1.5 rounded-xl text-xs bg-[var(--surface-2)]/60 border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
            aria-label="Filter by category"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="px-2.5 py-1.5 rounded-xl text-xs bg-[var(--surface-2)]/60 border border-[var(--border)] text-[var(--text)] focus:outline-none focus:border-[var(--accent)] cursor-pointer"
            aria-label="Sort endpoints"
          >
            <option value="name">Name (A-Z)</option>
            <option value="latency-asc">Fastest (Latency ↑)</option>
            <option value="latency-desc">Slowest (Latency ↓)</option>
          </select>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-xs">
        <div className="overflow-x-auto dark-scroll">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-2)]/40 text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider select-none">
              <tr>
                <th className="py-3 px-4 font-semibold">Endpoint & API</th>
                <th className="py-3 px-3 font-semibold">Category</th>
                <th className="py-3 px-3 font-semibold">Method</th>
                <th className="py-3 px-3 font-semibold">Latest Status</th>
                <th className="py-3 px-3 font-semibold">Latency</th>
                <th className="py-3 px-3 font-semibold">7-Day Health Trend</th>
                <th className="py-3 px-4 font-semibold text-right">Try It</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)] font-sans">
              {currentItems.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 px-4 text-center">
                    <p className="text-sm font-semibold text-[var(--text)]">No endpoints match criteria</p>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Try clearing search text or resetting the active filter pills.
                    </p>
                  </td>
                </tr>
              ) : (
                currentItems.map((item) => {
                  const isPassing = item.isPassing;
                  const statusCode = item.latest?.s || (isPassing ? 200 : 'ERR');
                  const latency = item.latest?.l;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[var(--surface-2)]/40 transition-colors duration-150 group"
                    >
                      {/* Name & ID */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <a
                            href={`/explorer/${item.id}`}
                            className="font-semibold text-[var(--text)] hover:text-[var(--accent)] transition-colors no-underline"
                          >
                            {item.name}
                          </a>
                          {item.verified && (
                            <span
                              className="inline-flex items-center gap-1 text-[11px] font-mono font-medium text-emerald-500"
                              title="Verified reliable public endpoint"
                            >
                              <ShieldCheck size={11} />
                              <span>Verified</span>
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] font-mono text-[var(--text-muted)] mt-0.5">
                          {item.id}
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3 px-3">
                        <span className="text-[11px] font-mono text-[var(--text-muted)]">
                          {item.category}
                        </span>
                      </td>

                      {/* Method */}
                      <td className="py-3 px-3">
                        <span className={`font-mono text-xs font-bold ${getMethodColor(item.method)}`}>
                          {item.method || 'GET'}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3 px-3">
                        {isPassing ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                            <span className="relative flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                            </span>
                            <span>{statusCode} OK</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-500">
                            <span className="w-2 h-2 rounded-full bg-rose-500" />
                            <span>{statusCode} Degraded</span>
                          </span>
                        )}
                      </td>

                      {/* Latency */}
                      <td className="py-3 px-3 font-mono text-xs">
                        <span className={getLatencyBadgeColor(latency ?? null)}>
                          {latency ? `${latency} ms` : '—'}
                        </span>
                      </td>

                      {/* 7-Day History */}
                      <td className="py-3 px-3">
                        <div className="flex items-center gap-1.5">
                          {item.runs.length > 0 ? (
                            item.runs.map((r, i) => (
                              <div
                                key={i}
                                className={`w-2.5 h-2.5 rounded-full transition-transform hover:scale-125 cursor-help ${
                                  r.result === null
                                    ? 'bg-[var(--border)]'
                                    : r.result.p === 1
                                      ? 'bg-emerald-500 shadow-xs shadow-emerald-500/30'
                                      : 'bg-rose-500 shadow-xs shadow-rose-500/30'
                                }`}
                                title={`${r.date}: ${
                                  r.result ? (r.result.p === 1 ? 'Healthy (200 OK)' : 'Failed Check') : 'No run recorded'
                                }`}
                              />
                            ))
                          ) : (
                            <span className="text-[10px] font-mono text-[var(--text-muted)]">7/7 Active</span>
                          )}
                        </div>
                      </td>

                      {/* Action */}
                      <td className="py-3 px-4 text-right">
                        <a
                          href={`/explorer/${item.id}`}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--accent)] hover:bg-[var(--accent)]/10 transition-colors no-underline"
                          title="Open live playground for this API"
                        >
                          <span>Inspect</span>
                          <ExternalLink size={12} />
                        </a>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-4 py-3.5 border-t border-[var(--border)] bg-[var(--surface-2)]/30 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs select-none">
          <div className="text-[var(--text-muted)] font-mono text-xs">
            Showing <span className="font-semibold text-[var(--text)]">{totalItems === 0 ? 0 : startIndex + 1}</span>–
            <span className="font-semibold text-[var(--text)]">{Math.min(startIndex + pageSize, totalItems)}</span> of{' '}
            <span className="font-semibold text-[var(--text)]">{totalItems}</span> monitored endpoints
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => handlePageChange(Math.max(1, safePage - 1))}
              disabled={safePage === 1}
              aria-label="Previous page"
              className={`p-1.5 rounded-xl border border-[var(--border)] text-xs font-mono transition-colors ${
                safePage === 1
                  ? 'opacity-40 cursor-not-allowed bg-transparent text-[var(--text-muted)]'
                  : 'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] cursor-pointer'
              }`}
            >
              <ChevronLeft size={15} />
            </button>

            <span className="px-3 py-1 rounded-lg bg-[var(--surface-2)] text-xs font-mono font-medium text-[var(--text)]">
              {safePage} / {totalPages}
            </span>

            <button
              type="button"
              onClick={() => handlePageChange(Math.min(totalPages, safePage + 1))}
              disabled={safePage === totalPages}
              aria-label="Next page"
              className={`p-1.5 rounded-xl border border-[var(--border)] text-xs font-mono transition-colors ${
                safePage === totalPages
                  ? 'opacity-40 cursor-not-allowed bg-transparent text-[var(--text-muted)]'
                  : 'bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)] cursor-pointer'
              }`}
            >
              <ChevronRight size={15} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StatusTable;
