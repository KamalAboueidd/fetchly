export interface GoalStack {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  iconName: string; // File name in src/assets/Guide/
  defaultApiId: string;
  starterApis: string[];
}

export const GUIDE_GOALS: GoalStack[] = [
  {
    id: 'travel',
    slug: 'travel',
    name: 'Booking & Travel',
    tagline: 'Maps, weather & route engines',
    description: 'Build complete hotel, flight, or itinerary planning applications.',
    iconName: 'كرة أرضية زجاجية مع طائرة ورقية.webp',
    defaultApiId: 'open-meteo',
    starterApis: ['open-meteo', 'nominatim', 'rest-countries'],
  },
  {
    id: 'portfolio',
    slug: 'portfolio',
    name: 'Portfolio & Showcase',
    tagline: 'Dashboards, telemetry & charts',
    description: 'Visual developer dashboards with live metrics and impressive APIs.',
    iconName: 'أيقونة نافذة متصفح زجاجية ثلاثية الأبعاد.webp',
    defaultApiId: 'github-rest',
    starterApis: ['github-rest', 'nasa-apod', 'coingecko'],
  },
  {
    id: 'mobile',
    slug: 'mobile',
    name: 'Web & Mobile',
    tagline: 'Zero-key, CORS-ready frontend prototypes',
    description: 'Instant JSON mock endpoints for React, Next.js, and Flutter apps.',
    iconName: 'هاتف ذكي وواجهة تطبيق ثلاثية الأبعاد.webp',
    defaultApiId: 'dummyjson',
    starterApis: ['dummyjson', 'jsonplaceholder', 'pokeapi'],
  },
  {
    id: 'ecommerce',
    slug: 'ecommerce',
    name: 'E-Commerce',
    tagline: 'Catalogs, carts & payment sandboxes',
    description: 'Prototype full shopping experiences from product grids to checkout.',
    iconName: 'حقيبة تسوق لامعة وبطاقة دفع.webp',
    defaultApiId: 'platzi-fake-store',
    starterApis: ['platzi-fake-store', 'stripe-test', 'frankfurter'],
  },
  {
    id: 'ai',
    slug: 'ai',
    name: 'AI Chatbots',
    tagline: 'Language tools & knowledge bases',
    description: 'Power smart conversational agents, OCR tools, and prompt assistants.',
    iconName: 'أيقونة محادثة زجاجية متوهجة.webp',
    defaultApiId: 'huggingface-hub',
    starterApis: ['huggingface-hub', 'wikipedia-rest', 'dictionaryapi'],
  },
];

export interface JourneyStage {
  step: number;
  id: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
}

export const JOURNEY_STAGES: JourneyStage[] = [
  {
    step: 1,
    id: 'browser',
    title: 'Client Request in Browser',
    subtitle: 'Your web or mobile code triggers an HTTP request',
    description:
      'A native fetch() call is made from the user browser. Because frontend applications run on user devices, they must obey browser security sandboxes.',
    badge: '1. Client Origin',
  },
  {
    step: 2,
    id: 'cors',
    title: 'Pre-flight & CORS Check',
    subtitle: 'Browser inspects Access-Control-Allow-Origin',
    description:
      'Before returning data to your JavaScript, the browser verifies that the remote API permits cross-origin requests. Fetchly flags every API with verified CORS status.',
    badge: '2. Security Boundary',
  },
  {
    step: 3,
    id: 'proxy',
    title: 'Optional Edge Proxy',
    subtitle: 'Conceals secret keys or adds missing CORS headers',
    description:
      'If an endpoint lacks CORS headers or requires an API secret that cannot be safely shipped in client JavaScript, the Fetchly edge dispatcher relays the call.',
    badge: '3. Cloudflare Edge',
  },
  {
    step: 4,
    id: 'server',
    title: 'Upstream Provider Execution',
    subtitle: 'The authentic provider processes your request',
    description:
      'The target server validates query parameters, executes edge calculations (e.g. weather models, geocoding lookups), and prepares an HTTP response.',
    badge: '4. Provider Core',
  },
  {
    step: 5,
    id: 'response',
    title: 'Structured JSON Payload',
    subtitle: 'Instant data ready for your UI components',
    description:
      'The response streams back with HTTP 200 OK, latency headers, and clean JSON payloads that hydrate your React, Vue, or Flutter state.',
    badge: '5. UI Hydration',
  },
];

