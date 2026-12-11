import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Play,
  RotateCw,
  RotateCcw,
  Monitor,
} from 'lucide-react';
import type { ApiEntry } from '../../types/api';
import type { StatusHistory } from '../../lib/status';
import { PROXY_URL } from '../../config';
import { VerdictLine, type LiveBenchmarkResult } from './VerdictLine';
import { CopyBar } from './CopyBar';
import { CompareTable } from './CompareTable';

interface CompareAppProps {
  apis: ApiEntry[];
  statusHistory: StatusHistory;
}

// Verified high-signal preset comparisons
const PRESETS = [
  {
    name: 'Weather',
    ids: ['open-meteo', 'weatherapi'],
  },
  {
    name: 'Mock Data',
    ids: ['dummyjson', 'jsonplaceholder'],
  },
  {
    name: 'Crypto',
    ids: ['coingecko', 'binance-market-data', 'bitfinex-ticker'],
  },
  {
    name: 'Dev Tools',
    ids: ['github-rest', 'npm-registry', 'pypi-json'],
  },
  {
    name: 'Science',
    ids: ['spacex-api', 'nasa-apod'],
  },
];

const DEFAULT_COMPARE_IDS = ['open-meteo', 'weatherapi'];

interface ToastState {
  id: number;
  message: string;
  undoAction?: () => void;
  durationMs: number;
}

async function runSingleBenchmark(api: ApiEntry): Promise<LiveBenchmarkResult> {
  const rawUrl = api.test_url || (api.host ? `https://${api.host}/` : '');
  if (!rawUrl) {
    return {
      loading: false,
      ok: false,
      status: null,
      latencyMs: null,
      sizeBytes: null,
      error: 'No test endpoint',
    };
  }

  const targetUrl = rawUrl.replace(/ /g, '%20');

  // Helper to time a fetch request
  const timedFetch = async (url: string, viaProxy: boolean): Promise<LiveBenchmarkResult> => {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 9000);
    const t0 = performance.now();
    try {
      const res = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
      });
      const text = await res.text();
      const latencyMs = Math.round(performance.now() - t0);
      const sizeBytes = new TextEncoder().encode(text).length;
      return {
        loading: false,
        ok: res.ok,
        status: res.status,
        latencyMs,
        sizeBytes,
        viaProxy,
      };
    } finally {
      clearTimeout(timer);
    }
  };

  // Try direct fetch if CORS is expected; fallback to Fetchly proxy
  if (api.cors_expected !== false) {
    try {
      return await timedFetch(targetUrl, false);
    } catch {
      // Fallback to proxy below
    }
  }

  try {
    const proxiedUrl = `${PROXY_URL}?url=${encodeURIComponent(targetUrl)}`;
    return await timedFetch(proxiedUrl, true);
  } catch {
    return {
      loading: false,
      ok: false,
      status: null,
      latencyMs: null,
      sizeBytes: null,
      viaProxy: true,
      error: 'Request timed out',
    };
  }
}

