import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  Download,
  ChevronLeft,
  ChevronRight,
  X,
  Loader2,
  ArrowRight,
  Check,
} from 'lucide-react';
import { EmptyPlugFigure } from '../common/EmptyPlugFigure';

export interface CollectionApiItem {
  id: string;
  name: string;
  category: string;
  description?: string;
  host?: string;
  auth?: string;
  method?: string;
  cors_expected?: boolean | null;
  test_url?: string | null;
  docs?: string | null;
}

export interface CollectionDataItem {
  id: string;
  name: string;
  tagline: string;
  description: string;
  idealFor: string[];
  count: number;
  apis: CollectionApiItem[];
}

interface CollectionsHubProps {
  collections: CollectionDataItem[];
}

const PAGE_SIZE = 12;

/**
 * Bespoke animated architectural hairline SVG per Collection archetype.
 * Matches Fetchly's minimalist stroke language (#1E2028 + #FC4628 signal dot).
 */
const ArchetypeIllustration: React.FC<{ id: string; active: boolean }> = ({ id, active }) => {
  const stroke = active ? 'var(--text)' : 'var(--text-muted)';
  const accent = 'var(--accent)';

  if (id === 'flutter') {
    // Web & Mobile: Desktop + Phone synced by an animated signal pulse
    return (
      <svg viewBox="0 0 88 52" fill="none" className="w-[74px] h-[44px] shrink-0" aria-hidden="true">
        <rect x="6" y="8" width="40" height="28" rx="4" stroke={stroke} strokeWidth="1.4" />
        <line x1="6" y1="15" x2="46" y2="15" stroke={stroke} strokeWidth="1.2" strokeOpacity="0.45" />
        <rect x="60" y="10" width="20" height="34" rx="4" stroke={stroke} strokeWidth="1.4" />
        <line x1="67" y1="39" x2="73" y2="39" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        <path id="path-flutter" d="M 46 24 C 52 24, 54 24, 60 24" stroke={stroke} strokeWidth="1.2" strokeDasharray="2.5 2.5" />
        <circle r="2.6" fill={accent}>
          <animateMotion dur="2.2s" repeatCount="indefinite" path="M 46 24 L 60 24" />
        </circle>
      </svg>
    );
  }

  if (id === 'booking') {
    // Booking & Travel: Curved route arc between two coordinates
    return (
      <svg viewBox="0 0 88 52" fill="none" className="w-[74px] h-[44px] shrink-0" aria-hidden="true">
        <circle cx="16" cy="34" r="4" stroke={stroke} strokeWidth="1.4" />
        <circle cx="72" cy="18" r="4" stroke={stroke} strokeWidth="1.4" />
        <path d="M 20 32 Q 44 4 68 18" stroke={stroke} strokeWidth="1.3" strokeDasharray="3 3" />
        <circle r="2.8" fill={accent}>
          <animateMotion dur="2.6s" repeatCount="indefinite" path="M 20 32 Q 44 4 68 18" />
        </circle>
      </svg>
    );
  }

  if (id === 'ecommerce') {
    // E-Commerce: Storefront catalog grid + checkout flow dot
    return (
      <svg viewBox="0 0 88 52" fill="none" className="w-[74px] h-[44px] shrink-0" aria-hidden="true">
        <rect x="8" y="10" width="22" height="14" rx="3" stroke={stroke} strokeWidth="1.35" />
        <rect x="8" y="29" width="22" height="14" rx="3" stroke={stroke} strokeWidth="1.35" />
        <rect x="52" y="14" width="28" height="24" rx="4" stroke={stroke} strokeWidth="1.4" />
        <line x1="58" y1="22" x2="74" y2="22" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" />
        <line x1="58" y1="28" x2="68" y2="28" stroke={stroke} strokeWidth="1.2" strokeLinecap="round" strokeOpacity="0.55" />
        <path d="M 30 17 C 40 17, 42 26, 52 26" stroke={stroke} strokeWidth="1.2" strokeDasharray="2.5 2.5" />
        <circle r="2.6" fill={accent}>
          <animateMotion dur="2.4s" repeatCount="indefinite" path="M 30 17 C 40 17, 42 26, 52 26" />
        </circle>
      </svg>
    );
  }

  if (id === 'portfolio') {
    // Portfolio: Live metric bars + orbiting highlight
    return (
      <svg viewBox="0 0 88 52" fill="none" className="w-[74px] h-[44px] shrink-0" aria-hidden="true">
        <rect x="14" y="26" width="10" height="16" rx="2" stroke={stroke} strokeWidth="1.35" />
        <rect x="30" y="18" width="10" height="24" rx="2" stroke={stroke} strokeWidth="1.35" />
        <rect x="46" y="22" width="10" height="20" rx="2" stroke={stroke} strokeWidth="1.35" />
        <rect x="62" y="10" width="10" height="32" rx="2" stroke={accent} strokeWidth="1.4" />
        <circle cx="67" cy="10" r="2.6" fill={accent}>
          <animate attributeName="opacity" values="0.35;1;0.35" dur="2.2s" repeatCount="indefinite" />
        </circle>
      </svg>
    );
  }

  // AI Chatbots: Neural node constellation with animated pulse
  return (
    <svg viewBox="0 0 88 52" fill="none" className="w-[74px] h-[44px] shrink-0" aria-hidden="true">
      <circle cx="20" cy="16" r="4" stroke={stroke} strokeWidth="1.35" />
      <circle cx="20" cy="36" r="4" stroke={stroke} strokeWidth="1.35" />
      <circle cx="48" cy="26" r="5" stroke={stroke} strokeWidth="1.4" />
      <circle cx="72" cy="26" r="4" stroke={accent} strokeWidth="1.4" />
      <line x1="24" y1="18" x2="43" y2="25" stroke={stroke} strokeWidth="1.2" />
      <line x1="24" y1="34" x2="43" y2="27" stroke={stroke} strokeWidth="1.2" />
      <line x1="53" y1="26" x2="68" y2="26" stroke={stroke} strokeWidth="1.2" strokeDasharray="2.5 2.5" />
      <circle r="2.6" fill={accent}>
        <animateMotion dur="2s" repeatCount="indefinite" path="M 24 18 L 48 26 L 68 26" />
      </circle>
    </svg>
  );
};

