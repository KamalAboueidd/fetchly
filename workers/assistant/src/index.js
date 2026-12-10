import { LIMITS, STT_MODEL, GROQ_BASE_URL } from './config.js';
import { checkRateLimit } from './limits.js';
import { mockStreamGenerator, groqToolStreamGenerator, generateApiIntegrationCode } from './provider.js';

const DEFAULT_REVIEWS = [
  {
    id: 'rev-1',
    name: 'Omar Khaled',
    role: 'Flutter Engineer',
    rating: 5,
    comment: 'Found the exact weather and geo APIs I needed for my Flutter capstone project in under two minutes without annoying signups.'
  },
  {
    id: 'rev-2',
    name: 'Sarah Jenkins',
    role: 'Frontend Developer',
    rating: 5,
    comment: 'The zero-CORS guarantee and in-browser Try It panel saved me hours of mock backend configuration. Truly developer-first.'
  },
  {
    id: 'rev-3',
    name: 'Youssef Nabil',
    role: 'Full-Stack Student',
    rating: 5,
    comment: 'Cleanest API directory on the web. Copying ready Dart and React snippets directly from the explorer is a game changer.'
  },
  {
    id: 'rev-4',
    name: 'Alex Chen',
    role: 'Open Source Builder',
    rating: 5,
    comment: 'The archetypes collection (booking, e-commerce, ai-chatbots) makes assembling demo projects for hackathons effortless.'
  }
];

function parseAllowedOrigins(env) {
  const raw = (env && env.ALLOWED_ORIGINS) || 'http://localhost:4321,https://fetchly.kamaal.online,https://fetchhly.vercel.app,https://fetchly.kamalaboueid.workers.dev';
  return raw.split(',').map(o => o.trim()).filter(Boolean);
}

