/**
 * Single source of truth for API health tones, latency thresholds, and status colors.
 */

export const SLOW_MS = 1000;
export const BAD_MS = 3000;

export type HealthTone = 'good' | 'slow' | 'bad' | 'none';

/**
 * Returns health tone based on probe success and latency benchmark.
 * - 'bad': failed check (ok === false)
 * - 'none': no latency data (null or undefined)
 * - 'slow': ok === true and latency >= SLOW_MS (1000ms)
 * - 'good': ok === true and latency < SLOW_MS
 */
export function toneOf(
  latency: number | null | undefined,
  ok: boolean = true
): HealthTone {
  if (!ok) {
    return 'bad';
  }
  if (latency === null || latency === undefined) {
    return 'none';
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
