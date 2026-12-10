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
  if (val === 'true') return true;
  if (name === 'PROXY_READY' && val.includes('PROXY_URL')) {
    const urlMatch = src.match(/PROXY_URL\s*=\s*["']([^"']*)["']/);
    return Boolean(urlMatch && urlMatch[1].trim().length > 0);
  }
  return false;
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
    purpose: `Free open directory and developer workbench for ${totalApis}+ public APIs (${noKeyCount} keyless across ${categoriesCount} categories), online multi-language IDE, project ideas, comparisons, and Cloudflare Edge CORS proxy`,
    author: 'Kamal Abou Eid (@kamalaboueidd)',
    url: 'https://fetchly.kamaal.online',
    apis_count: totalApis,
    no_key_count: noKeyCount,
    categories_count: categoriesCount,
    collections_count: 5
  },
  creator: {
    name_en: 'Kamal Abou Eid',
    name_ar: 'كمال أبو عيد (وليس كامل)',
    github: '@kamalaboueidd (https://github.com/KamalAboueidd)',
    email: 'kamalaboueidd@gmail.com',
    phone: '01208481291',
    age: 22,
    location: 'Alexandria, Egypt',
    role: 'Software Engineer & Front-End Architect',
    current_work: 'Works at MIXON in Alexandria, alongside freelance projects and building independent developer tools',
    education: 'Graduated in 2026 from the Faculty of Computers and Artificial Intelligence (joined 2022) with a Very Good overall grade; graduation project ITlala earned an A+ (Excellent)',
    key_projects: [
      {
        name: 'Fetchly',
        summary: `Free open API directory (${totalApis} APIs across ${categoriesCount} categories, ${noKeyCount} requiring no API key), multi-language online IDE, project ideas, comparisons (2 or 3 APIs), and Cloudflare Edge CORS proxy.`
      },
      {
        name: 'ITlala',
        summary: 'A+ graduation project — AI-powered smart fashion assistant recommending outfits by weather & occasion, with virtual try-on and online wardrobe management.'
      },
      {
        name: 'TaskFlow',
        summary: 'Best Project in Alexandria (DEPI) — platform to organize daily life, manage tasks and studies, interact with friends, and use AI-powered features.'
      },
      {
        name: 'OmniShift',
        summary: 'Developer tool built alongside educational platforms, e-commerce apps, and open-source GitHub tools.'
      }
    ]
  },
  pages: [
    { path: '/explorer', name: 'API Explorer', summary: 'Search, filter, inspect docs, and test 1000+ APIs live in the browser with generated JS/cURL/Python/Flutter snippets and TS/Dart/Zod models.' },
    { path: '/code/compiler/ide', name: 'Online IDE & Compiler', summary: 'In-browser Monaco code editor executing JavaScript, TypeScript, Python 3 (Pyodide WASM), C/C++ (GCC), Java (JDK 21), and HTML/CSS live preview with smart stdin analysis.' },
    { path: '/collections', name: 'Collections', summary: '5 curated project archetypes (Booking, Portfolio, Flutter, E-Commerce, AI Chatbots) with Postman 2.1 export.' },
    { path: '/ideas', name: 'Project Ideas', summary: 'Practical build ideas and skills to practice across every Collection and all 37 API categories.' },
    { path: '/compare', name: 'Side-by-Side Compare', summary: 'Compare 2 or 3 APIs side by side across what you can build, endpoint scope, auth requirements, CORS support, rate limits, and health status.' },
    { path: '/guide', name: 'Developer Guide', summary: 'Step-by-step walkthrough of every Fetchly feature and how CORS works.' },
    { path: '/status', name: 'Status & Health Board', summary: 'Automated edge health checks, response latency, and CORS verification per endpoint.' },
    { path: '/proxy', name: 'Cloudflare Edge CORS Proxy', summary: 'Safe allowlisted Cloudflare Worker proxy for calling non-CORS public APIs directly from the browser via GET.' },
    { path: '/docs', name: 'Platform Docs', summary: 'Technical reference and documentation for Fetchly.' },
    { path: '/#community-reviews', name: 'Community Reviews & Opinions', summary: 'Section on the homepage where visitors can read developer reviews and submit their own opinion/feedback (name, role, 1-5 star rating, and comment) via an on-site form stored in Cloudflare D1 and shown after moderation.' }
  ],
  features: [
    { name: 'API Explorer workspace (1000+ APIs)', status: 'available' },
    { name: 'Live Playground (in-browser endpoint runner)', status: explorerTryItReady ? 'available' : 'soon' },
    { name: 'Code snippet generator (JS, cURL, Python, Flutter)', status: 'available' },
    { name: 'TypeScript, Dart, and Zod models generator', status: 'available' },
    { name: 'Cloudflare Edge CORS Proxy (/proxy — allowlisted GET proxy for non-CORS APIs)', status: proxyReady ? 'available' : 'soon' },
    { name: 'Online IDE & Compiler (JS, TS, Python WASM, C/C++ GCC, Java JDK 21, HTML/CSS)', status: 'available' },
    { name: 'Curated API Collections (Postman 2.1 export)', status: 'available' },
    { name: 'Project Ideas & Practice Guide (/ideas)', status: 'available' },
    { name: 'Side-by-Side API Compare (/compare — compare 2 or 3 APIs)', status: 'available' },
    { name: 'Interactive Developer Guide (/guide)', status: 'available' },
    { name: 'Status & Health Board (/status — automated health checks)', status: 'available' },
    { name: 'Explorer Search Modal (Ctrl+K) & IDE Command Palette (Ctrl+P)', status: 'available' },
    { name: 'Dual workspace theme (Light and Dark)', status: 'available' },
    { name: 'Community Reviews & Opinions form (homepage /#community-reviews — submit rating & opinion directly on the site)', status: 'available' },
    { name: 'Build with Fetchly AI (in-Explorer AI code generator & chat studio)', status: 'available' },
    { name: 'Ask Fetchly AI assistant', status: assistantReady ? 'available' : 'soon' },
    { name: 'Assistant image attachments', status: assistantImagesReady ? 'available' : 'soon' },
    { name: 'Assistant voice transcription', status: assistantVoiceReady ? 'available' : 'soon' },
    { name: 'Bilingual interface localization', status: 'soon' },
    { name: 'Community API submission form', status: 'soon' }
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
        feature: 'Build with Fetchly AI (schema-grounded code builder)',
        file: 'src/components/explorer/ExplorerAiCodePanel.tsx',
        details: 'Dedicated tab inside every Explorer API page (and mobile bottom nav) with conversational AI planning, target stack selector (TypeScript, JavaScript, React Hook, Next.js, Node/Express, Python, Flutter), session persistence across reloads, one-click Copy, and Open in Fetchly IDE.'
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
