/**
 * Single source of truth for API health tones, latency thresholds, and status colors.
 */

export const SLOW_MS = 500;
export const BAD_MS = 1500;

export type HealthTone = 'good' | 'slow' | 'bad' | 'none';

/**
 * Returns health tone based on latency benchmark and probe success.
 * - 'none': no latency data (null or undefined)
 * - 'bad': failed check (ok === false) or latency > 1500ms
 * - 'slow': 500ms <= latency <= 1500ms
 * - 'good': latency < 500ms and ok === true
 */
export function toneOf(
  latency: number | null | undefined,
  ok: boolean = true
): HealthTone {
  if (latency === null || latency === undefined) {
    return 'none';
  }
  if (!ok || latency > BAD_MS) {
    return 'bad';
  }
  if (latency >= SLOW_MS) {
    return 'slow';
  }
  return 'good';
}

/**
 * Bar color mapping for trend visualizations.
 */
export const TONE_BAR_COLORS: Record<HealthTone, string> = {
  good: 'bg-emerald-500',
  slow: 'bg-amber-400',
  bad: 'bg-red-500',
  none: 'bg-slate-200 dark:bg-slate-700',
};

/**
 * Text color mapping for status and latency cells.
 */
export const TONE_TEXT_COLORS: Record<HealthTone, string> = {
  good: 'text-emerald-600 dark:text-emerald-400',
  slow: 'text-amber-600 dark:text-amber-400',
  bad: 'text-red-500 dark:text-red-400',
  none: 'text-slate-400 dark:text-slate-500',
};

/**
 * Human-readable status label corresponding to each tone.
 */
export const TONE_STATUS_LABELS: Record<HealthTone, string> = {
  good: '200 OK',
  slow: 'Slow',
  bad: 'Degraded',
  none: 'No Data',
};
