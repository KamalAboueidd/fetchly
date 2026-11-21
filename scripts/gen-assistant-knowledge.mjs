import fs from 'node:fs';
import path from 'node:path';

const configPath = path.resolve('src/config.ts');
const catalogPath = path.resolve('src/data/fetchly-apis.json');
const outputPath = path.resolve('workers/assistant/knowledge.json');

// Read config flags
const configSource = fs.readFileSync(configPath, 'utf8');

function extractFlag(src, name) {
  const match = src.match(new RegExp(`${name}\\s*=\\s*([^;]+);`));
  if (!match) return false;
  const val = match[1].trim();
  return val === 'true';
}

const explorerTryItReady = extractFlag(configSource, 'EXPLORER_TRY_IT_READY');
const proxyReady = extractFlag(configSource, 'PROXY_READY');
const assistantReady = extractFlag(configSource, 'ASSISTANT_READY');
const assistantImagesReady = extractFlag(configSource, 'ASSISTANT_IMAGES_READY');
const assistantVoiceReady = extractFlag(configSource, 'ASSISTANT_VOICE_READY');

// Read catalog for stats
const apis = JSON.parse(fs.readFileSync(catalogPath, 'utf8'));
const totalApis = apis.length;
const noKeyCount = apis.filter(a => a.auth === 'none').length;
const categoriesCount = new Set(apis.map(a => a.category).filter(Boolean)).size;

const knowledge = {
  platform: {
    name: 'Fetchly',
    purpose: 'Directory and workspace for free public APIs for frontend and mobile developers',
    author: 'Kamal Abou Eid (@kamalaboueidd)',
    apis_count: totalApis,
    no_key_count: noKeyCount,
    categories_count: categoriesCount
  },
  features: [
    { name: 'API Explorer workspace', status: 'available' },
    { name: 'Live Playground (in-browser endpoint runner)', status: explorerTryItReady ? 'available' : 'soon' },
    { name: 'Code snippet generator (JS, cURL, Python, Flutter)', status: 'available' },
    { name: 'TypeScript models and Zod schemas', status: 'available' },
    { name: 'CORS proxy dispatcher', status: proxyReady ? 'available' : 'soon' },
    { name: 'Curated API Collections (Postman 2.1 export)', status: 'available' },
    { name: 'Dual workspace theme (Light and Dark)', status: 'available' },
    { name: 'Ask Fetchly AI assistant', status: assistantReady ? 'available' : 'soon' },
    { name: 'Assistant image attachments', status: assistantImagesReady ? 'available' : 'soon' },
    { name: 'Assistant voice transcription', status: assistantVoiceReady ? 'available' : 'soon' },
    { name: 'Daily automated health checks', status: 'soon' },
    { name: 'Bilingual interface localization', status: 'soon' },
    { name: 'Community API submission form', status: 'soon' },
    { name: 'Global Command Palette (Cmd+K)', status: 'soon' }
  ],
  explorer: {
    description: 'A multi-tab interactive workbench to discover, inspect, test, and copy integration code for public APIs.',
    capabilities: [
      {
        feature: 'Multi-tab workspace with URL deep-linking',
        file: 'src/components/explorer/ExplorerTabs.tsx',
        details: 'Tabs open per API ID, synchronize with /explorer/<id> in browser history, and persist across refreshes.'
      },
      {
        feature: 'Live endpoint dispatcher with real response preview',
        file: 'src/components/explorer/ExplorerDetail.tsx',
        details: 'Executes requests through Fetchly CORS proxy or direct CORS, measuring status code, response time, and payload headers.'
      },
      {
        feature: 'Instant code generation across 4 runtimes',
        file: 'src/components/explorer/ExplorerDetail.tsx',
        details: 'Generates ready-to-use snippets for JavaScript (fetch), cURL, Python (requests), and Dart/Flutter (http).'
      },
      {
        feature: 'Structured data contracts (TypeScript & Zod)',
        file: 'src/components/explorer/ExplorerDetail.tsx',
        details: 'Displays generated TypeScript interfaces and Zod schemas along with sample JSON responses.'
      },
      {
        feature: 'Deep catalog filtering',
        file: 'src/components/explorer/ExplorerSidebar.tsx',
        details: 'Filters by keyword search, category, authentication type (no key, key, service), and CORS support.'
      },
      {
        feature: 'Theme toggle (Light & Dark)',
        file: 'src/components/explorer/store.ts',
        details: 'Supports seamless switching between Light and Dark mode with custom CSS custom properties.'
      }
    ]
  },
  glossary: [
    {
      term: 'API',
      definition: 'Application Programming Interface defining structured communication protocols between client applications and remote HTTP services.'
    },
    {
      term: 'Endpoint',
      definition: 'A distinct URL path provided by an API that accepts requests and returns resources or executes server actions.'
    },
    {
      term: 'API Key',
      definition: 'A private authorization token passed via query parameters or HTTP headers. Secret keys must never be committed to source code or bundled in client apps.'
    },
    {
      term: 'CORS',
      definition: 'Cross-Origin Resource Sharing: browser security policy that determines whether web applications running on one domain can read HTTP responses from another domain.'
    },
    {
      term: 'Rate Limit',
      definition: 'A server constraint capping the number of requests an IP address or API key can issue within a given timeframe.'
    },
    {
      term: 'Mixed Content',
      definition: 'A browser security violation occurring when an HTTPS page attempts to fetch an unencrypted HTTP endpoint directly.'
    }
  ]
};

fs.mkdirSync(path.dirname(outputPath), { recursive: true });
fs.writeFileSync(outputPath, JSON.stringify(knowledge, null, 2), 'utf8');

const bytes = Buffer.byteLength(JSON.stringify(knowledge), 'utf8');
console.log(`Generated assistant knowledge at ${outputPath}`);
console.log(`Size: ${bytes} bytes (${(bytes / 1024).toFixed(2)} KB)`);