function getCorsHeaders(origin, allowedOrigins) {
  const headers = new Headers();
  const isLocal = origin && (
    origin.startsWith('http://localhost') || 
    origin.startsWith('http://127.0.0.1') ||
    origin.startsWith('http://192.168.') ||
    origin.startsWith('http://10.') ||
    origin.startsWith('http://172.')
  );
  if (origin && (allowedOrigins.includes(origin) || isLocal)) {
    headers.set('Access-Control-Allow-Origin', origin);
    headers.set('Vary', 'Origin');
    headers.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    headers.set('Access-Control-Allow-Headers', 'Content-Type, Accept, X-Admin-Password');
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
      const rateCheck = await checkRateLimit(request, env, 'chat');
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

      const { messages, images, locale, wantsStream } = validation;
      const acceptHeader = request.headers.get('Accept') || '';
      const isStream = wantsStream || acceptHeader.includes('text/event-stream');

      const isMock = !env.GROQ_API_KEY || env.MOCK === 'true' || env.NODE_ENV === 'test';

      const generator = isMock
        ? mockStreamGenerator(messages, locale)
        : groqToolStreamGenerator(messages, env, request.signal, images);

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

      const rateCheck = await checkRateLimit(request, env, 'transcribe');
      if (!rateCheck.allowed) {
        return jsonResponse({
          error: rateCheck.reason === 'daily_cap_exceeded'
            ? 'Daily limit reached. Try again tomorrow.'
            : 'Too many requests. Wait a few minutes.',
          retryAfter: rateCheck.retryAfter
        }, 429, corsHeaders);
      }

      if (!env.GROQ_API_KEY) {
        return jsonResponse({ error: 'Voice transcription service is not configured' }, 503, corsHeaders);
      }

      let formData;
      try {
        formData = await request.formData();
      } catch {
        return jsonResponse({ error: 'Expected multipart/form-data with audio file' }, 400, corsHeaders);
      }

      const audioFile = formData.get('file');
      if (!audioFile || typeof audioFile === 'string') {
        return jsonResponse({ error: 'Missing audio file' }, 400, corsHeaders);
      }

      const MAX_AUDIO_BYTES = 10 * 1024 * 1024; // 10 MB
      if (audioFile.size > MAX_AUDIO_BYTES) {
        return jsonResponse({ error: 'Audio file exceeds 10 MB limit' }, 400, corsHeaders);
      }
      if (audioFile.size === 0) {
        return jsonResponse({ error: 'Audio recording is empty' }, 400, corsHeaders);
      }

      try {
        const groqForm = new FormData();
        groqForm.append('file', audioFile, audioFile.name || 'recording.webm');
        groqForm.append('model', STT_MODEL);
        groqForm.append('response_format', 'json');
        groqForm.append('temperature', '0');

        const language = formData.get('language');
        if (typeof language === 'string' && /^[a-z]{2}$/i.test(language.trim())) {
          groqForm.append('language', language.trim().toLowerCase());
        }

        const sttResp = await fetch(`${GROQ_BASE_URL}/audio/transcriptions`, {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${env.GROQ_API_KEY}`
          },
          body: groqForm,
          signal: request.signal
        });

        if (!sttResp.ok) {
          const errJson = await sttResp.json().catch(() => ({}));
          const errMsg = errJson.error?.message || `Transcription failed (HTTP ${sttResp.status})`;
          return jsonResponse({ error: errMsg }, sttResp.status >= 400 && sttResp.status < 500 ? sttResp.status : 502, corsHeaders);
        }

        const sttData = await sttResp.json();
        return jsonResponse({ text: (sttData.text || '').trim() }, 200, corsHeaders);
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return jsonResponse({ error: 'Transcription cancelled' }, 499, corsHeaders);
        }
        console.error('Transcription error:', err);
        return jsonResponse({ error: 'Failed to transcribe audio' }, 502, corsHeaders);
      }
    }

    // Route: POST /generate-code
    if (url.pathname === '/generate-code') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
      }

      const rateCheck = await checkRateLimit(request, env, 'codegen');
      if (!rateCheck.allowed) {
        return jsonResponse({
          error: rateCheck.reason === 'daily_cap_exceeded'
            ? 'Daily limit reached. Try again tomorrow.'
            : 'Too many requests. Wait a few minutes.',
          retryAfter: rateCheck.retryAfter
        }, 429, corsHeaders);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Malformed JSON payload' }, 400, corsHeaders);
      }

      if (!body || typeof body !== 'object' || !body.api || typeof body.api !== 'object') {
        return jsonResponse({ error: 'Missing api object' }, 400, corsHeaders);
      }
      if (typeof body.api.name !== 'string' || typeof body.api.url !== 'string' || !body.api.url.trim()) {
        return jsonResponse({ error: 'api.name and api.url are required' }, 400, corsHeaders);
      }

      try {
        const result = await generateApiIntegrationCode(body, env, request.signal);
        return jsonResponse(result, 200, corsHeaders);
      } catch (err) {
        if (err && err.name === 'AbortError') {
          return jsonResponse({ error: 'Generation cancelled' }, 499, corsHeaders);
        }
        console.error('Code generation error:', err);
        return jsonResponse({ error: err?.message || 'Failed to generate code' }, 502, corsHeaders);
      }
    }

    // Route: GET /reviews & POST /reviews
    if (url.pathname === '/reviews') {
      if (request.method === 'GET') {
        if (env.DB) {
          try {
            const { results } = await env.DB.prepare(
              'SELECT id, name, role, rating, comment, created_at FROM reviews WHERE status = ? ORDER BY created_at DESC LIMIT 30'
            ).bind('approved').all();
            if (results && results.length > 0) {
              return jsonResponse({ reviews: results }, 200, corsHeaders);
            }
          } catch (err) {
            console.error('Failed to query D1 reviews:', err);
          }
        }
        return jsonResponse({ reviews: DEFAULT_REVIEWS }, 200, corsHeaders);
      }

      if (request.method === 'POST') {
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ error: 'Malformed JSON payload' }, 400, corsHeaders);
        }

        const name = (body.name || '').trim().slice(0, 50);
        const role = (body.role || '').trim().slice(0, 50);
        const comment = (body.comment || '').trim().slice(0, 300);
        const rating = Math.min(5, Math.max(1, parseInt(body.rating || '5', 10)));

        if (!name || name.length < 2) {
          return jsonResponse({ error: 'Name must be at least 2 characters' }, 400, corsHeaders);
        }
        if (!comment || comment.length < 5) {
          return jsonResponse({ error: 'Comment must be at least 5 characters' }, 400, corsHeaders);
        }

        const id = `rev-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

        if (env.DB) {
          try {
            await env.DB.prepare(
              'INSERT INTO reviews (id, name, role, rating, comment, status) VALUES (?, ?, ?, ?, ?, ?)'
            ).bind(id, name, role || 'Developer', rating, comment, 'pending').run();
          } catch (err) {
            console.error('Failed to insert review into D1:', err);
            return jsonResponse({ error: 'Failed to save review' }, 500, corsHeaders);
          }
        }

        return jsonResponse({ success: true, id, status: 'pending' }, 201, corsHeaders);
      }

      return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
    }

    // Route: Admin Review Moderation (GET /reviews/admin, POST /reviews/admin/moderate)
    if (url.pathname === '/reviews/admin' || url.pathname === '/reviews/admin/moderate') {
      const expectedPassword = env.REVIEW_ADMIN_PASSWORD || 'reviewfetchly';
      const providedPassword = request.headers.get('X-Admin-Password') || '';
      if (!providedPassword || providedPassword !== expectedPassword) {
        return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);
      }

      if (!env.DB) {
        return jsonResponse({ error: 'Database not configured' }, 500, corsHeaders);
      }

      if (url.pathname === '/reviews/admin' && request.method === 'GET') {
        try {
          const { results } = await env.DB.prepare(
            'SELECT id, name, role, rating, comment, status, created_at FROM reviews ORDER BY created_at DESC LIMIT 200'
          ).all();
          return jsonResponse({ reviews: results || [] }, 200, corsHeaders);
        } catch (err) {
          console.error('Failed to fetch admin reviews:', err);
          return jsonResponse({ error: 'Failed to load reviews' }, 500, corsHeaders);
        }
      }

      if (url.pathname === '/reviews/admin/moderate' && request.method === 'POST') {
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ error: 'Malformed JSON payload' }, 400, corsHeaders);
        }

        const id = (body.id || '').trim();
        const action = (body.action || '').trim();
        if (!id || !['approve', 'reject', 'delete'].includes(action)) {
          return jsonResponse({ error: 'Invalid id or action' }, 400, corsHeaders);
        }

        try {
          if (action === 'delete') {
            await env.DB.prepare('DELETE FROM reviews WHERE id = ?').bind(id).run();
          } else {
            const newStatus = action === 'approve' ? 'approved' : 'rejected';
            await env.DB.prepare('UPDATE reviews SET status = ? WHERE id = ?').bind(newStatus, id).run();
          }
          return jsonResponse({ success: true, id, action }, 200, corsHeaders);
        } catch (err) {
          console.error('Failed to moderate review:', err);
          return jsonResponse({ error: 'Failed to update review' }, 500, corsHeaders);
        }
      }

      return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
    }

    // Route: POST /contact — persists in D1 and forwards directly to Kamal's inbox from Cloudflare edge
    if (url.pathname === '/contact') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Malformed JSON payload' }, 400, corsHeaders);
      }

      if (body && body._honey) {
        return jsonResponse({ ok: true }, 200, corsHeaders);
      }

      const name = String(body?.name || '').trim().slice(0, 120);
      const topic = String(body?.topic || 'General question').trim().slice(0, 120);
      const channel = String(body?.preferred_channel || 'Email').trim().slice(0, 60);
      const contact = String(body?.contact || '').trim().slice(0, 160);
      const message = String(body?.message || '').trim().slice(0, 4000);

      if (!name || !contact || !message) {
        return jsonResponse({ error: 'Please fill in your name, contact details, and message.' }, 400, corsHeaders);
      }

      const id = `msg-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      // 1) Persist safely in D1
      if (env && env.DB) {
        try {
          await env.DB.prepare(
            `CREATE TABLE IF NOT EXISTS contact_messages (
              id TEXT PRIMARY KEY,
              name TEXT NOT NULL,
              topic TEXT NOT NULL,
              channel TEXT NOT NULL,
              contact TEXT NOT NULL,
              message TEXT NOT NULL,
              created_at TEXT DEFAULT CURRENT_TIMESTAMP
            )`
          ).run();

          await env.DB.prepare(
            'INSERT INTO contact_messages (id, name, topic, channel, contact, message) VALUES (?, ?, ?, ?, ?, ?)'
          ).bind(id, name, topic, channel, contact, message).run();
        } catch (dbErr) {
          console.error('Contact D1 save error:', dbErr);
        }
      }

      // 2) Forward email to Kamal via Resend (recommended) or fallback to FormSubmit
      const recipient = (env && env.CONTACT_EMAIL) || 'kamalaboueidd@gmail.com';
      let emailSent = false;

      if (env && env.RESEND_API_KEY) {
        try {
          const escapeHtml = (s) =>
            String(s)
              .replace(/&/g, '&amp;')
              .replace(/</g, '&lt;')
              .replace(/>/g, '&gt;');

          const resendBody = {
            from: (env && env.CONTACT_FROM) || 'Fetchly Contact <onboarding@resend.dev>',
            to: [recipient],
            subject: `[Fetchly Contact] ${topic} — ${name}`,
            html: `
              <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; max-width: 560px; margin: 0 auto; color: #141413;">
                <p style="font-size: 12px; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: #FC4628; margin: 0 0 8px;">New Fetchly Contact Message</p>
                <h2 style="margin: 0 0 16px; font-size: 20px;">${escapeHtml(topic)}</h2>
                <table style="width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 14px;">
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #e5e5e0; color: #6b6b66; width: 140px;">From</td><td style="padding: 8px 0; border-bottom: 1px solid #e5e5e0; font-weight: 600;">${escapeHtml(name)}</td></tr>
                  <tr><td style="padding: 8px 0; border-bottom: 1px solid #e5e5e0; color: #6b6b66;">Reply via (${escapeHtml(channel)})</td><td style="padding: 8px 0; border-bottom: 1px solid #e5e5e0; font-weight: 600;">${escapeHtml(contact)}</td></tr>
                </table>
                <div style="padding: 16px; background: #fafaf8; border: 1px solid #e5e5e0; border-radius: 10px; white-space: pre-wrap; font-size: 14px; line-height: 1.6;">${escapeHtml(message)}</div>
                <p style="margin-top: 16px; font-size: 12px; color: #8c8c85;">Saved in Fetchly D1 · ID: ${escapeHtml(id)}</p>
              </div>
            `,
          };

          if (channel.toLowerCase() === 'email' && contact.includes('@')) {
            resendBody.reply_to = contact;
          }

          const res = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${env.RESEND_API_KEY}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify(resendBody),
          });
          emailSent = res.ok;
          if (!res.ok) {
            console.error('Resend API failed:', res.status, await res.text().catch(() => ''));
          }
        } catch (err) {
          console.error('Resend API exception:', err);
        }
      }

      return jsonResponse({ ok: true, id, emailSent }, 200, corsHeaders);
    }

    return jsonResponse({ error: 'Not found' }, 404, corsHeaders);
  }
};
