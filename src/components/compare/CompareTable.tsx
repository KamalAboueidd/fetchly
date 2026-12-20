import React, { useState, useMemo } from 'react';
import {
  ChevronDown,
  ChevronRight,
  ExternalLink,
  ShieldCheck,
  Key,
  Check,
  X,
  Copy,
  Plus,
  ArrowRight,
  Info,
  Play,
  RotateCw,
  CloudSun,
  MapPin,
  TrendingUp,
  Coins,
  Image as ImageIcon,
  Code2,
  Database,
  Rocket,
  Newspaper,
  Gamepad2,
  Music,
  Film,
  Sparkles,
  Layers,
  Activity,
} from 'lucide-react';
import type { ApiEntry } from '../../types/api';
import type { StatusHistory } from '../../lib/status';
import { toneOf, TONE_TEXT_COLORS, TONE_STATUS_LABELS } from '../health';
import { MiniBarsReact, type DayProbe } from './MiniBarsReact';
import { ApiPicker } from './ApiPicker';
import type { LiveBenchmarkResult } from './VerdictLine';
import { getRateLimitMetadata, NOT_PUBLISHED_LABEL } from '../../lib/rateLimits';
import { clsx } from 'clsx';

export const getCategoryIcon = (category: string = '', size = 15) => {
  const cat = (category || '').toLowerCase();
  if (cat.includes('weather')) return <CloudSun size={size} />;
  if (cat.includes('map') || cat.includes('geo')) return <MapPin size={size} />;
  if (cat.includes('crypto')) return <Coins size={size} />;
  if (cat.includes('finance') || cat.includes('market') || cat.includes('stock')) return <TrendingUp size={size} />;
  if (cat.includes('image') || cat.includes('media') || cat.includes('photo')) return <ImageIcon size={size} />;
  if (cat.includes('dev') || cat.includes('tool') || cat.includes('code')) return <Code2 size={size} />;
  if (cat.includes('data') || cat.includes('mock') || cat.includes('json')) return <Database size={size} />;
  if (cat.includes('space') || cat.includes('nasa')) return <Rocket size={size} />;
  if (cat.includes('news') || cat.includes('article')) return <Newspaper size={size} />;
  if (cat.includes('game') || cat.includes('entertainment')) return <Gamepad2 size={size} />;
  if (cat.includes('music') || cat.includes('audio')) return <Music size={size} />;
  if (cat.includes('video') || cat.includes('movie')) return <Film size={size} />;
  if (cat.includes('ai') || cat.includes('machine')) return <Sparkles size={size} />;
  if (cat.includes('health') || cat.includes('medical')) return <Activity size={size} />;
  return <Layers size={size} />;
};

interface CompareTableProps {
  selectedApis: ApiEntry[];
  selectedIds: string[];
  allApis: ApiEntry[];
  statusHistory: StatusHistory;
  liveBenchmarks?: Record<string, LiveBenchmarkResult>;
  onPingSingle?: (api: ApiEntry) => void;
  onSelectApi: (slotIndex: number, newId: string) => void;
  onRemoveSlot: (slotIndex: number) => void;
  onAddSlot: (suggestedId?: string) => void;
  onDropdownOpenChange: (isOpen: boolean) => void;
  showDiffOnly: boolean;
  onShowToast: (message: string) => void;
}

interface TableSection {
  id: string;
  title: string;
  defaultOpen: boolean;
  rows: TableRowDef[];
}

interface TableRowDef {
  id: string;
  label: string;
  sublabel?: string;
  getValueKey: (api: ApiEntry, history: StatusHistory) => string;
  renderCell: (
    api: ApiEntry,
    history: StatusHistory,
    isDifferent: boolean,
    onShowToast: (msg: string) => void
  ) => React.ReactNode;
}

