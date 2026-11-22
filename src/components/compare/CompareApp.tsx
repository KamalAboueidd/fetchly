import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  Zap,
  Plus,
  ArrowLeftRight,
  RotateCcw,
  Monitor,
} from 'lucide-react';
import type { ApiEntry } from '../../types/api';
import type { StatusHistory } from '../../lib/status';
import { FetchlyCubeIllustration } from './FetchlyCubeIllustration';
import { VerdictLine } from './VerdictLine';
import { CopyBar } from './CopyBar';
import { CompareTable } from './CompareTable';

interface CompareAppProps {
  apis: ApiEntry[];
  statusHistory: StatusHistory;
}

// Preset comparisons
const PRESETS = [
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

interface ToastState {
  id: number;
  message: string;
  undoAction?: () => void;
  durationMs: number;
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

  // Find best sibling alternative for an API (prefer same category, no-key, and CORS)
  const findBestSibling = useCallback(
    (sourceApi: ApiEntry, excludeIds: string[]) => {
      const candidates = apis.filter(
        (a) => a.category === sourceApi.category && !excludeIds.includes(a.id)
      );
      if (candidates.length === 0) return null;

      // Score: prefer auth === 'none' (+2) and cors_expected === true (+1)
      candidates.sort((a, b) => {
        let scoreA = (a.auth === 'none' ? 2 : 0) + (a.cors_expected ? 1 : 0);
        let scoreB = (b.auth === 'none' ? 2 : 0) + (b.cors_expected ? 1 : 0);
        return scoreB - scoreA;
      });

      return candidates[0]?.id || null;
    },
    [apis]
  );

  // Initialize selected IDs from URL parameters or defaults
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

    // Direct visit: start from first preset (Open-Meteo & WeatherAPI)
    const preset1 = PRESETS[0].ids.filter((id) => apiMap.has(id));
    if (preset1.length > 0) return preset1;
    return [apis[0]?.id, apis[1]?.id].filter(Boolean);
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

  // Toast notification state
  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  // Show desktop recommendation dialog on mobile once per session (like Explorer)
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
    // Rule A2: Never allow an empty state. At least one API must always remain.
    if (selectedIds.length <= 1) {
      showToast('Keep at least one API');
      return;
    }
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

  // Rule A4: Preset click replaces selection with Undo toast (8 seconds)
  const handleApplyPreset = (presetName: string, presetIds: string[]) => {
    const valid = presetIds.filter((id) => apiMap.has(id)).slice(0, 3);
    if (valid.length === 0) return;

    // Check if current selection was custom / different
    const isDifferent =
      selectedIds.length !== valid.length ||
      selectedIds.some((id, i) => id !== valid[i]);

    if (isDifferent) {
      const previousIds = [...selectedIds];
      setSelectedIds(valid);
      setActivePreset(presetName);
      syncUrl(valid);

      showToast(
        'Replaced your selection',
        () => {
          setSelectedIds(previousIds);
          setActivePreset('Custom');
          syncUrl(previousIds);
        },
        8000
      );
    } else {
      setSelectedIds(valid);
      setActivePreset(presetName);
    }
  };

  // Derived selected API objects
  const selectedApis = selectedIds
    .map((id) => apiMap.get(id))
    .filter((a): a is ApiEntry => Boolean(a));

  // Current category for "More [Category] APIs" strip
  const currentCategory = selectedApis[0]?.category || 'Weather';
  const categorySiblings = useMemo(() => {
    if (!currentCategory) return [];
    return apis
      .filter((a) => a.category === currentCategory && !selectedIds.includes(a.id))
      .slice(0, 5);
  }, [apis, currentCategory, selectedIds]);

  // Rule A7: clicking sibling chip fills first empty slot; if all full (3), replaces #3
  const handleSiblingChipClick = (siblingId: string) => {
    if (selectedIds.length < 3) {
      handleAddSlot(siblingId);
    } else {
      // Replace slot C (#3)
      const next = [selectedIds[0], selectedIds[1], siblingId];
      setSelectedIds(next);
      setActivePreset('Custom');
      syncUrl(next);
    }
  };

  return (
    <div className="w-full space-y-8 font-sans">
      {/* ─── HEADER & CONTEXT ─── */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 border-b border-[var(--border)] pb-8">
        <div className="space-y-3 max-w-2xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--accent)] uppercase tracking-wider font-mono">
            <ArrowLeftRight size={14} aria-hidden="true" />
            <span>API Comparison Engine</span>
          </div>

          <h1 className="text-3xl sm:text-4xl font-normal tracking-tight text-[var(--text)]">
            Compare Public APIs
          </h1>

          {/* Subtitle (Exact copy from E) */}
          <p className="text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
            Side-by-side facts: key requirements, CORS, limits and live health. No marketing.
          </p>
        </div>

        {/* Fetchly Cube Illustration */}
        <div className="hidden md:flex flex-col items-center md:items-end flex-shrink-0">
          <FetchlyCubeIllustration size={92} />
        </div>
      </div>

      {/* ─── START FROM A PRESET (Section E) ─── */}
      <div className="space-y-2.5">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)] uppercase tracking-wider font-mono">
            <Zap size={13} className="text-[var(--accent)]" aria-hidden="true" />
            <span>Start from a preset</span>
          </div>

          <span className="text-xs text-[var(--text-muted)] font-mono">
            {selectedApis.length} of 3 slots used
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => {
            const isMatch = activePreset === preset.name;
            return (
              <button
                key={preset.name}
                type="button"
                onClick={() => handleApplyPreset(preset.name, preset.ids)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all duration-150 flex items-center gap-2 cursor-pointer ${
                  isMatch
                    ? 'border-[var(--accent)] bg-[var(--accent)] text-white shadow-xs'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:bg-[var(--surface-2)]/60'
                }`}
              >
                <span>{preset.name}</span>
                <span
                  className={`text-[10px] font-normal ${
                    isMatch ? 'text-white/85' : 'text-[var(--text-muted)]'
                  }`}
                >
                  ({preset.badge})
                </span>
              </button>
            );
          })}

          {activePreset === 'Custom' && (
            <span className="px-2.5 py-1 rounded-lg text-xs font-mono font-semibold bg-[var(--surface-2)] text-[var(--text-muted)] border border-[var(--border)]">
              Custom selection
            </span>
          )}
        </div>
      </div>

      {/* ─── MORE [CATEGORY] APIS STRIP (Section A7, E) ─── */}
      {categorySiblings.length > 0 && (
        <div className="p-3.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/40 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[var(--text)]">
            <span className="font-semibold">More {currentCategory} APIs:</span>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categorySiblings.map((sibling) => {
              const chipLabel =
                selectedIds.length >= 3 ? `Replace #3 with ${sibling.name}` : sibling.name;
              return (
                <button
                  key={sibling.id}
                  type="button"
                  onClick={() => handleSiblingChipClick(sibling.id)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--surface)] border border-[var(--border)] hover:border-[var(--accent)] text-[var(--text)] hover:text-[var(--accent)] text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
                >
                  <Plus size={11} />
                  <span>{chipLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* ─── TOOLBAR: VERDICT LINE + CONTROLS ─── */}
      <div className="space-y-4">
        {/* Factual Verdict Line (Section C4) */}
        <VerdictLine
          selectedApis={selectedApis}
          statusHistory={statusHistory}
        />

        {/* Table Action Controls Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 pt-1">
          {/* Differences Switch */}
          <label className="inline-flex items-center gap-2.5 text-xs font-semibold text-[var(--text)] cursor-pointer select-none">
            <input
              type="checkbox"
              checked={showDiffOnly}
              onChange={(e) => setShowDiffOnly(e.target.checked)}
              className="sr-only"
            />
            <div
              className={`w-8 h-4 rounded-full transition-colors relative ${
                showDiffOnly ? 'bg-[var(--accent)]' : 'bg-[var(--border)]'
              }`}
            >
              <div
                className={`w-3 h-3 rounded-full bg-white absolute top-0.5 transition-transform ${
                  showDiffOnly ? 'left-4.5' : 'left-0.5'
                }`}
              />
            </div>
            <span>Show differences only</span>
          </label>

          {/* Desktop Copy & Share Bar */}
          <CopyBar
            selectedApis={selectedApis}
            isDropdownOpen={isDropdownOpen}
            onShowToast={showToast}
          />
        </div>
      </div>

      {/* ─── COMPARISON TABLE (Section C & D) ─── */}
      <CompareTable
        selectedApis={selectedApis}
        selectedIds={selectedIds}
        allApis={apis}
        statusHistory={statusHistory}
        onSelectApi={handleSelectApi}
        onRemoveSlot={handleRemoveSlot}
        onAddSlot={handleAddSlot}
        onDropdownOpenChange={setIsDropdownOpen}
        showDiffOnly={showDiffOnly}
        onShowToast={showToast}
      />

      {/* ─── MOBILE STICKY BOTTOM BAR (Section D) ─── */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 p-3 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] shadow-lg flex items-center justify-center">
        <CopyBar
          selectedApis={selectedApis}
          isDropdownOpen={isDropdownOpen}
          onShowToast={showToast}
          className="w-full justify-between"
        />
      </div>

      {/* ─── TOAST NOTIFICATION WITH UNDO (Rule A4, Quality Bar F) ─── */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-6 right-6 z-50 p-3.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-xs font-sans shadow-2xl flex items-center gap-3 animate-in fade-in slide-in-from-bottom-2 duration-200"
        >
          <span className="font-medium">{toast.message}</span>
          {toast.undoAction && (
            <button
              type="button"
              onClick={() => {
                toast.undoAction?.();
                setToast(null);
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-90 cursor-pointer ml-1 shadow-xs"
            >
              <RotateCcw size={12} />
              <span>Undo</span>
            </button>
          )}
        </div>
      )}

      {/* ─── MOBILE DESKTOP RECOMMENDATION DIALOG (Identical to Explorer) ─── */}
      {showDesktopRecommendation && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity duration-200"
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
            {/* Monitor icon without any background box */}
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
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--accent)] text-white text-xs font-semibold hover:opacity-95 active:scale-95 transition-all shadow-md cursor-pointer outline-none"
            >
              Got it, continue on mobile
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
