import fs from 'node:fs';
import path from 'node:path';

const REPORT_PATH = 'verify-report.json';
const STATUS_DIR = path.join('src', 'data', 'status');
const HISTORY_PATH = path.join(STATUS_DIR, 'history.json');
const STATUS_HISTORY_MAX_RUNS = 90;

if (!fs.existsSync(REPORT_PATH)) {
  console.error(`Error: ${REPORT_PATH} not found. Run verification first.`);
  process.exit(1);
}

const reportRaw = fs.readFileSync(REPORT_PATH, 'utf8');
const report = JSON.parse(reportRaw);

if (!fs.existsSync(STATUS_DIR)) {
  fs.mkdirSync(STATUS_DIR, { recursive: true });
}

let history = { runs: [] };
if (fs.existsSync(HISTORY_PATH)) {
  try {
    const histRaw = fs.readFileSync(HISTORY_PATH, 'utf8');
    const parsed = JSON.parse(histRaw);
    if (parsed && Array.isArray(parsed.runs)) {
      history = parsed;
    }
  } catch (err) {
    console.warn('Could not parse history.json, resetting to empty runs array');
    history = { runs: [] };
  }
}

const now = new Date();
const dateStr = now.toISOString().slice(0, 10);
const atStr = now.toISOString();

const runResults = {};
const entries = Array.isArray(report.results) ? report.results : [];

for (const r of entries) {
  if (r.skipped) continue; // TESTED entries only
  runResults[r.id] = {
    p: r.pass ? 1 : 0,
    s: r.http_status != null ? r.http_status : null,
    e: r.error != null ? String(r.error) : null,
    l: r.latency_ms != null ? r.latency_ms : null,
    c: r.cors_mode != null ? r.cors_mode : null,
  };
}

const newRun = {
  date: dateStr,
  at: atStr,
  results: runResults,
};

const existingIdx = history.runs.findIndex((run) => run.date === dateStr);
if (existingIdx >= 0) {
  history.runs[existingIdx] = newRun; // Replace existing run for today
} else {
  history.runs.push(newRun);
}

// Keep only the last STATUS_HISTORY_MAX_RUNS runs
if (history.runs.length > STATUS_HISTORY_MAX_RUNS) {
  history.runs = history.runs.slice(-STATUS_HISTORY_MAX_RUNS);
}

const outputJson = JSON.stringify(history, null, 2);
fs.writeFileSync(HISTORY_PATH, outputJson, 'utf8');
const bytes = Buffer.byteLength(outputJson, 'utf8');

console.log(`Updated ${HISTORY_PATH}`);
console.log(`Total runs: ${history.runs.length}`);
console.log(`File size: ${bytes} bytes (${(bytes / 1024).toFixed(2)} KB)`);

