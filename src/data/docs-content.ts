import apisRaw from './fetchly-apis.json';
import { FEATURES } from '../config';

export interface DocFigure {
  id: string;
  ready: boolean;
  alt: string;
  prompt: string;
}

export interface DocSection {
  id: string;
  title: string;
  description?: string;
  figure?: DocFigure;
}

export interface StatusCodeItem {
  code: string;
  name: string;
  meaning: string;
}

export interface PlatformMatrixRow {
  platform: string;
  howItSends: string;
  corsApplies: string;
  snippetInFetchly: string;
}

export interface FeatureItem {
  id: string;
  name: string;
  ready: boolean;
  whatItIs: string;
  whyItExists: string;
  howItHelps: string;
}

// Build-time computations from catalog data
export const totalApisCount = apisRaw.length;
export const noKeyApisCount = apisRaw.filter(
  (a) => (a.auth || '').trim().toLowerCase() === 'none'
).length;
export const categoriesCount = new Set(
  apisRaw.map((a) => a.category).filter(Boolean)
).size;

// Three categorized lists by normalized auth
export const noKeyApisList = apisRaw
  .filter((a) => (a.auth || '').trim().toLowerCase() === 'none')
  .map((a) => ({ id: a.id, name: a.name }));

export const keyApisList = apisRaw
  .filter((a) => (a.auth || '').trim().toLowerCase() === 'key')
  .map((a) => ({
    id: a.id,
    name: a.name,
    key_signup_url: (a as { key_signup_url?: string }).key_signup_url || null,
  }));

export const serviceApisList = apisRaw
  .filter((a) => (a.auth || '').trim().toLowerCase() === 'service')
  .map((a) => ({
    id: a.id,
    name: a.name,
    key_signup_url: (a as { key_signup_url?: string }).key_signup_url || null,
  }));

// IDs outside the three standard categories
export const outsideAuthApisList = apisRaw
  .filter(
    (a) => !['none', 'key', 'service'].includes((a.auth || '').trim().toLowerCase())
  )
  .map((a) => ({ id: a.id, auth: a.auth }));

// First IDs for Try It links with strict existence validation
export const firstNoKeyId = noKeyApisList[0]?.id;
export const firstKeyId = keyApisList[0]?.id;
export const firstServiceId = serviceApisList[0]?.id;
export const requestsResponsesApiId = apisRaw.find((a) => a.id === 'open-meteo')?.id;

if (!firstNoKeyId || !apisRaw.some((a) => a.id === firstNoKeyId)) {
  throw new Error(`Build failure: firstNoKeyId "${firstNoKeyId}" does not exist in catalog data.`);
}
if (!firstKeyId || !apisRaw.some((a) => a.id === firstKeyId)) {
  throw new Error(`Build failure: firstKeyId "${firstKeyId}" does not exist in catalog data.`);
}
if (!firstServiceId || !apisRaw.some((a) => a.id === firstServiceId)) {
  throw new Error(`Build failure: firstServiceId "${firstServiceId}" does not exist in catalog data.`);
}
if (!requestsResponsesApiId) {
  throw new Error(`Build failure: requestsResponsesApiId "open-meteo" does not exist in catalog data.`);
}