const ApiRowIcon: React.FC<{ api: CollectionApiItem }> = ({ api }) => {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    setIdx(0);
  }, [api.id]);

  let domain = api.host || '';
  if (api.docs) {
    try {
      domain = new URL(api.docs).hostname;
    } catch {
      // keep host
    }
  } else if (!domain && api.test_url) {
    try {
      domain = new URL(api.test_url).hostname;
    } catch {
      // ignore
    }
  }
  const cleanDomain = domain.replace(/^www\./i, '').trim();
  const sources = cleanDomain
    ? [
        `https://icon.horse/icon/${encodeURIComponent(cleanDomain)}`,
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=64`,
      ]
    : [];

  const src = idx < sources.length ? sources[idx] : '';
  const initials =
    api.name
      .split(/[\s\-_/]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'AP';

  if (src) {
    return (
      <img
        src={src}
        alt=""
        width={20}
        height={20}
        loading="lazy"
        decoding="async"
        onError={() => setIdx((p) => p + 1)}
        className="w-5 h-5 object-contain shrink-0"
      />
    );
  }

  return (
    <span className="w-5 h-5 inline-flex items-center justify-center text-[10px] font-mono font-semibold text-[var(--accent)] shrink-0">
      {initials}
    </span>
  );
};

export const CollectionsHub: React.FC<CollectionsHubProps> = ({ collections }) => {
  const [activeId, setActiveId] = useState<string>(collections[0]?.id || 'flutter');
  const [searchQuery, setSearchQuery] = useState('');
  const [authFilter, setAuthFilter] = useState<'all' | 'none' | 'key'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [exportStatus, setExportStatus] = useState<'idle' | 'loading' | 'done'>('idle');

  const handleExportPostman = () => {
    if (!activeCollection || exportStatus === 'loading') return;
    setExportStatus('loading');
    setTimeout(() => {
      const link = document.createElement('a');
      link.href = `/exports/${activeCollection.id}.postman.json`;
      link.download = `${activeCollection.id}.postman.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setExportStatus('done');
      setTimeout(() => setExportStatus('idle'), 1800);
    }, 1500);
  };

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

  const handleSelectArchetype = (id: string) => {
    setActiveId(id);
    setCurrentPage(1);
    setSearchQuery('');
    setAuthFilter('all');
    setExportStatus('idle');
    if (typeof window !== 'undefined') {
      window.history.replaceState(null, '', `#${id}`);
    }
  };

  const smartMatch = (target: string | undefined | null, query: string): boolean => {
    if (!target) return false;
    const t = target.toLowerCase();
    const q = query.toLowerCase().trim();
    if (t.includes(q)) return true;
    const normTarget = t.replace(/[-_.\s]/g, '');
    const normQuery = q.replace(/[-_.\s]/g, '');
    if (normQuery && normTarget.includes(normQuery)) return true;
    const tokens = q.split(/[-_.\s]+/).filter(Boolean);
    if (tokens.length > 1 && tokens.every((tok) => t.includes(tok) || normTarget.includes(tok))) {
      return true;
    }
    return false;
  };

  const filteredApis = useMemo(() => {
    if (!activeCollection) return [];
    let list = activeCollection.apis;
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
    if (authFilter === 'none') {
      list = list.filter((api) => (api.auth || '').trim().toLowerCase() === 'none');
    } else if (authFilter === 'key') {
      list = list.filter((api) => (api.auth || '').trim().toLowerCase() !== 'none');
    }
    return list;
  }, [activeCollection, searchQuery, authFilter]);

  const totalItems = filteredApis.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / PAGE_SIZE));
  const paginatedApis = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    return filteredApis.slice(start, start + PAGE_SIZE);
  }, [filteredApis, currentPage]);

  const stats = useMemo(() => {
    if (!activeCollection) return { total: 0, noKey: 0, keyReq: 0 };
    const total = activeCollection.apis.length;
    const noKey = activeCollection.apis.filter(
      (a) => (a.auth || '').trim().toLowerCase() === 'none'
    ).length;
    return { total, noKey, keyReq: total - noKey };
  }, [activeCollection]);

  if (!activeCollection) return null;

  return (
    <div className="space-y-10 font-sans">
      {/* 1. Architectural 5-Stack Selector Strip (Unified Hairline Container with Bespoke Animated SVGs) */}
      <div className="rounded-[22px] border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
          {collections.map((col, idx) => {
            const isActive = col.id === activeId;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => handleSelectArchetype(col.id)}
                className={`group relative flex flex-col justify-between p-5 sm:p-6 text-left transition-colors duration-200 cursor-pointer outline-none focus:outline-none select-none ${
                  isActive
                    ? 'bg-[var(--bg)]'
                    : 'bg-[var(--surface)] hover:bg-[var(--bg)]/60'
                }`}
              >
                {/* Top active hairline indicator */}
                <span
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-[2px] transition-colors duration-200 ${
                    isActive ? 'bg-[var(--accent)]' : 'bg-transparent'
                  }`}
                />

                {/* Top Row: Index + Count */}
                <div className="flex items-center justify-between gap-2 w-full mb-4">
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">
                    0{idx + 1}
                  </span>
                  <span
                    className={`font-mono text-[11px] font-semibold ${
                      isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {col.count} APIs
                  </span>
                </div>

                {/* Animated Hairline Micro-Illustration */}
                <div className="my-1">
                  <ArchetypeIllustration id={col.id} active={isActive} />
                </div>

                {/* Stack Name & Tagline */}
                <div className="mt-4">
                  <h2
                    className={`text-[15px] font-semibold tracking-tight leading-snug transition-colors ${
                      isActive ? 'text-[var(--text)]' : 'text-[var(--text)]/80 group-hover:text-[var(--text)]'
                    }`}
                  >
                    {col.name}
                  </h2>
                  <p className="mt-1 text-xs text-[var(--text-muted)] line-clamp-1">
                    {col.tagline}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Active Stack Overview + Minimal Controls */}
      <div className="space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 pb-6 border-b border-[var(--border)]">
          <div className="max-w-2xl space-y-2.5">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <span className="font-medium text-[var(--accent)]">{activeCollection.tagline}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{stats.noKey} zero-key</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono">{stats.keyReq} key-based</span>
            </div>

            <h3 className="text-2xl sm:text-3xl font-medium tracking-[-0.025em] text-[var(--text)] leading-tight">
              {activeCollection.name}
            </h3>

            <p className="text-sm sm:text-[15px] text-[var(--text-muted)] leading-relaxed">
              {activeCollection.description}
            </p>
          </div>

          {/* Actions: Desktop-only Postman Export + Primary Explorer CTA */}
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="hidden lg:block relative group/postman">
              <button
                type="button"
                disabled={exportStatus === 'loading'}
                onClick={handleExportPostman}
                className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-[10px] border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] disabled:cursor-wait select-none cursor-pointer outline-none focus:outline-none"
              >
                {exportStatus === 'loading' ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 text-[var(--accent)] animate-spin shrink-0" />
                    <span>Preparing v2.1…</span>
                  </>
                ) : exportStatus === 'done' ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Downloaded</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    <span>Export Postman v2.1</span>
                  </>
                )}
              </button>

              <div
                role="tooltip"
                className="pointer-events-none opacity-0 group-hover/postman:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-2 w-72 z-30 rounded-xl border border-[var(--border)] bg-[var(--surface)] p-3.5 shadow-xl text-left"
              >
                <p className="text-xs font-semibold text-[var(--text)] mb-1">
                  Export Postman v2.1 (.postman.json)
                </p>
                <p className="text-[11px] text-[var(--text-muted)] leading-relaxed">
                  Downloads a ready-to-import JSON collection with all testable endpoints, headers, and{' '}
                  <code className="font-mono text-[var(--text)]">{'{{apiKey}}'}</code> variables from{' '}
                  <strong className="text-[var(--text)]">{activeCollection.name}</strong> for Postman, Insomnia, or Bruno.
                </p>
              </div>
            </div>

            <a
              href={`/explorer?collection=${encodeURIComponent(activeCollection.id)}`}
              className="inline-flex items-center justify-center gap-2 h-10 px-5 rounded-[10px] bg-[var(--text)] text-[var(--surface)] text-xs font-medium hover:opacity-90 transition-opacity"
            >
              <span>Open in Explorer</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>
        </div>

        {/* 3. Search & Solid Accent Filter Bar (No orange focus border) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)] pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder={`Search ${activeCollection.count} APIs in ${activeCollection.name}...`}
              className="w-full h-10 pl-10 pr-9 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] outline-none focus:outline-none focus:ring-0 focus:border-[var(--border)] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setCurrentPage(1);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer bg-transparent border-0 p-0.5"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 self-start sm:self-auto">
            {(
              [
                { id: 'all', label: `All (${activeCollection.apis.length})` },
                { id: 'none', label: `No Key (${stats.noKey})` },
                { id: 'key', label: `API Key (${stats.keyReq})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setAuthFilter(pill.id);
                  setCurrentPage(1);
                }}
                className={`h-9 px-3.5 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap outline-none focus:outline-none ${
                  authFilter === pill.id
                    ? 'border-transparent bg-[var(--accent)] text-white font-semibold'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {pill.label}
              </button>
            ))}
          </div>
        </div>

        {/* 4. Architectural Hairline API Grid (Zero noisy card clutter) */}
        {totalItems === 0 ? (
          <div className="py-14 px-4 text-center rounded-2xl border border-dashed border-[var(--border)] bg-[var(--surface)]/50 flex flex-col items-center">
            <EmptyPlugFigure size="lg" className="mb-2" />
            <p className="text-sm font-semibold text-[var(--text)]">No matching APIs found</p>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              Try clearing your search or switching the auth filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setAuthFilter('all');
                setCurrentPage(1);
              }}
              className="mt-4 px-4 py-2 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] hover:bg-[var(--surface-2)] transition-colors cursor-pointer outline-none focus:outline-none"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
              {paginatedApis.map((api) => {
                const isNoKey = (api.auth || '').trim().toLowerCase() === 'none';
                return (
                  <a
                    key={api.id}
                    href={`/explorer/${api.id}`}
                    className="group/item relative flex flex-col justify-between p-6 border-b border-r border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--bg)]/60 transition-colors duration-200"
                  >
                    {/* Subtle growing left accent indicator on hover */}
                    <span
                      aria-hidden="true"
                      className="absolute left-0 top-6 h-5 group-hover/item:h-8 w-[3px] rounded-r-full bg-[var(--border)] group-hover/item:bg-[var(--accent)] transition-all duration-200"
                    />

                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <ApiRowIcon api={api} />
                          <div className="min-w-0">
                            <h4 className="text-[15px] font-semibold tracking-tight text-[var(--text)] group-hover/item:translate-x-1 transition-transform duration-200 truncate">
                              {api.name}
                            </h4>
                            <span className="block text-xs text-[var(--text-muted)] truncate">
                              {api.category}
                            </span>
                          </div>
                        </div>

                        <span className="font-mono text-[10px] font-semibold text-[var(--text-muted)] shrink-0 pt-0.5">
                          {isNoKey ? 'No key' : 'API key'}
                        </span>
                      </div>

                      <p className="mt-3 text-[13px] text-[var(--text-muted)] leading-relaxed line-clamp-2 min-h-[2.5rem]">
                        {api.description || 'Verified public API endpoint ready for live testing on Fetchly.'}
                      </p>
                    </div>

                    <div className="mt-5 pt-3 border-t border-[var(--border)]/60 flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[11px] text-[var(--text-muted)] truncate max-w-[170px]" title={api.host}>
                        {api.host || api.id}
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[var(--text)] group-hover/item:text-[var(--accent)] transition-colors shrink-0">
                        <span>Inspect</span>
                        <ArrowRight className="w-3.5 h-3.5 group-hover/item:translate-x-0.5 transition-transform" />
                      </span>
                    </div>
                  </a>
                );
              })}
            </div>
          </div>
        )}

        {/* 5. Minimal Pagination Bar */}
        {totalPages > 1 && (
          <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs text-[var(--text-muted)]">
              Showing <strong className="font-medium text-[var(--text)]">{(currentPage - 1) * PAGE_SIZE + 1}</strong>–
              <strong className="font-medium text-[var(--text)]">
                {Math.min(currentPage * PAGE_SIZE, totalItems)}
              </strong>{' '}
              of <strong className="font-medium text-[var(--text)]">{totalItems}</strong> endpoints
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:bg-[var(--bg)] transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              <span className="font-mono text-xs px-2 text-[var(--text-muted)]">
                {currentPage} / {totalPages}
              </span>

              <button
                type="button"
                disabled={currentPage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                className="inline-flex items-center gap-1 h-8 px-3 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--text)] disabled:opacity-40 disabled:cursor-not-allowed hover:not-disabled:bg-[var(--bg)] transition-colors cursor-pointer"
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
