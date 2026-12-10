export interface ParsedCurl {
  method: string;
  url: string;
  headers: Record<string, string>;
  body: string | null;
}

export type CodeTarget = 'javascript' | 'react' | 'flutter' | 'python';

function tokenizeShell(input: string): string[] {
  // Collapse backslash-newline continuations
  const normalized = input.replace(/\\\r?\n/g, ' ').trim();
  const tokens: string[] = [];
  let current = '';
  let quote: "'" | '"' | null = null;

  for (let i = 0; i < normalized.length; i++) {
    const ch = normalized[i];
    if (quote) {
      if (ch === '\\' && quote === '"' && i + 1 < normalized.length) {
        current += normalized[++i];
      } else if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === "'" || ch === '"') {
      quote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = '';
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

export function parseCurlCommand(raw: string): { ok: true; data: ParsedCurl } | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: 'Paste a cURL command to convert.' };
  }

  const tokens = tokenizeShell(trimmed);
  if (tokens.length === 0) {
    return { ok: false, error: 'Could not parse cURL command.' };
  }

  let idx = tokens[0].toLowerCase() === 'curl' ? 1 : 0;
  let method = '';
  let url = '';
  const headers: Record<string, string> = {};
  const dataParts: string[] = [];

  while (idx < tokens.length) {
    const tok = tokens[idx];

    if (tok === '-X' || tok === '--request') {
      method = (tokens[++idx] || 'GET').toUpperCase();
    } else if (tok === '-H' || tok === '--header') {
      const headerLine = tokens[++idx] || '';
      const sep = headerLine.indexOf(':');
      if (sep > 0) {
        const key = headerLine.slice(0, sep).trim();
        const val = headerLine.slice(sep + 1).trim();
        if (key) headers[key] = val;
      }
    } else if (
      tok === '-d' ||
      tok === '--data' ||
      tok === '--data-raw' ||
      tok === '--data-binary' ||
      tok === '--data-urlencode'
    ) {
      const val = tokens[++idx];
      if (val !== undefined) dataParts.push(val);
    } else if (tok === '-u' || tok === '--user') {
      const creds = tokens[++idx] || '';
      if (creds && typeof btoa === 'function') {
        headers['Authorization'] = `Basic ${btoa(creds)}`;
      } else if (creds) {
        headers['Authorization'] = `Basic ${creds}`;
      }
    } else if (tok === '-A' || tok === '--user-agent') {
      const ua = tokens[++idx];
      if (ua) headers['User-Agent'] = ua;
    } else if (tok === '--url') {
      url = tokens[++idx] || '';
    } else if (!tok.startsWith('-') && /^https?:\/\//i.test(tok)) {
      url = tok;
    } else if (!tok.startsWith('-') && !url && tok.includes('.')) {
      url = `https://${tok}`;
    }

    idx++;
  }

  if (!url) {
    return { ok: false, error: 'No valid HTTP/HTTPS URL found in this cURL command.' };
  }

  const body = dataParts.length > 0 ? dataParts.join('&') : null;
  const finalMethod = method || (body ? 'POST' : 'GET');

  return {
    ok: true,
    data: {
      method: finalMethod,
      url,
      headers,
      body,
    },
  };
}

export function generateCodeFromCurl(parsed: ParsedCurl, target: CodeTarget): string {
  const hasHeaders = Object.keys(parsed.headers).length > 0;
  const hasBody = parsed.body !== null;

  if (target === 'javascript') {
    const opts: string[] = [];
    if (parsed.method !== 'GET') opts.push(`  method: '${parsed.method}',`);
    if (hasHeaders) {
      opts.push(`  headers: ${JSON.stringify(parsed.headers, null, 2).replace(/\n/g, '\n  ')},`);
    }
    if (hasBody) {
      opts.push(`  body: ${JSON.stringify(parsed.body)},`);
    }

    if (opts.length === 0) {
      return `const res = await fetch(${JSON.stringify(parsed.url)});\nif (!res.ok) throw new Error(\`HTTP \${res.status}\`);\nconst data = await res.json();\nconsole.log(data);`;
    }

    return `const res = await fetch(${JSON.stringify(parsed.url)}, {\n${opts.join('\n')}\n});\nif (!res.ok) throw new Error(\`HTTP \${res.status}\`);\nconst data = await res.json();\nconsole.log(data);`;
  }

  if (target === 'react') {
    const opts: string[] = [];
    if (parsed.method !== 'GET') opts.push(`        method: '${parsed.method}',`);
    if (hasHeaders) {
      opts.push(`        headers: ${JSON.stringify(parsed.headers, null, 2).replace(/\n/g, '\n        ')},`);
    }
    if (hasBody) {
      opts.push(`        body: ${JSON.stringify(parsed.body)},`);
    }
    const fetchCall =
      opts.length > 0
        ? `fetch(${JSON.stringify(parsed.url)}, {\n${opts.join('\n')}\n        signal: controller.signal,\n      })`
        : `fetch(${JSON.stringify(parsed.url)}, { signal: controller.signal })`;

    return `import { useEffect, useState } from 'react';

export function useApiData<T = unknown>() {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    (async () => {
      try {
        const res = await ${fetchCall};
        if (!res.ok) throw new Error(\`HTTP \${res.status}\`);
        setData(await res.json());
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setError((err as Error).message);
        }
      } finally {
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, []);

  return { data, loading, error };
}`;
  }

  if (target === 'flutter') {
    const methodLower = parsed.method.toLowerCase();
    const supportedDirect = ['get', 'post', 'put', 'patch', 'delete'].includes(methodLower);
    const fnName = supportedDirect ? methodLower : 'get';

    const args: string[] = [`  Uri.parse('${parsed.url.replace(/'/g, "\\'")}')`];
    if (hasHeaders) {
      const headerEntries = Object.entries(parsed.headers)
        .map(([k, v]) => `    '${k.replace(/'/g, "\\'")}': '${v.replace(/'/g, "\\'")}',`)
        .join('\n');
      args.push(`  headers: {\n${headerEntries}\n  }`);
    }
    if (hasBody && fnName !== 'get') {
      args.push(`  body: ${JSON.stringify(parsed.body)}`);
    }

    return `import 'dart:convert';
import 'package:http/http.dart' as http;

Future<dynamic> fetchData() async {
  final response = await http.${fnName}(
${args.join(',\n')},
  );

  if (response.statusCode >= 200 && response.statusCode < 300) {
    return jsonDecode(response.body);
  }
  throw Exception('Request failed: \${response.statusCode}');
}`;
  }

  // Python requests
  const methodLower = parsed.method.toLowerCase();
  const lines: string[] = ['import requests', ''];
  lines.push(`url = ${JSON.stringify(parsed.url)}`);
  if (hasHeaders) {
    lines.push(`headers = ${JSON.stringify(parsed.headers, null, 2)}`);
  }
  if (hasBody) {
    lines.push(`payload = ${JSON.stringify(parsed.body)}`);
  }
  const callArgs = ['url'];
  if (hasHeaders) callArgs.push('headers=headers');
  if (hasBody) callArgs.push('data=payload');
  callArgs.push('timeout=15');

  lines.push('');
  lines.push(`res = requests.${methodLower}(${callArgs.join(', ')})`);
  lines.push('res.raise_for_status()');
  lines.push('data = res.json()');
  lines.push('print(data)');

  return lines.join('\n');
}
