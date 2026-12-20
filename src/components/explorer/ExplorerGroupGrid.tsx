import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  ExternalLink,
  Key,
  ShieldCheck,
  Download,
  ArrowRight,
  X,
  Globe,
  Loader2,
  Check,
  ChevronDown,
  ArrowUpDown,
} from 'lucide-react';
import { explorerActions, type ExplorerActiveGroup } from './store';
import type { ExplorerApiItem, ExplorerGroupItem } from './types';
import { getGroupDescription } from './categoryDescriptions';
import { safeExternalHref } from '../../lib/external-link';
import { getRateLimitMetadata } from '../../lib/rateLimits';
import { EmptyPlugFigure } from '../common/EmptyPlugFigure';

interface ExplorerGroupGridProps {
  group: ExplorerActiveGroup;
  collections: ExplorerGroupItem[];
  categories: ExplorerGroupItem[];
  apis: Record<string, ExplorerApiItem>;
}

const ApiCardSkeleton: React.FC = () => (
  <div
    aria-hidden="true"
    className="flex flex-col justify-between rounded-xl border border-[var(--exp-border)] bg-[var(--exp-surface)] p-4 sm:p-5 animate-pulse"
  >
    <div>
      <div className="flex items-start justify-between gap-2.5">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-7 h-7 rounded-md bg-[var(--exp-border)]/70 shrink-0" />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="h-3.5 w-32 max-w-[75%] rounded bg-[var(--exp-border)]/80" />
            <div className="h-2.5 w-20 rounded bg-[var(--exp-border)]/50" />
          </div>
        </div>
        <div className="h-4 w-9 rounded bg-[var(--exp-border)]/60 shrink-0" />
      </div>

      <div className="mt-3.5 space-y-2 min-h-[2.4rem]">
        <div className="h-2.5 w-full rounded bg-[var(--exp-border)]/60" />
        <div className="h-2.5 w-4/5 rounded bg-[var(--exp-border)]/50" />
      </div>
    </div>

    <div className="mt-4 pt-3 border-t border-[var(--exp-border)] flex items-center justify-between gap-2">
      <div className="flex items-center gap-2.5">
        <div className="h-3 w-14 rounded bg-[var(--exp-border)]/60" />
        <div className="h-3 w-10 rounded bg-[var(--exp-border)]/45" />
      </div>
      <div className="h-3 w-12 rounded bg-[var(--exp-border)]/60" />
    </div>
  </div>
);

