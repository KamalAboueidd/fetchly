import React from 'react';
import { toneOf, TONE_BAR_COLORS, type HealthTone } from './health';

export interface DayProbe {
  date: string;
  latency: number | null;
  ok: boolean;
}

export interface MiniBarsProps {
  days?: DayProbe[];
  openDown?: boolean;
}

export const MiniBars: React.FC<MiniBarsProps> = ({ days = [], openDown = false }) => {
  // Ensure exactly 7 bars (pad the start with no-data stubs if fewer than 7)
  const paddedDays: DayProbe[] = [...days];
  while (paddedDays.length < 7) {
    paddedDays.unshift({ date: '', latency: null, ok: true });
  }
  const finalDays = paddedDays.slice(-7);

  // Latest day for overall aria label
  const latest = finalDays[finalDays.length - 1];
  const latestTone: HealthTone = latest && latest.latency !== null
    ? toneOf(latest.latency, latest.ok)
    : (latest && !latest.ok ? 'bad' : 'none');
  const ariaLabel = `7-day trend, latest ${latestTone}`;

  return (
    <div
      role="img"
      aria-label={ariaLabel}
      className="inline-flex h-7 items-end gap-1 select-none"
    >
      {finalDays.map((day, idx) => {
        const isLatest = idx === finalDays.length - 1;
        const isNoData = day.latency === null && day.ok;
        const isFailed = !day.ok;

        const tone: HealthTone = isNoData ? 'none' : toneOf(day.latency, day.ok);
        const barColor = TONE_BAR_COLORS[tone];
        const opacityClass = isLatest ? 'opacity-100' : 'opacity-80';

        let heightPx = 6;
        if (isFailed) {
          heightPx = 3;
        } else if (isNoData) {
          heightPx = 6;
        } else if (day.latency !== null) {
          heightPx = Math.round(6 + Math.min(day.latency / 1500, 1) * 22);
        }

        let tooltipText = 'No data';
        if (isFailed) {
          tooltipText = day.date ? `${day.date}: down` : 'down';
        } else if (day.latency !== null) {
          tooltipText = day.date ? `${day.date}: ${day.latency} ms` : `${day.latency} ms`;
        }

        const tooltipPosition = openDown ? 'top-full mt-1.5' : 'bottom-full mb-1.5';

        return (
          <div key={idx} className="relative group/bar flex items-end h-full">
            {/* Individual Bar */}
            <div
              style={{ height: `${heightPx}px` }}
              className={`w-2 rounded-[3px] ${barColor} ${opacityClass} transition-opacity duration-150 motion-reduce:transition-none hover:opacity-100 cursor-pointer`}
            />

            {/* Absolutely Positioned Tooltip */}
            <div
              role="tooltip"
              className={`absolute ${tooltipPosition} left-1/2 -translate-x-1/2 hidden group-hover/bar:block z-40 pointer-events-none whitespace-nowrap rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] px-2.5 py-1 text-xs font-mono shadow-xl motion-reduce:transition-none`}
            >
              {tooltipText}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default MiniBars;
