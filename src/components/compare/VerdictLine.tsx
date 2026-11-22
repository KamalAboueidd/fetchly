import React from 'react';
import type { ApiEntry } from '../../types/api';
import type { StatusHistory } from '../../lib/status';
import { Sparkles } from 'lucide-react';

interface VerdictLineProps {
  selectedApis: ApiEntry[];
  statusHistory: StatusHistory;
}

export const VerdictLine: React.FC<VerdictLineProps> = ({
  selectedApis,
  statusHistory,
}) => {
  if (selectedApis.length === 0) return null;

  const facts = selectedApis.map((api) => {
    // 1. Key requirement fact
    const keyFact = api.auth === 'none' ? 'no key' : 'key required';

    // 2. CORS fact
    const corsFact =
      api.cors_expected === true
        ? 'CORS yes'
        : api.cors_expected === false
        ? 'CORS no'
        : 'CORS unknown';

    // 3. Latency fact
    const runs = statusHistory?.runs || [];
    const N = Math.min(7, runs.length);
    let latencyText = 'latency unknown';
    if (N > 0) {
      const sliceRuns = runs.slice(-N);
      const latencies: number[] = [];
      for (const r of sliceRuns) {
        const res = r.results?.[api.id];
        if (res && typeof res.l === 'number') {
          latencies.push(res.l);
        }
      }
      if (latencies.length > 0) {
        latencies.sort((a, b) => a - b);
        const mid = Math.floor(latencies.length / 2);
        const median =
          latencies.length % 2 !== 0
            ? latencies[mid]
            : Math.round((latencies[mid - 1] + latencies[mid]) / 2);
        latencyText = `${median} ms`;
      }
    }

    return `${api.name}: ${keyFact}, ${corsFact}, ${latencyText}`;
  });

  return (
    <div
      role="region"
      aria-label="Comparison factual verdict"
      className="p-3.5 px-4 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 flex items-center gap-3 text-xs text-[var(--text)] font-mono leading-relaxed"
    >
      <Sparkles
        size={14}
        className="text-[var(--accent)] flex-shrink-0"
        aria-hidden="true"
      />
      <div className="flex-1 overflow-x-auto whitespace-normal sm:whitespace-nowrap">
        {facts.join('  ·  ')}
      </div>
    </div>
  );
};
