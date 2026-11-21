import { readFile, writeFile, mkdir } from "node:fs/promises";
import { join } from "node:path";

const DATA_PATH = "src/data/fetchly-apis.json";
const REPORT_PATH = "verify-report.json";
const TIMEOUT_MS = 20000;
const SAMPLE_MAX = 2000;
const CONCURRENCY = 3;
const ORIGIN = "https://fetchly.example";
const USER_AGENT = "Fetchly-verify/1.0 (+https://github.com/KamalAboueidd/fetchly)";

const SAVE_SAMPLES = process.argv.includes("--save-samples");
const SAMPLE_MAX_ITEMS = 3;
const SAMPLE_MAX_BYTES = 20000;
const SAMPLES_DIR = "src/data/samples";

function trimArrays(val) {
  let wasCut = false;
  function recurse(obj) {
    if (Array.isArray(obj)) {
      if (obj.length > SAMPLE_MAX_ITEMS) {
        wasCut = true;
      }
      return obj.slice(0, SAMPLE_MAX_ITEMS).map(recurse);
    }
    if (obj !== null && typeof obj === "object") {
      const copy = {};
      for (const [k, v] of Object.entries(obj)) {
        copy[k] = recurse(v);
      }
      return copy;
    }
    return obj;
  }
  const trimmedData = recurse(val);
  return { trimmedData, trimmed: wasCut };
}

const raw = JSON.parse(await readFile(DATA_PATH, "utf8"));
const apis = Array.isArray(raw) ? raw : raw.apis;
if (!Array.isArray(apis)) {
  console.error("Could not find the APIs array in " + DATA_PATH);
  process.exit(1);
}

function envKeyFor(id) {
  return "FETCHLY_KEY_" + id.toUpperCase().replace(/[^A-Z0-9]/g, "_");
}

