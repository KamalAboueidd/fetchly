export const NOT_PUBLISHED_LABEL = 'Not published by provider';

export const VAGUE_LIMIT_PATTERNS: RegExp[] = [
  /^public\s+free\s+tier$/i,
  /^free\s+public\s+(tier|access)$/i,
  /^generous(\s+(limits?|rate\s+limits?|developer\s+tier|cdn\s+cache))?$/i,
  /^free$/i,
  /^free\s+(tier|testing|trial|plan)$/i,
  /^free\s+trial\s*\/\s*dev\s+keys$/i,
  /^unverified$/i,
  /^unknown$/i,
  /^not\s+reviewed(\s+yet)?$/i,
  /^static\s+cdn\s+cache$/i,
  /^unlimited$/i,
  /^unlimited\s+public\s+models$/i,
  /^free\s+tier\s*\(key\s*['"]?\w+['"]?\)$/i,
];

export interface RateLimitFields {
  free_limit?: string | null;
  rateLimitRequests?: number | null;
  rateLimitWindow?: string | null;
  dailyQuota?: number | null;
  monthlyQuota?: number | null;
  quotaResetWindow?: string | null;
  cacheTtlSeconds?: number | null;
  cacheExpiry?: string | null;
  rateLimitSourceUrl?: string | null;
  lastVerifiedAt?: string | null;
  rateLimitScope?: string | null;
  rateLimitNote?: string | null;
}

export interface FormattedRateLimitMetadata {
  /** Exact rate limit string or "Not published by provider" */
  rateLimitLabel: string;
  /** Compact 1-line summary for cards & assistant pills */
  compactSummary: string;
  /** Separate daily/monthly quota summary or null */
  quotaLabel: string;
  /** Quota reset window description or "Not published by provider" */
  resetLabel: string;
  /** Scope (per-IP, per-key, per-account, per-endpoint) or "Not published by provider" */
  scopeLabel: string;
  /** Provider response cache TTL / expiry or "Not published by provider" */
  cacheLabel: string;
  /** Verified documentation URL when known */
  sourceUrl: string | null;
  /** ISO date string of last verification */
  lastVerifiedAt: string | null;
  /** Extra free-tier nuance (kept separate from exact numeric limits) */
  note: string | null;
  /** True when the entry has an exact documented numeric rate limit or quota */
  hasDocumentedLimit: boolean;
  /** True when cache TTL / expiry is explicitly documented */
  hasDocumentedCache: boolean;
}

export function isVagueLimitPlaceholder(value: string | null | undefined): boolean {
  if (!value) return true;
  const normalized = value.trim().replace(/\s+/g, ' ');
  if (!normalized) return true;
  return VAGUE_LIMIT_PATTERNS.some((re) => re.test(normalized));
}

function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function formatDurationSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  if (seconds % 86400 === 0) {
    const days = seconds / 86400;
    return days === 1 ? '24 hours (1 day)' : `${days} days`;
  }
  if (seconds % 3600 === 0) {
    const hours = seconds / 3600;
    return hours === 1 ? '1 hour (3,600s)' : `${hours} hours (${formatNumber(seconds)}s)`;
  }
  if (seconds % 60 === 0) {
    const mins = seconds / 60;
    return mins === 1 ? '1 minute (60s)' : `${mins} minutes (${formatNumber(seconds)}s)`;
  }
  return `${formatNumber(seconds)}s`;
}

export function getRateLimitMetadata(api: RateLimitFields | null | undefined): FormattedRateLimitMetadata {
  if (!api) {
    return {
      rateLimitLabel: NOT_PUBLISHED_LABEL,
      compactSummary: NOT_PUBLISHED_LABEL,
      quotaLabel: NOT_PUBLISHED_LABEL,
      resetLabel: NOT_PUBLISHED_LABEL,
      scopeLabel: NOT_PUBLISHED_LABEL,
      cacheLabel: NOT_PUBLISHED_LABEL,
      sourceUrl: null,
      lastVerifiedAt: null,
      note: null,
      hasDocumentedLimit: false,
      hasDocumentedCache: false,
    };
  }

  // 1. Exact Rate Limit (requests / window)
  let rateLimitLabel = NOT_PUBLISHED_LABEL;
  let hasDocumentedLimit = false;

  if (typeof api.rateLimitRequests === 'number' && api.rateLimitRequests > 0 && api.rateLimitWindow) {
    rateLimitLabel = `${formatNumber(api.rateLimitRequests)} req / ${api.rateLimitWindow}`;
    hasDocumentedLimit = true;
  } else if (api.free_limit && !isVagueLimitPlaceholder(api.free_limit) && /\d/.test(api.free_limit)) {
    rateLimitLabel = api.free_limit.trim();
    hasDocumentedLimit = true;
  }

  // 2. Separate Daily / Monthly Quotas
  const quotaParts: string[] = [];
  if (typeof api.dailyQuota === 'number' && api.dailyQuota > 0) {
    quotaParts.push(`${formatNumber(api.dailyQuota)} / day`);
    hasDocumentedLimit = true;
  }
  if (typeof api.monthlyQuota === 'number' && api.monthlyQuota > 0) {
    quotaParts.push(`${formatNumber(api.monthlyQuota)} / month`);
    hasDocumentedLimit = true;
  }
  const quotaLabel = quotaParts.length > 0 ? quotaParts.join(' · ') : NOT_PUBLISHED_LABEL;

  // 3. Quota Reset Window
  const resetLabel =
    api.quotaResetWindow && api.quotaResetWindow.trim()
      ? api.quotaResetWindow.trim()
      : NOT_PUBLISHED_LABEL;

  // 4. Scope (per-IP, per-key, per-account, per-endpoint)
  const scopeLabel =
    api.rateLimitScope && api.rateLimitScope.trim()
      ? api.rateLimitScope.trim()
      : NOT_PUBLISHED_LABEL;

  // 5. Provider Response Cache TTL / Expiry (never confused with Fetchly probe cache)
  let cacheLabel = NOT_PUBLISHED_LABEL;
  let hasDocumentedCache = false;
  if (typeof api.cacheTtlSeconds === 'number' && api.cacheTtlSeconds > 0) {
    const formatted = formatDurationSeconds(api.cacheTtlSeconds);
    cacheLabel =
      api.cacheExpiry && api.cacheExpiry.trim()
        ? `${formatted} — ${api.cacheExpiry.trim()}`
        : formatted;
    hasDocumentedCache = true;
  } else if (api.cacheExpiry && api.cacheExpiry.trim()) {
    cacheLabel = api.cacheExpiry.trim();
    hasDocumentedCache = true;
  }

  // 6. Compact single-line summary for Explorer cards & AI cards
  let compactSummary = NOT_PUBLISHED_LABEL;
  if (typeof api.rateLimitRequests === 'number' && api.rateLimitRequests > 0 && api.rateLimitWindow) {
    compactSummary = `${formatNumber(api.rateLimitRequests)}/${shortWindow(api.rateLimitWindow)}`;
    if (typeof api.dailyQuota === 'number' && api.dailyQuota > 0) {
      compactSummary += ` · ${formatCompactCount(api.dailyQuota)}/day`;
    } else if (typeof api.monthlyQuota === 'number' && api.monthlyQuota > 0) {
      compactSummary += ` · ${formatCompactCount(api.monthlyQuota)}/mo`;
    }
  } else if (quotaParts.length > 0) {
    compactSummary = quotaParts[0];
  } else if (hasDocumentedLimit) {
    compactSummary = rateLimitLabel;
  }

  // 7. Source URL, lastVerifiedAt, and separate nuance note
  const sourceUrl =
    api.rateLimitSourceUrl && /^https?:\/\//i.test(api.rateLimitSourceUrl.trim())
      ? api.rateLimitSourceUrl.trim()
      : null;
  const lastVerifiedAt =
    api.lastVerifiedAt && api.lastVerifiedAt.trim() ? api.lastVerifiedAt.trim() : null;
  const note =
    api.rateLimitNote && api.rateLimitNote.trim() ? api.rateLimitNote.trim() : null;

  return {
    rateLimitLabel,
    compactSummary,
    quotaLabel,
    resetLabel,
    scopeLabel,
    cacheLabel,
    sourceUrl,
    lastVerifiedAt,
    note,
    hasDocumentedLimit,
    hasDocumentedCache,
  };
}

function shortWindow(windowStr: string): string {
  const w = windowStr.toLowerCase().trim();
  if (w === 'second' || w === 'sec') return 's';
  if (w === 'minute' || w === 'min') return 'min';
  if (w === 'hour' || w === 'hr') return 'hr';
  if (w === 'day') return 'day';
  if (w === 'month' || w === 'mo') return 'mo';
  return w;
}

function formatCompactCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(n % 1_000 === 0 ? 0 : 1)}K`;
  return String(n);
}
