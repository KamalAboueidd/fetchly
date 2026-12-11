import React from 'react';
import type { ApiEntry } from '../../types/api';
import type { StatusHistory } from '../../lib/status';
import { ShieldCheck, Key, Globe, Zap } from 'lucide-react';

export interface LiveBenchmarkResult {
  loading: boolean;
  ok: boolean | null;
  status: number | null;
  latencyMs: number | null;
  sizeBytes: number | null;
  viaProxy?: boolean;
  error?: string;
}

interface VerdictLineProps {
  selectedApis: ApiEntry[];
  statusHistory: StatusHistory;
  liveBenchmarks?: Record<string, LiveBenchmarkResult>;
}

function getMedianLatency(apiId: string, statusHistory: StatusHistory): number | null {
  const runs = statusHistory?.runs || [];
  const N = Math.min(7, runs.length);
  if (N === 0) return null;
  const sliceRuns = runs.slice(-N);
  const latencies: number[] = [];
  for (const r of sliceRuns) {
    const res = r.results?.[apiId];
    if (res && typeof res.l === 'number') {
      latencies.push(res.l);
    }
  }
  if (latencies.length === 0) return null;
  latencies.sort((a, b) => a - b);
  const mid = Math.floor(latencies.length / 2);
  return latencies.length % 2 !== 0
    ? latencies[mid]
    : Math.round((latencies[mid - 1] + latencies[mid]) / 2);
}

export const VerdictLine: React.FC<VerdictLineProps> = ({
  selectedApis,
  statusHistory,
  liveBenchmarks = {},
}) => {
  if (selectedApis.length === 0) return null;

  const items = selectedApis.map((api) => {
    const live = liveBenchmarks[api.id];
    const median = getMedianLatency(api.id, statusHistory);
    const effectiveLatency =
      live && !live.loading && live.ok && typeof live.latencyMs === 'number'
        ? live.latencyMs
        : median;

    return {
      api,
      live,
      effectiveLatency,
      isLive: Boolean(live && !live.loading && live.ok && typeof live.latencyMs === 'number'),
    };
  });

  // Identify fastest API when >= 2 have measured latency
  const measured = items.filter((i) => typeof i.effectiveLatency === 'number');
  let fastestId: string | null = null;
  if (measured.length >= 2) {
    measured.sort((a, b) => (a.effectiveLatency ?? 999999) - (b.effectiveLatency ?? 999999));
    if (measured[0].effectiveLatency !== measured[1].effectiveLatency) {
      fastestId = measured[0].api.id;
    }
  }

  return (
    <div
      role="region"
      aria-label="Comparison factual summary"
      className="border-y border-[var(--border)] grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]"
      style={
        selectedApis.length === 2
          ? undefined
          : undefined
      }
    >
      {items.map(({ api, live, effectiveLatency, isLive }) => {
        const isFastest = fastestId === api.id;
        return (
          <div
            key={api.id}
            className="py-4 sm:px-5 first:sm:pl-0 last:sm:pr-0 flex flex-col gap-1.5 min-w-0"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[var(--text)] truncate">
                {api.name}
              </span>
              {isFastest && (
                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold uppercase tracking-wider text-[var(--accent)] shrink-0">
                  <Zap size={10} />
                  <span>Fastest</span>
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1 text-xs font-mono text-[var(--text-muted)]">
              <span
                className={`inline-flex items-center gap-1 ${
                  api.auth === 'none'
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-amber-600 dark:text-amber-400'
                }`}
              >
                {api.auth === 'none' ? <ShieldCheck size={12} /> : <Key size={12} />}
                <span>{api.auth === 'none' ? 'No key' : 'Key req'}</span>
              </span>

              <span className="inline-flex items-center gap-1">
                <Globe size={11} className="opacity-70" />
                <span>
                  {api.cors_expected === true
                    ? 'CORS OK'
                    : api.cors_expected === false
                    ? 'Server only'
                    : 'CORS N/A'}
                </span>
              </span>

              <span>
                {live?.loading ? (
                  <span className="text-[var(--accent)]">Pinging…</span>
                ) : effectiveLatency !== null ? (
                  <span className="text-[var(--text)] font-semibold">
                    {effectiveLatency} ms
                    {isLive && (
                      <span className="ml-1 text-[10px] font-normal text-emerald-600 dark:text-emerald-400">
                        live
                      </span>
                    )}
                  </span>
                ) : live && live.ok === false ? (
                  <span className="text-rose-500">
                    {live.status ? `HTTP ${live.status}` : 'Unreachable'}
                  </span>
                ) : (
                  <span className="opacity-60">Not pinged</span>
                )}
              </span>
            </div>
          </div>
        );
      })}
    </div>
  );
};