export interface QuickStartStep {
  step: number;
  title: string;
  tagline: string;
  description: string;
  screenshot: string; // e.g. step1.webp
  callouts: { label: string; text: string }[];
}

export const QUICK_START_STEPS: QuickStartStep[] = [
  {
    step: 1,
    title: 'Find the Right API',
    tagline: 'Filter by real technical constraints, not marketing buzz.',
    description:
      'Filter 231+ public endpoints by CORS compatibility, authentication requirements, and real-time latency probed from global edge nodes.',
    screenshot: 'step1.webp',
    callouts: [
      { label: 'Category & Auth Filters', text: 'Select "No key" for immediate instant prototyping' },
      { label: 'Real Health Dot', text: 'Green indicates live probes under 500ms' },
    ],
  },
  {
    step: 2,
    title: 'Test Live in Your Browser',
    tagline: 'Inspect authentic responses with zero local setup.',
    description:
      'Click into the API Explorer to edit headers, inspect query parameters, and execute live queries directly against the upstream provider.',
    screenshot: 'step2.webp',
    callouts: [
      { label: 'Live Runner', text: 'Sends real HTTP GET requests directly' },
      { label: 'Payload Viewer', text: 'Syntax-highlighted collapsible JSON tree' },
    ],
  },
  {
    step: 3,
    title: 'Copy Production Code',
    tagline: 'Ready-to-run snippets tailored to your stack.',
    description:
      'Copy clean, boilerplate-free code for JavaScript Fetch, Axios, or cURL. Key placeholders and headers are already formatted correctly.',
    screenshot: 'step3.webp',
    callouts: [
      { label: 'Multi-language Tabs', text: 'Switch between Fetch, Axios, and cURL' },
      { label: 'One-click Copy', text: 'Places exact working code on your clipboard' },
    ],
  },
  {
    step: 4,
    title: 'Ship with Confidence',
    tagline: 'Monitor uptime and swap endpoints seamlessly.',
    description:
      'Compare sibling APIs if an endpoint changes its pricing tier, and rely on automated 24/7 status probes to maintain high uptime.',
    screenshot: 'step4.webp',
    callouts: [
      { label: 'Compare Engine', text: 'Benchmark 3 APIs side by side before shipping' },
      { label: 'Health History', text: '7-day incident-free edge telemetry' },
    ],
  },
];

export interface FeatureItem {
  id: string;
  title: string;
  badge: string;
  href: string;
  whatItIs: string;
  whenToUseIt: string;
  howToUseIt: string;
  actionText: string;
}