export const CompareTable: React.FC<CompareTableProps> = ({
  selectedApis,
  selectedIds,
  allApis,
  statusHistory,
  liveBenchmarks = {},
  onPingSingle,
  onSelectApi,
  onRemoveSlot,
  onAddSlot,
  onDropdownOpenChange,
  showDiffOnly,
  onShowToast,
}) => {
  // Mobile Bottom Sheet Picker state
  const [mobilePickerSlot, setMobilePickerSlot] = useState<number | null>(null);

  // Desktop Add Slot 3 interactive state (prevents adding random APIs)
  const [isAddingSlot3, setIsAddingSlot3] = useState(false);

  // Collapsible section open/closed state
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    access: true,
    limits: true,
    health: true,
    code: true,
  });

  const toggleSection = (sectionId: string) => {
    setOpenSections((prev) => ({
      ...prev,
      [sectionId]: !prev[sectionId],
    }));
  };

  // Helper to extract probe history for an API
  const getApiProbeData = (apiId: string) => {
    const runs = statusHistory?.runs || [];
    const N = Math.min(7, runs.length);
    const slice = runs.slice(-N);

    const days: DayProbe[] = slice.map((r) => {
      const res = r.results?.[apiId];
      return {
        date: r.date,
        latency: res?.l ?? null,
        ok: res ? res.p === 1 : false,
      };
    });

    const latestRun = runs[runs.length - 1];
    const latestRes = latestRun?.results?.[apiId] || null;

    let medianLatency: number | null = null;
    const latencies = days
      .map((d) => d.latency)
      .filter((l): l is number => typeof l === 'number')
      .sort((a, b) => a - b);

    if (latencies.length > 0) {
      const mid = Math.floor(latencies.length / 2);
      medianLatency =
        latencies.length % 2 !== 0
          ? latencies[mid]
          : Math.round((latencies[mid - 1] + latencies[mid]) / 2);
    }

    return {
      days,
      latestRes,
      medianLatency,
    };
  };

  // Sections and Row Definitions
  const sections: TableSection[] = useMemo(
    () => [
      {
        id: 'access',
        title: 'Access & Authentication',
        defaultOpen: true,
        rows: [
          {
            id: 'endpoint_capabilities',
            label: 'What you can build',
            sublabel: 'Endpoint scope & use case',
            getValueKey: (api) => `${api.description || api.note || ''}-${api.test_url || ''}`,
            renderCell: (api) => {
              const summary =
                api.description ||
                api.note ||
                `Provides ${api.category || 'public'} data via ${api.method || 'GET'} requests.`;
              const endpoint =
                api.test_url ||
                (api.host ? `https://${api.host}/` : '');
              return (
                <div className="space-y-2 min-w-0">
                  <p className="text-xs leading-relaxed text-[var(--text)]">
                    {summary}
                  </p>
                  {endpoint && (
                    <div className="text-[11px] font-mono text-[var(--text-muted)] truncate" title={endpoint}>
                      <span className="text-[var(--accent)] font-semibold mr-1.5">
                        {(api.method || 'GET').toUpperCase()}
                      </span>
                      <span>{endpoint}</span>
                    </div>
                  )}
                  {api.collections && api.collections.length > 0 && (
                    <div className="text-[11px] text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text)]">Best for:</span>{' '}
                      {api.collections.join(' · ')}
                    </div>
                  )}
                </div>
              );
            },
          },
          {
            id: 'category',
            label: 'Category',
            getValueKey: (api) => api.category || '',
            renderCell: (api) => (
              <span className={clsx('font-medium', 'text-xs', 'text-[var(--text)]')}>
                {api.category}
              </span>
            ),
          },
          {
            id: 'key_requirement',
            label: 'Key requirement',
            getValueKey: (api) => api.auth,
            renderCell: (api) => {
              if (api.auth === 'none') {
                return (
                  <span className={clsx('inline-flex', 'items-center', 'gap-1.5', 'text-xs', 'font-semibold', 'text-emerald-600', 'dark:text-emerald-400')}>
                    <ShieldCheck size={14} className="flex-shrink-0" />
                    <span>No key required</span>
                  </span>
                );
              }
              if (api.auth === 'key') {
                return (
                  <span className={clsx('inline-flex', 'items-center', 'gap-1.5', 'text-xs', 'font-semibold', 'text-amber-600', 'dark:text-amber-400')}>
                    <Key size={14} className="flex-shrink-0" />
                    <span>API key required</span>
                  </span>
                );
              }
              return (
                <span className={clsx('text-xs', 'font-medium', 'text-[var(--text)]')}>
                  {api.auth}
                </span>
              );
            },
          },
          {
            id: 'where_key_goes',
            label: 'Where the key goes',
            getValueKey: (api) =>
              api.auth === 'none'
                ? 'none'
                : `${api.key_in || 'unknown'}-${api.key_name || 'unknown'}`,
            renderCell: (api) => {
              if (api.auth === 'none') {
                return (
                  <span className="text-xs text-[var(--text-muted)]">
                    Not required
                  </span>
                );
              }
              if (api.key_in && api.key_name) {
                return (
                  <span className={clsx('font-mono', 'text-xs', 'text-[var(--text)]', 'font-semibold')}>
                    {api.key_in} ({api.key_name})
                  </span>
                );
              }
              if (api.key_in) {
                return (
                  <span className={clsx('font-mono', 'text-xs', 'text-[var(--text)]', 'font-semibold')}>
                    {api.key_in}
                  </span>
                );
              }
              return (
                <span className="text-xs text-[var(--text-muted)]">
                  See provider docs
                </span>
              );
            },
          },
          {
            id: 'get_key',
            label: 'Get a key',
            getValueKey: (api) => (api.auth === 'none' ? 'not-needed' : api.key_signup_url || 'docs'),
            renderCell: (api) => {
              if (api.auth === 'none') {
                return (
                  <span className="text-xs text-[var(--text-muted)]">
                    No signup needed
                  </span>
                );
              }
              if (api.key_signup_url) {
                return (
                  <a
                    href={api.key_signup_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={clsx('inline-flex', 'items-center', 'gap-1.5', 'text-[var(--accent)]', 'hover:underline', 'font-semibold', 'text-xs')}
                  >
                    <span>Developer Portal</span>
                    <ExternalLink size={12} />
                  </a>
                );
              }
              if (api.docs) {
                return (
                  <a
                    href={api.docs}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={clsx('inline-flex', 'items-center', 'gap-1.5', 'text-[var(--accent)]', 'hover:underline', 'font-semibold', 'text-xs')}
                  >
                    <span>Official Docs</span>
                    <ExternalLink size={12} />
                  </a>
                );
              }
              return (
                <span className="text-xs text-[var(--text-muted)]">
                  Provider website
                </span>
              );
            },
          },
          {
            id: 'cors',
            label: 'CORS support',
            getValueKey: (api) => String(api.cors_expected),
            renderCell: (api) => {
              if (api.cors_expected === true) {
                return (
                  <span className={clsx('inline-flex', 'items-center', 'gap-1.5', 'text-xs', 'font-semibold', 'text-emerald-600', 'dark:text-emerald-400')}>
                    <Check size={14} className="text-emerald-600" />
                    <span>Browser ready (CORS OK)</span>
                  </span>
                );
              }
              if (api.cors_expected === false) {
                return (
                  <span className={clsx('inline-flex', 'items-center', 'gap-1.5', 'text-xs', 'font-semibold', 'text-rose-500')}>
                    <X size={14} className="text-rose-500" />
                    <span>No CORS (Server-side only)</span>
                  </span>
                );
              }
              return (
                <span
                  title="CORS headers have not been probed yet"
                  className={clsx('inline-flex', 'items-center', 'gap-1', 'text-xs', 'text-[var(--text-muted)]', 'cursor-help')}
                >
                  <span>Unknown</span>
                  <Info size={11} className="opacity-60" />
                </span>
              );
            },
          },
        ],
      },
      {
        id: 'limits',
        title: 'Rate Limits & Quota',
        defaultOpen: true,
        rows: [
          {
            id: 'free_limit',
            label: 'Rate limit',
            sublabel: 'documented request allowance',
            getValueKey: (api) => getRateLimitMetadata(api).rateLimitLabel,
            renderCell: (api) => {
              const meta = getRateLimitMetadata(api);
              return (
                <div className="space-y-1 min-w-0">
                  <span
                    className={clsx(
                      'text-xs font-mono leading-relaxed block',
                      meta.hasDocumentedLimit
                        ? 'text-[var(--text)] font-semibold'
                        : 'text-[var(--text-muted)]'
                    )}
                  >
                    {meta.rateLimitLabel}
                  </span>
                  {meta.note && (
                    <span className="text-[11px] text-[var(--text-muted)] leading-snug block">
                      {meta.note}
                    </span>
                  )}
                </div>
              );
            },
          },
          {
            id: 'quota',
            label: 'Daily / monthly quota',
            getValueKey: (api) => getRateLimitMetadata(api).quotaLabel,
            renderCell: (api) => {
              const meta = getRateLimitMetadata(api);
              const known = meta.quotaLabel !== NOT_PUBLISHED_LABEL;
              return (
                <span className={clsx('text-xs font-mono', known ? 'text-[var(--text)] font-semibold' : 'text-[var(--text-muted)]')}>
                  {meta.quotaLabel}
                </span>
              );
            },
          },
          {
            id: 'reset_window',
            label: 'Reset window',
            getValueKey: (api) => getRateLimitMetadata(api).resetLabel,
            renderCell: (api) => {
              const meta = getRateLimitMetadata(api);
              const known = meta.resetLabel !== NOT_PUBLISHED_LABEL;
              return (
                <span className={clsx('text-xs font-mono leading-relaxed', known ? 'text-[var(--text)]' : 'text-[var(--text-muted)]')}>
                  {meta.resetLabel}
                </span>
              );
            },
          },
          {
            id: 'rate_scope',
            label: 'Scope',
            sublabel: 'per-IP, per-key, or account',
            getValueKey: (api) => getRateLimitMetadata(api).scopeLabel,
            renderCell: (api) => {
              const meta = getRateLimitMetadata(api);
              const known = meta.scopeLabel !== NOT_PUBLISHED_LABEL;
              return (
                <span className={clsx('text-xs font-mono', known ? 'text-[var(--text)]' : 'text-[var(--text-muted)]')}>
                  {meta.scopeLabel}
                </span>
              );
            },
          },
          {
            id: 'cache_expiry',
            label: 'Cache expiry',
            sublabel: 'provider response TTL',
            getValueKey: (api) => getRateLimitMetadata(api).cacheLabel,
            renderCell: (api) => {
              const meta = getRateLimitMetadata(api);
              return (
                <span className={clsx('text-xs font-mono leading-relaxed', meta.hasDocumentedCache ? 'text-[var(--text)]' : 'text-[var(--text-muted)]')}>
                  {meta.cacheLabel}
                </span>
              );
            },
          },
          {
            id: 'rate_source',
            label: 'Limit source',
            getValueKey: (api) => getRateLimitMetadata(api).sourceUrl || 'none',
            renderCell: (api) => {
              const meta = getRateLimitMetadata(api);
              if (!meta.sourceUrl) {
                return <span className="text-xs text-[var(--text-muted)]">{NOT_PUBLISHED_LABEL}</span>;
              }
              return (
                <div className="space-y-0.5 text-xs font-mono">
                  <a
                    href={meta.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent)] hover:underline font-semibold"
                  >
                    <span>Official docs</span>
                    <ExternalLink size={11} />
                  </a>
                  {meta.lastVerifiedAt && (
                    <div className="text-[10px] text-[var(--text-muted)]">
                      Verified {meta.lastVerifiedAt}
                    </div>
                  )}
                </div>
              );
            },
          },
        ],
      },
      {
        id: 'health',
        title: 'Live Health & Benchmarks',
        defaultOpen: true,
        rows: [
          {
            id: 'live_ping',
            label: 'Live browser ping',
            sublabel: 'Real-time status & latency',
            getValueKey: (api) => {
              const live = liveBenchmarks[api.id];
              if (!live || live.loading) return 'idle';
              return `${live.status}-${live.latencyMs}`;
            },
            renderCell: (api) => {
              const live = liveBenchmarks[api.id];
              if (live?.loading) {
                return (
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--accent)]">
                    <RotateCw size={12} className="animate-spin" />
                    <span>Testing…</span>
                  </span>
                );
              }
              if (live && live.status !== null) {
                const kb =
                  typeof live.sizeBytes === 'number'
                    ? live.sizeBytes >= 1024
                      ? `${(live.sizeBytes / 1024).toFixed(1)} KB`
                      : `${live.sizeBytes} B`
                    : null;
                return (
                  <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-mono">
                    <span
                      className={`font-semibold ${
                        live.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'
                      }`}
                    >
                      HTTP {live.status}
                    </span>
                    {typeof live.latencyMs === 'number' && (
                      <span className="text-[var(--text)] font-bold">{live.latencyMs} ms</span>
                    )}
                    {kb && <span className="text-[var(--text-muted)]">{kb}</span>}
                    {live.viaProxy && (
                      <span className="text-[10px] text-[var(--text-muted)]">proxy</span>
                    )}
                  </div>
                );
              }
              if (live && live.error) {
                return (
                  <span className="text-xs font-mono text-rose-500">
                    {live.error}
                  </span>
                );
              }
              return (
                <button
                  type="button"
                  onClick={() => onPingSingle?.(api)}
                  className="inline-flex items-center gap-1.5 text-xs font-mono font-medium text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors cursor-pointer bg-transparent border-0 p-0"
                >
                  <Play size={11} fill="currentColor" />
                  <span>Ping endpoint</span>
                </button>
              );
            },
          },
          {
            id: 'latest_status',
            label: 'Latest status',
            getValueKey: (api) => {
              const { latestRes } = getApiProbeData(api.id);
              if (!latestRes) return 'none';
              return toneOf(latestRes.l, latestRes.p === 1);
            },
            renderCell: (api) => {
              const { latestRes } = getApiProbeData(api.id);
              if (!latestRes) {
                return (
                  <span
                    title="No live probe recorded"
                    className={clsx('inline-flex', 'items-center', 'gap-1', 'text-xs', 'text-[var(--text-muted)]', 'cursor-help')}
                  >
                    <span>Unknown</span>
                    <Info size={11} className="opacity-60" />
                  </span>
                );
              }

              // Status consistency: toneOf
              const tone = toneOf(latestRes.l, latestRes.p === 1);
              const label = TONE_STATUS_LABELS[tone];
              const textColor = TONE_TEXT_COLORS[tone];

              return (
                <span
                  className={`inline-flex items-center gap-1.5 text-xs font-semibold font-mono ${textColor}`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      tone === 'good'
                        ? 'bg-emerald-500'
                        : tone === 'slow'
                        ? 'bg-amber-400'
                        : 'bg-red-500'
                    }`}
                  />
                  <span>{label}</span>
                </span>
              );
            },
          },
          {
            id: 'latency',
            label: 'Median latency',
            sublabel: 'from edge probes',
            getValueKey: (api) => {
              const { medianLatency, latestRes } = getApiProbeData(api.id);
              return String(medianLatency ?? latestRes?.l ?? 'none');
            },
            renderCell: (api) => {
              const { medianLatency, latestRes } = getApiProbeData(api.id);
              const latency = medianLatency ?? latestRes?.l ?? null;
              if (latency === null) {
                return (
                  <span
                    title="No latency metric recorded"
                    className={clsx('inline-flex', 'items-center', 'gap-1', 'text-xs', 'text-[var(--text-muted)]', 'cursor-help')}
                  >
                    <span>Unknown</span>
                    <Info size={11} className="opacity-60" />
                  </span>
                );
              }

              const tone = toneOf(latency, true);
              const textColor = TONE_TEXT_COLORS[tone];

              return (
                <span
                  className={`font-mono text-xs font-bold ${textColor}`}
                >
                  {latency} ms
                </span>
              );
            },
          },
          {
            id: 'trend_bars',
            label: '7-day health trend',
            sublabel: 'daily probe availability',
            getValueKey: (api) => {
              const { days } = getApiProbeData(api.id);
              return days.map((d) => `${d.ok ? 1 : 0}-${d.latency}`).join(',');
            },
            renderCell: (api) => {
              const { days } = getApiProbeData(api.id);
              return <MiniBarsReact days={days} />;
            },
          },
        ],
      },
      {
        id: 'code',
        title: 'Integration Code',
        defaultOpen: true,
        rows: [
          {
            id: 'snippet',
            label: 'Ready JS Snippet',
            getValueKey: () => 'snippet',
            renderCell: (api, _hist, _isDiff, onToast) => {
              const endpoint =
                api.test_url ||
                (api.host ? `https://${api.host}/` : `https://api.${api.id}.org/data`);

              const handleCopyPerApi = async () => {
                const code = `const res = await fetch(${JSON.stringify(endpoint)});\nconst data = await res.json();\nconsole.log(data);`;
                try {
                  await navigator.clipboard.writeText(code);
                  onToast(`Copied snippet for ${api.name}`);
                } catch {
                  onToast('Failed to copy');
                }
              };

              return (
                <div className="space-y-1.5 min-w-0">
                  <div className={clsx('p-2.5', 'rounded-lg', 'bg-[var(--surface-2)]/80', 'font-mono', 'text-[11px]', 'text-[var(--text)]', 'whitespace-pre-wrap', 'break-all', 'leading-relaxed', 'select-all')}>
                    {`fetch("${endpoint}")`}
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyPerApi}
                    className={clsx('inline-flex', 'items-center', 'gap-1', 'text-[11px]', 'font-semibold', 'text-[var(--accent)]', 'hover:underline', 'cursor-pointer')}
                  >
                    <Copy size={11} />
                    <span>Copy snippet</span>
                  </button>
                </div>
              );
            },
          },
        ],
      },
    ],
    [liveBenchmarks, onPingSingle]
  );

  // Check if a row differs across selected APIs
  const checkRowDifferences = (row: TableRowDef) => {
    if (selectedApis.length < 2) return false;
    const values = selectedApis.map((api) => row.getValueKey(api, statusHistory));
    const firstVal = values[0];
    return values.some((v) => v !== firstVal);
  };

  const getCategoryLabel = (api: ApiEntry, slotIdx: number) => {
    const sameCatApis = selectedApis.filter(
      (a) => (a.category || '').toLowerCase() === (api.category || '').toLowerCase()
    );
    if (sameCatApis.length > 1) {
      const occurrence =
        selectedApis
          .slice(0, slotIdx + 1)
          .filter((a) => (a.category || '').toLowerCase() === (api.category || '').toLowerCase())
          .length;
      return `${api.category} #${occurrence}`;
    }
    return api.category || `API #${slotIdx + 1}`;
  };

  // Build the slots to show (always at least 2 slots, up to 3)
  const slotsToShow: (ApiEntry | null)[] = [];
  if (selectedApis.length === 0) {
    slotsToShow.push(null, null);
  } else if (selectedApis.length === 1) {
    slotsToShow.push(selectedApis[0], null);
  } else {
    slotsToShow.push(...selectedApis);
  }
  if (isAddingSlot3 && slotsToShow.length === 2) {
    slotsToShow.push(null);
  }

  return (
    <div className={clsx('w-full', 'space-y-6')}>
      {/* ─── DESKTOP VIEW (Hidden on Mobile < 768px) ─── */}
      <div className={clsx('hidden', 'md:block', 'rounded-xl', 'border', 'border-[var(--border)]', 'bg-[var(--surface)]')}>
        <div
          role="region"
          aria-label="API Comparison Table"
          tabIndex={0}
          className={clsx('overflow-x-auto', 'dark-scroll', 'focus-visible:outline-none', 'focus-visible:ring-2', 'focus-visible:ring-[var(--accent)]')}
        >
          <table className={clsx('w-full', 'border-collapse', 'text-left', 'text-sm', 'table-fixed', 'min-w-[720px]')}>
            <caption className="sr-only">
              Detailed side-by-side benchmark comparison of selected public APIs.
            </caption>
            <colgroup>
              <col className="w-[220px]" />
              {slotsToShow.map((_, i) => (
                <col key={i} className="min-w-[240px]" />
              ))}
              {slotsToShow.length < 3 && <col className="w-[240px]" />}
            </colgroup>

            {/* STICKY HEADER */}
            <thead className={clsx('sticky', 'top-0', 'z-30', 'bg-[var(--surface)]', 'shadow-[0_1px_0_0_var(--border)]')}>
              <tr className={clsx('border-b', 'border-[var(--border)]', 'bg-[var(--surface-2)]/60')}>
                <th
                  scope="col"
                  className={clsx('p-4', 'sm:p-5', 'text-xs', 'font-semibold', 'uppercase', 'tracking-wider', 'text-[var(--text-muted)]', 'border-r', 'border-[var(--border)]', 'align-top')}
                >
                  <div className="space-y-1">
                    <span>Feature / Property</span>
                    <div className={clsx('text-[11px]', 'font-normal', 'normal-case', 'text-[var(--text-muted)]')}>
                      {selectedApis.length} of 3 slots used
                    </div>
                  </div>
                </th>

                {slotsToShow.map((api, idx) => (
                  <th
                    key={api ? api.id : `empty-slot-${idx}`}
                    scope="col"
                    className={clsx('p-4', 'sm:p-5', 'align-top', 'border-r', 'border-[var(--border)]', 'last:border-r-0', 'bg-[var(--surface)]')}
                  >
                    <div className="space-y-3">
                      {/* Slot Header & Remove */}
                      <div className={clsx('flex', 'items-center', 'justify-between', 'gap-2')}>
                        {api ? (
                          <div className={clsx('flex', 'items-center', 'gap-1.5', 'text-[var(--accent)]', 'font-mono', 'text-[11px]', 'font-semibold', 'uppercase', 'tracking-wider')}>
                            {getCategoryIcon(api.category, 15)}
                            <span>{getCategoryLabel(api, idx)}</span>
                          </div>
                        ) : (
                          <div className={clsx('flex', 'items-center', 'gap-1.5', 'text-[var(--text-muted)]', 'font-mono', 'text-[11px]', 'font-semibold', 'uppercase', 'tracking-wider')}>
                            <span>API #{idx + 1}</span>
                          </div>
                        )}

                        {/* Remove X Button (Rule A2) */}
                        {api && (
                          <div className="relative group/remove">
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedApis.length > 1) {
                                  onRemoveSlot(idx);
                                }
                              }}
                              disabled={selectedApis.length <= 1}
                              aria-disabled={selectedApis.length <= 1}
                              aria-label={
                                selectedApis.length <= 1
                                  ? 'Keep at least one API'
                                  : `Remove ${api.name} from comparison`
                              }
                              className={clsx(
                                'p-1',
                                'rounded-md',
                                'transition-colors',
                                selectedApis.length <= 1
                                  ? 'text-[var(--text-muted)] opacity-30 cursor-not-allowed'
                                  : 'bg-transparent hover:bg-transparent text-[var(--text-muted)] hover:text-rose-500 cursor-pointer'
                              )}
                            >
                              <X size={15} />
                            </button>

                            {/* Downwards tooltip so it is never clipped by top container border */}
                            {selectedApis.length <= 1 && (
                              <div className="absolute top-full mt-1.5 right-0 hidden group-hover/remove:flex items-center justify-center z-50 px-2.5 py-1.5 rounded-xl bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] font-sans text-xs font-semibold whitespace-nowrap shadow-2xl pointer-events-none">
                                Keep at least one API
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Dropdown Selector */}
                      <ApiPicker
                        currentApi={api}
                        slotIndex={idx}
                        allApis={allApis}
                        selectedIds={selectedIds}
                        statusHistory={statusHistory}
                        onSelect={onSelectApi}
                        onOpenChange={onDropdownOpenChange}
                        placeholder={`Choose API #${idx + 1}...`}
                      />

                      {/* Explorer Link (Bold as requested) */}
                      <div className={clsx('pt-0.5', 'min-h-[22px]')}>
                        {api ? (
                          <a
                            href={`/explorer/${api.id}`}
                            className={clsx('inline-flex', 'items-center', 'gap-1.5', 'text-xs', 'font-bold', 'text-[var(--accent)]', 'hover:underline')}
                          >
                            <span>Try in Explorer</span>
                            <ArrowRight size={12} strokeWidth={2.5} />
                          </a>
                        ) : (
                          <span className={clsx('text-[11px]', 'text-[var(--text-muted)]/50', 'italic')}>
                            Select API to compare
                          </span>
                        )}
                      </div>
                    </div>
                  </th>
                ))}

                {/* Slot 3 Add Button (when 3rd slot is not open) */}
                {slotsToShow.length < 3 && (
                  <th
                    scope="col"
                    className={clsx('p-4', 'sm:p-5', 'align-middle', 'bg-[var(--surface)]', 'border-r', 'border-[var(--border)]', 'last:border-r-0')}
                  >
                    <button
                      type="button"
                      onClick={() => setIsAddingSlot3(true)}
                      className="w-full py-3 px-4 rounded-xl border border-dashed border-[var(--border)] hover:border-[var(--accent)] text-[var(--text-muted)] hover:text-[var(--accent)] bg-transparent transition-colors cursor-pointer flex items-center justify-center gap-2 text-xs font-medium"
                    >
                      <Plus size={14} />
                      <span>Add 3rd API</span>
                    </button>
                  </th>
                )}
          
              </tr>
            </thead>

            {/* TABLE BODY SECTIONS */}
            <tbody className={clsx('divide-y', 'divide-[var(--border)]')}>
              {sections.map((section) => {
                const isOpen = openSections[section.id];
                // Filter rows if showDiffOnly is active
                const visibleRows = section.rows.filter((row) => {
                  if (!showDiffOnly) return true;
                  return checkRowDifferences(row);
                });

                if (showDiffOnly && visibleRows.length === 0) {
                  return null;
                }

                return (
                  <React.Fragment key={section.id}>
                    {/* Collapsible Section Header Row */}
                    <tr className={clsx('bg-[var(--surface-2)]/40', 'hover:bg-[var(--surface-2)]/70', 'transition-colors')}>
                      <td
                        colSpan={selectedApis.length + 1 + (selectedApis.length < 3 ? 1 : 0)}
                        className={clsx('px-4', 'py-2.5', 'text-xs', 'font-semibold', 'text-[var(--text)]', 'cursor-pointer', 'select-none')}
                        onClick={() => toggleSection(section.id)}
                      >
                        <div className={clsx('flex', 'items-center', 'justify-between')}>
                          <span className={clsx('flex', 'items-center', 'gap-2', 'uppercase', 'tracking-wider', 'text-[11px]', 'font-mono', 'text-[var(--accent)]')}>
                            <ChevronDown
                              size={14}
                              className={`transition-transform duration-250 ease-in-out ${
                                isOpen ? '' : '-rotate-90'
                              }`}
                            />
                            <span>{section.title}</span>
                          </span>
                        </div>
                      </td>
                    </tr>

                    {/* Smooth Collapsible Section Data Rows */}
                    {visibleRows.map((row) => {
                      const isDiff = checkRowDifferences(row);
                      return (
                        <tr
                          key={row.id}
                          className={clsx('hover:bg-[var(--surface-2)]/25', 'hover:relative', 'hover:z-20')}
                        >
                          <th
                            scope="row"
                            className={clsx('p-0', 'border-r', 'border-[var(--border)]', 'bg-[var(--surface)]', 'align-top')}
                          >
                            <div
                              className={`grid transition-[grid-template-rows,padding,opacity] duration-300 ease-in-out text-xs sm:text-sm text-[var(--text)] ${
                                isOpen
                                  ? 'grid-rows-[1fr] opacity-100 p-4 sm:p-5'
                                  : 'grid-rows-[0fr] opacity-0 p-0 overflow-hidden'
                              }`}
                            >
                              <div className={`${isOpen ? '' : 'overflow-hidden'} space-y-0.5`}>
                                <div className={clsx('font-semibold', 'text-[var(--text)]', 'flex', 'items-center', 'gap-2')}>
                                  <span>{row.label}</span>
                                  {isDiff && (
                                    <span
                                      className="w-1.5 h-1.5 rounded-full bg-[var(--accent)] shrink-0"
                                      title="Differs across selected APIs"
                                    />
                                  )}
                                </div>
                                {row.sublabel && (
                                  <div className={clsx('text-[11px]', 'text-[var(--text-muted)]', 'font-normal', 'leading-tight')}>
                                    {row.sublabel}
                                  </div>
                                )}
                              </div>
                            </div>
                          </th>

                          {slotsToShow.map((api, colIdx) => (
                            <td
                              key={api ? api.id : `empty-td-${colIdx}`}
                              className="p-0 align-top border-r border-[var(--border)] last:border-r-0 bg-[var(--surface)] relative hover:z-30"
                            >
                              <div
                                className={`grid transition-[grid-template-rows,padding,opacity] duration-300 ease-in-out text-xs sm:text-sm text-[var(--text)] ${
                                  isOpen
                                    ? 'grid-rows-[1fr] opacity-100 p-4 sm:p-5'
                                    : 'grid-rows-[0fr] opacity-0 p-0 overflow-hidden'
                                }`}
                              >
                                <div className={isOpen ? 'min-w-0' : 'overflow-hidden'}>
                                  {api ? (
                                    row.renderCell(
                                      api,
                                      statusHistory,
                                      isDiff,
                                      onShowToast
                                    )
                                  ) : (
                                    <span className={clsx('text-[var(--text-muted)]/40', 'text-xs', 'font-mono', 'select-none')}>—</span>
                                  )}
                                </div>
                              </div>
                            </td>
                          ))}

                          {/* Blank filler for column C without dashes */}
                          {slotsToShow.length < 3 && (
                            <td className={clsx('p-0', 'bg-[var(--surface-2)]/10', 'border-r', 'border-[var(--border)]', 'last:border-r-0')}>
                              <div
                                className={`grid transition-[grid-template-rows,padding] duration-300 ease-in-out ${
                                  isOpen
                                    ? 'grid-rows-[1fr] p-4 sm:p-5'
                                    : 'grid-rows-[0fr] p-0 overflow-hidden'
                                }`}
                              >
                                <div className={isOpen ? '' : 'overflow-hidden'} />
                              </div>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ─── MOBILE VIEW (Block / Stacked Layout below 768px) ─── */}
      <div className={clsx('block', 'md:hidden', 'space-y-4')}>
        {/* Sticky Mobile Chips Bar */}
        <div className={clsx('sticky', 'top-0', 'z-30', '-mx-4', 'px-4', 'py-3', 'bg-[var(--bg)]', 'border-b', 'border-[var(--border)]', 'flex', 'items-center', 'gap-2', 'overflow-x-auto', 'shadow-xs')}>
          {selectedApis.map((api, idx) => (
            <button
              key={api.id}
              type="button"
              onClick={() => setMobilePickerSlot(idx)}
              className={clsx('flex', 'items-center', 'gap-1.5', 'px-3', 'py-1.5', 'rounded-xl', 'border', 'border-[var(--border)]', 'bg-[var(--surface)]', 'text-xs', 'font-semibold', 'text-[var(--text)]', 'shadow-xs', 'flex-shrink-0')}
            >
              <span className={clsx('text-[var(--accent)]', 'shrink-0')}>
                {getCategoryIcon(api.category, 13)}
              </span>
              <span className={clsx('truncate', 'max-w-[120px]')}>{api.name}</span>
            </button>
          ))}

          {/* Button to pick slots if fewer than 2 */}
          {selectedApis.length < 2 && (
            <button
              type="button"
              onClick={() => setMobilePickerSlot(selectedApis.length)}
              className={clsx('flex', 'items-center', 'gap-1', 'px-3', 'py-1.5', 'rounded-xl', 'border', 'border-dashed', 'border-[var(--border)]', 'hover:border-[var(--accent)]', 'bg-[var(--surface)]', 'text-xs', 'font-semibold', 'text-[var(--accent)]', 'shadow-xs', 'flex-shrink-0', 'cursor-pointer')}
            >
              <Plus size={13} />
              <span>Choose API #{selectedApis.length + 1}</span>
            </button>
          )}

          {/* Slot C on mobile (hidden if screen width < 360px) */}
          {selectedApis.length >= 2 && selectedApis.length < 3 && (
            <button
              type="button"
              onClick={() => setMobilePickerSlot(selectedApis.length)}
              className={clsx('hidden', 'min-[360px]:flex', 'items-center', 'gap-1', 'px-3', 'py-1.5', 'rounded-xl', 'border', 'border-dashed', 'border-[var(--border)]', 'hover:border-[var(--accent)]', 'bg-[var(--surface)]', 'text-xs', 'font-semibold', 'text-[var(--accent)]', 'shadow-xs', 'flex-shrink-0', 'cursor-pointer')}
            >
              <Plus size={13} />
              <span>+ Add API #3</span>
            </button>
          )}
        </div>

        {/* Mobile Property Blocks Grouped by Section */}
        <div className="space-y-4">
          {sections.map((section) => {
            const isOpen = openSections[section.id];
            const visibleRows = section.rows.filter((row) => {
              if (!showDiffOnly) return true;
              return checkRowDifferences(row);
            });

            if (showDiffOnly && visibleRows.length === 0) return null;

            return (
              <div
                key={section.id}
                className={clsx('rounded-2xl', 'border', 'border-[var(--border)]', 'bg-[var(--surface)]', 'overflow-hidden', 'shadow-xs')}
              >
                {/* Collapsible Mobile Section Title */}
                <button
                  type="button"
                  onClick={() => toggleSection(section.id)}
                  className={clsx('w-full', 'px-4', 'py-3', 'bg-[var(--surface-2)]/50', 'flex', 'items-center', 'justify-between', 'text-xs', 'font-semibold', 'uppercase', 'tracking-wider', 'text-[var(--accent)]', 'font-mono', 'select-none')}
                >
                  <span className={clsx('flex', 'items-center', 'gap-2')}>
                    <ChevronDown
                      size={14}
                      className={`transition-transform duration-250 ease-in-out ${
                        isOpen ? '' : '-rotate-90'
                      }`}
                    />
                    <span>{section.title}</span>
                  </span>
                  <span className={clsx('text-[10px]', 'text-[var(--text-muted)]', 'normal-case', 'font-sans')}>
                    {isOpen ? 'Collapse' : 'Expand'}
                  </span>
                </button>

                {/* Smooth Collapsible Mobile Body */}
                <div
                  className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out overflow-hidden ${
                    isOpen
                      ? 'grid-rows-[1fr] opacity-100'
                      : 'grid-rows-[0fr] opacity-0'
                  }`}
                >
                  <div className={clsx('overflow-hidden', 'divide-y', 'divide-[var(--border)]')}>
                    {visibleRows.map((row) => {
                      const isDiff = checkRowDifferences(row);
                      return (
                        <div key={row.id} className={clsx('p-4', 'space-y-2.5')}>
                          {/* Property Name */}
                          <div className={clsx('flex', 'items-center', 'justify-between')}>
                            <span className={clsx('text-xs', 'font-bold', 'text-[var(--text)]')}>
                              {row.label}
                            </span>
                            {isDiff && (
                              <span className={clsx('text-[10px]', 'font-mono', 'font-medium', 'text-amber-600', 'dark:text-amber-400')}>
                                Differs
                              </span>
                            )}
                          </div>

                          {/* Stacked Values for A, B (and C) */}
                          <div className="space-y-2">
                            {selectedApis.map((api, idx) => (
                              <div
                                key={api.id}
                                className={`flex items-start gap-2.5 p-2.5 rounded-xl bg-[var(--surface-2)]/30 ${
                                  isDiff ? 'bg-amber-500/[0.03] border border-amber-400/20' : ''
                                }`}
                              >
                                {isDiff && (
                                  <span className={clsx('w-1', 'self-stretch', 'my-0.5', 'rounded-full', 'bg-amber-400', 'flex-shrink-0')} />
                                )}
                                <span className={clsx('text-[var(--accent)]', 'shrink-0', 'mt-0.5')}>
                                  {getCategoryIcon(api.category, 14)}
                                </span>
                                <div className={clsx('flex-1', 'min-w-0')}>
                                  <div className={clsx('text-[11px]', 'font-semibold', 'text-[var(--text-muted)]', 'truncate', 'mb-0.5')}>
                                    {api.name}
                                  </div>
                                  <div className="text-xs">
                                    {row.renderCell(api, statusHistory, isDiff, onShowToast)}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Mobile Bottom Sheet Modal */}
      {mobilePickerSlot !== null && (
        <ApiPicker
          isMobileModal={true}
          currentApi={selectedApis[mobilePickerSlot]}
          slotIndex={mobilePickerSlot}
          allApis={allApis}
          selectedIds={selectedIds}
          statusHistory={statusHistory}
          onSelect={onSelectApi}
          onCloseMobileModal={() => setMobilePickerSlot(null)}
        />
      )}
    </div>
  );
};
