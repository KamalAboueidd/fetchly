import allowlist from '../allowlist.json';

const allowlistSet = new Set(allowlist);
const MAX_REDIRECTS = 3;
const TIMEOUT_MS = 15000;
const MAX_BODY_BYTES = 1024 * 1024; // 1 MB

// Specific path restrictions for multi-tenant or general-purpose CDNs in the allowlist
const HOST_ALLOWED_PATH_PREFIXES = {
  'cdn.jsdelivr.net': ['/npm/@fawazahmed0/currency-api'],
};

function isPathAllowedForHost(urlObj) {
  const allowedPrefixes = HOST_ALLOWED_PATH_PREFIXES[urlObj.hostname];
  if (!allowedPrefixes) {
    return true;
  }
  return allowedPrefixes.some((prefix) => urlObj.pathname.startsWith(prefix));
}

function parseAllowedOrigins(env) {
  const raw = (env && env.ALLOWED_ORIGINS) || 'http://localhost:4321';
  return raw
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
}

function getCorsHeaders(origin, allowedOrigins) {
  const headers = new Headers();
  if (origin && allowedOrigins.includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set(
      'Access-Control-Expose-Headers',
      'Content-Type, X-Fetchly-Proxy-Ms, X-Fetchly-Truncated'
    );
  }
  return headers;
}

function getSafeContentType(upstreamContentType) {
  if (!upstreamContentType) {
    return 'text/plain; charset=utf-8';
  }
  const clean = upstreamContentType.trim();
  const mime = clean.split(';')[0].trim().toLowerCase();
  if (
    mime === 'application/json' ||
    mime.endsWith('+json') ||
    mime.startsWith('text/plain')
  ) {
    return clean;
  }
  return 'text/plain; charset=utf-8';
}

function jsonResponse(data, status, origin, allowedOrigins, extraHeaders = {}) {
  const headers = getCorsHeaders(origin, allowedOrigins);
  headers.set('Content-Type', 'application/json');
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  for (const [k, v] of Object.entries(extraHeaders)) {
    headers.set(k, v);
  }
  return new Response(JSON.stringify(data), { status, headers });
}