export const GUIDE_FEATURES: FeatureItem[] = [
  {
    id: 'explorer',
    title: 'API Explorer',
    badge: 'Interactive Workspace',
    href: '/explorer',
    whatItIs:
      'A full-featured API client inside your browser. Allows testing endpoints, adjusting parameters, viewing status codes, and copying code snippets.',
    whenToUseIt:
      'When you want to verify that an API returns the data fields you need before writing a single line of application code.',
    howToUseIt:
      'Navigate to /explorer, choose an endpoint from the left sidebar, click "Run Request", and view the formatted JSON response.',
    actionText: 'Open Explorer',
  },
  {
    id: 'collections',
    title: 'Starter Stacks (Collections)',
    badge: 'Curated Blueprints',
    href: '/collections',
    whatItIs:
      'Hand-picked stacks of complementary APIs designed for specific project types like E-Commerce, Travel, Portfolio dashboards, and Mobile apps.',
    whenToUseIt:
      'When starting a new project and you want a tested combination of APIs (e.g. products + payments + currency exchange) without searching independently.',
    howToUseIt:
      'Visit /collections, pick your stack tab, filter by tags, and click "Open in Explorer" or "Export Postman" to start with all endpoints preloaded.',
    actionText: 'Browse Collections',
  },
  {
    id: 'compare',
    title: 'Side-by-Side Comparison',
    badge: 'Benchmark Matrix',
    href: '/compare',
    whatItIs:
      'A side-by-side benchmark matrix that compares up to 3 public APIs on authentication, CORS, rate limits, latency trends, and parallel JS code.',
    whenToUseIt:
      'When choosing between competing APIs in the same category (e.g. Open-Meteo vs WeatherAPI, or CoinGecko vs Binance).',
    howToUseIt:
      'Open /compare, select 2 or 3 APIs, toggle "Show differences only" to pinpoint divergence, and copy a parallel Promise.all snippet.',
    actionText: 'Launch Compare',
  },
  {
    id: 'status',
    title: 'Global Status Dashboard',
    badge: 'Automated Edge Health',
    href: '/status',
    whatItIs:
      'An automated telemetry system that pings public APIs every few hours from global edge workers, recording latency and status codes.',
    whenToUseIt:
      'When verifying whether an API is currently operational or has a history of downtime before adopting it in production.',
    howToUseIt:
      'Check the status dot next to any API or visit /status to view 7-day health trends and recent incident reports.',
    actionText: 'Check Live Status',
  },
  {
    id: 'postman',
    title: 'Postman v2.1 Collection Export',
    badge: 'Team Workflow',
    href: '/collections',
    whatItIs:
      'One-click export that generates valid Postman v2.1 collection files containing all endpoints, headers, and documentation in a stack.',
    whenToUseIt:
      'When onboarding a backend/frontend team to an API stack or running automated test suites in Postman and Newman.',
    howToUseIt:
      'In any Collection stack, click "Export Postman v2.1" to instantly download the JSON collection file into your workspace.',
    actionText: 'Export Collections',
  },
  {
    id: 'assistant',
    title: 'Fetchly AI Assistant',
    badge: 'Developer Copilot',
    href: '/assistant',
    whatItIs:
      'A specialized conversational assistant trained on Fetchly directory metadata, CORS troubleshooting rules, and schema generation.',
    whenToUseIt:
      'When you need guidance on architectural choices, TypeScript/Zod schema generation, or finding endpoints that meet custom requirements.',
    howToUseIt:
      'Click the AI Assistant floating launcher or visit /assistant to ask technical questions about any public API in the catalog.',
    actionText: 'Chat with Assistant',
  },
  {
    id: 'cors-proxy',
    title: 'CORS Proxy Dispatcher',
    badge: 'Frontend Enabler',
    href: '/docs#cors-proxy',
    whatItIs:
      'A lightweight edge proxy deployed across Cloudflare global points-of-presence that resolves browser origin restrictions for testing.',
    whenToUseIt:
      'When an API is technically reliable but lacks the Access-Control-Allow-Origin header required for browser-based fetch calls.',
    howToUseIt:
      'Prepend the Fetchly proxy endpoint to your target API URL or enable the proxy toggle in the API Explorer.',
    actionText: 'Read CORS Docs',
  },
];

export interface MistakeItem {
  id: string;
  title: string;
  summary: string;
  explanation: string;
  badCode: string;
  badLabel: string;
  goodCode: string;
  goodLabel: string;
}

