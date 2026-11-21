import { LIMITS } from './config.js';
import { checkRateLimit } from './limits.js';
import { mockStreamGenerator, groqToolStreamGenerator } from './provider.js';

function parseAllowedOrigins(env) {
  const raw = (env && env.ALLOWED_ORIGINS) || 'http://localhost:4321,https://fetchly.kamaal.online';
  return raw.split(',').map(o => o.trim()).filter(Boolean);
}

function getCorsHeaders(origin, allowedOrigins) {
  const headers = new Headers();
  const isLocal = origin && (
    origin.startsWith('http://localhost') || 
    origin.startsWith('http://127.0.0.1')
  );
  if (origin && (allowedOrigins.includes(origin) || isLocal)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Accept');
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
    const approxBytes = Math.ceil((img.length - img.indexOf(',') - 1) * 0.75);
    if (approxBytes > LIMITS.MAX_IMAGE_BYTES) {
      return { valid: false, error: 'Image exceeds max size of 4 MB' };
    }
  }

  const locale = (body.locale === 'ar') ? 'ar' : 'en';
  const wantsStream = body.stream === true;

  return { valid: true, messages, images, locale, wantsStream };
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

      // Check abuse limits (visitor & daily)
      const rateCheck = await checkRateLimit(request, env);
      if (!rateCheck.allowed) {
        return jsonResponse({
          error: rateCheck.reason === 'daily_cap_exceeded' 
            ? 'Daily limit reached. Try again tomorrow.' 
            : 'Too many messages. Wait a few minutes.',
          retryAfter: rateCheck.retryAfter
        }, 429, corsHeaders);
      }

      let reqBody;
      try {
        reqBody = await request.json();
      } catch {
        return jsonResponse({ error: 'Malformed JSON payload' }, 400, corsHeaders);
      }

      const validation = validateChatInput(reqBody);
      if (!validation.valid) {
        return jsonResponse({ error: validation.error }, 400, corsHeaders);
      }

      const { messages, locale, wantsStream } = validation;
      const acceptHeader = request.headers.get('Accept') || '';
      const isStream = wantsStream || acceptHeader.includes('text/event-stream');

      const isMock = !env.GROQ_API_KEY || env.MOCK === 'true' || env.NODE_ENV === 'test';

      const generator = isMock
        ? mockStreamGenerator(messages, locale)
        : groqToolStreamGenerator(messages, env, request.signal);

      if (isStream) {
        const stream = new ReadableStream({
          async start(controller) {
            const encoder = new TextEncoder();
            try {
              for await (const event of generator) {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
              }
            } catch (err) {
              console.error('Provider execution error:', err && err.message ? err.message : err);
              // Graceful fallback to local catalog stream if provider hits rate limit or error
              try {
                for await (const fallbackEvent of mockStreamGenerator(messages, locale)) {
                  if (fallbackEvent.type !== 'thought') {
                    controller.enqueue(encoder.encode(`data: ${JSON.stringify(fallbackEvent)}\n\n`));
                  }
                }
              } catch {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'error', code: 'unavailable' })}\n\n`));
                controller.enqueue(encoder.encode(`data: ${JSON.stringify({ type: 'done' })}\n\n`));
              }
            } finally {
              controller.close();
            }
          }
        });

        const sseHeaders = new Headers(corsHeaders);
        sseHeaders.set('Content-Type', 'text/event-stream; charset=utf-8');
        sseHeaders.set('Cache-Control', 'no-cache');
        sseHeaders.set('Connection', 'keep-alive');
        return new Response(stream, { status: 200, headers: sseHeaders });
      } else {
        // Collect stream items for JSON response compatibility
        let answer = '';
        let recommendations = [];
        try {
          for await (const event of generator) {
            if (event.type === 'text') {
              answer += event.delta;
            } else if (event.type === 'recs') {
              recommendations = event.items || [];
            }
          }
        } catch {
          return jsonResponse({ error: 'The assistant is unavailable right now.' }, 500, corsHeaders);
        }

        return jsonResponse({
          answer,
          recommendations
        }, 200, corsHeaders);
      }
    }

    // Route: POST /transcribe
    if (url.pathname === '/transcribe') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
      }

      if (env.VOICE_ENABLED !== 'true') {
        return jsonResponse({ error: 'Voice transcription is disabled' }, 403, corsHeaders);
      }

      return jsonResponse({ error: 'Voice transcription is not available yet' }, 403, corsHeaders);
    }

    return jsonResponse({ error: 'Not found' }, 404, corsHeaders);
  }
};
