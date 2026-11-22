import React from 'react';
import { toneOf, TONE_BAR_COLORS, type HealthTone } from '../health';

export interface DayProbe {
  date: string;
  latency: number | null;
  ok: boolean;
}

export interface MiniBarsReactProps {
  days?: DayProbe[];
  openDown?: boolean;
}

export const MiniBarsReact: React.FC<MiniBarsReactProps> = ({
  days = [],
  openDown = false,
}) => {
  // Ensure exactly 7 bars (pad the start with no-data stubs if fewer than 7)
  const paddedDays: DayProbe[] = [...days];
  while (paddedDays.length < 7) {
    paddedDays.unshift({ date: '', latency: null, ok: true });
  }
  const finalDays = paddedDays.slice(-7);

  // Latest day for overall aria label
  const latest = finalDays[finalDays.length - 1];
  const latestTone: HealthTone =
    latest && latest.latency !== null
      ? toneOf(latest.latency, latest.ok)
      : latest && !latest.ok
      ? 'bad'
      : 'none';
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

        // Bar height: 6px + min(latency / 1500, 1) * 22px (max 28px). Failed: 3px stub.
        let heightPx = 6;
        if (isFailed) {
          heightPx = 3;
        } else if (isNoData) {
          heightPx = 6;
        } else if (typeof day.latency === 'number') {
          const ratio = Math.min(Math.max(day.latency, 0) / 1500, 1);
          heightPx = Math.round(6 + ratio * 22);
        }

        // Tooltip text
        let tooltipText = 'No data';
        if (isFailed) {
          tooltipText = `${day.date || 'Probe'}: down`;
        } else if (day.latency !== null) {
          tooltipText = `${day.date || 'Probe'}: ${day.latency} ms`;
        }

        return (
          <div
            key={idx}
            className="group relative flex items-end justify-center"
          >
            <div
              style={{ height: `${heightPx}px` }}
              className={`w-2 rounded-[3px] transition-opacity duration-150 ${barColor} ${opacityClass} group-hover:opacity-100`}
            />

            {/* Hover tooltip */}
            <div
              className={`absolute z-30 pointer-events-none hidden group-hover:flex items-center justify-center px-2 py-0.5 rounded bg-slate-900 text-white font-mono text-[11px] whitespace-nowrap shadow-lg transition-opacity duration-150 ${
                openDown
                  ? 'top-full mt-1.5 left-1/2 -translate-x-1/2'
                  : 'bottom-full mb-1.5 left-1/2 -translate-x-1/2'
              }`}
            >
              <span>{tooltipText}</span>
              <div
                className={`absolute left-1/2 -translate-x-1/2 border-4 border-transparent ${
                  openDown
                    ? 'bottom-full border-b-slate-900'
                    : 'top-full border-t-slate-900'
                }`}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
};
