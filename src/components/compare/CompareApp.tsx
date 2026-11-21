import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  ExternalLink,
  X,
  Plus,
  ArrowLeftRight,
  ArrowRight,
  ShieldCheck,
  Key,
  Zap,
  Share2,
  Check,
} from 'lucide-react';
import type { ApiEntry } from '../../types/api';
import type { StatusHistory } from '../../lib/status';
import { FetchlyCubeIllustration } from './FetchlyCubeIllustration';
import { CompareApiDropdown } from './CompareApiDropdown';

interface CompareAppProps {
  apis: ApiEntry[];
  statusHistory: StatusHistory;
}

interface RowDefinition {
  id: string;
  label: string;
  sublabel?: string;
  render: (api: ApiEntry, history: StatusHistory) => React.ReactNode;
}

// Popular curated comparisons for rapid 1-click discovery
const POPULAR_PRESETS = [
  {
    name: 'Weather',
    ids: ['open-meteo', 'weatherapi'],
    badge: 'Weather Forecast',
  },
  {
    name: 'Mock Data',
    ids: ['dummyjson', 'jsonplaceholder'],
    badge: 'Prototyping & Tests',
  },
  {
    name: 'Crypto & Markets',
    ids: ['coingecko', 'binance-market-data', 'bitfinex-ticker'],
    badge: 'Live Market Tickers',
  },
  {
    name: 'Media & Visuals',
    ids: ['picsum', 'coffee-api'],
    badge: 'Images & Content',
  },
];

