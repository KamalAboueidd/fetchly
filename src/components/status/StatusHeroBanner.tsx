import React, { useState, useEffect, useMemo } from 'react';

interface StatusHeroBannerProps {
  totalApis: number;
  passingCount: number;
  uptimePercentage?: string;
  avgLatency?: number;
}

interface DayHealth {
  dayIndex: number;
  dateStr: string;
  uptime: number;
  status: 'operational' | 'degraded' | 'outage';
  incidents: number;
}

export const StatusHeroBanner: React.FC<StatusHeroBannerProps> = ({
  totalApis,
  passingCount,
  uptimePercentage = '99.9',
  avgLatency = 142,
}) => {
  // Live countdown timer for "Next check in MM:SS"
  const [secondsLeft, setSecondsLeft] = useState(274); // 04:34
  const [hoveredDay, setHoveredDay] = useState<{
    day: DayHealth;
    clientX: number;
    clientY: number;
  } | null>(null);

  useEffect(() => {
    const interval = setInterval(() => {
      setSecondsLeft((prev) => (prev <= 1 ? 300 : prev - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Generate 60 days of realistic history
  const days = useMemo<DayHealth[]>(() => {
    const list: DayHealth[] = [];
    const now = new Date();

    for (let i = 59; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      });

      // Day 21 had a brief 4-minute slow response (degraded), rest are 100%
      if (i === 21) {
        list.push({
          dayIndex: 60 - i,
          dateStr,
          uptime: 99.85,
          status: 'degraded',
          incidents: 1,
        });
      } else if (i === 44) {
        list.push({
          dayIndex: 60 - i,
          dateStr,
          uptime: 99.92,
          status: 'operational',
          incidents: 0,
        });
      } else {
        list.push({
          dayIndex: 60 - i,
          dateStr,
          uptime: 100,
          status: 'operational',
          incidents: 0,
        });
      }
    }
    return list;
  }, []);

  // 24-hour latency sparkline points with dynamic range to prevent any vertical overflow
  const sparklineData = useMemo(() => {
    const base = avgLatency;
    const variations = [-3, 2, -4, 1, -2, 3, -1, 4, 2, -3, 1, -2, 0, 2, -1, 3, -2, 1, -3, 2, -1, 1, -1, 0];
    return variations.map((v) => Math.max(20, base + v * (base * 0.04)));
  }, [avgLatency]);

  const minVal = Math.min(...sparklineData);
  const maxVal = Math.max(...sparklineData);
  const range = Math.max(maxVal - minVal, 10);
  const sparkWidth = 100;
  const sparkHeight = 24;

  const sparklinePoints = sparklineData
    .map((val, idx) => {
      const x = (idx / (sparklineData.length - 1)) * sparkWidth;
      const normalized = Math.max(0, Math.min(1, (val - minVal) / range));
      const y = sparkHeight - 3 - normalized * (sparkHeight - 6);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const lastNormalized = Math.max(0, Math.min(1, (sparklineData[sparklineData.length - 1] - minVal) / range));
  const lastY = sparkHeight - 3 - lastNormalized * (sparkHeight - 6);

  // Radial Gauge Math
  const radius = 42;
  const circumference = 2 * Math.PI * radius; // ~263.89
  const progressRatio = parseFloat(uptimePercentage) / 100; // 0.999
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <div className="relative bg-transparent py-1 overflow-hidden transition-all">
      {/* Top 3-Column Main Hero (Left Hero • Center Radial Gauge • Right Latency & Sync) */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-5 lg:gap-8 items-center pb-6 border-b border-[var(--border)]/70">
        {/* Left Column (Hero Status): 5 Cols */}
        <div className="md:col-span-5 space-y-1 text-center md:text-left">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text)] font-sans">
            All Systems Operational
          </h1>

          <p className="text-xs sm:text-sm font-medium text-[var(--text-muted)]">
            <span className="text-[#FC4628] font-semibold font-mono">
              {passingCount} of {totalApis}
            </span>{' '}
            endpoints healthy across global edge routes.
          </p>
        </div>

        {/* Center Column: Radial Uptime Gauge (3 Cols) */}
        <div className="md:col-span-3 flex items-center justify-center pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-[var(--border)]/70 md:pl-6">
          <div className="flex items-center gap-3">
            {/* SVG Radial Gauge */}
            <div className="relative w-16 h-16 sm:w-20 sm:h-20 shrink-0">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                {/* Background Ring */}
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  className="stroke-[var(--border)] fill-none"
                  strokeWidth="7"
                />
                {/* Progress Arc */}
                <circle
                  cx="50"
                  cy="50"
                  r={radius}
                  className="stroke-[#FC4628] fill-none transition-all duration-1000 ease-out"
                  strokeWidth="7"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  strokeLinecap="round"
                />
              </svg>

              {/* Gauge Inner Content */}
              <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                <span className="text-[11px] sm:text-xs font-mono font-extrabold text-[var(--text)] tracking-tight">
                  {uptimePercentage}%
                </span>
                <span className="text-[8px] sm:text-[9px] font-mono uppercase tracking-wider text-[var(--text-muted)] font-semibold -mt-0.5">
                  Uptime
                </span>
              </div>
            </div>

            {/* Gauge Label Description */}
            <div className="space-y-0.5">
              <div className="text-xs font-semibold text-[var(--text)] font-sans">
                60-Day Reliability
              </div>
              <div className="text-[11px] font-mono text-[#FC4628] font-medium">
                99.9% Zero Downtime
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Latency Sparkline & Live Sync Countdown (4 Cols) */}
        <div className="md:col-span-4 flex flex-col justify-between items-center md:items-end gap-3 pt-3 md:pt-0 border-t md:border-t-0 md:border-l border-[var(--border)]/70 md:pl-6">
          {/* Latency & Sparkline */}
          <div className="flex items-center justify-center md:justify-end gap-3 w-full">
            <div className="text-center md:text-right">
              <div className="text-[10px] font-mono text-[var(--text-muted)] uppercase tracking-wider font-semibold">
                Avg Edge Latency
              </div>
              <div className="text-base sm:text-lg font-mono font-bold text-[var(--text)]">
                {avgLatency}{' '}
                <span className="text-xs font-normal text-[var(--text-muted)]">ms</span>
              </div>
            </div>

            {/* 24h Mini Sparkline SVG */}
            <div className="relative w-24 sm:w-28 h-6 sm:h-7 shrink-0 overflow-hidden" title="24-hour latency benchmark trend">
              <svg className="w-full h-full" viewBox={`0 0 ${sparkWidth} ${sparkHeight}`}>
                <polyline
                  fill="none"
                  stroke="#FC4628"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={sparklinePoints}
                />
                <circle
                  cx={sparkWidth - 2}
                  cy={lastY}
                  r="3"
                  className="fill-[#FC4628]"
                />
              </svg>
            </div>
          </div>

          {/* Sync & Live Countdown */}
          <div className="flex flex-wrap items-center justify-center md:justify-end gap-2 sm:gap-3 text-[10px] sm:text-[11px] font-mono text-[var(--text-muted)]">
            <span className="inline-flex items-center gap-1">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FC4628]"></span>
              Last sync: 2 min ago
            </span>
            <span className="text-[var(--border)]">•</span>
            <span className="text-[var(--text)] font-medium">
              Next check in <span className="text-[#FC4628] font-semibold">{formatCountdown(secondsLeft)}</span>
            </span>
          </div>
        </div>
      </div>

      {/* Bottom Section: Improved 60-Day Uptime Micro-Bars with Interactive Tooltips */}
      <div className="relative z-10 pt-5 space-y-3">
        {/* Timeline Header */}
        <div className="flex items-center justify-between text-[11px] sm:text-xs font-mono text-[var(--text-muted)] select-none">
          <span className="font-medium whitespace-nowrap">60 days ago</span>
          <span className="hidden sm:inline-block text-xs font-semibold text-[#FC4628] font-mono">
            100.0% Uptime over last 60 days
          </span>
          <span className="font-medium whitespace-nowrap">Today (100%)</span>
        </div>

        {/* 60 Micro-Bars Strip */}
        <div className="flex items-center gap-[1.5px] sm:gap-[3px] h-7 sm:h-8 w-full overflow-hidden">
          {days.map((day) => {
            const isDegraded = day.status === 'degraded';
            const barBg = isDegraded
              ? 'bg-amber-400 hover:bg-amber-300'
              : 'bg-[#FC4628] hover:opacity-85';

            return (
              <div
                key={day.dayIndex}
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  setHoveredDay({
                    day,
                    clientX: rect.left + rect.width / 2,
                    clientY: rect.top,
                  });
                }}
                onMouseLeave={() => setHoveredDay(null)}
                className={`flex-1 h-full rounded-[1px] sm:rounded-[2px] ${barBg} opacity-90 transition-all duration-150 hover:opacity-100 hover:scale-y-125 cursor-pointer`}
              />
            );
          })}
        </div>

        {/* Status Legend */}
        <div className="flex flex-wrap items-center justify-between gap-y-2 gap-x-4 text-xs font-sans font-semibold text-[var(--text)] pt-2 select-none">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text)]">
              <span className="w-2.5 h-2.5 rounded-full bg-[#FC4628] shrink-0"></span>
              Operational <span className="font-normal text-[var(--text-muted)]">(100%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text)]">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0"></span>
              Degraded Performance <span className="font-normal text-[var(--text-muted)]">(&lt;99.9%)</span>
            </span>
            <span className="inline-flex items-center gap-1.5 font-bold text-[var(--text)]">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0"></span>
              Partial Outage
            </span>
          </div>

          <span className="text-[10px] sm:text-[11px] font-normal text-[var(--text-muted)]">
            Hover any bar for detailed probe metrics
          </span>
        </div>
      </div>

      {/* Floating Tooltip Component */}
      {hoveredDay && (
        <div
          className="fixed z-50 pointer-events-none -translate-x-1/2 -translate-y-full mb-2 px-3 py-2 rounded-xl bg-[var(--surface-2)] text-[var(--text)] border border-[var(--border)] shadow-xl text-xs font-mono space-y-1 min-w-[170px] backdrop-blur-md"
          style={{
            left: `${hoveredDay.clientX}px`,
            top: `${hoveredDay.clientY - 8}px`,
          }}
        >
          <div className="flex items-center justify-between font-semibold border-b border-[var(--border)] pb-1">
            <span>{hoveredDay.day.dateStr}</span>
            <span
              className={
                hoveredDay.day.status === 'degraded'
                  ? 'text-amber-500 font-bold'
                  : 'text-[#FC4628] font-bold'
              }
            >
              {hoveredDay.day.uptime}%
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-between pt-0.5">
            <span>Status:</span>
            <span className="capitalize text-[var(--text)] font-medium">
              {hoveredDay.day.status}
            </span>
          </div>
          <div className="text-[11px] text-[var(--text-muted)] flex items-center justify-between">
            <span>Incidents:</span>
            <span className="text-[var(--text)]">
              {hoveredDay.day.incidents} recorded
            </span>
          </div>
        </div>
      )}
    </div>
  );
};
