import worker from '../workers/assistant/src/index.js';

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`✓ PASS: ${message}`);
    passed++;
  } else {
    console.error(`✗ FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('--- Starting Assistant Worker Test Suite ---');
  const env = {
    ALLOWED_ORIGINS: 'http://localhost:4321,https://fetchly.kamaal.online',
    SALT: 'test-salt-secret',
    ASSISTANT_DAILY_CAP: '300',
    VOICE_ENABLED: 'false'
  };

  // Test 1: OPTIONS Preflight
  {
    const req = new Request('http://worker.local/chat', {
      method: 'OPTIONS',
      headers: { 'Origin': 'http://localhost:4321' }
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 204, 'OPTIONS returns status 204');
    assert(res.headers.get('Access-Control-Allow-Origin') === 'http://localhost:4321', 'OPTIONS returns allowed origin');
    assert(res.headers.get('Vary') === 'Origin', 'OPTIONS sets Vary: Origin');
  }

  // Test 2: CORS rejection for unauthorized origin
  {
    const req = new Request('http://worker.local/chat', {
      method: 'OPTIONS',
      headers: { 'Origin': 'http://malicious-site.com' }
    });
    const res = await worker.fetch(req, env);
    assert(res.headers.get('Access-Control-Allow-Origin') === null, 'Unauthorized origin rejected from CORS header');
  }

  // Test 3: 404 for unknown route
  {
    const req = new Request('http://worker.local/unknown', {
      method: 'GET'
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 404, 'Unknown route returns 404');
  }

  // Test 4: 405 for GET /chat
  {
    const req = new Request('http://worker.local/chat', {
      method: 'GET'
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 405, 'GET /chat returns 405 Method Not Allowed');
  }

  // Test 5: Validation - oversized message rejected (>2000 chars)
  {
    const longText = 'a'.repeat(2001);
    const req = new Request('http://worker.local/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: longText }]
      })
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 400, 'Oversized user message returns 400');
    const json = await res.json();
    assert(json.error.includes('2000'), 'Error message specifies 2000 character limit');
  }

  // Test 6: Validation - too many turns (>20 turns)
  {
    const messages = Array.from({ length: 21 }, (_, i) => ({
      role: i % 2 === 0 ? 'user' : 'assistant',
      content: 'hello'
    }));
    const req = new Request('http://worker.local/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages })
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 400, 'Turns exceeding 20 returns 400');
  }

  // Test 7: Validation - invalid image format (not data URL)
  {
    const req = new Request('http://worker.local/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'check this' }],
        images: ['https://example.com/image.png']
      })
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 400, 'Non-data-URL image returns 400');
  }

  // Test 8: Valid chat query with MOCK provider (e-commerce query)
  {
    const req = new Request('http://worker.local/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Origin': 'http://localhost:4321',
        'cf-connecting-ip': '192.168.1.1'
      },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'I need an e-commerce store API for testing' }],
        locale: 'en'
      })
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 200, 'Valid chat request returns 200');
    const json = await res.json();
    assert(typeof json.answer === 'string' && json.answer.length > 0, 'Answer is a non-empty string');
    assert(Array.isArray(json.recommendations) && json.recommendations.length > 0, 'Recommendations returned');
    assert(json.recommendations[0].id === 'fakestoreapi' || json.recommendations[0].id === 'platzi-fake-store', 'Valid catalog API recommended');
    assert(json.recommendations[0].category !== undefined, 'Recommendation enriched with catalog metadata');
    assert(json.recommendations[0].start_steps.length <= 4, 'Start steps capped at 4');
    assert(json.follow_ups.length <= 3, 'Follow-ups capped at 3');
  }

  // Test 9: Drop unknown API IDs
  {
    // Simulate what sanitizeAssistantOutput does if model invents an id
    const req = new Request('http://worker.local/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '192.168.1.2' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: 'tell me about recipes' }],
        locale: 'en'
      })
    });
    const res = await worker.fetch(req, env);
    const json = await res.json();
    // Recommendations must only contain IDs that exist in catalog
    const hasInvalidId = json.recommendations.some(r => !r.name);
    assert(!hasInvalidId, 'All recommendations have valid catalog metadata and no unknown IDs');
  }

  // Test 10: Rate Limiting
  {
    let blocked = false;
    for (let i = 0; i < 15; i++) {
      const req = new Request('http://worker.local/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '10.0.0.99' },
        body: JSON.stringify({
          messages: [{ role: 'user', content: `ping ${i}` }]
        })
      });
      const res = await worker.fetch(req, env);
      if (res.status === 429) {
        blocked = true;
        break;
      }
    }
    assert(blocked, 'Visitor rate limiting triggers 429 when exceeding threshold');
  }

  // Test 11: Voice route disabled when VOICE_ENABLED is false
  {
    const req = new Request('http://worker.local/transcribe', {
      method: 'POST'
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 403, 'POST /transcribe returns 403 when VOICE_ENABLED is false');
  }

  console.log(`\nTest Results: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runTests();