export const CompareApp: React.FC<CompareAppProps> = ({ apis, statusHistory }) => {
  // Map apis by id for fast lookup
  const apiMap = useMemo(() => {
    const map = new Map<string, ApiEntry>();
    for (const a of apis) {
      map.set(a.id, a);
    }
    return map;
  }, [apis]);

  // Group APIs by Category for optgroups
  const { categories, apisByCategory } = useMemo(() => {
    const cats = Array.from(new Set(apis.map((a) => a.category))).sort();
    const grouped: Record<string, ApiEntry[]> = {};
    for (const cat of cats) {
      grouped[cat] = apis
        .filter((a) => a.category === cat)
        .sort((a, b) => a.name.localeCompare(b.name));
    }
    return { categories: cats, apisByCategory: grouped };
  }, [apis]);

  // Read initial query parameter (?ids=a,b,c)
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const queryIds = params
        .get('ids')
        ?.split(',')
        .map((s) => s.trim())
        .filter((id) => apiMap.has(id));

      if (queryIds && queryIds.length > 0) {
        // If user came with 1 API, try to pair with a sibling from the same category for an instant 2-way comparison
        if (queryIds.length === 1) {
          const firstApi = apiMap.get(queryIds[0]);
          if (firstApi) {
            const sibling = apis.find(
              (a) => a.category === firstApi.category && a.id !== firstApi.id
            );
            if (sibling) {
              return [firstApi.id, sibling.id];
            }
          }
        }
        return queryIds.slice(0, 3);
      }
    }
    // Default fallback comparison
    const defaults = ['open-meteo', 'weatherapi'].filter((id) => apiMap.has(id));
    return defaults.length > 0 ? defaults : [apis[0]?.id, apis[1]?.id].filter(Boolean);
  });

  const [copiedLink, setCopiedLink] = useState(false);
  const [showMobileNotice, setShowMobileNotice] = useState(true);

  // Sync URL when selectedIds change
  const syncUrl = useCallback((ids: string[]) => {
    if (typeof window === 'undefined') return;
    const cleanIds = ids.filter(Boolean);
    const newUrl =
      cleanIds.length > 0
        ? `${window.location.pathname}?ids=${encodeURIComponent(cleanIds.join(','))}`
        : window.location.pathname;
    window.history.replaceState(null, '', newUrl);
  }, []);

  // Listen to browser popstate (back/forward navigation)
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const queryIds = params
        .get('ids')
        ?.split(',')
        .map((s) => s.trim())
        .filter((id) => apiMap.has(id));

      if (queryIds && queryIds.length > 0) {
        setSelectedIds(queryIds.slice(0, 3));
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [apiMap]);

  const handleSelectApi = (slotIndex: number, newId: string) => {
    const next = [...selectedIds];
    if (newId) {
      next[slotIndex] = newId;
    } else {
      next.splice(slotIndex, 1);
    }
    const filtered = next.filter(Boolean);
    setSelectedIds(filtered);
    syncUrl(filtered);
  };

  const handleRemoveSlot = (slotIndex: number) => {
    if (selectedIds.length <= 1) return;
    const next = selectedIds.filter((_, idx) => idx !== slotIndex);
    setSelectedIds(next);
    syncUrl(next);
  };

  const handleAddSlot = (suggestedId?: string) => {
    if (selectedIds.length >= 3) return;
    let targetId = suggestedId;
    if (!targetId) {
      // Find an unselected API from the same category as slot 0, or any unselected API
      const firstApi = selectedApis[0];
      const categorySibling = firstApi
        ? apis.find((a) => a.category === firstApi.category && !selectedIds.includes(a.id))
        : null;
      const fallback = apis.find((a) => !selectedIds.includes(a.id));
      targetId = categorySibling?.id || fallback?.id;
    }

    if (targetId) {
      const next = [...selectedIds, targetId];
      setSelectedIds(next);
      syncUrl(next);
    }
  };

  const handleApplyPreset = (presetIds: string[]) => {
    const valid = presetIds.filter((id) => apiMap.has(id)).slice(0, 3);
    if (valid.length > 0) {
      setSelectedIds(valid);
      syncUrl(valid);
    }
  };

  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  // Row definitions in the required strict order:
  // 1. Category
  // 2. Key requirement
  // 3. Where the key goes (key_in + key_name, or "Not applicable")
  // 4. Get a key (link when key_signup_url exists, rel="noopener noreferrer")
  // 5. CORS expected (as noted in the data)
  // 6. Free limit as stored, shown as "Not reviewed yet" when it equals "unverified"
  // 7. Method
  // 8. Docs link
  // 9. Latest automated test (from src/lib/status.ts: Pass or the HTTP status/error, with date) or "Not tested"
  // 10. Passed in last N runs (N = min(7, runs available))
  // 11. Median latency from the recent runs, labeled "measured from GitHub servers"
  const rows: RowDefinition[] = useMemo(
    () => [
      {
        id: 'category',
        label: 'Category',
        render: (api) => (
          <span className="text-xs font-medium text-[var(--text)]">
            {api.category}
          </span>
        ),
      },
      {
        id: 'key_requirement',
        label: 'Key requirement',
        render: (api) => {
          if (api.auth === 'none') {
            return (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <ShieldCheck size={14} className="flex-shrink-0" aria-hidden="true" />
                <span>No key required</span>
              </span>
            );
          }
          if (api.auth === 'key') {
            return (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-600 dark:text-amber-400">
                <Key size={14} className="flex-shrink-0" aria-hidden="true" />
                <span>API key required</span>
              </span>
            );
          }
          return <span className="text-xs font-medium text-[var(--text)]">{api.auth}</span>;
        },
      },
      {
        id: 'where_key_goes',
        label: 'Where the key goes',
        render: (api) => {
          if (api.auth === 'none') {
            return <span className="text-xs text-[var(--text-muted)]">Not applicable</span>;
          }
          if (api.key_in && api.key_name) {
            return (
              <span className="font-mono text-xs text-[var(--text)]">
                {api.key_in} ({api.key_name})
              </span>
            );
          }
          if (api.key_in) {
            return (
              <span className="font-mono text-xs text-[var(--text)]">
                {api.key_in}
              </span>
            );
          }
          return <span className="text-xs text-[var(--text-muted)]">Not applicable</span>;
        },
      },
      {
        id: 'get_key',
        label: 'Get a key',
        render: (api) => {
          if (api.key_signup_url) {
            return (
              <a
                href={api.key_signup_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline font-medium text-xs transition-colors"
              >
                <span>Get key</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            );
          }
          return <span className="text-xs text-[var(--text-muted)]">Not applicable</span>;
        },
      },
      {
        id: 'cors_expected',
        label: 'CORS expected',
        render: (api) => {
          if (api.cors_expected === true) {
            return (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-600 dark:text-emerald-400">
                <Check size={14} className="text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                <span>Yes</span>
              </span>
            );
          }
          if (api.cors_expected === false) {
            return (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text-muted)]">
                <X size={14} className="text-[var(--text-muted)]" aria-hidden="true" />
                <span>No</span>
              </span>
            );
          }
          return <span className="text-xs text-[var(--text-muted)]">Not specified</span>;
        },
      },
      {
        id: 'free_limit',
        label: 'Free limit',
        render: (api) => {
          if (!api.free_limit || api.free_limit === 'unverified') {
            return <span className="text-xs text-[var(--text-muted)]">Not reviewed yet</span>;
          }
          return <span className="text-xs text-[var(--text)] leading-relaxed">{api.free_limit}</span>;
        },
      },
      {
        id: 'method',
        label: 'Method',
        render: (api) => (
          <span className="font-mono text-xs font-semibold text-[var(--text)]">
            {(api.method || 'GET').toUpperCase()}
          </span>
        ),
      },
      {
        id: 'docs',
        label: 'Docs link',
        render: (api) => {
          if (api.docs) {
            return (
              <a
                href={api.docs}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-[var(--accent)] hover:underline font-medium text-xs transition-colors"
              >
                <span>Documentation</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            );
          }
          return <span className="text-xs text-[var(--text-muted)]">—</span>;
        },
      },
      {
        id: 'latest_test',
        label: 'Latest automated test',
        render: (api, history) => {
          const runs = history?.runs || [];
          if (runs.length === 0) {
            return <span className="text-xs text-[var(--text-muted)]">Not tested</span>;
          }
          const latestRun = runs[runs.length - 1];
          const result = latestRun.results?.[api.id];
          if (!result) {
            return <span className="text-xs text-[var(--text-muted)]">Not tested</span>;
          }

          const runDate = latestRun.date;
          if (result.p === 1) {
            return (
              <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text)]">
                <span className="w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                <span>Pass ({runDate})</span>
              </span>
            );
          }
          const failDetail = result.s ? `HTTP ${result.s}` : result.e || 'Failed';
          return (
            <span className="inline-flex items-center gap-1.5 text-xs text-[var(--text)]">
              <span className="w-2 h-2 rounded-full bg-rose-500" aria-hidden="true" />
              <span>
                {failDetail} ({runDate})
              </span>
            </span>
          );
        },
      },
      {
        id: 'passed_last_n',
        label: 'Passed in last N runs',
        render: (api, history) => {
          const runs = history?.runs || [];
          const N = Math.min(7, runs.length);
          if (N === 0) {
            return <span className="text-xs text-[var(--text-muted)]">Not tested</span>;
          }
          const sliceRuns = runs.slice(-N);
          let passCount = 0;
          let ranCount = 0;
          for (const r of sliceRuns) {
            const res = r.results?.[api.id];
            if (res) {
              ranCount++;
              if (res.p === 1) passCount++;
            }
          }
          if (ranCount === 0) {
            return <span className="text-xs text-[var(--text-muted)]">Not tested</span>;
          }
          return (
            <span className="font-mono text-xs text-[var(--text)]">
              {passCount} of {N}
            </span>
          );
        },
      },
      {
        id: 'median_latency',
        label: 'Median latency',
        sublabel: 'measured from GitHub servers',
        render: (api, history) => {
          const runs = history?.runs || [];
          const N = Math.min(7, runs.length);
          if (N === 0) {
            return <span className="text-xs text-[var(--text-muted)]">—</span>;
          }
          const sliceRuns = runs.slice(-N);
          const latencies: number[] = [];
          for (const r of sliceRuns) {
            const res = r.results?.[api.id];
            if (res && typeof res.l === 'number') {
              latencies.push(res.l);
            }
          }
          if (latencies.length === 0) {
            return <span className="text-xs text-[var(--text-muted)]">—</span>;
          }
          latencies.sort((a, b) => a - b);
          const mid = Math.floor(latencies.length / 2);
          const median =
            latencies.length % 2 !== 0
              ? latencies[mid]
              : Math.round((latencies[mid - 1] + latencies[mid]) / 2);

          return (
            <span className="font-mono text-xs font-semibold text-[var(--text)]">
              {median} ms
            </span>
          );
        },
      },
    ],
    []
  );

  const selectedApis = selectedIds
    .map((id) => apiMap.get(id))
    .filter((a): a is ApiEntry => Boolean(a));

  // Category siblings for slot #1 to offer instant 1-click pairings
  const categorySiblings = useMemo(() => {
    if (selectedApis.length === 0) return [];
    const firstCat = selectedApis[0].category;
    return apis
      .filter((a) => a.category === firstCat && !selectedIds.includes(a.id))
      .slice(0, 3);
  }, [selectedApis, selectedIds, apis]);

  return (
    <div className="w-full space-y-8 font-sans">
      {/* Minimal Mobile Top Banner (md:hidden, no emojis, clean dismiss button) */}
      {showMobileNotice && (
        <div className="md:hidden flex items-center justify-between gap-3 p-2.5 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/80 text-xs text-[var(--text-muted)] shadow-xs">
          <p className="leading-snug font-medium text-[var(--text)] text-[11px]">
            Side-by-side comparison is best viewed on a desktop screen.
          </p>
          <button
            type="button"
            onClick={() => setShowMobileNotice(false)}
            className="px-2.5 py-1 rounded-md text-[11px] font-medium text-[var(--text)] bg-[var(--surface)] border border-[var(--border)] hover:bg-[var(--surface-2)] flex-shrink-0 transition-colors"
          >
            Got it
          </button>
        </div>
      )}

      {/* Top Header & Context */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--border)] pb-8">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--accent)] uppercase tracking-wider">
            <ArrowLeftRight size={14} aria-hidden="true" />
            <span>API Comparison Engine</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-[var(--text)]">
            Compare Public APIs
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
            Direct, honest side-by-side comparison of public APIs. Inspect key requirements,
            CORS support, verified limits, and automated health checks without marketing bias.
          </p>
        </div>

        {/* Share Link Action with Fetchly Cube Illustration */}
        <div className="flex flex-col items-center md:items-end gap-2.5 flex-shrink-0">
          <FetchlyCubeIllustration size={92} />
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)] text-xs font-medium shadow-xs transition-all duration-150"
            title="Copy comparison URL to share"
          >
            {copiedLink ? (
              <>
                <Check size={14} className="text-[var(--accent)]" />
                <span className="text-[var(--accent)]">Copied URL!</span>
              </>
            ) : (
              <>
                <Share2 size={14} className="text-[var(--text-muted)]" />
                <span>Share Comparison</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Popular Presets Toolbar */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-medium text-[var(--text-muted)] uppercase tracking-wider">
          <Zap size={13} className="text-[var(--accent)]" aria-hidden="true" />
          <span>Quick Benchmark Presets</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {POPULAR_PRESETS.map((preset) => {
            const isMatch =
              preset.ids.length === selectedIds.length &&
              preset.ids.every((id) => selectedIds.includes(id));
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleApplyPreset(preset.ids)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors duration-150 flex items-center gap-2 ${
                  isMatch
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-sm'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]/60'
                }`}
              >
                <span>{preset.name}</span>
                <span
                  className={`text-[10px] font-normal ${
                    isMatch ? 'text-white/80' : 'text-[var(--text-muted)]'
                  }`}
                >
                  ({preset.badge})
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Sibling Suggestions when 1 or 2 APIs selected */}
      {selectedApis.length < 3 && categorySiblings.length > 0 && (
        <div className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--text)]">
            <span className="text-[var(--text-muted)]">Also in {selectedApis[0].category}:</span>
            <span className="font-medium">Compare with other {selectedApis[0].category} APIs:</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {categorySiblings.map((sibling) => (
              <button
                key={sibling.id}
                type="button"
                onClick={() => handleAddSlot(sibling.id)}
                className="px-2.5 py-1 rounded-md bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)] hover:text-[var(--accent)] text-xs font-medium transition-colors flex items-center gap-1"
              >
                <Plus size={11} />
                <span>{sibling.name}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Comparison Table Container */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-sm">
        <div
          role="region"
          aria-label="API Comparison Table"
          tabIndex={0}
          className="overflow-x-auto dark-scroll focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
        >
          <table className="w-full border-collapse text-left text-sm table-fixed min-w-[720px]">
            <caption className="sr-only">
              Direct comparison of selected public APIs across authentication, CORS, rate limits, and health history.
            </caption>
            <colgroup>
              <col className="w-[190px] sm:w-[230px]" />
              {selectedApis.map((api) => (
                <col key={api.id} className="min-w-[220px]" />
              ))}
              {selectedApis.length < 3 && <col className="w-[180px]" />}
            </colgroup>

            {/* Table Header: Column Selectors */}
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--surface-2)]/60">
                <th
                  scope="col"
                  className="sticky left-0 z-20 bg-[var(--surface-2)] p-4 sm:p-5 text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)] border-r border-[var(--border)]"
                >
                  <div className="space-y-1">
                    <span>Feature / Property</span>
                    <div className="text-[11px] font-normal normal-case text-[var(--text-muted)]">
                      Comparing {selectedApis.length} of 3 APIs
                    </div>
                  </div>
                </th>

                {selectedApis.map((api, idx) => (
                  <th
                    key={api.id}
                    scope="col"
                    className="p-4 sm:p-5 align-top border-r border-[var(--border)] last:border-r-0 bg-[var(--surface)]"
                  >
                    <div className="space-y-3">
                      {/* Slot Header & Remove */}
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="text-[11px] font-mono text-[var(--accent)] font-semibold uppercase">
                            API #{idx + 1}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] font-mono">
                            {api.id}
                          </span>
                        </div>
                        {selectedApis.length > 1 && (
                          <button
                            type="button"
                            onClick={() => handleRemoveSlot(idx)}
                            aria-label={`Remove ${api.name} from comparison`}
                            className="text-[var(--text-muted)] hover:text-rose-500 p-0.5 transition-colors focus-visible:outline-none"
                            title="Remove from comparison"
                          >
                            <X size={14} aria-hidden="true" />
                          </button>
                        )}
                      </div>

                      {/* Modern Styled Dropdown Component with Search, Categories, and Disabled Duplicates */}
                      <CompareApiDropdown
                        currentApi={api}
                        slotIndex={idx}
                        allApis={apis}
                        categories={categories}
                        apisByCategory={apisByCategory}
                        selectedIds={selectedIds}
                        onSelect={handleSelectApi}
                      />

                      {/* Direct Link to Explorer Sandbox */}
                      <div className="pt-0.5">
                        <a
                          href={`/explorer/${api.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--accent)] hover:underline"
                        >
                          <span>Explore in Sandbox</span>
                          <ArrowRight size={12} aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                  </th>
                ))}

                {/* Add API Slot Column if < 3 */}
                {selectedApis.length < 3 && (
                  <th
                    scope="col"
                    className="p-4 sm:p-5 align-middle text-center bg-[var(--surface-2)]/30 border-r border-[var(--border)] last:border-r-0"
                  >
                    <button
                      type="button"
                      onClick={() => handleAddSlot()}
                      className="inline-flex flex-col items-center justify-center gap-2 p-5 w-full rounded-2xl border-2 border-dashed border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--accent)] bg-[var(--surface)] hover:bg-[var(--surface-2)]/50 transition-all cursor-pointer group shadow-sm"
                    >
                      <div className="w-9 h-9 rounded-full bg-[var(--surface-2)] group-hover:bg-[var(--accent)] group-hover:text-white flex items-center justify-center transition-colors">
                        <Plus size={16} aria-hidden="true" />
                      </div>
                      <div className="text-center">
                        <div className="text-xs font-semibold text-[var(--text)] group-hover:text-[var(--accent)]">
                          Add API #{selectedApis.length + 1}
                        </div>
                        <div className="text-[10px] text-[var(--text-muted)] mt-0.5">
                          Compare up to 3
                        </div>
                      </div>
                    </button>
                  </th>
                )}
              </tr>
            </thead>

            {/* Table Body: 11 Rows */}
            <tbody className="divide-y divide-[var(--border)]">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-[var(--surface-2)]/25 transition-colors">
                  <th
                    scope="row"
                    className="sticky left-0 z-10 bg-[var(--surface)] p-4 sm:p-5 text-xs font-medium text-[var(--text)] border-r border-[var(--border)] shadow-[2px_0_4px_-2px_rgba(0,0,0,0.03)]"
                  >
                    <div className="space-y-0.5">
                      <div className="font-semibold text-[var(--text)]">{row.label}</div>
                      {row.sublabel && (
                        <div className="text-[11px] text-[var(--text-muted)] font-normal leading-tight">
                          {row.sublabel}
                        </div>
                      )}
                    </div>
                  </th>

                  {selectedApis.map((api) => (
                    <td
                      key={api.id}
                      className="p-4 sm:p-5 text-xs sm:text-sm text-[var(--text)] align-middle border-r border-[var(--border)] last:border-r-0 bg-[var(--surface)]"
                    >
                      {row.render(api, statusHistory)}
                    </td>
                  ))}

                  {selectedApis.length < 3 && (
                    <td className="p-4 sm:p-5 text-xs text-center text-[var(--text-muted)] bg-[var(--surface-2)]/10">
                      <span className="opacity-40">—</span>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
