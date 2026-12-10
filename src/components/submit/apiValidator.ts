export interface EndpointProbeResult {
  ok: boolean;
  status: number | null;
  statusText: string;
  latencyMs: number;
  corsReady: boolean;
  isJson: boolean;
  isHtml: boolean;
  host: string;
  preview: string;
  error?: string;
}

export interface CatalogSubmissionDraft {
  name: string;
  category: string;
  description: string;
  testUrl: string;
  docsUrl: string;
  auth: 'none' | 'key';
  corsReady: boolean;
}

export function slugifyApiId(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'custom-api';
}

export async function probeEndpointLive(rawUrl: string): Promise<EndpointProbeResult> {
  const trimmed = rawUrl.trim();
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      ok: false,
      status: null,
      statusText: 'Invalid URL',
      latencyMs: 0,
      corsReady: false,
      isJson: false,
      isHtml: false,
      host: '',
      preview: '',
      error: 'Please enter a valid https:// URL.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      ok: false,
      status: null,
      statusText: 'Unsupported Protocol',
      latencyMs: 0,
      corsReady: false,
      isJson: false,
      isHtml: false,
      host: parsed.hostname,
      preview: '',
      error: 'Only http:// and https:// endpoints are supported.',
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10000);
  const start = performance.now();

  try {
    const res = await fetch(parsed.toString(), {
      method: 'GET',
      headers: { Accept: 'application/json, text/plain, */*' },
      signal: controller.signal,
    });
    const latencyMs = Math.round(performance.now() - start);
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    const text = await res.text();
    const trimmedText = text.trim();
    const isHtml =
      ct.includes('text/html') ||
      trimmedText.startsWith('<!DOCTYPE html') ||
      trimmedText.startsWith('<html');

    let isJson = false;
    let preview = trimmedText.slice(0, 600);
    if (!isHtml && (ct.includes('json') || trimmedText.startsWith('{') || trimmedText.startsWith('['))) {
      try {
        const obj = JSON.parse(trimmedText);
        isJson = true;
        preview = JSON.stringify(obj, null, 2).slice(0, 800);
      } catch {
        isJson = false;
      }
    }

    const ok = res.ok && !isHtml && trimmedText.length > 0;
    return {
      ok,
      status: res.status,
      statusText: res.statusText || (res.ok ? 'OK' : 'Error'),
      latencyMs,
      corsReady: true,
      isJson,
      isHtml,
      host: parsed.hostname,
      preview,
      error: isHtml
        ? 'This URL returned an HTML web page instead of API data.'
        : !res.ok
        ? `Endpoint responded with HTTP ${res.status}.`
        : undefined,
    };
  } catch (err: unknown) {
    const latencyMs = Math.round(performance.now() - start);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      status: null,
      statusText: isAbort ? 'Timeout' : 'CORS / Network',
      latencyMs,
      corsReady: false,
      isJson: false,
      isHtml: false,
      host: parsed.hostname,
      preview: '',
      error: isAbort
        ? 'No response after 10 seconds.'
        : 'Blocked by browser CORS or unreachable directly. You can still submit it — our team verifies it server-side.',
    };
  } finally {
    clearTimeout(timer);
  }
}

export function buildCatalogEntry(draft: CatalogSubmissionDraft) {
  let host = '';
  try {
    host = new URL(draft.testUrl.trim()).hostname;
  } catch {
    host = '';
  }

  return {
    id: slugifyApiId(draft.name),
    name: draft.name.trim(),
    category: draft.category,
    description: draft.description.trim(),
    host,
    test_url: draft.testUrl.trim(),
    auth: draft.auth,
    cors: draft.corsReady,
    cors_expected: draft.corsReady,
    headers: { Accept: 'application/json' },
    collections: ['portfolio'],
    free_limit: draft.auth === 'none' ? 'Free public access' : 'Free tier available',
    note: 'Community submission',
    method: 'GET',
    confidence: 'known',
    status: 'ok',
    docs: draft.docsUrl.trim() || null,
  };
}

export function buildGithubIssueUrl(draft: CatalogSubmissionDraft): string {
  const entry = buildCatalogEntry(draft);
  const title = `Add API: ${entry.name} (${entry.category})`;
  const body = [
    `### Suggested Public API`,
    `- **Name:** ${entry.name}`,
    `- **Category:** ${entry.category}`,
    `- **Auth:** \`${entry.auth}\``,
    `- **CORS Ready:** \`${entry.cors}\``,
    `- **Test URL:** ${entry.test_url}`,
    `- **Official Docs:** ${entry.docs || 'N/A'}`,
    ``,
    `### Catalog JSON`,
    '```json',
    JSON.stringify(entry, null, 2),
    '```',
  ].join('\n');

  return `https://github.com/KamalAboueidd/fetchly/issues/new?title=${encodeURIComponent(
    title
  )}&body=${encodeURIComponent(body)}`;
}
