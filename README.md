<div align="center">
  <a href="https://fetchly.kamaal.online">
    <img src="public/favicon.svg" alt="Fetchly Logo" width="72" height="72" />
  </a>
  <h1>Fetchly</h1>
  <p>
    <strong>Every free API a developer needs — tested live in your browser, with zero setup.</strong>
  </p>
  <p>
    800 curated public APIs · 781 requiring no API key · 37+ categories · 5 project stacks · Built-in Multi-Language IDE · Cloudflare Edge CORS Proxy
  </p>
  <p>
    <a href="https://fetchly.kamaal.online">
      <img src="https://img.shields.io/badge/Live_Platform-fetchly.kamaal.online-FC4628?style=flat&logo=cloudflare&logoColor=white" alt="Live Platform" />
    </a>
    <a href="https://fetchly.kamaal.online/explorer">
      <img src="https://img.shields.io/badge/Public_APIs-800_Curated-141413?style=flat" alt="800 Public APIs" />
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
  <p>
    <a href="https://fetchly.kamaal.online">Live Website</a> ·
    <a href="https://fetchly.kamaal.online/explorer">API Explorer</a> ·
    <a href="https://fetchly.kamaal.online/code/compiler/ide">Online IDE</a> ·
    <a href="https://fetchly.kamaal.online/collections">Collections</a> ·
    <a href="https://fetchly.kamaal.online/ideas">Project Ideas</a> ·
    <a href="https://fetchly.kamaal.online/compare">Compare</a> ·
    <a href="https://fetchly.kamaal.online/guide">Guide</a> ·
    <a href="https://fetchly.kamaal.online/status">Status</a> ·
    <a href="https://fetchly.kamaal.online/docs">Docs</a>
  </p>
</div>

---

<p align="center">
  <img src="src/assets/Readme/Macbook-Air-fetchly.kamaal.online.webp" alt="Fetchly Landing Page" width="100%" />
</p>

## Why Fetchly Exists

Finding a free public API usually means opening twenty browser tabs, reading outdated blog posts, discovering hidden paywalls, or getting blocked by CORS the moment you call `fetch()` from localhost.

Fetchly solves this in one calm, fast, open-source developer workbench:

- **Zero Sign-Up, Zero Friction:** Every page, endpoint runner, code snippet, and compiler runs directly in your browser without creating an account.
- **Honest Metadata Up Front:** Every API clearly states whether it requires a key, whether it supports browser CORS, and what its free-tier limits look like.
- **Instant Live Testing:** Edit query parameters, inspect response headers and status codes, and copy working code in JavaScript, cURL, Python, or Flutter.
- **Type-Safe Models Out of the Box:** Generate TypeScript interfaces, Dart classes, and Zod schemas directly from real responses.

---

## API Explorer & Live Playground

Open [fetchly.kamaal.online/explorer](https://fetchly.kamaal.online/explorer) to browse all **800 APIs** organized by project collection and category, in both Light and Dark themes.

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
- **Remote Compilation:** C and C++ powered by GCC 13.2 via Compiler Explorer, plus client-side syntax validation for Java.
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

## Responsive Mobile Experience

Every page — including the Explorer, Ideas, Guide, Status Dashboard ([fetchly.kamaal.online/status](https://fetchly.kamaal.online/status)), and AI Assistant — works smoothly on mobile screens, with helpful guidance when opening multi-pane desktop tools like the IDE or Explorer.

<p align="center">
  <img src="src/assets/Readme/iPhone-14-PRO-fetchly.kamaal.online.webp" alt="Fetchly Mobile Experience on iPhone" width="360" />
</p>

---

## Architecture & Tech Stack

<p>
  <img src="https://img.shields.io/badge/Astro_5-BC52EE?style=flat&logo=astro&logoColor=white" alt="Astro 5" />
  <img src="https://img.shields.io/badge/React_19-20232A?style=flat&logo=react&logoColor=61DAFB" alt="React 19" />
  <img src="https://img.shields.io/badge/TypeScript-3178C6?style=flat&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=flat&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Cloudflare_Workers-F38020?style=flat&logo=cloudflareworkers&logoColor=white" alt="Cloudflare Workers" />
  <img src="https://img.shields.io/badge/Cloudflare_D1-F38020?style=flat&logo=cloudflare&logoColor=white" alt="Cloudflare D1" />
  <img src="https://img.shields.io/badge/WebAssembly-654FF0?style=flat&logo=webassembly&logoColor=white" alt="WebAssembly Pyodide" />
  <img src="https://img.shields.io/badge/Monaco_Editor-141413?style=flat&logo=visualstudiocode&logoColor=007ACC" alt="Monaco Editor" />
</p>

- **Frontend Framework:** Astro 5 (static generation across 820+ routes) + React 19 interactive islands
- **Styling & UI:** Tailwind CSS, Motion, Lucide React icons, custom warm-paper light & charcoal dark themes
- **State Management:** Valtio reactive stores for Explorer tabs, IDE workspace files, and navigation state
- **Code Editing & Execution:** Monaco Editor, Pyodide (Python WASM), sandboxed iframe execution, Compiler Explorer API (GCC 13.2)
- **Edge Infrastructure:**
  - `workers/proxy` — Allowlisted Cloudflare Worker CORS proxy (`fetchly-proxy`)
  - `workers/assistant` — Cloudflare Worker AI Assistant (Groq tool-calling + streaming SSE) & Community Reviews backed by Cloudflare D1 (`fetchly-reviews`)
- **SEO & Discovery:** Automated `@astrojs/sitemap` (`sitemap-index.xml`), structured JSON-LD schemas, and `robots.txt`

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