export const inShortSummaries: Record<string, string> = {
  'what-is-fetchly':
    'In short: Fetchly is an open directory of free APIs with clear key rules, CORS behavior, rate limits, and ready code snippets.',
  'what-is-an-api':
    'In short: An API is a structured bridge between a client requesting data and a server fulfilling it.',
  'requests-and-responses':
    'In short: Every HTTP interaction combines an address, method, and parameters, returning a status code and JSON payload.',
  'api-keys':
    'In short: API keys identify your application to providers. Learn the critical differences between No-Key, Keyed, and Service endpoints.',
  'cors-and-browsers':
    'In short: CORS is a browser-only restriction that blocks web pages from reading cross-origin responses unless the provider explicitly allows it.',
  'edge-proxy':
    'In short: A serverless edge proxy forwards browser requests through Cloudflare Workers to bypass CORS restrictions without local server setup.',
  'free-limits':
    'In short: Free endpoints enforce request ceilings over time windows, returning error 429 when usage limits are exceeded.',
  'who-is-it-for':
    'In short: Any programming platform capable of sending HTTP requests can consume these public endpoints.',
  'features':
    'In short: Fetchly provides an interactive workspace, response inspection, code snippets, and categorized collections for builders.',
  'workflow':
    'In short: Select an endpoint, review its parameters, test it live in the playground, and copy working code into your project.',
  'how-we-test':
    'In short: A daily automated action checks whether open endpoint test URLs return successful HTTP 200 responses with valid JSON.',
  'typescript-and-zod':
    'In short: Protect your frontend application from breaking schema changes by validating API payloads with TypeScript and Zod.',
  'rate-limiting-strategies':
    'In short: Handle HTTP 429 errors gracefully with exponential backoff, client-side debouncing, and local caching.',
  'build-with-fetchly-ai':
    'In short: Chat with Fetchly AI inside any Explorer endpoint to design your integration, then generate clean, schema-grounded code in 7 stacks.',
  'ai-assistant':
    'In short: Ask Fetchly AI anywhere on the site using text, screenshots (Vision), or voice recordings (Whisper STT).',
  'postman-export':
    'In short: Export any curated Fetchly Collection as a standard Postman v2.1 JSON file ready to import into Postman, Insomnia, Bruno, or Thunder Client on desktop.',
  'faq':
    'In short: Fetchly is completely free without accounts, while individual API terms, quotas, and production rights depend on each provider.',
};

export const statusCodesTable: StatusCodeItem[] = [
  {
    code: '200',
    name: 'OK',
    meaning: 'The request succeeded and the server returned the requested data payload.',
  },
  {
    code: '401',
    name: 'Unauthorized',
    meaning: 'The target endpoint requires credentials (such as an API key) that were missing or invalid.',
  },
  {
    code: '403',
    name: 'Forbidden',
    meaning: 'The server understood the request, but refuses to permit access to the resource.',
  },
  {
    code: '404',
    name: 'Not Found',
    meaning: 'The specified resource URL or path does not exist on the remote host.',
  },
  {
    code: '429',
    name: 'Too Many Requests',
    meaning: 'The client transmitted more requests than the provider rate limit allows within a time window.',
  },
  {
    code: '5xx',
    name: 'Server Error',
    meaning: 'The remote server encountered an internal failure while attempting to fulfill the request.',
  },
];

export const platformMatrix: PlatformMatrixRow[] = [
  {
    platform: 'Web (Vanilla JS)',
    howItSends: 'fetch() API or XMLHttpRequest',
    corsApplies: 'Yes (enforced by browser)',
    snippetInFetchly: 'Yes (JavaScript)',
  },
  {
    platform: 'React / Next.js / Vue',
    howItSends: 'fetch() or data-fetching libraries',
    corsApplies: 'Yes (when executing in client browser)',
    snippetInFetchly: 'Yes (JavaScript)',
  },
  {
    platform: 'Flutter / Dart',
    howItSends: 'package:http or Dio',
    corsApplies: 'Only on Flutter Web (No on Android/iOS)',
    snippetInFetchly: 'Yes (Flutter / Dart)',
  },
  {
    platform: 'Android native',
    howItSends: 'Kotlin with OkHttp or Retrofit',
    corsApplies: 'No',
    snippetInFetchly: 'No',
  },
  {
    platform: 'iOS native',
    howItSends: 'Swift URLSession',
    corsApplies: 'No',
    snippetInFetchly: 'No',
  },
  {
    platform: 'Desktop apps',
    howItSends: 'Electron (uses fetch) or .NET HttpClient',
    corsApplies: 'Only in browser runtimes like Electron',
    snippetInFetchly: 'No',
  },
  {
    platform: 'Servers & scripts',
    howItSends: 'Python requests, Node.js http, Go http',
    corsApplies: 'No',
    snippetInFetchly: 'Yes (Python)',
  },
  {
    platform: 'Terminal CLI',
    howItSends: 'cURL, HTTPie, wget',
    corsApplies: 'No',
    snippetInFetchly: 'Yes (cURL)',
  },
];

