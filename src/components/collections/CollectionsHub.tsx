import React, { useState, useMemo, useEffect } from 'react';
import {
  Smartphone,
  Compass,
  ShoppingBag,
  Briefcase,
  Bot,
  Download,
  ExternalLink,
  Search,
  X,
  ChevronLeft,
  ChevronRight,
  Layers,
  Loader2,
} from 'lucide-react';

export interface CollectionApiItem {
  id: string;
  name: string;
  category: string;
  description: string;
  host: string;
  test_url: string;
  auth: string;
  cors: boolean;
  collections?: string[];
  free_limit?: string;
  note?: string;
}

export interface CollectionData {
  id: string;
  name: string;
  tagline: string;
  description: string;
  idealFor: string[];
  count: number;
  apis: CollectionApiItem[];
}

interface CollectionsHubProps {
  collections: CollectionData[];
}

const ARCHETYPE_ICONS: Record<string, React.ReactNode> = {
  flutter: <Smartphone className="w-4 h-4 text-emerald-500" />,
  booking: <Compass className="w-4 h-4 text-blue-500" />,
  ecommerce: <ShoppingBag className="w-4 h-4 text-amber-500" />,
  portfolio: <Briefcase className="w-4 h-4 text-purple-500" />,
  'ai-chatbot': <Bot className="w-4 h-4 text-rose-500" />,
};

const PAGE_SIZE = 12;