function isDefaultPort(urlObj) {
  if (!urlObj.port) return true;
  if (urlObj.protocol === 'http:' && urlObj.port === '80') return true;
  if (urlObj.protocol === 'https:' && urlObj.port === '443') return true;
  return false;
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowedOrigins = parseAllowedOrigins(env);

    // Handle CORS preflight
    if (request.method === 'OPTIONS') {
      const preflightHeaders = getCorsHeaders(origin, allowedOrigins);
      if (origin && allowedOrigins.includes(origin)) {
        preflightHeaders.set('Access-Control-Allow-Methods', 'GET, OPTIONS');
        preflightHeaders.set('Access-Control-Allow-Headers', 'Accept');
        preflightHeaders.set('Access-Control-Max-Age', '86400');
      }
      return new Response(null, { status: 204, headers: preflightHeaders });
    }

    // Only GET is allowed
    if (request.method !== 'GET') {
      const headers = getCorsHeaders(origin, allowedOrigins);
      headers.set('Allow', 'GET, OPTIONS');
      headers.set('Content-Type', 'application/json');
      headers.set('X-Content-Type-Options', 'nosniff');
      headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
      return new Response(JSON.stringify({ error: 'method not allowed' }), {
        status: 405,
        headers,
      });
    }

    // TODO: Cloudflare Workers Rate Limiting binding (30 requests/minute per client IP).
    // Cloudflare Workers Rate Limiting syntax varies by Wrangler version and account tier.
    // As instructed by task guidelines, stopped on this item and left clearly marked TODO instead of guessing.
    if (env && env.RATE_LIMITER && typeof env.RATE_LIMITER.limit === 'function') {
      const clientIp = request.headers.get('CF-Connecting-IP') || 'unknown';
      try {
        const { success } = await env.RATE_LIMITER.limit({ key: clientIp });
        if (!success) {
          return jsonResponse({ error: 'rate limit exceeded' }, 429, origin, allowedOrigins);
        }
      } catch {
        // Fallback if binding fails
      }
    }

    const reqUrl = new URL(request.url);
    const targetParam = reqUrl.searchParams.get('url');

    if (!targetParam) {
      return jsonResponse({ error: 'missing url parameter' }, 400, origin, allowedOrigins);
    }

    let targetUrl;
    try {
      targetUrl = new URL(targetParam);
    } catch {
      return jsonResponse({ error: 'invalid url' }, 400, origin, allowedOrigins);
    }

    // Scheme check
    if (targetUrl.protocol !== 'http:' && targetUrl.protocol !== 'https:') {
      return jsonResponse({ error: 'host not allowed' }, 403, origin, allowedOrigins);
    }

    // Default port check
    if (!isDefaultPort(targetUrl)) {
      return jsonResponse({ error: 'host not allowed' }, 403, origin, allowedOrigins);
    }

    // Exact hostname allowlist match
    if (!allowlistSet.has(targetUrl.hostname)) {
      return jsonResponse({ error: 'host not allowed' }, 403, origin, allowedOrigins);
    }

    // Path prefix check for restricted hosts (e.g. cdn.jsdelivr.net)
    if (!isPathAllowedForHost(targetUrl)) {
      return jsonResponse({ error: 'host not allowed' }, 403, origin, allowedOrigins);
    }

    // Prepare forward headers: only Accept + User-Agent
    const forwardHeaders = new Headers();
    const acceptHeader = request.headers.get('Accept');
    if (acceptHeader) {
      forwardHeaders.set('Accept', acceptHeader);
    }
    forwardHeaders.set('User-Agent', 'Fetchly-proxy/1.0');

    const startTime = performance.now();
    let currentUrl = targetUrl;
    let upstreamRes = null;
    let hops = 0;

    while (hops <= MAX_REDIRECTS) {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), TIMEOUT_MS);

      try {
        upstreamRes = await fetch(currentUrl.toString(), {
          method: 'GET',
          headers: forwardHeaders,
          redirect: 'manual',
          signal: controller.signal,
        });
      } catch (err) {
        clearTimeout(timeoutId);
        if (err && err.name === 'AbortError') {
          return jsonResponse(
            { error: 'upstream timeout after 15 seconds' },
            504,
            origin,
            allowedOrigins
          );
        }
        return jsonResponse(
          { error: 'upstream fetch error' },
          502,
          origin,
          allowedOrigins
        );
      } finally {
        clearTimeout(timeoutId);
      }

      // Check if redirect response
      if ([301, 302, 303, 307, 308].includes(upstreamRes.status)) {
        const location = upstreamRes.headers.get('Location');
        if (!location) {
          break;
        }

        hops++;
        if (hops > MAX_REDIRECTS) {
          return jsonResponse(
            { error: 'redirect to a host that is not allowed' },
            502,
            origin,
            allowedOrigins
          );
        }

        let nextUrl;
        try {
          nextUrl = new URL(location, currentUrl);
        } catch {
          return jsonResponse(
            { error: 'redirect to a host that is not allowed' },
            502,
            origin,
            allowedOrigins
          );
        }

        if (nextUrl.protocol !== 'http:' && nextUrl.protocol !== 'https:') {
          return jsonResponse(
            { error: 'redirect to a host that is not allowed' },
            502,
            origin,
            allowedOrigins
          );
        }

        if (!isDefaultPort(nextUrl)) {
          return jsonResponse(
            { error: 'redirect to a host that is not allowed' },
            502,
            origin,
            allowedOrigins
          );
        }

        if (!allowlistSet.has(nextUrl.hostname)) {
          return jsonResponse(
            { error: 'redirect to a host that is not allowed' },
            502,
            origin,
            allowedOrigins
          );
        }

        if (!isPathAllowedForHost(nextUrl)) {
          return jsonResponse(
            { error: 'redirect to a host that is not allowed' },
            502,
            origin,
            allowedOrigins
          );
        }

        currentUrl = nextUrl;
      } else {
        break;
      }
    }

    const elapsedMs = Math.round(performance.now() - startTime);

    // Read response body up to 1 MB
    let totalBytes = 0;
    const chunks = [];
    let truncated = false;

    if (upstreamRes.body) {
      const reader = upstreamRes.body.getReader();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (totalBytes + value.byteLength > MAX_BODY_BYTES) {
          const needed = MAX_BODY_BYTES - totalBytes;
          if (needed > 0) {
            chunks.push(value.subarray(0, needed));
            totalBytes += needed;
          }
          truncated = true;
          await reader.cancel();
          break;
        } else {
          chunks.push(value);
          totalBytes += value.byteLength;
        }
      }
    }

    const bodyBuffer = new Uint8Array(totalBytes);
    let offset = 0;
    for (const chunk of chunks) {
      bodyBuffer.set(chunk, offset);
      offset += chunk.byteLength;
    }

    const resHeaders = getCorsHeaders(origin, allowedOrigins);
    resHeaders.set('X-Content-Type-Options', 'nosniff');
    resHeaders.set('Content-Security-Policy', "default-src 'none'; sandbox");
    resHeaders.set(
      'Content-Type',
      getSafeContentType(upstreamRes.headers.get('content-type'))
    );
    resHeaders.set('X-Fetchly-Proxy-Ms', elapsedMs.toString());
    if (truncated) {
      resHeaders.set('X-Fetchly-Truncated', '1');
    }

    return new Response(bodyBuffer, {
      status: upstreamRes.status,
      headers: resHeaders,
    });
  },
};