export const docsFeaturesList: FeatureItem[] = [
  {
    id: 'explorer-workspace',
    name: 'Explorer Workspace',
    ready: true,
    whatItIs: 'A structured two-column workspace featuring a categorical sidebar tree and tabbed interface.',
    whyItExists: 'Developers need to browse multiple endpoints side-by-side without losing page state or navigation context.',
    howItHelps: 'Lets you switch between endpoints in one click, keep multiple tabs open, and inspect specifications in one view.',
  },
  {
    id: 'try-it',
    name: 'Live Try It Sandbox',
    ready: FEATURES.tryIt,
    whatItIs: 'An in-browser HTTP client capable of firing requests directly to public API endpoints.',
    whyItExists: 'Configuring tools like Postman or writing client boilerplate just to inspect response data wastes setup time.',
    howItHelps: 'Lets you send a real HTTP call from the page and see the live JSON response and latency in milliseconds.',
  },
  {
    id: 'response-panel',
    name: 'Response Inspection Panel',
    ready: FEATURES.responsePanel,
    whatItIs: 'A diagnostic panel displaying HTTP status code, roundtrip latency, payload size in bytes, headers, and formatted JSON.',
    whyItExists: 'Evaluating an endpoint requires knowing the exact data structure, response speed, and error behavior.',
    howItHelps: 'Presents formatted JSON with line numbers, one-click clipboard copying, and raw response headers.',
  },
  {
    id: 'code-snippets',
    name: 'Multi-Stack Code Snippets',
    ready: FEATURES.codeSnippets,
    whatItIs: 'Syntax-highlighted code templates generated in JavaScript, cURL, Python, and Flutter (Dart).',
    whyItExists: 'Manually translating endpoint URLs and headers into client code is repetitive and prone to syntax errors.',
    howItHelps: 'Provides copy-ready snippets matching the exact endpoint URL, query parameters, and required HTTP method.',
  },
  {
    id: 'auth-cors-badges',
    name: 'Auth & CORS Badges',
    ready: FEATURES.authBadges && FEATURES.corsBadges,
    whatItIs: 'Visual indicators showing whether an endpoint requires an API key and whether CORS headers are expected.',
    whyItExists: 'Frontend builders often discover missing CORS headers or secret key requirements only after writing code.',
    howItHelps: 'Shows immediately if an API can be called directly from browser applications or requires a backend server.',
  },
  {
    id: 'limits-notes',
    name: 'Free Limits & Developer Notes',
    ready: FEATURES.limitsAndNotes,
    whatItIs: 'Documented free-tier quota numbers and specific usage policies recorded for each catalog entry.',
    whyItExists: 'Free demo endpoints frequently enforce rate limits, non-commercial licenses, or specific query requirements.',
    howItHelps: 'Prevents rate-limit surprises by detailing request allowances and terms before you build your application.',
  },
  {
    id: 'build-with-ai',
    name: 'Build with Fetchly AI',
    ready: true,
    whatItIs: 'A dedicated AI code-builder workspace inside every Explorer API page (desktop tab and mobile bottom nav).',
    whyItExists: 'Static code snippets only show basic fetch calls, whereas real apps need typed models, error handling, timeouts, and framework patterns.',
    howItHelps: 'Lets you chat about your requirements, then generate syntax-highlighted TypeScript, React, Next.js, Node, Python, or Flutter code grounded in real JSON schemas and open it in the IDE.',
  },
  {
    id: 'multimodal-assistant',
    name: 'Multimodal Fetchly AI (Vision & Voice)',
    ready: true,
    whatItIs: 'An always-available assistant supporting text streaming, screenshot uploads (Qwen Vision), and voice-to-text (Whisper large-v3).',
    whyItExists: 'Developers often want to paste an error screenshot or dictate a quick question instead of typing long queries.',
    howItHelps: 'Reads code/error screenshots accurately (with client-side EXIF stripping) and transcribes voice messages directly into the chat composer.',
  },
  {
    id: 'collections',
    name: 'Curated Collections',
    ready: FEATURES.collectionsPage,
    whatItIs: 'Themed groups of APIs organized around concrete software archetypes like Booking, E-Commerce, and Portfolio sites.',
    whyItExists: 'Real applications combine complementary APIs together rather than relying on an isolated endpoint.',
    howItHelps: 'Allows developers to pick an entire set of working endpoints tailored to their specific project type.',
  },
  {
    id: 'daily-checks',
    name: 'Daily Automated Probes',
    ready: FEATURES.statusPage,
    whatItIs: 'Scheduled background jobs that transmit automated requests to detect responsive endpoints.',
    whyItExists: 'Public APIs on the web change, experience downtime, or deprecate routes over time.',
    howItHelps: 'Will display automated health indicators on the site once the status reporting dashboard is released.',
  },
  {
    id: 'command-palette',
    name: 'Command Palette (Ctrl+K)',
    ready: FEATURES.commandPalette,
    whatItIs: 'A keyboard-first global modal for instant fuzzy search across all catalog entries and categories.',
    whyItExists: 'Power users need to navigate directly to any endpoint without touching the mouse or expanding sidebar folders.',
    howItHelps: 'Will allow instant jumping to any API across the entire index with a single keystroke.',
  },
  {
    id: 'proxy-fallback',
    name: 'Sandboxed Edge Proxy Fallback',
    ready: FEATURES.proxy,
    whatItIs: 'A serverless proxy deployed on Cloudflare Workers that forwards browser requests to allowlisted endpoints.',
    whyItExists: 'Many useful public endpoints do not return CORS headers, blocking web developers from testing them in browsers.',
    howItHelps: 'Bridges blocked browser requests so frontend developers can inspect live responses without running a local server.',
  },
  {
    id: 'arabic-ui',
    name: 'Bilingual Arabic Interface',
    ready: FEATURES.arabic,
    whatItIs: 'Full right-to-left (RTL) localization covering all catalog entries, documentation, and interface components.',
    whyItExists: 'Arabic-speaking software developers across the MENA region benefit from native-language technical references.',
    howItHelps: 'Will offer comprehensive Arabic explanations and documentation alongside standard code snippets.',
  },
  {
    id: 'suggest-api',
    name: 'Community API Suggestions',
    ready: FEATURES.suggestApi,
    whatItIs: 'Structured contribution workflows to submit new free public APIs and notify the maintainers of inactive endpoints.',
    whyItExists: 'The public API ecosystem expands daily and community contributions keep catalog coverage current.',
    howItHelps: 'Will provide standardized forms to contribute new APIs directly to the repository.',
  },
];

