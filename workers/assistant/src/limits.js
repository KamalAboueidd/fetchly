import { LIMITS } from './config.js';

// In-memory fallback counters for development/mocking (resets when isolate recycles)
const memoryRateLimits = new Map();
let memoryDailyCount = 0;
let memoryDailyDate = new Date().toISOString().slice(0, 10);

/**
 * SHA-256 hash helper with salt
 */
async function hashIp(ip, salt) {
  const enc = new TextEncoder();
  const data = enc.encode(`${salt}:${ip || 'unknown'}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Abuse control interface:
 * Checks per-visitor rate limit (12 msgs / 10 min) and global daily cap (300/day).
 * Storage:
 * 1. Cloudflare Workers Rate Limiting binding (RATE_LIMITER) if bound.
 * 2. Workers KV (ASSISTANT_KV) if bound.
 * 3. In-memory fallback (isolated per instance).
 */
export async function checkRateLimit(request, env, scope = 'chat') {
  const clientIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
  const salt = env.SALT || 'fetchly-default-salt';
  const ipHash = await hashIp(clientIp, salt);
  const today = new Date().toISOString().slice(0, 10);
  const dailyCap = parseInt(env.ASSISTANT_DAILY_CAP || String(LIMITS.DEFAULT_DAILY_CAP), 10);

  // 1. Check Cloudflare Rate Limiter binding if available
  if (env.RATE_LIMITER && typeof env.RATE_LIMITER.limit === 'function') {
    const { success } = await env.RATE_LIMITER.limit({ key: ipHash });
    if (!success) {
      return { allowed: false, reason: 'rate_limited', retryAfter: 60 };
    }
  }

  // 2. Check KV if available
  if (env.ASSISTANT_KV && typeof env.ASSISTANT_KV.get === 'function') {
    // Check daily cap
    const dailyKey = `daily:${today}`;
    const currentDaily = parseInt((await env.ASSISTANT_KV.get(dailyKey)) || '0', 10);
    if (currentDaily >= dailyCap) {
      return { allowed: false, reason: 'daily_cap_exceeded', retryAfter: 3600 };
    }

    // Check visitor window
    const visitorKey = `ip:${scope}:${ipHash}`;
    const currentVisitor = parseInt((await env.ASSISTANT_KV.get(visitorKey)) || '0', 10);
    if (currentVisitor >= LIMITS.PER_VISITOR_LIMIT) {
      return { allowed: false, reason: 'rate_limited', retryAfter: 300 };
    }

    // Increment KV counters (Note: KV counters are eventually consistent and can overshoot slightly)
    await env.ASSISTANT_KV.put(visitorKey, String(currentVisitor + 1), { expirationTtl: LIMITS.PER_VISITOR_PERIOD_SEC });
    await env.ASSISTANT_KV.put(dailyKey, String(currentDaily + 1), { expirationTtl: 86400 * 2 });
    return { allowed: true, currentDaily: currentDaily + 1, currentVisitor: currentVisitor + 1 };
  }

  // 3. Fallback: In-memory counter
  if (memoryDailyDate !== today) {
    memoryDailyDate = today;
    memoryDailyCount = 0;
    memoryRateLimits.clear();
  }

  if (memoryDailyCount >= dailyCap) {
    return { allowed: false, reason: 'daily_cap_exceeded', retryAfter: 3600 };
  }

  const now = Date.now();
  const visitorKey = `${scope}:${ipHash}`;
  const visitorRecord = memoryRateLimits.get(visitorKey) || { count: 0, resetAt: now + LIMITS.PER_VISITOR_PERIOD_SEC * 1000 };
  if (now > visitorRecord.resetAt) {
    visitorRecord.count = 0;
    visitorRecord.resetAt = now + LIMITS.PER_VISITOR_PERIOD_SEC * 1000;
  }

  if (visitorRecord.count >= LIMITS.PER_VISITOR_LIMIT) {
    return { allowed: false, reason: 'rate_limited', retryAfter: Math.ceil((visitorRecord.resetAt - now) / 1000) };
  }

  visitorRecord.count += 1;
  memoryRateLimits.set(visitorKey, visitorRecord);
  memoryDailyCount += 1;

  return { allowed: true, currentDaily: memoryDailyCount, currentVisitor: visitorRecord.count };
}

