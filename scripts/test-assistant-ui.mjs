import { renderMarkdownToHtml } from '../src/components/assistant/markdownUtils.js';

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

console.log('--- Starting Assistant UI Markdown Tests ---');

// Test 1: "**Fetchly AI**" becomes <strong> with no asterisks
{
  const input = "Hello, I am **Fetchly AI** and I am here to help.";
  const html = renderMarkdownToHtml(input);
  assert(html.includes('<strong class="font-semibold text-[var(--text)]">Fetchly AI</strong>'), '**Fetchly AI** rendered as strong tag');
  assert(!html.includes('**'), 'No leftover asterisks from paired markers');
}

// Test 2: Mixed Arabic/English paragraph gets dir="auto"
{
  const input = "أهلاً بك! يمكنك تجربة REST API بسهولة باستخدام React أو Flutter.";
  const html = renderMarkdownToHtml(input);
  assert(html.includes('dir="auto"'), 'Mixed Arabic/English paragraph gets dir="auto"');
  assert(html.includes('unicode-bidi: plaintext;'), 'Block element has unicode-bidi: plaintext');
}

// Test 3: Table renders properly
{
  const tableMarkdown = `
| API | Category | Auth |
| --- | --- | --- |
| Open-Meteo | Weather | none |
| DummyJSON | Mock Data | none |
`;
  const html = renderMarkdownToHtml(tableMarkdown);
  assert(html.includes('<table class="w-full text-xs text-left border-collapse">'), 'Table container renders');
  assert(html.includes('<th class="border border-[var(--border)] p-1.5">API</th>'), 'Table header cell renders');
  assert(html.includes('Open-Meteo'), 'Table body cell renders');
}

// Test 4: A stray * does not break the line
{
  const input = "The price is * 5 dollars or 10 * 2 calculation.";
  const html = renderMarkdownToHtml(input);
  assert(html.includes('The price is * 5 dollars or 10 * 2 calculation.'), 'Stray unpaired asterisks preserved without breaking line or throwing');
}

// Test 5: Emoji removed from output
{
  const input = "Welcome to Fetchly! 🚀 Discover great APIs today 🎉 and enjoy building 🔥.";
  const html = renderMarkdownToHtml(input);
  assert(!html.includes('🚀'), 'Rocket emoji removed');
  assert(!html.includes('🎉'), 'Party emoji removed');
  assert(!html.includes('🔥'), 'Fire emoji removed');
  assert(html.includes('Welcome to Fetchly!'), 'Prose preserved cleanly without emojis');
}

// Test 6: Italic renders with <em>
{
  const input = "This is *important* note.";
  const html = renderMarkdownToHtml(input);
  assert(html.includes('<em class="italic">important</em>'), 'Italic text renders with em tag');
}

// Test 7: Inline code renders with <code>
{
  const input = "Use `fetch('/api/v1')` to request data.";
  const html = renderMarkdownToHtml(input);
  assert(html.includes('fetch(&#39;/api/v1&#39;)'), 'Inline code renders with code tag');
}

console.log(`\nUI Tests: ${passed} passed, ${failed} failed.`);
if (failed > 0) process.exit(1);
