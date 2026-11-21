/**
 * Utility to safely validate external URLs for docs and signup links.
 * Returns the trimmed string only if new URL() parses and the protocol is http: or https:, else null.
 */
export function safeExternalHref(value: string | null | undefined): string | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

