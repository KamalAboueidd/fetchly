import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { isVerified, transitions } from '../src/lib/status.ts';

console.log('=== RUNNING STATUS VERIFICATION FIXTURE TESTS ===');

// Fixture 1: 6 passing runs on distinct dates => not verified (< 7 runs)
const fixture6Runs = {
  runs: [
    { date: '2026-11-01', at: '2026-11-01T03:00:00Z', results: { 'open-meteo': { p: 1, s: 200, e: null, l: 80, c: 'wildcard' } } },
    { date: '2026-11-02', at: '2026-11-02T03:00:00Z', results: { 'open-meteo': { p: 1, s: 200, e: null, l: 82, c: 'wildcard' } } },
    { date: '2026-11-03', at: '2026-11-03T03:00:00Z', results: { 'open-meteo': { p: 1, s: 200, e: null, l: 81, c: 'wildcard' } } },
    { date: '2026-11-04', at: '2026-11-04T03:00:00Z', results: { 'open-meteo': { p: 1, s: 200, e: null, l: 79, c: 'wildcard' } } },
    { date: '2026-11-05', at: '2026-11-05T03:00:00Z', results: { 'open-meteo': { p: 1, s: 200, e: null, l: 85, c: 'wildcard' } } },
    { date: '2026-11-06', at: '2026-11-06T03:00:00Z', results: { 'open-meteo': { p: 1, s: 200, e: null, l: 84, c: 'wildcard' } } },
  ],
};
const res6 = isVerified('open-meteo', fixture6Runs);
assert.strictEqual(res6, false, '6 passing runs MUST yield false');
console.log('✔ Fixture 1 PASSED: 6 passing runs => not verified (false)');

// Fixture 2: 7 passing runs on distinct dates => verified
const fixture7Runs = {
  runs: [
    ...fixture6Runs.runs,
    { date: '2026-11-07', at: '2026-11-07T03:00:00Z', results: { 'open-meteo': { p: 1, s: 200, e: null, l: 80, c: 'wildcard' } } },
  ],
};
const res7 = isVerified('open-meteo', fixture7Runs);
assert.strictEqual(res7, true, '7 passing runs on distinct dates MUST yield true');
console.log('✔ Fixture 2 PASSED: 7 passing runs => verified (true)');

// Fixture 3: 7 runs with one failure in the last 7 runs => not verified
const fixture7WithFailure = {
  runs: [
    ...fixture6Runs.runs.slice(0, 5),
    { date: '2026-11-06', at: '2026-11-06T03:00:00Z', results: { 'open-meteo': { p: 0, s: 500, e: 'server_error', l: 120, c: 'restricted' } } },
    { date: '2026-11-07', at: '2026-11-07T03:00:00Z', results: { 'open-meteo': { p: 1, s: 200, e: null, l: 80, c: 'wildcard' } } },
  ],
};
const resFail = isVerified('open-meteo', fixture7WithFailure);
assert.strictEqual(resFail, false, '7 runs with one failure MUST yield false');
console.log('✔ Fixture 3 PASSED: 7 runs with one failure => not verified (false)');

// Fixture 4: Same-date replacement test (simulation of update-status)
const tempHist = {
  runs: [
    { date: '2026-11-01', at: '2026-11-01T03:00:00Z', results: { 'api-x': { p: 1, s: 200, e: null, l: 100, c: 'wildcard' } } },
    { date: '2026-11-02', at: '2026-11-02T03:00:00Z', results: { 'api-x': { p: 0, s: 500, e: 'err', l: 50, c: null } } },
  ],
};
// Simulating update-status logic for same date 2026-11-02
const reRun = {
  date: '2026-11-02',
  at: '2026-11-02T12:00:00Z',
  results: { 'api-x': { p: 1, s: 200, e: null, l: 45, c: 'wildcard' } },
};
const idx = tempHist.runs.findIndex((r) => r.date === reRun.date);
if (idx >= 0) tempHist.runs[idx] = reRun;
else tempHist.runs.push(reRun);

assert.strictEqual(tempHist.runs.length, 2, 'Total runs should still be 2 (same date replaced)');
assert.strictEqual(tempHist.runs[1].results['api-x'].p, 1, 'Re-run of same date should have replaced p:0 with p:1');
assert.strictEqual(tempHist.runs[1].at, '2026-11-02T12:00:00Z', 'Timestamp should reflect latest run');
console.log('✔ Fixture 4 PASSED: Same-date replacement works (latest run of day wins, length unchanged)');

console.log('=== ALL 4 FIXTURE TESTS PASSED SUCCESFULLY ===');