async function check(api) {
  const result = {
    id: api.id,
    name: api.name,
    auth: api.auth,
    test_url: api.test_url,
    cors_expected: api.cors_expected,
    skipped: false,
    skip_reason: null,
    ok: false,
    pass: false,
    http_status: null,
    latency_ms: null,
    cors_header: null,
    vary: null,
    cors_mode: null,
    cors_ok: null,
    content_type: null,
    valid_json: false,
    is_html: false,
    error_payload: false,
    sample: null,
    error: null,
    attempts: 0,
    checked_at: new Date().toISOString(),
  };

  if (api.testable === false) {
    result.skipped = true;
    result.skip_reason = "not testable (see note)";
    return result;
  }

  if (!api.test_url) {
    result.skipped = true;
    result.skip_reason = "no test_url";
    return result;
  }

  let url = api.test_url;
  const headers = {
    Origin: ORIGIN,
    Accept: "application/json, */*",
    "User-Agent": USER_AGENT,
  };
  if (api.headers && typeof api.headers === "object") Object.assign(headers, api.headers);

  if (api.auth === "key" || api.auth === "service") {
    const key = process.env[envKeyFor(api.id)];
    if (!key) {
      result.skipped = true;
      result.skip_reason = "needs " + envKeyFor(api.id);
      return result;
    }
    url = url.replace(/\{KEY\}|YOUR_API_KEY|YOUR_KEY/g, key);
  }

  const method = (api.method || "GET").toUpperCase();
  let body = undefined;
  if (api.body && method !== "GET") {
    body = typeof api.body === "string" ? api.body : JSON.stringify(api.body);
    if (!headers["Content-Type"] && !headers["content-type"]) {
      headers["Content-Type"] = "application/json";
    }
  }

  let attempts = 0;
  while (attempts < 2) {
    attempts++;
    result.attempts = attempts;
    const t0 = performance.now();
    try {
      const init = { method, headers, signal: AbortSignal.timeout(TIMEOUT_MS) };
      if (body) init.body = body;
      const res = await fetch(url, init);
      const text = await res.text();
      result.latency_ms = Math.round(performance.now() - t0);
      result.http_status = res.status;
      result.ok = res.ok;
      result.content_type = res.headers.get("content-type");

      // Full text analysis
      const trimmed = text.trim();
      const lower = trimmed.toLowerCase();
      result.is_html = lower.startsWith("<!doctype") || lower.startsWith("<html");

      let validJson = false;
      let errorPayload = false;
      try {
        const parsed = JSON.parse(text);
        validJson = true;
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          if (parsed.success === false) {
            errorPayload = true;
          }
          if (parsed.error !== undefined && parsed.error !== null && parsed.error !== "") {
            if (typeof parsed.error === "object" && Object.keys(parsed.error).length === 0) {
              // empty error object
            } else {
              errorPayload = true;
            }
          }
          if (parsed.errors !== undefined && parsed.errors !== null && parsed.errors !== "") {
            if (Array.isArray(parsed.errors) && parsed.errors.length === 0) {
              // empty errors array
            } else if (typeof parsed.errors === "object" && Object.keys(parsed.errors).length === 0) {
              // empty errors object
            } else {
              errorPayload = true;
            }
          }
        }
      } catch {
        validJson = false;
      }

      result.valid_json = validJson;
      result.error_payload = errorPayload;
      result.pass = Boolean(result.ok && result.valid_json && !result.error_payload);

      // CORS probe
      const allowOrigin = res.headers.get("access-control-allow-origin");
      result.cors_header = allowOrigin;
      result.vary = res.headers.get("vary");

      let corsMode = "restricted-or-none";
      if (!res.ok) {
        corsMode = "not-evaluated";
      } else if (allowOrigin === "*") {
        corsMode = "wildcard";
      } else if (allowOrigin === ORIGIN) {
        try {
          const probeHeaders = { ...headers, Origin: "https://another-origin.example" };
          const probeInit = { method, headers: probeHeaders, signal: AbortSignal.timeout(TIMEOUT_MS) };
          if (body) probeInit.body = body;
          const probeRes = await fetch(url, probeInit);
          const probeOrigin = probeRes.headers.get("access-control-allow-origin");
          if (probeOrigin === "https://another-origin.example") {
            corsMode = "reflects-any";
          } else {
            corsMode = "restricted-or-none";
          }
        } catch {
          corsMode = "restricted-or-none";
        }
      } else {
        corsMode = "restricted-or-none";
      }
      result.cors_mode = corsMode;
      result.cors_ok = corsMode === "wildcard" || corsMode === "reflects-any";

      result.sample = text.length > SAMPLE_MAX ? text.slice(0, SAMPLE_MAX) : text;
      result.error = null;

      if (SAVE_SAMPLES && (api.auth === "none" || !api.auth) && result.pass) {
        try {
          const parsed = JSON.parse(text);
          const { trimmedData, trimmed } = trimArrays(parsed);
          const sampleObj = {
            id: api.id,
            source: process.env.GITHUB_ACTIONS === "true" ? "github-actions" : "local",
            fetched_at: result.checked_at,
            url,
            http_status: result.http_status,
            content_type: result.content_type,
            trimmed,
            original_bytes: Buffer.byteLength(text, "utf8"),
            data: trimmedData,
          };
          const serialized = JSON.stringify(sampleObj, null, 2);
          if (Buffer.byteLength(serialized, "utf8") > SAMPLE_MAX_BYTES) {
            result.sample_skipped = "too_large";
          } else {
            await mkdir(SAMPLES_DIR, { recursive: true });
            await writeFile(join(SAMPLES_DIR, `${api.id}.json`), serialized, "utf8");
          }
        } catch (sampleErr) {
          result.sample_skipped = "parse_error";
        }
      }
      break; // Do not retry on HTTP status codes
    } catch (e) {
      result.latency_ms = Math.round(performance.now() - t0);
      result.error = e && e.name === "TimeoutError" ? "timeout" : String((e && e.cause && e.cause.code) || (e && e.message) || e);
      result.cors_mode = "no-response";
      result.cors_ok = false;
      if (attempts < 2) {
        await new Promise((r) => setTimeout(r, 2000));
      }
    }
  }
  return result;
}

const results = new Array(apis.length);
let next = 0;
let done = 0;

async function worker() {
  while (true) {
    const i = next++;
    if (i >= apis.length) return;
    results[i] = await check(apis[i]);
    done++;
    const r = results[i];
    const tag = r.skipped ? "SKIP" : r.pass ? "OK  " : "FAIL";
    console.log(
      "[" + done + "/" + apis.length + "] " + tag + " " + r.id +
        (r.http_status ? " " + r.http_status : "") +
        (r.latency_ms != null && !r.skipped ? " " + r.latency_ms + "ms" : "") +
        (r.skip_reason ? " (" + r.skip_reason + ")" : "") +
        (r.error ? " (" + r.error + ")" : "")
    );
  }
}

await Promise.all(Array.from({ length: CONCURRENCY }, worker));

const tested = results.filter((r) => !r.skipped);
const summary = {
  generated_at: new Date().toISOString(),
  total: results.length,
  tested: tested.length,
  skipped: results.length - tested.length,
  ok: tested.filter((r) => r.ok).length,
  pass: tested.filter((r) => r.pass).length,
  failed: tested.filter((r) => !r.pass).length,
  cors_header_present: tested.filter((r) => r.cors_header).length,
};

await writeFile(REPORT_PATH, JSON.stringify({ summary, results }, null, 2));
console.log("\n" + JSON.stringify(summary, null, 2));
console.log("Wrote " + REPORT_PATH);