export const CollectionsHub: React.FC<CollectionsHubProps> = ({ collections }) => {
  const [activeId, setActiveId] = useState<string>(collections[0]?.id || 'flutter');
  const [searchQuery, setSearchQuery] = useState('');
  const [authFilter, setAuthFilter] = useState<'all' | 'none' | 'key'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [isExporting, setIsExporting] = useState(false);

  const handleSearchChange = (val: string) => {
    setSearchQuery(val);
    setCurrentPage(1);
  };

  const handleExportPostman = (e: React.MouseEvent) => {
    e.preventDefault();
    if (isExporting || !activeCollection) return;
    setIsExporting(true);
    setTimeout(() => {
      const link = document.createElement('a');
      link.href = `/exports/${activeCollection.id}.postman.json`;
      link.download = `${activeCollection.id}.postman.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setIsExporting(false);
    }, 2500);
  };

  // Sync with URL hash on load
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '');
      if (hash && collections.some((c) => c.id === hash)) {
        setActiveId(hash);
      }
    }
  }, [collections]);

  const activeCollection = useMemo(() => {
    return collections.find((c) => c.id === activeId) || collections[0];
  }, [collections, activeId]);

  // Reset pagination and query when switching archetypes
  const handleSelectArchetype = (id: string) => {
    setActiveId(id);
    setCurrentPage(1);
    setSearchQuery('');
    setAuthFilter('all');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  // Helper for smart, forgiving search (case-insensitive & hyphen/space/dot-agnostic)
  const smartMatch = (target: string | undefined | null, query: string): boolean => {
    if (!target) return false;
    const t = target.toLowerCase();
    const q = query.toLowerCase().trim();
    if (t.includes(q)) return true;

    // Remove hyphens, underscores, dots, and spaces for normalized comparison
    const normTarget = t.replace(/[-_.\s]/g, '');
    const normQuery = q.replace(/[-_.\s]/g, '');
    if (normQuery && normTarget.includes(normQuery)) return true;

    // Match if all search query tokens appear in target
    const tokens = q.split(/[-_.\s]+/).filter(Boolean);
    if (tokens.length > 1 && tokens.every((tok) => t.includes(tok) || normTarget.includes(tok))) {
      return true;
    }

    return false;
  };

  // Filtered APIs within the active archetype
  const filteredApis = useMemo(() => {
    if (!activeCollection) return [];
    let list = activeCollection.apis;

    // Smart search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.trim();
      list = list.filter(
        (api) =>
          smartMatch(api.name, q) ||
          smartMatch(api.id, q) ||
          smartMatch(api.category, q) ||
          smartMatch(api.description, q) ||
          smartMatch(api.host, q)
      );
    }

    // Auth filter
    if (authFilter === 'none') {
      list = list.filter((api) => api.auth && api.auth.toString().trim().toLowerCase() === 'none');
    } else if (authFilter === 'key') {
      list = list.filter((api) => !api.auth || api.auth.toString().trim().toLowerCase() !== 'none');
    }

    return list;
  }, [activeCollection, searchQuery, authFilter]);

  // Pagination calculation
  const totalItems = filteredApis.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const paginatedApis = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredApis.slice(start, start + PAGE_SIZE);
  }, [filteredApis, currentPage]);

  // Stats calculation for active collection
  const stats = useMemo(() => {
    if (!activeCollection) return { total: 0, noKey: 0, keyReq: 0 };
    const total = activeCollection.apis.length;
    const noKey = activeCollection.apis.filter(
      (a) => a.auth && a.auth.toString().trim().toLowerCase() === 'none'
    ).length;
    return {
      total,
      noKey,
      keyReq: total - noKey,
    };
  }, [activeCollection]);

  const firstApiId = activeCollection?.apis[0]?.id || '';

  return (
    <div className="space-y-8 font-sans">
      {/* 1. Archetype Tabs Navigation (Bold & Clean) */}
      <div className="w-full">
        <div className="flex overflow-x-auto no-scrollbar gap-2 pb-2 sm:grid sm:grid-cols-5 sm:gap-2 sm:pb-0">
          {collections.map((col) => {
            const isActive = col.id === activeId;
            const icon = ARCHETYPE_ICONS[col.id] || <Layers className="w-4 h-4 text-[var(--accent)]" />;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => handleSelectArchetype(col.id)}
                className={`relative flex items-center justify-between gap-3 sm:flex-col sm:items-start p-3 sm:p-4 rounded-xl text-left transition-colors duration-150 outline-none select-none flex-shrink-0 sm:flex-shrink cursor-pointer ${
                  isActive
                    ? 'bg-[var(--surface-2)] text-[var(--text)] font-bold'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface-2)]/50'
                }`}
              >
                <div className="flex items-center gap-2">
                  <span className="flex-shrink-0 flex items-center justify-center">
                    {icon}
                  </span>
                  <span className="text-sm font-bold tracking-tight whitespace-nowrap sm:whitespace-normal">
                    {col.name}
                  </span>
                </div>
                <span className={`font-mono text-xs sm:text-sm whitespace-nowrap flex-shrink-0 font-bold ${isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'}`}>
                  {col.count} APIs
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Active Archetype Control Center */}
      <div className="space-y-8 pt-2">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-6 pb-6 border-b border-[var(--border)]">
          <div className="max-w-2xl">
            <div className="flex items-center gap-2">
              <span className="text-xs sm:text-sm font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
                {activeCollection.tagline}
              </span>
              <span className="text-[var(--border)]">/</span>
              <span className="text-xs sm:text-sm font-mono font-semibold text-[var(--text-muted)]">
                Curated Archetype
              </span>
            </div>

            <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text)]">
              {activeCollection.name}
            </h2>

            <p className="mt-2 text-sm sm:text-base text-[var(--text)] leading-relaxed font-medium">
              {activeCollection.description}
            </p>

            {/* Stack Tags */}
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {activeCollection.idealFor.map((tag) => (
                <span
                  key={tag}
                  className="px-3 py-1 rounded-lg bg-[var(--surface-2)]/60 border border-[var(--border)] text-xs sm:text-sm font-mono font-bold text-[var(--text)]"
                >
                  #{tag}
                </span>
              ))}
            </div>
          </div>

          {/* Quick Actions & Export */}
          <div className="flex flex-col gap-2.5 flex-shrink-0 lg:w-72">
            <div className="flex flex-col gap-2 sm:gap-2.5">
              <div className="hidden lg:block relative group/postman">
                <button
                  type="button"
                  disabled={isExporting}
                  onClick={handleExportPostman}
                  className="w-full inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 sm:h-11 px-3 sm:px-4 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-[var(--text)] text-xs sm:text-sm font-mono font-bold disabled:cursor-wait select-none cursor-pointer outline-none focus:outline-none"
                >
                  {isExporting ? (
                    <>
                      <Loader2 className="w-4 h-4 text-[var(--accent)] spin-loader shrink-0" />
                      <span className="truncate">Preparing v2.1…</span>
                    </>
                  ) : (
                    <>
                      <Download className="w-4 h-4 text-[var(--accent)] shrink-0" />
                      <span className="truncate">Export Postman v2.1</span>
                    </>
                  )}
                </button>

                {/* Hover Explanatory Tooltip */}
                <div
                  role="tooltip"
                  className="pointer-events-none opacity-0 group-hover/postman:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-2 w-72 z-30 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-xl text-left"
                >
                  <p className="text-xs font-bold text-[var(--text)] mb-1">
                    Export Postman v2.1 (.postman.json)
                  </p>
                  <p className="text-[11px] text-[var(--text-muted)] leading-relaxed font-sans font-normal">
                    Downloads a ready-to-import JSON collection with all testable endpoints, headers, and{' '}
                    <code className="font-mono text-[var(--text)]">{'{{apiKey}}'}</code> variables from{' '}
                    <strong className="text-[var(--text)]">{activeCollection.name}</strong> for Postman, Insomnia, or Bruno.
                  </p>
                </div>
              </div>

              <a
                href={`/explorer/${firstApiId}`}
                className="inline-flex items-center justify-center gap-1.5 sm:gap-2 h-10 sm:h-11 px-3 sm:px-4 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-[#111111] text-xs sm:text-sm font-mono font-bold hover:opacity-90 transition-opacity cursor-pointer"
              >
                <span className="truncate">Inspect in Explorer</span>
                <ExternalLink className="w-4 h-4 shrink-0" />
              </a>
            </div>

            {/* Micro Stats (Single line, nowrap, bold) */}
            <div className="pt-2 flex items-center justify-between gap-2 text-xs sm:text-sm font-mono font-bold text-[var(--text)] px-0.5 whitespace-nowrap">
              <span className="whitespace-nowrap">{stats.noKey} Zero-Key</span>
              <span className="text-[var(--border)]">•</span>
              <span className="whitespace-nowrap">{stats.keyReq} Key-Req</span>
              <span className="text-[var(--border)]">•</span>
              <span className="whitespace-nowrap text-[var(--accent)] font-bold">100% Tested</span>
            </div>
          </div>
        </div>

        {/* 3. In-Archetype Search & Filter Bar */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          {/* Instant Search Input (No loader/spinner) */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              placeholder={`Filter in ${activeCollection.name}...`}
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs sm:text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none focus:border-[var(--accent)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Auth Filter Pills */}
          <div className="flex items-center gap-1.5 p-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] self-start sm:self-auto">
            <button
              type="button"
              onClick={() => {
                setAuthFilter('all');
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-mono font-bold transition-colors duration-150 cursor-pointer ${
                authFilter === 'all'
                  ? 'bg-[var(--surface)] text-[var(--text)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              All ({activeCollection.apis.length})
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthFilter('none');
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-mono font-bold transition-colors duration-150 cursor-pointer ${
                authFilter === 'none'
                  ? 'bg-[var(--surface)] text-emerald-600 dark:text-emerald-400 shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              No Key ({stats.noKey})
            </button>

            <button
              type="button"
              onClick={() => {
                setAuthFilter('key');
                setCurrentPage(1);
              }}
              className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-mono font-bold transition-colors duration-150 cursor-pointer ${
                authFilter === 'key'
                  ? 'bg-[var(--surface)] text-amber-600 dark:text-amber-400 shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text)]'
              }`}
            >
              Key Required ({stats.keyReq})
            </button>
          </div>
        </div>

        {/* 4. Curated API Endpoints Grid */}
        {totalItems === 0 ? (
          <div className="py-16 text-center rounded-xl border border-[var(--border)] bg-[var(--bg)]">
            <p className="text-sm sm:text-base text-[var(--text)] font-bold">No endpoints matched your filter</p>
            <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)] font-mono font-medium">
              Try adjusting your search terms or clearing the auth filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setAuthFilter('all');
                setCurrentPage(1);
              }}
              className="mt-4 px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs sm:text-sm font-mono font-bold text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {paginatedApis.map((api) => {
              const isNoKey = api.auth && api.auth.toString().trim().toLowerCase() === 'none';
              return (
                <div
                  key={api.id}
                  className="rounded-xl border border-[var(--border)] bg-[var(--bg)] p-5 flex flex-col justify-between hover:bg-[var(--surface-2)]/60 transition-colors duration-150 group shadow-xs"
                >
                  <div>
                    {/* Header: Title + Category + Auth */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <a
                          href={`/explorer/${api.id}`}
                          className="font-bold text-base text-[var(--text)] group-hover:text-[var(--accent)] transition-colors truncate block"
                        >
                          {api.name}
                        </a>
                        <span className="inline-block mt-0.5 text-xs font-mono font-semibold text-[var(--text-muted)]">
                          {api.category}
                        </span>
                      </div>

                      <span
                        className={`text-xs sm:text-sm font-mono font-bold flex-shrink-0 ${
                          isNoKey ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'
                        }`}
                      >
                        {isNoKey ? 'No Key' : 'Key Req'}
                      </span>
                    </div>

                    {/* Description */}
                    <p className="mt-2.5 text-sm text-[var(--text)] line-clamp-2 leading-relaxed font-medium">
                      {api.description || 'Public API endpoint tested and verified on Fetchly.'}
                    </p>
                  </div>

                  {/* Card Bottom: Host + Inspect link */}
                  <div className="mt-4 pt-3 border-t border-[var(--border)] flex items-center justify-between text-xs font-mono font-bold text-[var(--text)]">
                    <span className="truncate max-w-[140px]" title={api.host}>
                      {api.host}
                    </span>
                    <a
                      href={`/explorer/${api.id}`}
                      className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[var(--accent)] hover:underline font-bold"
                    >
                      <span>Inspect</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* 5. Pagination Bar */}
        {totalPages > 1 && (
          <div className="pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs sm:text-sm font-mono text-[var(--text-muted)] font-medium">
              Showing <strong className="text-[var(--text)]">{(currentPage - 1) * PAGE_SIZE + 1}</strong> to{' '}
              <strong className="text-[var(--text)]">
                {Math.min(currentPage * PAGE_SIZE, totalItems)}
              </strong>{' '}
              of <strong className="text-[var(--text)]">{totalItems}</strong> APIs
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs sm:text-sm font-mono font-bold text-[var(--text)] disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:bg-[var(--surface-2)] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              <span className="text-xs sm:text-sm font-mono font-bold px-2 text-[var(--text-muted)]">
                Page {currentPage} of {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs sm:text-sm font-mono font-bold text-[var(--text)] disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:bg-[var(--surface-2)] transition-colors cursor-pointer"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