export const CompareApp: React.FC<CompareAppProps> = ({ apis, statusHistory }) => {
  // Map apis by id for fast lookup
  const apiMap = useMemo(() => {
    const map = new Map<string, ApiEntry>();
    for (const a of apis) {
      map.set(a.id, a);
    }
    return map;
  }, [apis]);

  // Initialize selected IDs from URL parameters or sensible default preset
  const [selectedIds, setSelectedIds] = useState<string[]>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);

      // Support ?a=...&b=...&c=... and fallback to ?ids=...
      const a = params.get('a');
      const b = params.get('b');
      const c = params.get('c');
      const idsParam = params.get('ids');

      const urlList: string[] = [];
      if (a && apiMap.has(a)) urlList.push(a);
      if (b && apiMap.has(b)) urlList.push(b);
      if (c && apiMap.has(c)) urlList.push(c);

      if (urlList.length === 0 && idsParam) {
        const parsed = idsParam
          .split(',')
          .map((s) => s.trim())
          .filter((id) => apiMap.has(id));
        urlList.push(...parsed);
      }

      if (urlList.length > 0) {
        // If coming from an API page with only 1 API, auto-suggest #2 = closest alternative
        if (urlList.length === 1) {
          const firstApi = apiMap.get(urlList[0]);
          if (firstApi) {
            const siblingId = apis
              .filter((x) => x.category === firstApi.category && x.id !== firstApi.id)
              .sort((x, y) => {
                const sx = (x.auth === 'none' ? 2 : 0) + (x.cors_expected ? 1 : 0);
                const sy = (y.auth === 'none' ? 2 : 0) + (y.cors_expected ? 1 : 0);
                return sy - sx;
              })[0]?.id;

            if (siblingId) {
              return [firstApi.id, siblingId];
            }
          }
        }
        return urlList.slice(0, 3);
      }
    }

    // Direct visit: load a clean default comparison immediately
    const defaults = DEFAULT_COMPARE_IDS.filter((id) => apiMap.has(id));
    if (defaults.length >= 2) return defaults;
    return apis.slice(0, 2).map((a) => a.id);
  });

  // Active preset tracker ('Weather', 'Mock Data', etc. or 'Custom')
  const [activePreset, setActivePreset] = useState<string | 'Custom'>(() => {
    const match = PRESETS.find(
      (p) =>
        p.ids.length === selectedIds.length &&
        p.ids.every((id) => selectedIds.includes(id))
    );
    return match ? match.name : 'Custom';
  });

  // Switch for "Show differences only"
  const [showDiffOnly, setShowDiffOnly] = useState(false);

  // Dropdown open tracking to satisfy Rule B
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  // Live benchmark state
  const [liveBenchmarks, setLiveBenchmarks] = useState<Record<string, LiveBenchmarkResult>>({});
  const [isBenchmarking, setIsBenchmarking] = useState(false);

  // Toast notification state
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Show desktop recommendation dialog on mobile once per session
  const [showDesktopRecommendation, setShowDesktopRecommendation] = useState(false);
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isMobile = window.innerWidth < 1024;
      const dismissed = sessionStorage.getItem('fetchly_compare_desktop_hint_dismissed');
      if (isMobile && !dismissed) {
        setShowDesktopRecommendation(true);
      }
    }
  }, []);

  const showToast = useCallback(
    (message: string, undoAction?: () => void, durationMs = 3500) => {
      if (toastTimeoutRef.current) {
        clearTimeout(toastTimeoutRef.current);
      }
      setToast({
        id: Date.now(),
        message,
        undoAction,
        durationMs,
      });

      toastTimeoutRef.current = setTimeout(() => {
        setToast(null);
      }, durationMs);
    },
    []
  );

  // URL sync helper: updates ?a=...&b=...&c=...
  const syncUrl = useCallback((ids: string[]) => {
    if (typeof window === 'undefined') return;
    const clean = ids.filter(Boolean);
    const params = new URLSearchParams();
    if (clean[0]) params.set('a', clean[0]);
    if (clean[1]) params.set('b', clean[1]);
    if (clean[2]) params.set('c', clean[2]);

    const newUrl =
      clean.length > 0
        ? `${window.location.pathname}?${params.toString()}`
        : window.location.pathname;

    window.history.replaceState(null, '', newUrl);
  }, []);

  // Back / Forward (popstate) browser history handling
  useEffect(() => {
    const onPopState = () => {
      const params = new URLSearchParams(window.location.search);
      const a = params.get('a');
      const b = params.get('b');
      const c = params.get('c');
      const idsParam = params.get('ids');

      const urlList: string[] = [];
      if (a && apiMap.has(a)) urlList.push(a);
      if (b && apiMap.has(b)) urlList.push(b);
      if (c && apiMap.has(c)) urlList.push(c);

      if (urlList.length === 0 && idsParam) {
        const parsed = idsParam
          .split(',')
          .map((s) => s.trim())
          .filter((id) => apiMap.has(id));
        urlList.push(...parsed);
      }

      if (urlList.length > 0) {
        setSelectedIds(urlList.slice(0, 3));
      }
    };

    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [apiMap]);

  // Slot manipulation actions
  const handleSelectApi = (slotIndex: number, newId: string) => {
    const next = [...selectedIds];
    next[slotIndex] = newId;
    const filtered = next.filter(Boolean);
    setSelectedIds(filtered);
    setActivePreset('Custom');
    syncUrl(filtered);
  };

  const handleRemoveSlot = (slotIndex: number) => {
    const next = selectedIds.filter((_, idx) => idx !== slotIndex);
    setSelectedIds(next);
    setActivePreset('Custom');
    syncUrl(next);
  };

  const handleAddSlot = (suggestedId?: string) => {
    if (selectedIds.length >= 3 || !suggestedId) return;
    const next = [...selectedIds, suggestedId];
    setSelectedIds(next);
    setActivePreset('Custom');
    syncUrl(next);
  };

  // Preset click replaces selection with Undo toast
  const handleApplyPreset = (presetName: string, presetIds: string[]) => {
    const valid = presetIds.filter((id) => apiMap.has(id)).slice(0, 3);
    if (valid.length === 0) return;

    const isDifferent =
      selectedIds.length !== valid.length ||
      selectedIds.some((id, i) => id !== valid[i]);

    if (isDifferent) {
      const previousIds = [...selectedIds];
      setSelectedIds(valid);
      setActivePreset(presetName);
      syncUrl(valid);

      showToast(
        `Switched to ${presetName}`,
        () => {
          setSelectedIds(previousIds);
          setActivePreset('Custom');
          syncUrl(previousIds);
        },
        6000
      );
    } else {
      setSelectedIds(valid);
      setActivePreset(presetName);
    }
  };

  // Derived selected API objects
  const selectedApis = useMemo(
    () =>
      selectedIds
        .map((id) => apiMap.get(id))
        .filter((a): a is ApiEntry => Boolean(a)),
    [selectedIds, apiMap]
  );

  // Run live benchmark across all selected APIs simultaneously
  const handleRunLiveBenchmark = async () => {
    if (selectedApis.length === 0 || isBenchmarking) return;
    setIsBenchmarking(true);

    setLiveBenchmarks((prev) => {
      const next = { ...prev };
      for (const api of selectedApis) {
        next[api.id] = {
          loading: true,
          ok: null,
          status: null,
          latencyMs: null,
          sizeBytes: null,
        };
      }
      return next;
    });

    await Promise.all(
      selectedApis.map(async (api) => {
        const result = await runSingleBenchmark(api);
        setLiveBenchmarks((prev) => ({ ...prev, [api.id]: result }));
      })
    );

    setIsBenchmarking(false);
  };

  const handlePingSingle = async (api: ApiEntry) => {
    setLiveBenchmarks((prev) => ({
      ...prev,
      [api.id]: {
        loading: true,
        ok: null,
        status: null,
        latencyMs: null,
        sizeBytes: null,
      },
    }));
    const result = await runSingleBenchmark(api);
    setLiveBenchmarks((prev) => ({ ...prev, [api.id]: result }));
  };

  return (
    <div className="w-full space-y-8 font-sans">
      {/* ─── CLEAN EDITORIAL HEADER ─── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-2">
        <div className="space-y-2.5 max-w-2xl">
          <div className="text-[11px] font-mono font-semibold uppercase tracking-[0.14em] text-[var(--accent)]">
            Side-by-Side Comparison · {apis.length.toLocaleString()} APIs
          </div>

          <h1 className="text-3xl sm:text-4xl lg:text-[42px] font-normal tracking-[-0.03em] leading-[1.1] text-[var(--text)]">
            Compare Public APIs
          </h1>

          <p className="text-sm sm:text-[15px] text-[var(--text-muted)] leading-relaxed">
            Inspect authentication, CORS headers, rate limits, and live latency side by side before writing a line of integration code.
          </p>
        </div>

        {/* Live Benchmark Trigger */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleRunLiveBenchmark}
            disabled={isBenchmarking || selectedApis.length === 0}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer border-0"
          >
            {isBenchmarking ? (
              <>
                <RotateCw size={13} className="animate-spin" />
                <span>Benchmarking…</span>
              </>
            ) : (
              <>
                <Play size={12} fill="currentColor" />
                <span>Run Live Benchmark</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ─── QUICK PRESETS & CONTROLS BAR ─── */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        {/* Hairline Preset Tabs */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] mr-1.5">
            Presets
          </span>
          {PRESETS.map((preset) => {
            const isMatch = activePreset === preset.name;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleApplyPreset(preset.name, preset.ids)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors duration-150 cursor-pointer border ${
                  isMatch
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white'
                    : 'border-[var(--border)] bg-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {preset.name}
              </button>
            );
          })}
        </div>

        {/* Right Controls: Diff Switch + Share */}
        <div className="flex flex-wrap items-center gap-4">
          <label className="inline-flex items-center gap-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text)] cursor-pointer select-none transition-colors">
            <input
              type="checkbox"
              checked={showDiffOnly}
              onChange={(e) => setShowDiffOnly(e.target.checked)}
              className="sr-only"
            />
            <div
              className={`w-7 h-4 rounded-full transition-colors relative ${
                showDiffOnly ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
              }`}
            >
              <div
                className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-transform ${
                  showDiffOnly ? 'translate-x-3.5' : 'translate-x-0.5'
                }`}
              />
            </div>
            <span>Differences only</span>
          </label>

          <CopyBar
            selectedApis={selectedApis}
            isDropdownOpen={isDropdownOpen}
            onShowToast={showToast}
          />
        </div>
      </div>

      {/* ─── CARDLESS HAIRLINE SUMMARY STRIP ─── */}
      <VerdictLine
        selectedApis={selectedApis}
        statusHistory={statusHistory}
        liveBenchmarks={liveBenchmarks}
      />

      {/* ─── COMPARISON MATRIX ─── */}
      <CompareTable
        selectedApis={selectedApis}
        selectedIds={selectedIds}
        allApis={apis}
        statusHistory={statusHistory}
        liveBenchmarks={liveBenchmarks}
        onPingSingle={handlePingSingle}
        onSelectApi={handleSelectApi}
        onRemoveSlot={handleRemoveSlot}
        onAddSlot={handleAddSlot}
        onDropdownOpenChange={setIsDropdownOpen}
        showDiffOnly={showDiffOnly}
        onShowToast={showToast}
      />

      {/* ─── TOAST NOTIFICATION WITH UNDO ─── */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 p-3.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-xs font-sans shadow-xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <span className="font-medium">{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                setToast(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer ml-1"
            >
              <RotateCcw size={12} />
              <span>Undo</span>
            </button>
          )}
        </div>
      )}

      {/* ─── MOBILE DESKTOP RECOMMENDATION DIALOG ─── */}
      {showDesktopRecommendation && (
        <div
          className="fixed inset-0 z-[100] h-[100dvh] w-screen flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="compare-desktop-rec-title"
        >
          <div
            className="fixed inset-0"
            onClick={() => {
              sessionStorage.setItem('fetchly_compare_desktop_hint_dismissed', '1');
              setShowDesktopRecommendation(false);
            }}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-sm rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl flex flex-col items-center text-center z-10 animate-in fade-in zoom-in-95 duration-200">
            <div className="text-[var(--accent)] mb-3 flex items-center justify-center">
              <Monitor size={30} />
            </div>
            <h3
              id="compare-desktop-rec-title"
              className="text-base font-bold text-[var(--text)] mb-2 font-sans tracking-tight"
            >
              Best Experienced on Desktop
            </h3>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed mb-5 font-sans">
              Comparing API features, live latencies, and code snippets side-by-side is best experienced on desktop screens.
            </p>
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem('fetchly_compare_desktop_hint_dismissed', '1');
                setShowDesktopRecommendation(false);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-95 active:scale-95 transition-all cursor-pointer outline-none"
            >
              Got it, continue on mobile
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
