<div align="center">
  <a href="https://fetchly.kamaal.online">
    <img src="public/favicon.svg" alt="Fetchly Logo" width="72" height="72" />
  </a>
  <h1>Fetchly</h1>
  <p>
    <strong>Every free API a developer needs — tested live in your browser, with zero setup.</strong>
  </p>
  <p>
    1000+ curated public APIs · 999+ requiring no API key · 37+ categories · 5 project stacks · Built-in Multi-Language IDE · Cloudflare Edge CORS Proxy
  </p>
  <p>
    <a href="https://fetchly.kamaal.online">
      <img src="https://img.shields.io/badge/Live_Platform-fetchly.kamaal.online-FC4628?style=flat&logo=cloudflare&logoColor=white" alt="Live Platform" />
    </a>
    <a href="https://fetchly.kamaal.online/explorer">
      <img src="https://img.shields.io/badge/Public_APIs-1000%2B_Curated-141413?style=flat" alt="1000+ Public APIs" />
    </a>
    <a href="https://fetchly.kamaal.online/proxy">
      <img src="https://img.shields.io/badge/CORS_Proxy-Cloudflare_Edge-F38020?style=flat&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Edge CORS Proxy" />
    </a>
    <a href="https://fetchly.kamaal.online/privacy">
      <img src="https://img.shields.io/badge/Privacy-Zero_Sign--Up-22C55E?style=flat" alt="Zero Sign-Up Privacy" />
    </a>
    <a href="LICENSE">
      <img src="https://img.shields.io/badge/License-MIT-EAB308?style=flat" alt="MIT License" />
    </a>
  </p>
</div>

---

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online.webp" alt="Fetchly Landing Page" width="100%" />
</p>

## System Architecture & Workflow

Explore the complete visual architecture of Fetchly — how the static **Astro 5 + React 19** catalog (`fetchly-apis.json`), the **Cloudflare Edge CORS Proxy** (`fetchly-proxy`), the **Online IDE** (Pyodide WASM & Compiler Explorer), and the **AI Assistant & Reviews Worker** (`fetchly-assistant` + Groq + Cloudflare D1) connect end to end.