export const docFiguresList: DocFigure[] = [
  {
    id: 'api-restaurant',
    ready: false,
    alt: 'Diagram showing a client app, a waiter representing request and response arrows, and a kitchen server.',
    prompt:
      'Minimal flat line illustration on off-white background, 16:9 aspect ratio. Near-black uniform rounded strokes. One accent blue on the central waiter arrow path. A customer app box on the left, a kitchen server box on the right, and an arrow path carrying an order one way and returning with curly braces. Generous empty space, clean centered composition, no text, no letters, no gradients, no 3D.',
  },
  {
    id: 'request-response',
    ready: false,
    alt: 'Diagram showing a browser window transmitting an HTTP request arrow to a server box and receiving a JSON response.',
    prompt:
      'Minimal flat line illustration on off-white background, 16:9 aspect ratio. Near-black uniform rounded strokes. One accent blue on the returning response card. A browser window sending an arrow to a server box, and an arrow returning carrying a card with curly braces. Centered composition, generous empty space, no text, no characters, no gradients, no 3D.',
  },
  {
    id: 'key-vs-no-key',
    ready: false,
    alt: 'Diagram showing two doorways side by side: one open doorway representing no-key access, and one closed doorway with an accent blue key.',
    prompt:
      'Minimal flat line illustration on off-white background, 16:9 aspect ratio. Near-black uniform rounded strokes. One accent blue on a key shape. Two doors side by side: one open door without locks, and one closed door with a key shape standing beside it. Clean minimalist vector drawing, no text, no numbers, no gradients, no 3D.',
  },
  {
    id: 'cors-gate',
    ready: false,
    alt: 'Diagram showing a browser client blocked by a security gate before reaching a server, while a server-to-server connection passes unimpeded.',
    prompt:
      'Minimal flat line illustration on off-white background, 16:9 aspect ratio. Near-black uniform rounded strokes. One accent blue on a security barrier gate. A browser box on the left encountering the gate before a remote server, while a secondary server box sends a direct unobstructed line straight to the target server. No text, no letters, no gradients, no 3D.',
  },
  {
    id: 'proxy-path',
    ready: false,
    alt: 'Diagram showing a browser client routing a request through an intermediate Edge proxy server to reach the destination API.',
    prompt:
      'Minimal flat line illustration on off-white background, 16:9 aspect ratio. Near-black uniform rounded strokes. One accent blue on an intermediate proxy server box in the center. A browser window sends a line to the middle proxy box, which forwards the request to the target API server box. No text, no letters, no gradients, no 3D.',
  },
  {
    id: 'every-platform',
    ready: false,
    alt: 'Diagram showing a web browser, a mobile phone, a desktop monitor, and a server computer all connecting to one central API node.',
    prompt:
      'Minimal flat line illustration on off-white background, 16:9 aspect ratio. Near-black uniform rounded strokes. One accent blue on the central circular API node. A browser window, a mobile phone silhouette, a desktop computer display, and a server box all pointing arrows into the central node. Clean centered composition, no text, no letters, no gradients, no 3D.',
  },
  {
    id: 'fetchly-flow',
    ready: false,
    alt: 'Diagram showing four sequential workflow steps connected by arrows: searching, reading specifications, sending a request, and copying code.',
    prompt:
      'Minimal flat line illustration on off-white background, 16:9 aspect ratio. Near-black uniform rounded strokes. One accent blue on a play triangle icon. Four outline icons in a horizontal row connected by arrows: a magnifying glass, a document sheet with a checkmark, a play triangle symbol in blue, and a double-sheet copy symbol. No text, no letters, no gradients, no 3D.',
  },
];