const ApiCardIcon: React.FC<{ api: ExplorerApiItem }> = ({ api }) => {
  const [sourceIndex, setSourceIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    setSourceIndex(0);
    setLoaded(false);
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

  const iconSources = cleanDomain
    ? [
        `https://icon.horse/icon/${encodeURIComponent(cleanDomain)}`,
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=64`,
      ]
    : [];

  const currentSrc = sourceIndex < iconSources.length ? iconSources[sourceIndex] : '';

  const initials =
    api.name
      .split(/[\s\-_/]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || 'AP';

  if (currentSrc) {
    return (
      <div className="relative w-7 h-7 flex items-center justify-center overflow-hidden shrink-0">
        {!loaded && (
          <span
            aria-hidden="true"
            className="absolute inset-0.5 rounded-md bg-[var(--exp-border)]/55 animate-pulse"
          />
        )}
        <img
          src={currentSrc}
          alt=""
          width={24}
          height={24}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => {
            setLoaded(false);
            setSourceIndex((prev) => prev + 1);
          }}
          className={`w-6 h-6 object-contain transition-opacity duration-200 ${
            loaded ? 'opacity-100' : 'opacity-0'
          }`}
        />
      </div>
    );
  }

  return (
    <div className="w-7 h-7 flex items-center justify-center shrink-0 text-xs font-mono font-bold text-[var(--exp-accent)]">
      {initials}
    </div>
  );
};

export const ExplorerGroupGrid: React.FC<ExplorerGroupGridProps> = ({
  group,
  collections,
  categories,
  apis,
}) => {
  const [query, setQuery] = useState('');
  const [authMode, setAuthMode] = useState<'all' | 'none' | 'key'>('all');
  const [corsOnly, setCorsOnly] = useState(false);
  const [sortMode, setSortMode] = useState<'default' | 'az' | 'za' | 'nokey' | 'cors'>('default');
  const [sortOpen, setSortOpen] = useState(false);
  const sortRef = useRef<HTMLDivElement>(null);
  const [visibleCount, setVisibleCount] = useState(48);
  const [exportStatus, setExportStatus] = useState<'idle' | 'loading' | 'done'>('idle');
  const [isGroupLoading, setIsGroupLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setSortOpen(false);
    };
    if (sortOpen) {
      document.addEventListener('mousedown', onOutside);
      document.addEventListener('keydown', onKey);
    }
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [sortOpen]);

  // Reset local filter & pagination and show crisp minimal skeleton when switching categories/collections
  useEffect(() => {
    setQuery('');
    setAuthMode('all');
    setCorsOnly(false);
    setSortMode('default');
    setSortOpen(false);
    setVisibleCount(48);
    setExportStatus('idle');
    setIsLoadingMore(false);
    setIsGroupLoading(true);

    const timer = setTimeout(() => {
      setIsGroupLoading(false);
    }, 320);

    return () => clearTimeout(timer);
  }, [group.type, group.id]);

  const handleShowMore = () => {
    if (isLoadingMore) return;
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => prev + 60);
      setIsLoadingMore(false);
    }, 360);
  };

  const handleExportPostman = (collectionId: string) => {
    if (exportStatus === 'loading') return;
    setExportStatus('loading');
    setTimeout(() => {
      const link = document.createElement('a');
      link.href = `/exports/${collectionId}.postman.json`;
      link.download = `${collectionId}.postman.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      setExportStatus('done');
      setTimeout(() => setExportStatus('idle'), 1800);
    }, 1500);
  };

  const groupObj = useMemo(() => {
    const list = group.type === 'collection' ? collections : categories;
    return list.find(
      (item) =>
        item.id.toLowerCase() === group.id.toLowerCase() ||
        item.name.toLowerCase() === group.name.toLowerCase()
    );
  }, [group, collections, categories]);

  const groupApis = useMemo(() => {
    if (!groupObj) return [];
    return groupObj.apiIds.map((id) => apis[id]).filter(Boolean);
  }, [groupObj, apis]);

  const filteredApis = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = groupApis.filter((api) => {
      if (authMode === 'none' && (api.auth || '').toLowerCase() !== 'none') return false;
      if (authMode === 'key' && (api.auth || '').toLowerCase() === 'none') return false;
      if (corsOnly && api.cors_expected !== true) return false;
      if (!q) return true;
      return (
        api.name.toLowerCase().includes(q) ||
        (api.description || '').toLowerCase().includes(q) ||
        (api.note || '').toLowerCase().includes(q) ||
        (api.category || '').toLowerCase().includes(q)
      );
    });

    if (sortMode === 'az') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortMode === 'za') {
      return [...list].sort((a, b) => b.name.localeCompare(a.name));
    }
    if (sortMode === 'nokey') {
      return [...list].sort((a, b) => {
        const aNone = (a.auth || '').toLowerCase() === 'none' ? 0 : 1;
        const bNone = (b.auth || '').toLowerCase() === 'none' ? 0 : 1;
        return aNone - bNone || a.name.localeCompare(b.name);
      });
    }
    if (sortMode === 'cors') {
      return [...list].sort((a, b) => {
        const aCors = a.cors_expected === true ? 0 : 1;
        const bCors = b.cors_expected === true ? 0 : 1;
        return aCors - bCors || a.name.localeCompare(b.name);
      });
    }
    return list;
  }, [groupApis, query, authMode, corsOnly, sortMode]);

  const noKeyCount = useMemo(
    () => groupApis.filter((a) => (a.auth || '').toLowerCase() === 'none').length,
    [groupApis]
  );

  const corsCount = useMemo(
    () => groupApis.filter((a) => a.cors_expected === true).length,
    [groupApis]
  );

  const hasActiveFilters = Boolean(query.trim() || authMode !== 'all' || corsOnly || sortMode !== 'default');

  const sortLabels: Record<typeof sortMode, string> = {
    default: 'Sort: Default',
    az: 'Sort: A–Z',
    za: 'Sort: Z–A',
    nokey: 'Sort: No-Key First',
    cors: 'Sort: CORS First',
  };

  const description = getGroupDescription(group.id || group.name);
  const displayedApis = filteredApis.slice(0, visibleCount);
  const remaining = filteredApis.length - displayedApis.length;

  return (
    <div className="flex-1 min-h-0 overflow-y-auto dark-scroll bg-[var(--exp-bg)] text-[var(--exp-text)]">
      <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 pb-24 lg:pb-12">
        {/* Top Header */}
        <div className="flex flex-col gap-4 border-b border-[var(--exp-border)] pb-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[var(--exp-accent)] font-bold">
                <span>{group.type === 'collection' ? 'Collection' : 'Category'}</span>
                <span className="text-[var(--exp-border)]">/</span>
                <span className="text-[var(--exp-muted)]">
                  {groupApis.length} APIs · {noKeyCount} No Key
                </span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-black tracking-tight text-[var(--exp-text)]">
                {groupObj?.name || group.name}
              </h2>
              {description && (
                <p className="text-xs sm:text-sm text-[var(--exp-muted)] max-w-2xl leading-relaxed">
                  {description}
                </p>
              )}
            </div>

            {group.type === 'collection' && groupObj && (
              <div className="hidden lg:block relative group/postman shrink-0 self-start">
                <button
                  type="button"
                  disabled={exportStatus === 'loading'}
                  onClick={() => handleExportPostman(groupObj.id)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[var(--exp-border)] bg-[var(--exp-surface)] text-xs font-medium text-[var(--exp-text)] cursor-pointer outline-none focus:outline-none disabled:cursor-wait select-none"
                >
                  {exportStatus === 'loading' ? (
                    <>
                      <Loader2 size={13} className="animate-spin text-[var(--exp-accent)]" />
                      <span>Preparing v2.1…</span>
                    </>
                  ) : exportStatus === 'done' ? (
                    <>
                      <Check size={13} className="text-emerald-500" />
                      <span>Downloaded</span>
                    </>
                  ) : (
                    <>
                      <Download size={13} />
                      <span>Export Postman v2.1</span>
                    </>
                  )}
                </button>

                {/* Hover Explanatory Tooltip (no hover effect on button itself) */}
                <div
                  role="tooltip"
                  className="pointer-events-none opacity-0 group-hover/postman:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-2 w-72 z-30 rounded-xl border border-[var(--exp-border)] bg-[var(--exp-surface)] p-3.5 shadow-xl text-left"
                >
                  <p className="text-xs font-bold text-[var(--exp-text)] mb-1">
                    Export Postman v2.1 (.postman.json)
                  </p>
                  <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed">
                    Downloads a ready-to-import JSON collection containing all testable endpoints, headers, and{' '}
                    <code className="font-mono text-[var(--exp-text)]">{'{{apiKey}}'}</code> variables from{' '}
                    <strong className="text-[var(--exp-text)]">{groupObj.name}</strong> for Postman, Insomnia, or Bruno.
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Search & Auth Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 pt-1">
            <div className="relative flex-1 max-w-md">
              <Search
                size={14}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--exp-muted)] pointer-events-none"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Search ${groupApis.length} APIs in ${groupObj?.name || group.name}...`}
                className="w-full h-9 pl-9 pr-8 rounded-lg border border-[var(--exp-border)] bg-[var(--exp-surface)] text-xs text-[var(--exp-text)] placeholder:text-[var(--exp-muted)] outline-none focus:outline-none focus:ring-0 focus:border-[var(--exp-border)] transition-colors"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--exp-muted)] hover:text-[var(--exp-text)] cursor-pointer bg-transparent border-0 p-0.5"
                >
                  <X size={13} />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: `All (${groupApis.length})` },
                  { id: 'none', label: `No Key (${noKeyCount})` },
                  { id: 'key', label: `API Key (${groupApis.length - noKeyCount})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setAuthMode(pill.id)}
                  className={`h-9 px-3 rounded-lg border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap outline-none focus:outline-none ${
                    authMode === pill.id
                      ? 'border-transparent bg-[var(--exp-accent)] text-white font-semibold'
                      : 'border-[var(--exp-border)] bg-[var(--exp-surface)] text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
                  }`}
                >
                  {pill.label}
                </button>
              ))}

              {/* Multi-facet CORS Ready Toggle */}
              <button
                type="button"
                onClick={() => setCorsOnly((v) => !v)}
                className={`h-9 px-3 rounded-lg border text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap outline-none focus:outline-none ${
                  corsOnly
                    ? 'border-transparent bg-[var(--exp-accent)] text-white font-semibold'
                    : 'border-[var(--exp-border)] bg-[var(--exp-surface)] text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
                }`}
              >
                <Globe size={12} />
                <span>CORS ({corsCount})</span>
              </button>

              {/* Sort Dropdown */}
              <div ref={sortRef} className="relative">
                <button
                  type="button"
                  onClick={() => setSortOpen((v) => !v)}
                  className="h-9 px-3 rounded-lg border border-[var(--exp-border)] bg-[var(--exp-surface)] text-xs font-medium text-[var(--exp-text)] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap outline-none focus:outline-none"
                >
                  <ArrowUpDown size={12} className="text-[var(--exp-muted)]" />
                  <span>{sortLabels[sortMode]}</span>
                  <ChevronDown
                    size={12}
                    className={`text-[var(--exp-muted)] transition-transform ${sortOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {sortOpen && (
                  <div className="absolute right-0 mt-1.5 w-44 rounded-xl border border-[var(--exp-border)] bg-[var(--exp-surface)] shadow-xl p-1 z-30">
                    {(
                      [
                        { id: 'default', label: 'Default order' },
                        { id: 'az', label: 'Name (A–Z)' },
                        { id: 'za', label: 'Name (Z–A)' },
                        { id: 'nokey', label: 'No-Key first' },
                        { id: 'cors', label: 'CORS Ready first' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setSortMode(opt.id);
                          setSortOpen(false);
                        }}
                        className={`w-full px-2.5 py-1.5 rounded-lg text-left text-xs flex items-center justify-between cursor-pointer ${
                          sortMode === opt.id
                            ? 'bg-[var(--exp-bg)] text-[var(--exp-text)] font-semibold'
                            : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
                        }`}
                      >
                        <span>{opt.label}</span>
                        {sortMode === opt.id && <Check size={12} className="text-[var(--exp-accent)]" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setAuthMode('all');
                    setCorsOnly(false);
                    setSortMode('default');
                  }}
                  className="h-9 px-2 text-xs font-medium text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors cursor-pointer bg-transparent border-0 outline-none"
                >
                  Reset
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Cards Grid */}
        {isGroupLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4" aria-busy="true" aria-label="Loading APIs">
            {Array.from({ length: Math.min(Math.max(groupApis.length, 6), 9) }).map((_, i) => (
              <ApiCardSkeleton key={`sk-${i}`} />
            ))}
          </div>
        ) : displayedApis.length === 0 ? (
          <div className="py-12 px-4 text-center rounded-2xl border border-dashed border-[var(--exp-border)] bg-[var(--exp-surface)]/40 flex flex-col items-center">
            <EmptyPlugFigure size="lg" className="mb-2" />
            <p className="text-sm font-semibold text-[var(--exp-text)]">No matching APIs found.</p>
            <p className="text-xs text-[var(--exp-muted)] mt-1">
              Try clearing your search or switching the auth filter.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setAuthMode('all');
                setCorsOnly(false);
                setSortMode('default');
              }}
              className="mt-4 px-3.5 py-1.5 rounded-lg border border-[var(--exp-border)] bg-[var(--exp-surface)] text-xs font-medium text-[var(--exp-text)] hover:bg-[var(--exp-surface-elevated)] transition-colors cursor-pointer outline-none focus:outline-none"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3.5 sm:gap-4">
              {displayedApis.map((api) => {
                const isNoKey = (api.auth || '').toLowerCase() === 'none';
                const docsHref = safeExternalHref(api.docs);
                const limitMeta = getRateLimitMetadata(api);
                const summary =
                  (api.description || '').trim() ||
                  (api.note || '').trim() ||
                  `Public ${api.category || 'REST'} endpoint ready to test live in Fetchly Explorer.`;

                return (
                  <div
                    key={api.id}
                    role="button"
                    tabIndex={0}
                    onClick={() =>
                      explorerActions.openApi(api.id, true, apis, collections, categories)
                    }
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault();
                        explorerActions.openApi(api.id, true, apis, collections, categories);
                      }
                    }}
                    className="group relative flex flex-col justify-between rounded-xl border border-[var(--exp-border)] bg-[var(--exp-surface)] p-4 sm:p-5 text-left cursor-pointer hover:border-[var(--exp-accent)]/60 transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--exp-accent)]"
                  >
                    <div>
                      {/* Top row: Icon + Name + Method */}
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="flex items-center gap-3 min-w-0">
                          <ApiCardIcon api={api} />
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-[var(--exp-text)] group-hover:text-[var(--exp-accent)] transition-colors truncate">
                              {api.name}
                            </h3>
                            <span className="text-[11px] font-mono text-[var(--exp-muted)] block truncate">
                              {api.category}
                            </span>
                          </div>
                        </div>

                        <span className="px-1.5 py-0.5 rounded bg-[var(--exp-accent)]/10 text-[var(--exp-accent)] font-mono text-[10px] font-bold shrink-0">
                          {api.method || 'GET'}
                        </span>
                      </div>

                      {/* Description */}
                      <p className="mt-3 text-xs text-[var(--exp-muted)] leading-relaxed line-clamp-2 min-h-[2.4rem]">
                        {summary}
                      </p>

                      {/* Rate Limit Summary (single source of truth) */}
                      <div className="mt-2.5 flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--exp-muted)]">
                        <span className="uppercase tracking-wider text-[10px] shrink-0">Limit</span>
                        <span
                          className={`truncate ${limitMeta.hasDocumentedLimit ? 'text-[var(--exp-text)] font-medium' : 'opacity-80'}`}
                          title={limitMeta.rateLimitLabel}
                        >
                          {limitMeta.compactSummary}
                        </span>
                      </div>
                    </div>

                    {/* Footer: Auth + Reference Link + Open indicator */}
                    <div className="mt-4 pt-3 border-t border-[var(--exp-border)] flex items-center justify-between gap-2 text-[11px]">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={`inline-flex items-center gap-1 font-mono font-semibold whitespace-nowrap ${
                            isNoKey ? 'text-emerald-500' : 'text-amber-500'
                          }`}
                        >
                          {isNoKey ? <ShieldCheck size={12} /> : <Key size={12} />}
                          {isNoKey ? 'No Key' : 'API Key'}
                        </span>

                        {api.cors_expected === true && (
                          <span className="inline-flex items-center gap-1 font-mono text-[var(--exp-muted)] whitespace-nowrap">
                            <Globe size={11} />
                            CORS
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        {docsHref && (
                          <a
                            href={docsHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 font-medium text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors"
                            title={`Official docs for ${api.name}`}
                          >
                            <span>Reference</span>
                            <ExternalLink size={11} />
                          </a>
                        )}
                        <span className="inline-flex items-center gap-0.5 font-semibold text-[var(--exp-text)] group-hover:text-[var(--exp-accent)] transition-colors">
                          <span>Open</span>
                          <ArrowRight size={12} className="group-hover:translate-x-0.5 transition-transform" />
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
              {isLoadingMore &&
                Array.from({ length: Math.min(remaining, 6) }).map((_, i) => (
                  <ApiCardSkeleton key={`more-sk-${i}`} />
                ))}
            </div>

            {remaining > 0 && (
              <div className="mt-6 flex justify-center">
                <button
                  type="button"
                  disabled={isLoadingMore}
                  onClick={handleShowMore}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--exp-border)] bg-[var(--exp-surface)] text-xs font-semibold text-[var(--exp-text)] hover:text-[var(--exp-accent)] transition-colors cursor-pointer disabled:cursor-wait outline-none focus:outline-none"
                >
                  {isLoadingMore ? (
                    <>
                      <Loader2 size={13} className="animate-spin text-[var(--exp-accent)]" />
                      <span>Loading more…</span>
                    </>
                  ) : (
                    <span>Show more ({remaining} remaining)</span>
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};