- **Interactive Excalidraw Reference:** [Open Full System Workflow Diagram on Excalidraw ↗](https://excalidraw.com/#json=hxjj-kBxjE-9nGCeAGmlT,l3TCOwGQVd2Xl3_kEwkzwA)

<p align="center">
  <a href="https://excalidraw.com/#json=hxjj-kBxjE-9nGCeAGmlT,l3TCOwGQVd2Xl3_kEwkzwA">
    <img src="src/assets/Readme/fetchly-system-workflow.jpg" alt="Fetchly App System Workflow Diagram" width="100%" />
  </a>
</p>

- **Project in One:** At build time, `fetchly-apis.json` compiles into static routes powering **Explorer**, **Compare**, **Online IDE**, **Docs & Status**, and **AI Assistant** — with zero runtime catalog database.
- **CORS & Edge Proxy Flow:** Live requests always try a direct browser `fetch()` first; if blocked by CORS on a keyless (`auth === "none"`) endpoint, Fetchly offers a one-click fallback through `fetchly-proxy` (validating method, allowlisted host, scheme, and redirects) and returns the response with CORS headers.
- **Code & Test Flow:** Pick an API, customize parameters or keys locally in the browser, inspect live responses, generate **JS / cURL / Python / Flutter** snippets and **TS / Dart / Zod** models, or run code directly inside the IDE.

---

## Why We Built Fetchly & Problems It Solves

For **students, beginners, self-taught developers, and hackathon builders**, learning how to work with real-world APIs is often much harder than writing the UI itself. Building a graduation project, a portfolio app, or a weekend prototype usually starts with the same frustrating loop:

- **Scattered, Unreliable Sources:** Developers end up jumping across twenty browser tabs — outdated blog posts, stale GitHub markdown lists, and broken tutorial links — only to discover half the endpoints are dead or deprecated.
- **Hidden Paywalls & Sign-Up Fatigue:** Many "free" APIs still require creating accounts, verifying emails, or adding a credit card before you can even test a single `GET` request.
- **The `localhost` CORS Wall:** Beginners write their first `fetch()` call in JavaScript, React, or Flutter and immediately hit cryptic browser CORS errors without knowing whether the API is broken or simply lacks browser headers.
- **No Bridge Between Discovery & Code:** Even after finding an endpoint, turning raw JSON into clean TypeScript interfaces, Dart models, Zod schemas, or working cURL/Python/Flutter snippets requires manual guesswork and constant tab-switching.
- **Disconnected Tools:** Testing an API in one tab, exporting to Postman in another, and opening a separate online compiler for C++, Java, or Python slows down learning and experimentation.

We built **Fetchly** to bring the entire workflow into one calm, fast, zero-sign-up developer workbench — honest about what is free, safe to test directly in the browser, and designed so beginners and experienced engineers alike can go from idea to working code in seconds.

<p align="center">
  <img src="src/assets/Readme/fetchly-problems-solved.jpg" alt="Why We Built Fetchly and Problems It Solves" width="100%" />
</p>

| Common Developer Pain | How Fetchly Solves It |
| :--- | :--- |
| **Stale links & surprise paywalls** | Honest metadata up front for all **1000+ APIs** — auth requirements (`999+` need no key), expected CORS, and free-tier limits. |
| **CORS errors during quick tests** | One-click allowlisted **Cloudflare Edge CORS Proxy** lets you test read-only `GET` endpoints directly in the browser. |
| **Slow setup just to try an endpoint** | Built-in **Live Playground** edits query params, runs requests, and generates **JS / cURL / Python / Flutter** snippets + **TS / Dart / Zod** models. |
| **Switching tabs to test code** | Integrated **Monaco Multi-Language IDE** runs JavaScript, TypeScript, Python (WASM), HTML/CSS, C, C++, and Java in one place. |
| **Guessing which API is better** | **Side-by-Side Compare** evaluates up to 3 APIs across auth, CORS, rate limits, and automated health checks. |
| **Not knowing what to build next** | **Curated Collections & Project Ideas** map real-world app archetypes (E-Commerce, Travel, AI, Portfolios) directly to ready-to-export Postman 2.1 stacks. |

---

## API Explorer & Live Playground

Open [fetchly.kamaal.online/explorer](https://fetchly.kamaal.online/explorer) to browse all **1000+ APIs** organized by project collection and category, in both Light and Dark themes.

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(2).webp" alt="API Explorer Dark Mode with Documentation and Live Playground" width="100%" />
</p>

Each endpoint opens in a clean workspace tab with side-by-side **Documentation & Reference** and a **Live Playground**:

- **Interactive Query Parameters:** Add, toggle, or edit URL parameters and watch the request URL and code snippets update live.
- **Multi-Language Snippets:** Switch between **JS**, **cURL**, **Python**, and **Flutter**, or view saved response samples and generated **TS / Dart / Zod** models.
- **Live HTTP Runner:** Click **Send Live Request** to inspect real latency, payload size, headers, and formatted JSON.

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(4).webp" alt="Live 200 OK JSON Response in Fetchly Explorer" width="49%" />
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(7).webp" alt="Multi-tab Explorer in Light Mode" width="49%" />
</p>

### Built-in Cloudflare Edge CORS Proxy

When an API does not send browser CORS headers, Fetchly catches the block immediately and lets you route the read-only `GET` request through our allowlisted **Cloudflare Edge Proxy** ([fetchly.kamaal.online/proxy](https://fetchly.kamaal.online/proxy)) so you can still inspect the real payload without leaving the page.

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(5).webp" alt="Direct Request Blocked CORS Proxy Prompt" width="49%" />
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(6).webp" alt="Successful 200 OK Response via Cloudflare Edge Proxy" width="49%" />
</p>

Need a quick refresher inside the workspace? Click the help button in the Explorer header to open the **Explorer Guide & Help** popover, or suggest a new API / report a broken endpoint directly on GitHub.

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(8).webp" alt="Explorer Guide and Help Menu" width="100%" />
</p>

---

## Side-by-Side API Comparison

Not sure which weather, mock data, crypto, or media API fits your app best? Open [fetchly.kamaal.online/compare](https://fetchly.kamaal.online/compare) to compare up to **3 APIs side by side** across authentication requirements, CORS support, free limits, and health status — or start from a one-click preset.

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(9).webp" alt="Fetchly Compare Engine with Presets" width="49%" />
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(10).webp" alt="Side-by-Side API Property Comparison" width="49%" />
</p>

---

## Collections, Project Ideas & Complete Guide

Whether you already have a stack in mind or are wondering what to build next, Fetchly gives you structured starting points:

- **Curated Collections** ([fetchly.kamaal.online/collections](https://fetchly.kamaal.online/collections)): Five ready-to-build project stacks (**Web & Mobile Apps**, **Booking & Travel**, **E-Commerce**, **Portfolio & Showcase**, **AI & Chatbots**) with one-click **Postman 2.1 Collection** export.
- **Project Ideas** ([fetchly.kamaal.online/ideas](https://fetchly.kamaal.online/ideas)): Practical app ideas, skills to practice, and recommended endpoints across every collection and category.
- **Interactive Guide** ([fetchly.kamaal.online/guide](https://fetchly.kamaal.online/guide)): Step-by-step visual walkthrough of every tool on the platform.
- **Platform Documentation** ([fetchly.kamaal.online/docs](https://fetchly.kamaal.online/docs)): Architectural reference covering HTTP methods, API keys, CORS, rate limits, and automated checks.

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(13).webp" alt="Fetchly Project Ideas Page" width="49%" />
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(12).webp" alt="Fetchly Complete Platform Guide" width="49%" />
</p>

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(11).webp" alt="Fetchly Platform Documentation" width="100%" />
</p>

---

## Online Multi-Language IDE & Compiler

Test API integrations or run standalone code immediately in [fetchly.kamaal.online/code/compiler/ide](https://fetchly.kamaal.online/code/compiler/ide) — powered by Microsoft Monaco Editor.

- **In-Browser Runtimes:** JavaScript (ES2024 sandboxed iframe), TypeScript, Python 3.12 (Pyodide WebAssembly), and HTML/CSS live preview.
- **Remote Compilation & Smart Stdin:** C, C++ (GCC 13.2), and Java (JDK 21) via Compiler Explorer, with automatic `stdin` analysis for `cin`, `scanf`, `Scanner`, and Python `input()`.
- **Instant Project Sharing:** Share your entire multi-file workspace as a compressed **Shareable URL** or export it as a **JSON Bundle** with one click.
- **IDE Reference Manual:** Full runtime and execution architecture documented at [fetchly.kamaal.online/ide/docs](https://fetchly.kamaal.online/ide/docs).

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online%20(16).webp" alt="Fetchly Online IDE Running JavaScript" width="49%" />
  <img src="src/assets/Readme/ide-share-project.jpg" alt="IDE Share Project URL and JSON Bundle Modal" width="49%" />
</p>

<p align="center">
  <img src="src/assets/Readme/ide-reference-docs.jpg" alt="Fetchly IDE Reference Documentation" width="100%" />
</p>

---

## Fetchly AI Assistant

Available on every page via the floating assistant launcher, the **Fetchly AI Assistant** helps you discover the right APIs for your project, write integration snippets, and answer architecture questions in both **English and Arabic**.

- **Grounded in the Live Catalog:** Uses server-side tool calling (`search_apis`, `get_api`, `compare_apis`, `catalog_stats`) backed by Groq so recommendations always match real entries in the 800-API catalog.
- **Interactive API Cards:** Every recommended API renders with its auth badge, CORS status, quick **Open in Explorer**, **Docs**, and **Show code** actions.
- **Privacy First:** Conversations are never stored on Fetchly servers; closing or refreshing the page clears the session.

<p align="center">
  <img src="src/assets/Readme/assistant-intro.png" alt="Fetchly AI Assistant Greeting" width="32%" />
  <img src="src/assets/Readme/assistant-recommendations.png" alt="Fetchly AI Assistant Recommending E-Commerce APIs" width="32%" />
  <img src="src/assets/Readme/assistant-card.png" alt="Interactive API Recommendation Card in Chat" width="32%" />
</p>

---

## Smart Desktop Recommendation on Mobile

All Fetchly pages — including the Landing Page, Collections, Project Ideas, Guide, Status Dashboard ([fetchly.kamaal.online/status](https://fetchly.kamaal.online/status)), and AI Assistant — are responsive on mobile. When opening heavy multi-pane workspaces like the **Online IDE** or **API Explorer** on a phone, Fetchly displays a helpful once-per-session **"Best Experienced on Desktop"** notice letting you know that writing code, debugging APIs, and running multi-file scripts side by side work best on larger screens, while still letting you continue directly on mobile.

<p align="center">
  <img src="src/assets/Readme/iPhone-14-PRO-fetchly.kamaal.online.webp" alt="Best Experienced on Desktop Prompt on Mobile" width="100%" />
</p>

---

## Architecture & Tech Stack

<p>
  <img src="https://img.shields.io/badge/Astro_5-BC52EE?style=flat&logo=astro&logoColor=white" alt="Astro 5" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black" alt="JavaScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/Cloudflare_D1-F38020?style=flat&logo=cloudflare&logoColor=white" alt="Cloudflare D1" />
  <img src="https://img.shields.io/badge/WebAssembly-654FF0?style=flat&logo=webassembly&logoColor=white" alt="WebAssembly Pyodide" />
  <img src="https://img.shields.io/badge/Monaco_Editor-141413?style=flat&logo=visualstudiocode&logoColor=007ACC" alt="Monaco Editor" />
  <img src="https://img.shields.io/badge/Vitest-6E9F18?style=flat&logo=vitest&logoColor=white" alt="Vitest" />
  <img src="https://img.shields.io/badge/Testing_Library-E33332?style=flat&logo=testinglibrary&logoColor=white" alt="React Testing Library" />
  <img src="https://img.shields.io/badge/jsdom-141413?style=flat" alt="jsdom" />
</p>

- **Frontend Framework:** Astro 5 (static generation across 820+ routes) + React 19 interactive islands
- **Styling & UI:** Tailwind CSS, Motion, Lucide React icons, custom warm-paper light & charcoal dark themes
- **State Management:** Valtio reactive stores for Explorer tabs, IDE workspace files, and navigation state
- **Code Editing & Execution:** Monaco Editor, Pyodide (Python WASM), sandboxed iframe execution, Compiler Explorer API (GCC 13.2)
- **Testing & QA:** Vitest, React Testing Library, `@testing-library/jest-dom`, and `jsdom` across Explorer & IDE suites
- **Edge Infrastructure:**
  - `workers/proxy` — Allowlisted Cloudflare Worker CORS proxy (`fetchly-proxy`)
  - `workers/assistant` — Cloudflare Worker AI Assistant (Groq tool-calling + streaming SSE) & Community Reviews backed by Cloudflare D1 (`fetchly-reviews`)
- **SEO & Discovery:** Automated `@astrojs/sitemap` (`sitemap-index.xml`), structured JSON-LD schemas, and `robots.txt`

---

## Engineering Challenges & How We Solved Them

Building an all-in-one API directory, edge proxy, multi-language browser IDE, and bilingual AI assistant without a heavy backend came with real engineering hurdles:

<p align="center">
  <img src="src/assets/Readme/fetchly-engineering-challenges.jpg" alt="Engineering Challenges and How We Solved Them" width="100%" />
</p>

1. **Bypassing Browser CORS Safely (Without Creating an Open Proxy)**
   - **Challenge:** Many useful public APIs omit `Access-Control-Allow-Origin` headers, blocking browser `fetch()` calls — yet deploying an unrestricted proxy creates severe SSRF and abuse risks.
   - **Solution:** Built `workers/proxy` with a strict catalog URL allowlist, read-only `GET` enforcement, private/loopback/metadata IP blocking, response-size caps, and per-visitor rate limiting.

2. **Running Multiple Languages Safely & Realistically in One Browser Tab**
   - **Challenge:** Beginners and students expect an online IDE to handle JS/TS, Python, C, C++, and Java like a desktop IDE — including multi-value `stdin` (`cin >> k >> s`, `scanf`, `Scanner`, `input()`) and real compiler diagnostics without false regex errors.
   - **Solution:** Isolated JS/TS inside a `sandbox="allow-scripts"` iframe with a configurable watchdog timer, loaded Python 3.12 client-side via Pyodide WebAssembly, wired C/C++ (GCC 13.2) and Java (JDK 21) to Compiler Explorer, and built `stdinAnalyzer` to detect expected input counts and guide users before execution.

3. **Keeping the AI Assistant Grounded & Reliable on Free-Tier Limits**
   - **Challenge:** General-purpose LLMs hallucinate nonexistent API URLs, and making separate tool-check + streaming calls per message quickly exhausts free-tier Groq token/request limits (`429`).
   - **Solution:** Grounded `workers/assistant` in server-side tool calling (`search_apis`, `get_api`, `compare_apis`, `catalog_stats`) over the live 800-API catalog, eliminated redundant second-pass streaming calls when a direct answer is already returned (cutting token/request usage by ~50%), and added automatic fallback across candidate models.

4. **Clean Bilingual (Arabic + English) Bidirectional Rendering in Chat**
   - **Challenge:** Using `dir="auto"` per element caused Arabic explanations starting with English API names (e.g. `API Explorer:`) to flip LTR, while naive whole-message Arabic checks flipped English replies containing a single Arabic parenthetical to RTL.
   - **Solution:** Updated `MarkdownRenderer` to compute prose character ratios (excluding code blocks) so Arabic replies stay cleanly `RTL`, English replies stay `LTR`, and code blocks always remain `LTR`.

5. **Pre-Rendering 820+ Static Routes at Scale**
   - **Challenge:** Generating individual documentation, explorer, and review pages for 800+ APIs in Astro 5 without a runtime database pushes Node's default memory ceiling during local builds.
   - **Solution:** Structured the catalog as static build-time data for instant edge-cached page loads across all 824 routes, with documented `NODE_OPTIONS="--max-old-space-size=6144"` build configuration for Windows environments.

---

## Running Locally

### Prerequisites

- Node.js 20+
- npm 10+
- Cloudflare Wrangler CLI (only needed if developing or deploying the Cloudflare Workers)

### Setup & Development

```bash
git clone https://github.com/KamalAboueidd/fetchly.git
cd fetchly
npm install
npm run dev
```

The local Astro dev server runs at `http://localhost:4321`.

### Production Build

```bash
npm run build
```

On Windows, if building all 820+ static pages hits Node's default heap limit:

```powershell
$env:NODE_OPTIONS="--max-old-space-size=6144"
npm run build
```

### Cloudflare Workers (Optional)

- **Assistant & Reviews Worker:** `cd workers/assistant && npx wrangler dev` (see [workers/assistant/README.md](workers/assistant/README.md))
- **Edge CORS Proxy Worker:** `cd workers/proxy && npx wrangler dev` (see [workers/proxy/README.md](workers/proxy/README.md))

### Automated Testing (Vitest)

Fetchly uses **Vitest**, **jsdom**, and **React Testing Library** to verify both core **API Explorer** features (case- and symbol-insensitive search, tab/filter state, deterministic TypeScript/Zod/Dart model generation, and search modal UI) and **Multi-Language IDE** features (`stdin` input analysis for C++/C/Java/Python, compiler syntax validation, JS/TS runtimes, and `TerminalPanel` / `IdeFooter` UI):

```bash
npm test
```

Or run in interactive watch mode during development:

```bash
npm run test:watch
```

---

## Security & License

- **Security Policy:** Please review [SECURITY.md](SECURITY.md) or visit [fetchly.kamaal.online/security](https://fetchly.kamaal.online/security) to report vulnerabilities responsibly.
- **License:** Open source under the [MIT License](LICENSE).

---

<div align="center">
  <p>
    Built by <a href="https://kamalaboueidd.site">Kamal Abou Eid</a> ·
    <a href="https://github.com/KamalAboueidd/fetchly">GitHub Repository</a> ·
    <a href="https://fetchly.kamaal.online">fetchly.kamaal.online</a>
  </p>
</div>