export const COMMON_MISTAKES: MistakeItem[] = [
  {
    id: 'keys-in-frontend',
    title: 'Exposing Secret API Keys in Client JavaScript',
    summary: 'Never include private API keys in client-side React, Vue, or mobile code.',
    explanation:
      'Anything bundled into frontend JavaScript is visible to anyone inspecting the Network tab or decompiling the bundle. Even environment variables like VITE_API_KEY or NEXT_PUBLIC_API_KEY are compiled into plain text in the browser. Use no-key APIs for pure frontend apps, or route through a backend endpoint / serverless function.',
    badCode: `// ❌ BAD: Secret key exposed to anyone visiting your site!
const res = await fetch("https://api.provider.com/data", {
  headers: {
    "Authorization": "Bearer sk_live_98374829374829348923"
  }
});`,
    badLabel: 'Vulnerable Frontend Call',
    goodCode: `// ✅ GOOD: Call your lightweight serverless route; keep keys server-side
// app/api/weather/route.ts (Next.js server-side)
export async function GET() {
  const secretKey = process.env.PROVIDER_SECRET_KEY; // Never sent to browser
  const res = await fetch("https://api.provider.com/data", {
    headers: { "Authorization": \`Bearer \${secretKey}\` }
  });
  return Response.json(await res.json());
}`,
    goodLabel: 'Secure Server-Side Route',
  },
  {
    id: 'cors-misunderstandings',
    title: 'Misunderstanding CORS (Cross-Origin Resource Sharing)',
    summary: 'CORS is enforced by the browser, not by the server.',
    explanation:
      'A CORS error does not mean the server is broken; it means the server did not include an Access-Control-Allow-Origin header authorizing your web domain. Tools like Postman or cURL never trigger CORS because they are not browsers. If an API has cors: false in Fetchly, you cannot call it from client-side JS without a proxy.',
    badCode: `// ❌ Client fetch fails with:
// "Cross-Origin Request Blocked: The Same Origin Policy disallows reading..."
const res = await fetch("https://api.provider-without-cors.com/data");`,
    badLabel: 'Direct Client Call on Non-CORS API',
    goodCode: `// ✅ Solution 1: Use an API marked "Browser ready (CORS OK)" on Fetchly
const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41");

// ✅ Solution 2: If you must use non-CORS, use a server proxy
const res = await fetch("/api/proxy?url=" + encodeURIComponent("https://api.provider.com/data"));`,
    goodLabel: 'CORS-Safe Integration',
  },
  {
    id: 'rate-limiting',
    title: 'Ignoring Rate Limits & HTTP 429 Status Codes',
    summary: 'Free tier limits vary: 100 req/min is not the same as 10,000 req/day.',
    explanation:
      'Bursting multiple rapid requests (such as on every user keystroke without a debounce timer) will trigger HTTP 429 Too Many Requests and cause temporary IP bans. Always debounce user inputs, cache unchanging responses in localStorage or Redis, and implement exponential backoff when handling rate limits.',
    badCode: `// ❌ BAD: Fires an HTTP request on EVERY keystroke!
function onSearchInput(e) {
  fetch("https://api.example.com/search?q=" + e.target.value);
}`,
    badLabel: 'Unbounded Rapid Requests',
    goodCode: `// ✅ GOOD: Debounce input by 300ms and cache identical queries
import { debounce } from './utils';

const handleSearch = debounce(async (query: string) => {
  if (!query) return;
  const res = await fetch("https://api.example.com/search?q=" + encodeURIComponent(query));
  if (res.status === 429) {
    const retrySec = res.headers.get("Retry-After") || 5;
    console.warn(\`Rate limited. Retry in \${retrySec}s\`);
    return;
  }
  const data = await res.json();
}, 300);`,
    goodLabel: 'Debounced & Safe Handler',
  },
  {
    id: 'status-codes',
    title: 'Conflating 401 Unauthorized with 403 Forbidden',
    summary: '401 means missing/invalid credentials; 403 means valid identity, but access denied.',
    explanation:
      'When debugging, pay attention to the specific 4xx error code: 401 usually means your API key was omitted or mistyped. 403 means the server recognized your key, but your account tier does not include permission for that endpoint (or you hit an IP firewall rule).',
    badCode: `// ❌ BAD: Treating all failures as a generic network error
try {
  const res = await fetch(url);
  const data = await res.json();
} catch (err) {
  alert("Something went wrong");
}`,
    badLabel: 'Generic Error Handling',
    goodCode: `// ✅ GOOD: Handle HTTP status codes explicitly
const res = await fetch(url);
if (!res.ok) {
  if (res.status === 401) throw new Error("API key invalid or missing parameter");
  if (res.status === 403) throw new Error("Key lacks permission for this tier");
  if (res.status === 429) throw new Error("Rate limit exceeded; back off");
  if (res.status >= 500) throw new Error("Upstream API provider is down");
}
const data = await res.json();`,
    goodLabel: 'Defensive HTTP Status Handling',
  },
];

export interface FaqItem {
  question: string;
  answer: string;
}

export const GUIDE_FAQS: FaqItem[] = [
  {
    question: 'Is Fetchly completely free to use?',
    answer:
      'Yes. Fetchly is an open directory and developer workbench with no paywalls or user tracking. All cataloged APIs have free tiers or zero-key accessibility.',
  },
  {
    question: 'Do I need an account or sign-in to use the Explorer or Collections?',
    answer:
      'No. Fetchly has zero sign-up friction. You can search, test live requests in the Explorer, compare benchmarks, and copy code snippets immediately without an account.',
  },
  {
    question: 'How are API health metrics and CORS statuses verified?',
    answer:
      'Automated background edge workers probe every cataloged endpoint on regular intervals. Each probe logs real HTTP response status, edge round-trip latency, and header compliance (such as Access-Control-Allow-Origin).',
  },
  {
    question: 'Can I suggest or submit a new public API to Fetchly?',
    answer:
      'Yes! Fetchly is community-maintained on GitHub. You can submit an issue or pull request with endpoint metadata and test URLs, and it will be audited and added to the directory.',
  },
  {
    question: 'What is the difference between Fetchly and platforms like RapidAPI or Postman?',
    answer:
      'RapidAPI acts as a middleman that requires billing and proprietary accounts. Postman is a local desktop client. Fetchly is a frictionless browser-first directory focusing specifically on free, public, and frontend-friendly endpoints with real live health indicators.',
  },
];
