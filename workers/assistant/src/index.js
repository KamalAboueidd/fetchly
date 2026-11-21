import { LIMITS } from './config.js';
import { buildSystemPrompt } from './prompt.js';
import { checkRateLimit } from './limits.js';
import { callProvider, callTranscribeProvider, mockComplete, mockTranscribe } from './provider.js';
import catalog from '../catalog.json' with { type: 'json' };

const catalogMap = new Map(catalog.map(a => [a.id, a]));
const catalogJsonString = JSON.stringify(catalog);

function parseAllowedOrigins(env) {
  const raw = (env && env.ALLOWED_ORIGINS) || 'http://localhost:4321';
  return raw.split(',').map(o => o.trim()).filter(Boolean);
}

function getCorsHeaders(origin, allowedOrigins) {
  const headers = new Headers();
  if (origin && allowedOrigins.includes(origin)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type');
  }
  return headers;
}

function jsonResponse(data, status = 200, corsHeaders) {
  const headers = new Headers(corsHeaders);
  headers.set('Content-Type', 'application/json; charset=utf-8');
  return new Response(JSON.stringify(data), { status, headers });
}

function validateChatInput(body) {
  if (!body || typeof body !== 'object') {
    return { valid: false, error: 'Invalid JSON request body' };
  }

  const messages = body.messages;
  if (!Array.isArray(messages) || messages.length === 0) {
    return { valid: false, error: 'messages must be a non-empty array' };
  }

  if (messages.length > LIMITS.MAX_TURNS) {
    return { valid: false, error: `Conversation exceeds limit of ${LIMITS.MAX_TURNS} turns` };
  }

  for (const m of messages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant')) {
      return { valid: false, error: 'Message role must be either "user" or "assistant"' };
    }
    if (typeof m.content !== 'string') {
      return { valid: false, error: 'Message content must be a string' };
    }
    if (m.role === 'user' && m.content.length > LIMITS.MAX_USER_MSG_CHARS) {
      return { valid: false, error: `User message exceeds limit of ${LIMITS.MAX_USER_MSG_CHARS} characters` };
    }
  }

  const images = body.images || [];
  if (!Array.isArray(images)) {
    return { valid: false, error: 'images must be an array' };
  }
  if (images.length > LIMITS.MAX_IMAGES) {
    return { valid: false, error: `At most ${LIMITS.MAX_IMAGES} images are allowed` };
  }
  for (const img of images) {
    if (typeof img !== 'string') {
      return { valid: false, error: 'Image must be a data URL string' };
    }
    if (!/^data:image\/(png|jpeg|webp);base64,/.test(img)) {
      return { valid: false, error: 'Images must be data URLs of type png, jpeg, or webp' };
    }
    // Estimate bytes from base64 length: length * 3/4
    const approxBytes = Math.ceil((img.length - img.indexOf(',') - 1) * 0.75);
    if (approxBytes > LIMITS.MAX_IMAGE_BYTES) {
      return { valid: false, error: 'Image exceeds max size of 4 MB' };
    }
  }

  const locale = (body.locale === 'ar') ? 'ar' : 'en';

  return { valid: true, messages, images, locale };
}