export const docSectionsList: DocSection[] = [
  { id: 'what-is-fetchly', title: 'What is Fetchly?' },
  { id: 'what-is-an-api', title: 'What is an API?' },
  { id: 'requests-and-responses', title: 'Requests & Responses' },
  { id: 'api-keys', title: 'API Keys & Authentication' },
  { id: 'cors-and-browsers', title: 'CORS & Browser Security' },
  { id: 'edge-proxy', title: 'Edge Proxy & Cloudflare' },
  { id: 'free-limits', title: 'Free Limits & Quotas' },
  { id: 'who-is-it-for', title: 'Who is Fetchly For?' },
  { id: 'features', title: 'Features Overview' },
  { id: 'workflow', title: 'Step-by-Step Workflow' },
  { id: 'how-we-test', title: 'How Automated Testing Works' },
  { id: 'typescript-and-zod', title: 'TypeScript & Zod Schemas' },
  { id: 'rate-limiting-strategies', title: 'Rate Limiting & Backoff' },
  { id: 'build-with-fetchly-ai', title: 'Build with Fetchly AI' },
  { id: 'ai-assistant', title: 'Fetchly AI (Vision & Voice)' },
  { id: 'postman-export', title: 'Export Postman v2.1' },
  { id: 'advanced-workbench', title: 'Diagram Studio, Retry & Tools' },
  { id: 'faq', title: 'Frequently Asked Questions' },
];
