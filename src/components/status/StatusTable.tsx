import React, { useState, useMemo, useRef, useEffect } from 'react';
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
  ChevronDown,
  Check,
} from 'lucide-react';
import { toneOf, TONE_TEXT_COLORS, type HealthTone } from '../health';
import { MiniBars, type DayProbe } from '../MiniBars';
import { normalizeExplorerSearchText } from '../explorer/searchUtils';

interface CustomDropdownProps {
  value: string;
  onChange: (val: string) => void;
  options: { label: string; value: string }[];
  placeholder?: string;
  width?: string;
}

const CustomDropdown: React.FC<CustomDropdownProps> = ({
  value,
  onChange,
  options,
  placeholder,
  width = 'w-48',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsOpen(false);
    };

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const selectedOption = options.find((o) => o.value === value);
  const displayLabel = selectedOption ? selectedOption.label : placeholder || value;

  return (
    <div ref={dropdownRef} className="relative inline-block text-left">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--surface)] hover:bg-[var(--surface-2)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)] transition-colors cursor-pointer select-none"
      >
        <span className="truncate max-w-[130px]">{displayLabel}</span>
        <ChevronDown
          size={12}
          className={`text-[var(--text-muted)] transition-transform duration-200 shrink-0 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      {isOpen && (
        <div
          className={`absolute right-0 mt-1.5 ${width} max-h-64 overflow-y-auto rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-1.5 z-50 backdrop-blur-xl dark-scroll`}
        >
          {options.map((opt) => {
            const isSelected = opt.value === value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => {
                  onChange(opt.value);
                  setIsOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-semibold text-left transition-colors cursor-pointer border-0 ${
                  isSelected
                    ? 'bg-[var(--accent)] text-white font-bold'
                    : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                }`}
              >
                <span className="truncate">{opt.label}</span>
                {isSelected && <Check size={12} className="shrink-0 ml-2" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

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
  history?: DayProbe[];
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

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    items.forEach((i) => {
      if (i.category) set.add(i.category);
    });
    return Array.from(set).sort();
  }, [items]);

  const categoryOptions = useMemo(
    () => [
      { label: 'All Categories', value: 'all' },
      ...categories.map((c) => ({ label: c, value: c })),
    ],
    [categories]
  );

  const sortOptions = [
    { label: 'Name (A-Z)', value: 'name' },
    { label: 'Fastest (Latency ↑)', value: 'latency-asc' },
    { label: 'Slowest (Latency ↓)', value: 'latency-desc' },
  ];

  // Filter and sort items
  const filteredItems = useMemo(() => {
    const rawQ = searchQuery.trim();
    const normQ = normalizeExplorerSearchText(rawQ);
    const words = rawQ.split(/\s+/).map(normalizeExplorerSearchText).filter(Boolean);

    return items
      .filter((item) => {
        // Status filter
        if (filterType === 'passing' && !item.isPassing) return false;
        if (filterType === 'failing' && item.isPassing) return false;
        if (filterType === 'noauth' && (item.auth || '').toLowerCase() !== 'none') return false;
        if (filterType === 'cors' && !item.cors_expected) return false;

        // Category filter
        if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;

        // Search query (ignores case, dashes, dots, underscores, spaces, and symbols)
        if (!normQ) return true;
        const nameNorm = normalizeExplorerSearchText(item.name);
        const idNorm = normalizeExplorerSearchText(item.id);
        const catNorm = normalizeExplorerSearchText(item.category || '');
        if (nameNorm.includes(normQ) || idNorm.includes(normQ) || catNorm.includes(normQ)) {
          return true;
        }
        if (words.length > 1) {
          const fullNorm = `${nameNorm} ${idNorm} ${catNorm}`;
          return words.every((w) => fullNorm.includes(w));
        }
        return false;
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
      {/* Search & Filter Toolbar (Sitting directly on page, no outer card border) */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 py-1 bg-transparent">
        {/* Search Input */}
        <div className="relative flex-1 min-w-[220px]">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Filter by API name, ID, category..."
            className="w-full pl-9 pr-8 py-2 rounded-xl text-xs bg-[var(--surface)] border border-[var(--border)] text-[var(--text)] placeholder-[var(--text-muted)]/70 focus:outline-none focus:border-[var(--accent)] transition-colors"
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
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors border whitespace-nowrap ${
              filterType === 'all'
                ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-xs'
                : 'bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] border-[var(--border)]'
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
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors border whitespace-nowrap ${
              filterType === 'noauth'
                ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-xs'
                : 'bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] border-[var(--border)]'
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
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition-colors border whitespace-nowrap ${
              filterType === 'cors'
                ? 'bg-[var(--accent)] text-white border-[var(--accent)] shadow-xs'
                : 'bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] border-[var(--border)]'
            }`}
          >
            CORS Ready
          </button>
        </div>

        {/* Category & Sort Custom Dropdowns */}
        <div className="flex items-center gap-2 shrink-0">
          <CustomDropdown
            value={selectedCategory}
            onChange={(val) => {
              setSelectedCategory(val);
              setCurrentPage(1);
            }}
            options={categoryOptions}
            width="w-56"
          />

          <CustomDropdown
            value={sortBy}
            onChange={(val) => setSortBy(val as any)}
            options={sortOptions}
            width="w-52"
          />
        </div>
      </div>

      {/* Main Table Presentation (Desktop Table + Mobile Cards) */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-xs">
        {/* Desktop Table View (hidden on mobile, visible md and up) */}
        <div className="hidden md:block overflow-x-auto dark-scroll">
          <table className="w-full text-left text-xs border-collapse">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-2)]/40 text-[11px] font-mono text-[var(--text-muted)] uppercase tracking-wider select-none">
              <tr>
                <th className="py-3 px-4 font-semibold">Endpoint & API</th>
                <th className="py-3 px-3 font-semibold">Category</th>
                <th className="py-3 px-3 font-semibold">Method</th>
                <th className="py-3 px-3 font-semibold">Latest Status</th>
                <th className="py-3 px-3 font-semibold text-right">Latency</th>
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
                currentItems.map((item, rowIndex) => {
                  const isPassing = item.isPassing;
                  const latency = item.latest?.l ?? null;
                  const tone = toneOf(latency, isPassing);

                  let statusLabel = '200 OK';
                  let dotColor = 'bg-emerald-500';

                  if (tone === 'slow') {
                    statusLabel = 'Slow';
                    dotColor = 'bg-amber-400';
                  } else if (tone === 'bad') {
                    statusLabel = 'Degraded';
                    dotColor = 'bg-red-500';
                  } else if (tone === 'none') {
                    statusLabel = 'No Data';
                    dotColor = 'bg-slate-300 dark:bg-slate-600';
                  }

                  const openDown = rowIndex < 2;

                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[var(--surface-2)]/40 transition-colors duration-150 group hover:relative hover:z-20"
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
                        <span className={`inline-flex items-center gap-1.5 text-xs font-semibold ${TONE_TEXT_COLORS[tone]}`}>
                          <span className={`w-2 h-2 rounded-full ${dotColor} shrink-0`} />
                          <span>{statusLabel}</span>
                        </span>
                      </td>

                      {/* Latency (Right-aligned and mono) */}
                      <td className="py-3 px-3 font-mono text-xs text-right">
                        <span className={TONE_TEXT_COLORS[tone]}>
                          {latency !== null ? `${latency} ms` : '—'}
                        </span>
                      </td>

                      {/* 7-Day Health Trend (MiniBars) */}
                      <td className="py-3 px-3">
                        <MiniBars days={item.history} openDown={openDown} />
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

        {/* Mobile View: Clean Native Cards (block md:hidden) */}
        <div className="block md:hidden divide-y divide-[var(--border)]">
          {currentItems.length === 0 ? (
            <div className="py-12 px-4 text-center">
              <p className="text-sm font-semibold text-[var(--text)]">No endpoints match criteria</p>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Try clearing search text or resetting the active filter pills.
              </p>
            </div>
          ) : (
            currentItems.map((item) => {
              const isPassing = item.isPassing;
              const latency = item.latest?.l ?? null;
              const tone = toneOf(latency, isPassing);

              let statusLabel = '200 OK';
              let dotColor = 'bg-emerald-500';

              if (tone === 'slow') {
                statusLabel = 'Slow';
                dotColor = 'bg-amber-400';
              } else if (tone === 'bad') {
                statusLabel = 'Degraded';
                dotColor = 'bg-red-500';
              } else if (tone === 'none') {
                statusLabel = 'No Data';
                dotColor = 'bg-slate-300 dark:bg-slate-600';
              }

              return (
                <div key={item.id} className="p-3.5 space-y-2.5">
                  {/* Top Line: Name + Badges + Status & Latency */}
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <a
                          href={`/explorer/${item.id}`}
                          className="font-bold text-xs text-[var(--text)] hover:text-[var(--accent)] transition-colors no-underline truncate"
                        >
                          {item.name}
                        </a>
                        {item.verified && (
                          <span className="inline-flex items-center gap-0.5 text-[10px] font-mono font-medium text-emerald-500">
                            <ShieldCheck size={10} />
                            <span>Verified</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)] mt-0.5">
                        <span className={`font-mono font-bold text-[10px] ${getMethodColor(item.method)}`}>
                          {item.method || 'GET'}
                        </span>
                        <span>•</span>
                        <span className="truncate">{item.category}</span>
                      </div>
                    </div>

                    {/* Status & Latency */}
                    <div className="text-right shrink-0">
                      <div className={`inline-flex items-center gap-1 text-xs font-bold ${TONE_TEXT_COLORS[tone]}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${dotColor}`} />
                        <span>{statusLabel}</span>
                      </div>
                      <div className={`text-[11px] font-mono ${TONE_TEXT_COLORS[tone]} mt-0.5`}>
                        {latency !== null ? `${latency} ms` : '—'}
                      </div>
                    </div>
                  </div>

                  {/* Bottom Line: 7-Day Trend + Inspect Link */}
                  <div className="flex items-center justify-between pt-1 border-t border-[var(--border)]/40">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono text-[var(--text-muted)]">7-Day:</span>
                      <MiniBars days={item.history} openDown={false} />
                    </div>

                    <a
                      href={`/explorer/${item.id}`}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent)] hover:underline no-underline"
                    >
                      <span>Inspect</span>
                      <ExternalLink size={11} />
                    </a>
                  </div>
                </div>
              );
            })
          )}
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

            <span className="px-2 py-1 text-xs font-mono font-medium text-[var(--text)]">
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
