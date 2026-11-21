import worker from '../workers/assistant/src/index.js';
import { executeTool } from '../workers/assistant/src/tools.js';
import { MarkerStreamProcessor, stripEmojiOutsideCodeFences } from '../workers/assistant/src/provider.js';
import catalog from '../workers/assistant/catalog.json' with { type: 'json' };

const catalogMap = new Map(catalog.map(a => [a.id, a]));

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
    VOICE_ENABLED: 'false',
    MOCK: 'true'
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

  // Test 8: Unknown tool rejected
  {
    const res = executeTool('non_existent_tool', { foo: 'bar' });
    assert(Boolean(res.error) && res.error.includes('Unknown tool'), 'Unknown tool rejected with error object');
  }

  // Test 9: Tool loop / search scoring capped at limit <= 8
  {
    const res = executeTool('search_apis', { limit: 20 });
    assert(res.results.length <= 8, 'search_apis results capped at maximum 8');
  }

  // Test 10: Marker parser drops unknown IDs and reassembles split chunks
  {
    const events = [];
    const processor = new MarkerStreamProcessor(catalogMap, (evt) => events.push(evt));

    // Chunk 1: regular text + start of split marker
    processor.feed('Here is an API for you:\n[[api:open-');
    // Chunk 2: rest of marker + unknown marker
    processor.feed('meteo]]\nAnd an invalid one: [[api:totally-fake-api-id-1234]]\nDone.');
    processor.finish();

    const recsPendingIdx = events.findIndex(e => e.type === 'recs_pending');
    const recsIdx = events.findIndex(e => e.type === 'recs');
    const allText = events.filter(e => e.type === 'text').map(e => e.delta).join('');

    assert(recsPendingIdx !== -1, 'recs_pending event emitted when marker starts');
    assert(recsIdx !== -1, 'recs event emitted');
    assert(recsPendingIdx < recsIdx, 'recs_pending precedes recs event');

    const recItems = events[recsIdx]?.items || [];
    assert(recItems.some(r => r.id === 'open-meteo'), 'Valid split marker open-meteo parsed into recs');
    assert(!recItems.some(r => r.id === 'totally-fake-api-id-1234'), 'Unknown marker ID totally dropped from recs');

    assert(!allText.includes('[[api:open-meteo]]'), 'Marker stripped from streamed text');
    assert(!allText.includes('[[api:totally-fake-api-id-1234]]'), 'Invalid marker stripped from streamed text');
  }

  // Test 11: Emoji stripped outside code fences but preserved inside code fences
  {
    const input = 'Hello 🚀 rocket! ```\nconst code = "🚀"; // rocket emoji inside code\n``` Done 🎉!';
    const output = stripEmojiOutsideCodeFences(input);
    assert(!output.includes('Hello 🚀'), 'Emoji stripped from plain prose outside code fences');
    assert(!output.includes('🎉'), 'Emoji 🎉 stripped from prose');
    assert(output.includes('const code = "🚀"'), 'Emoji inside code fence preserved intact');
  }

  // Test 12: Rate Limiting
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

  // Test 13: Voice route disabled when VOICE_ENABLED is false
  {
    const req = new Request('http://worker.local/transcribe', {
      method: 'POST'
    });
    const res = await worker.fetch(req, env);
    assert(res.status === 403, 'POST /transcribe returns 403 when VOICE_ENABLED is false');
  }

  // Test 14: No message content in console logs
  {
    let loggedUserContent = false;
    const secretSentence = 'SECRET_TEST_PROMPT_CONTENT_XYZ';
    const originalLog = console.log;
    const originalError = console.error;

    console.log = (...args) => {
      if (args.some(a => String(a).includes(secretSentence))) loggedUserContent = true;
      originalLog(...args);
    };
    console.error = (...args) => {
      if (args.some(a => String(a).includes(secretSentence))) loggedUserContent = true;
      originalError(...args);
    };

    const req = new Request('http://worker.local/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'cf-connecting-ip': '192.168.1.55' },
      body: JSON.stringify({
        messages: [{ role: 'user', content: secretSentence }]
      })
    });
    await worker.fetch(req, env);

    console.log = originalLog;
    console.error = originalError;

    assert(!loggedUserContent, 'No user message content in console logs');
  }

  console.log(`\nTest Results: ${passed} passed, ${failed} failed.`);
  if (failed > 0) process.exit(1);
}

runTests();
