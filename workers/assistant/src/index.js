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

    // Helper: Salted visitor hash for anonymous voting (zero PII stored)
    const getVisitorHash = async () => {
      const ip = request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'anon';
      const ua = request.headers.get('User-Agent') || '';
      const salt = (env && env.SALT) || 'fetchly-salt';
      const data = new TextEncoder().encode(`${ip}:${ua}:${salt}`);
      const buf = await crypto.subtle.digest('SHA-256', data);
      return Array.from(new Uint8Array(buf)).slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
    };

    // Route: Community API Submissions & Voting (GET/POST /submissions, POST /submissions/vote)
    if (url.pathname === '/submissions' || url.pathname === '/submissions/vote') {
      if (!env || !env.DB) {
        return jsonResponse({ error: 'Database not configured' }, 500, corsHeaders);
      }

      try {
        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS community_submissions (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT NOT NULL,
            test_url TEXT NOT NULL,
            docs_url TEXT,
            auth TEXT DEFAULT 'none',
            cors_ready INTEGER DEFAULT 0,
            votes INTEGER DEFAULT 1,
            submitter TEXT,
            status TEXT DEFAULT 'open',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
          )`
        ).run();

        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS submission_votes (
            submission_id TEXT NOT NULL,
            visitor_hash TEXT NOT NULL,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP,
            PRIMARY KEY (submission_id, visitor_hash)
          )`
        ).run();
      } catch (err) {
        console.error('Submissions schema init error:', err);
      }

      if (url.pathname === '/submissions' && request.method === 'GET') {
        try {
          const visitor = await getVisitorHash();
          const { results } = await env.DB.prepare(
            `SELECT s.id, s.name, s.category, s.description, s.test_url, s.docs_url, s.auth, s.cors_ready, s.votes, s.status, s.created_at,
                    CASE WHEN v.visitor_hash IS NOT NULL THEN 1 ELSE 0 END AS voted
             FROM community_submissions s
             LEFT JOIN submission_votes v ON v.submission_id = s.id AND v.visitor_hash = ?
             ORDER BY s.votes DESC, s.created_at DESC
             LIMIT 60`
          ).bind(visitor).all();

          return jsonResponse({ submissions: results || [] }, 200, corsHeaders);
        } catch (err) {
          console.error('GET /submissions error:', err);
          return jsonResponse({ error: 'Failed to load submissions' }, 500, corsHeaders);
        }
      }

      if (url.pathname === '/submissions' && request.method === 'POST') {
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ error: 'Malformed JSON payload' }, 400, corsHeaders);
        }

        const name = String(body?.name || '').trim().slice(0, 120);
        const category = String(body?.category || 'Dev Tools').trim().slice(0, 80);
        const description = String(body?.description || '').trim().slice(0, 400);
        const testUrl = String(body?.test_url || '').trim().slice(0, 500);
        const docsUrl = String(body?.docs_url || '').trim().slice(0, 500);
        const auth = body?.auth === 'key' ? 'key' : 'none';
        const corsReady = body?.cors_ready ? 1 : 0;
        const submitter = String(body?.submitter || '').trim().slice(0, 120);

        if (!name || !testUrl || !description) {
          return jsonResponse({ error: 'Name, test URL, and description are required.' }, 400, corsHeaders);
        }

        const id = `sub-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        const visitor = await getVisitorHash();

        try {
          await env.DB.prepare(
            `INSERT INTO community_submissions (id, name, category, description, test_url, docs_url, auth, cors_ready, votes, submitter)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?)`
          ).bind(id, name, category, description, testUrl, docsUrl || null, auth, corsReady, submitter || null).run();

          await env.DB.prepare(
            'INSERT OR IGNORE INTO submission_votes (submission_id, visitor_hash) VALUES (?, ?)'
          ).bind(id, visitor).run();
        } catch (err) {
          console.error('POST /submissions insert error:', err);
          return jsonResponse({ error: 'Failed to save submission' }, 500, corsHeaders);
        }

        return jsonResponse({ ok: true, id, votes: 1 }, 201, corsHeaders);
      }

      if (url.pathname === '/submissions/vote' && request.method === 'POST') {
        let body;
        try {
          body = await request.json();
        } catch {
          return jsonResponse({ error: 'Malformed JSON payload' }, 400, corsHeaders);
        }

        const submissionId = String(body?.id || '').trim();
        if (!submissionId) {
          return jsonResponse({ error: 'Submission id is required' }, 400, corsHeaders);
        }

        const visitor = await getVisitorHash();
        try {
          const existing = await env.DB.prepare(
            'SELECT 1 FROM submission_votes WHERE submission_id = ? AND visitor_hash = ?'
          ).bind(submissionId, visitor).first();

          let voted = false;
          if (existing) {
            await env.DB.prepare(
              'DELETE FROM submission_votes WHERE submission_id = ? AND visitor_hash = ?'
            ).bind(submissionId, visitor).run();
            await env.DB.prepare(
              'UPDATE community_submissions SET votes = MAX(0, votes - 1) WHERE id = ?'
            ).bind(submissionId).run();
            voted = false;
          } else {
            await env.DB.prepare(
              'INSERT INTO submission_votes (submission_id, visitor_hash) VALUES (?, ?)'
            ).bind(submissionId, visitor).run();
            await env.DB.prepare(
              'UPDATE community_submissions SET votes = votes + 1 WHERE id = ?'
            ).bind(submissionId).run();
            voted = true;
          }

          const updated = await env.DB.prepare(
            'SELECT votes FROM community_submissions WHERE id = ?'
          ).bind(submissionId).first();

          return jsonResponse({ ok: true, id: submissionId, voted, votes: updated?.votes ?? 0 }, 200, corsHeaders);
        } catch (err) {
          console.error('POST /submissions/vote error:', err);
          return jsonResponse({ error: 'Failed to update vote' }, 500, corsHeaders);
        }
      }

      return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
    }

    // Route: POST /telemetry — privacy-first live Explorer run metrics
    if (url.pathname === '/telemetry') {
      if (request.method !== 'POST') {
        return jsonResponse({ error: 'Method not allowed' }, 405, corsHeaders);
      }
      if (!env || !env.DB) {
        return jsonResponse({ ok: true }, 200, corsHeaders);
      }

      let body;
      try {
        body = await request.json();
      } catch {
        return jsonResponse({ error: 'Malformed JSON' }, 400, corsHeaders);
      }

      const apiId = String(body?.api_id || '').trim().slice(0, 120);
      const apiName = String(body?.api_name || apiId).trim().slice(0, 140);
      const category = String(body?.category || 'Other').trim().slice(0, 80);
      const statusCode = Number.isFinite(Number(body?.status_code)) ? Math.round(Number(body.status_code)) : 0;
      const latencyMs = Number.isFinite(Number(body?.latency_ms)) ? Math.max(0, Math.min(60000, Math.round(Number(body.latency_ms)))) : 0;
      const isError = body?.is_error ? 1 : 0;
      const viaProxy = body?.via_proxy ? 1 : 0;

      if (!apiId) {
        return jsonResponse({ error: 'api_id required' }, 400, corsHeaders);
      }

      try {
        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS api_telemetry (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            api_id TEXT NOT NULL,
            api_name TEXT NOT NULL,
            category TEXT NOT NULL,
            status_code INTEGER DEFAULT 0,
            latency_ms INTEGER DEFAULT 0,
            is_error INTEGER DEFAULT 0,
            via_proxy INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
          )`
        ).run();

        await env.DB.prepare(
          `INSERT INTO api_telemetry (api_id, api_name, category, status_code, latency_ms, is_error, via_proxy)
           VALUES (?, ?, ?, ?, ?, ?, ?)`
        ).bind(apiId, apiName, category, statusCode, latencyMs, isError, viaProxy).run();
      } catch (err) {
        console.error('Telemetry insert error:', err);
      }

      return jsonResponse({ ok: true }, 200, corsHeaders);
    }

    // Route: GET /admin/analytics — Private Admin Telemetry & Platform Operations Dashboard
    if (url.pathname === '/admin/analytics') {
      const expectedPassword = env.REVIEW_ADMIN_PASSWORD || 'reviewfetchly';
      const providedPassword = request.headers.get('X-Admin-Password') || '';
      if (!providedPassword || providedPassword !== expectedPassword) {
        return jsonResponse({ error: 'Unauthorized' }, 401, corsHeaders);
      }
      if (!env || !env.DB) {
        return jsonResponse({ error: 'Database not configured' }, 500, corsHeaders);
      }

      try {
        // Ensure tables exist before querying
        await env.DB.prepare(
          `CREATE TABLE IF NOT EXISTS api_telemetry (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            api_id TEXT NOT NULL,
            api_name TEXT NOT NULL,
            category TEXT NOT NULL,
            status_code INTEGER DEFAULT 0,
            latency_ms INTEGER DEFAULT 0,
            is_error INTEGER DEFAULT 0,
            via_proxy INTEGER DEFAULT 0,
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
          )`
        ).run();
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
          `CREATE TABLE IF NOT EXISTS community_submissions (
            id TEXT PRIMARY KEY,
            name TEXT NOT NULL,
            category TEXT NOT NULL,
            description TEXT NOT NULL,
            test_url TEXT NOT NULL,
            docs_url TEXT,
            auth TEXT DEFAULT 'none',
            cors_ready INTEGER DEFAULT 0,
            votes INTEGER DEFAULT 1,
            submitter TEXT,
            status TEXT DEFAULT 'open',
            created_at TEXT DEFAULT CURRENT_TIMESTAMP
          )`
        ).run();

        const summaryRow = await env.DB.prepare(
          `SELECT
             COUNT(*) AS totalRequests,
             SUM(CASE WHEN created_at >= datetime('now', '-1 day') THEN 1 ELSE 0 END) AS requests24h,
             ROUND(AVG(latency_ms)) AS avgLatencyMs,
             SUM(is_error) AS totalErrors,
             SUM(via_proxy) AS totalProxy
           FROM api_telemetry`
        ).first();

        const dailyRes = await env.DB.prepare(
          `SELECT
             substr(created_at, 1, 10) AS date,
             COUNT(*) AS requests,
             SUM(is_error) AS errors,
             ROUND(AVG(latency_ms)) AS avgLatency
           FROM api_telemetry
           WHERE created_at >= datetime('now', '-14 days')
           GROUP BY substr(created_at, 1, 10)
           ORDER BY date ASC`
        ).all();

        const topApisRes = await env.DB.prepare(
          `SELECT
             api_id,
             api_name,
             category,
             COUNT(*) AS requests,
             ROUND(AVG(latency_ms)) AS avg_latency,
             ROUND(100.0 * SUM(is_error) / COUNT(*), 1) AS error_rate,
             ROUND(100.0 * SUM(via_proxy) / COUNT(*), 1) AS proxy_rate
           FROM api_telemetry
           GROUP BY api_id
           ORDER BY requests DESC
           LIMIT 20`
        ).all();

        const topCatsRes = await env.DB.prepare(
          `SELECT
             category,
             COUNT(*) AS requests,
             ROUND(AVG(latency_ms)) AS avg_latency
           FROM api_telemetry
           GROUP BY category
           ORDER BY requests DESC
           LIMIT 10`
        ).all();

        const recentRes = await env.DB.prepare(
          `SELECT id, api_id, api_name, category, status_code, latency_ms, is_error, via_proxy, created_at
           FROM api_telemetry
           ORDER BY id DESC
           LIMIT 35`
        ).all();

        const messagesRes = await env.DB.prepare(
          `SELECT id, name, topic, channel, contact, message, created_at
           FROM contact_messages
           ORDER BY created_at DESC
           LIMIT 40`
        ).all();

        const submissionsRes = await env.DB.prepare(
          `SELECT id, name, category, description, test_url, docs_url, auth, cors_ready, votes, submitter, status, created_at
           FROM community_submissions
           ORDER BY votes DESC, created_at DESC
           LIMIT 40`
        ).all();

        const totalReq = Number(summaryRow?.totalRequests || 0);
        const totalErr = Number(summaryRow?.totalErrors || 0);
        const totalProxy = Number(summaryRow?.totalProxy || 0);

        return jsonResponse(
          {
            summary: {
              totalRequests: totalReq,
              requests24h: Number(summaryRow?.requests24h || 0),
              avgLatencyMs: Number(summaryRow?.avgLatencyMs || 0),
              successRate: totalReq > 0 ? Number((((totalReq - totalErr) / totalReq) * 100).toFixed(1)) : 100,
              errorRate: totalReq > 0 ? Number(((totalErr / totalReq) * 100).toFixed(1)) : 0,
              proxyRate: totalReq > 0 ? Number(((totalProxy / totalReq) * 100).toFixed(1)) : 0,
              totalMessages: (messagesRes.results || []).length,
              totalSubmissions: (submissionsRes.results || []).length,
            },
            dailySeries: dailyRes.results || [],
            topApis: topApisRes.results || [],
            topCategories: topCatsRes.results || [],
            recentEvents: recentRes.results || [],
            messages: messagesRes.results || [],
            submissions: submissionsRes.results || [],
          },
          200,
          corsHeaders
        );
      } catch (err) {
        console.error('GET /admin/analytics error:', err);
        return jsonResponse({ error: 'Failed to aggregate analytics' }, 500, corsHeaders);
      }
    }

    return jsonResponse({ error: 'Not found' }, 404, corsHeaders);
  }
};
