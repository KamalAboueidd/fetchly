import { z } from 'zod';
import fs from 'node:fs';
import path from 'node:path';
import { VERIFIED_MIN_RUNS, STATUS_HISTORY_MAX_RUNS } from '../config.ts';

export const StatusResultSchema = z.object({
  p: z.union([z.literal(1), z.literal(0)]),
  s: z.number().nullable(),
  e: z.string().nullable(),
  l: z.number().nullable(),
  c: z.string().nullable(),
});
export type StatusResult = z.infer<typeof StatusResultSchema>;

export const StatusRunSchema = z.object({
  date: z.string(),
  at: z.string(),
  results: z.record(z.string(), StatusResultSchema),
});
export type StatusRun = z.infer<typeof StatusRunSchema>;

export const StatusHistorySchema = z.object({
  runs: z.array(StatusRunSchema),
});
export type StatusHistory = z.infer<typeof StatusHistorySchema>;

export function getHistoryFilePath(): string {
  return path.resolve(process.cwd(), 'src', 'data', 'status', 'history.json');
}

export function readHistory(customPath?: string): StatusHistory {
  const filePath = customPath || getHistoryFilePath();
  if (!fs.existsSync(filePath)) {
    return { runs: [] };
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    const validated = StatusHistorySchema.safeParse(parsed);
    if (!validated.success) {
      console.warn('[status] Invalid history schema format:', validated.error.message);
      return { runs: [] };
    }
    return validated.data;
  } catch {
    return { runs: [] };
  }
}

export function latestResult(id: string, history?: StatusHistory): StatusResult | null {
  const hist = history || readHistory();
  if (hist.runs.length === 0) return null;
  const latestRun = hist.runs[hist.runs.length - 1];
  return latestRun.results[id] || null;
}

export function recentRuns(
  id: string,
  n = 7,
  history?: StatusHistory
): Array<{ date: string; result: StatusResult | null }> {
  const hist = history || readHistory();
  const sliceRuns = hist.runs.slice(-n);
  return sliceRuns.map((r) => ({
    date: r.date,
    result: r.results[id] || null,
  }));
}

/**
 * RULE: isVerified(id) is true ONLY if the history has at least VERIFIED_MIN_RUNS
 * runs on distinct dates and the id passed (p === 1) in each of the last VERIFIED_MIN_RUNS runs.
 */
export function isVerified(id: string, history?: StatusHistory): boolean {
  const hist = history || readHistory();
  if (!hist.runs || hist.runs.length < VERIFIED_MIN_RUNS) {
    return false;
  }

  // Last VERIFIED_MIN_RUNS runs
  const lastRuns = hist.runs.slice(-VERIFIED_MIN_RUNS);

  // Check distinct dates
  const distinctDates = new Set(lastRuns.map((r) => r.date));
  if (distinctDates.size < VERIFIED_MIN_RUNS) {
    return false;
  }

  // Must have passed (p === 1) in each of the last VERIFIED_MIN_RUNS runs
  return lastRuns.every((run) => {
    const res = run.results[id];
    return res && res.p === 1;
  });
}

/**
 * transitions(): points where the result flipped and stayed flipped for at least 2 consecutive runs.
 */
export function transitions(
  history?: StatusHistory
): Array<{ id: string; date: string; from: 0 | 1; to: 0 | 1 }> {
  const hist = history || readHistory();
  const runs = hist.runs;
  if (runs.length < 3) return [];

  const apiIds = new Set<string>();
  for (const run of runs) {
    for (const id of Object.keys(run.results)) {
      apiIds.add(id);
    }
  }

  const transList: Array<{ id: string; date: string; from: 0 | 1; to: 0 | 1 }> = [];

  for (const id of apiIds) {
    const series: Array<{ date: string; p: 0 | 1 }> = [];
    for (const run of runs) {
      if (run.results[id] && run.results[id].p !== undefined) {
        series.push({ date: run.date, p: run.results[id].p });
      }
    }

    if (series.length < 3) continue;

    for (let i = 1; i < series.length - 1; i++) {
      const prev = series[i - 1].p;
      const curr = series[i].p;
      const next = series[i + 1].p;

      if (curr !== prev && next === curr) {
        transList.push({
          id,
          date: series[i].date,
          from: prev,
          to: curr,
        });
      }
    }
  }

  return transList.sort((a, b) => b.date.localeCompare(a.date));
}