function sanitizeAssistantOutput(rawOutput, locale) {
  let answer = typeof rawOutput.answer === 'string' ? rawOutput.answer : '';
  // Strip code fences or html if inadvertently generated
  answer = answer.replace(/<[^>]*>/g, '').trim();

  let recs = [];
  if (Array.isArray(rawOutput.recommendations)) {
    for (const rec of rawOutput.recommendations) {
      if (!rec || typeof rec.id !== 'string') continue;
      const apiInfo = catalogMap.get(rec.id);
      if (!apiInfo) {
        // Drop unknown IDs that do not exist in the catalog
        continue;
      }

      const reason = typeof rec.reason === 'string' ? rec.reason.slice(0, LIMITS.MAX_REASON_CHARS) : '';
      const start_steps = Array.isArray(rec.start_steps)
        ? rec.start_steps.filter(s => typeof s === 'string').map(s => s.slice(0, 150)).slice(0, LIMITS.MAX_START_STEPS)
        : [];

      recs.push({
        id: apiInfo.id,
        name: apiInfo.name,
        category: apiInfo.category,
        auth: apiInfo.auth,
        cors_expected: apiInfo.cors_expected,
        docs: `https://fetchly.kamaal.online/explorer?api=${apiInfo.id}`,
        reason,
        start_steps
      });

      if (recs.length >= LIMITS.MAX_RECOMMENDATIONS) break;
    }
  }

  let follow_ups = [];
  if (Array.isArray(rawOutput.follow_ups)) {
    follow_ups = rawOutput.follow_ups
      .filter(f => typeof f === 'string')
      .map(f => f.slice(0, 80))
      .slice(0, LIMITS.MAX_FOLLOW_UPS);
  }

  const usage_note = locale === 'ar'
    ? 'ملاحظة: تأكد دائماً من مراجعة قيود الحصص المجانية ومستندات المزود الرسمية قبل الإطلاق في الإنتاج.'
    : 'Note: Always verify current free tier limits and provider terms before production deployment.';

  return {
    answer,
    recommendations: recs,
    follow_ups,
    usage_note
  };
}

export default {
  async fetch(request, env) {
    const origin = request.headers.get('Origin');
    const allowedOrigins = parseAllowedOrigins(env);
    const corsHeaders = getCorsHeaders(origin, allowedOrigins);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    const url = new URL(request.url);

    // Route: POST /chat
    if (url.pathname === '/chat') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
      }

      // Check abuse limits
      const rateCheck = await checkRateLimit(request, env);
      if (!rateCheck.allowed) {
        return jsonResponse({
          error: rateCheck.reason === 'daily_cap_exceeded' 
            ? 'Assistant daily capacity reached. Please try again tomorrow.' 
            : 'Too many requests. Please wait a few minutes before sending another message.',
          retryAfter: rateCheck.retryAfter
        }, 429, corsHeaders);
      }

      let reqBody;
      try {
        reqBody = await request.json();
      } catch (err) {
        return jsonResponse({ error: 'Malformed JSON payload' }, 400, corsHeaders);
      }

      const validation = validateChatInput(reqBody);
      if (!validation.valid) {
        return jsonResponse({ error: validation.error }, 400, corsHeaders);
      }

      const { messages, images, locale } = validation;
      const systemPrompt = buildSystemPrompt(catalogJsonString, locale);

      let parsedResult;
      try {
        parsedResult = await callProvider(messages, images, systemPrompt, env, locale);
      } catch (firstErr) {
        // Retry ONCE on failure / invalid JSON
        try {
          parsedResult = await callProvider(messages, images, systemPrompt, env, locale);
        } catch (retryErr) {
          // Deterministic fallback on provider failure
          parsedResult = mockComplete(messages, images, locale);
        }
      }

      const responsePayload = sanitizeAssistantOutput(parsedResult, locale);
      return jsonResponse(responsePayload, 200, corsHeaders);
    }

    // Route: POST /transcribe
    if (url.pathname === '/transcribe') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
      }

      if (env.VOICE_ENABLED !== 'true') {
        return jsonResponse({ error: 'Voice transcription is disabled' }, 403, corsHeaders);
      }

      const rateCheck = await checkRateLimit(request, env);
      if (!rateCheck.allowed) {
        return jsonResponse({ error: 'Rate limit exceeded' }, 429, corsHeaders);
      }

      try {
        const formData = await request.formData();
        const file = formData.get('file');
        const locale = formData.get('locale') === 'ar' ? 'ar' : 'en';

        if (!file || !(file instanceof Blob)) {
          return jsonResponse({ error: 'Missing audio file in form data' }, 400, corsHeaders);
        }

        const transcript = await callTranscribeProvider(file, env, locale);
        return jsonResponse(transcript, 200, corsHeaders);
      } catch (err) {
        return jsonResponse({ error: 'Failed to transcribe audio' }, 500, corsHeaders);
      }
    }

    return jsonResponse({ error: 'Not found' }, 404, corsHeaders);
  }
};

