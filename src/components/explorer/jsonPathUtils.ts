export type PathSyntax = 'js' | 'python' | 'dart';

export type PathSegment = string | number;

const SIMPLE_IDENT = /^[a-zA-Z_$][a-zA-Z0-9_$]*$/;

export function tryParseJson(raw: string): { ok: true; data: unknown } | { ok: false } {
  if (!raw || typeof raw !== 'string') return { ok: false };
  const trimmed = raw.trim();
  if (!trimmed || (!trimmed.startsWith('{') && !trimmed.startsWith('['))) {
    return { ok: false };
  }
  try {
    return { ok: true, data: JSON.parse(trimmed) };
  } catch {
    return { ok: false };
  }
}

export function formatJsonPath(
  segments: PathSegment[],
  syntax: PathSyntax = 'js',
  rootVar = 'data'
): string {
  if (segments.length === 0) return rootVar;

  let out = rootVar;
  for (const seg of segments) {
    if (typeof seg === 'number') {
      out += `[${seg}]`;
    } else if (syntax === 'js') {
      out += SIMPLE_IDENT.test(seg) ? `.${seg}` : `[${JSON.stringify(seg)}]`;
    } else if (syntax === 'python') {
      out += `[${JSON.stringify(seg)}]`;
    } else {
      // dart Map<String, dynamic> access
      out += `['${seg.replace(/'/g, "\\'")}']`;
    }
  }
  return out;
}

export function nodeMatchesQuery(
  key: PathSegment | null,
  value: unknown,
  query: string
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;

  if (key !== null && String(key).toLowerCase().includes(q)) {
    return true;
  }

  if (value === null) return 'null'.includes(q);
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return String(value).toLowerCase().includes(q);
  }

  if (Array.isArray(value)) {
    return value.some((item, idx) => nodeMatchesQuery(idx, item, q));
  }

  if (typeof value === 'object') {
    return Object.entries(value as Record<string, unknown>).some(([k, v]) =>
      nodeMatchesQuery(k, v, q)
    );
  }

  return false;
}

export function countMatches(value: unknown, query: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 0;

  let count = 0;
  const walk = (key: PathSegment | null, val: unknown, depth: number) => {
    if (depth > 20) return;
    const keyHit = key !== null && String(key).toLowerCase().includes(q);
    if (val === null || typeof val !== 'object') {
      const valHit = String(val).toLowerCase().includes(q);
      if (keyHit || valHit) count++;
      return;
    }
    if (keyHit) count++;
    if (Array.isArray(val)) {
      for (let i = 0; i < Math.min(val.length, 200); i++) {
        walk(i, val[i], depth + 1);
      }
    } else {
      const entries = Object.entries(val as Record<string, unknown>);
      for (let i = 0; i < Math.min(entries.length, 200); i++) {
        walk(entries[i][0], entries[i][1], depth + 1);
      }
    }
  };

  walk(null, value, 0);
  return count;
}
