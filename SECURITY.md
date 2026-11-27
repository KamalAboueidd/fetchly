# Security Policy

## Supported Versions

Fetchly is continuously deployed to production at [https://fetchly.kamaal.online](https://fetchly.kamaal.online). Security fixes are applied directly to the `main` branch and live Cloudflare Workers.

| Component | Status |
| --- | --- |
| Web App & API Explorer (`src/`) | Supported |
| Edge CORS Proxy (`workers/proxy/`) | Supported |
| AI Assistant & Reviews Worker (`workers/assistant/`) | Supported |

## Reporting a Vulnerability

If you discover a security vulnerability in Fetchly — such as an SSRF bypass in the Edge CORS Proxy, an XSS vector in the Playground/IDE sandbox, or an authentication/moderation bypass in the Worker endpoints — please report it responsibly **without** opening a public issue first.

You can report vulnerabilities through either of these private channels:

1. **GitHub Security Advisories (Preferred):**  
   [https://github.com/KamalAboueidd/fetchly/security/advisories/new](https://github.com/KamalAboueidd/fetchly/security/advisories/new)
2. **Direct Contact:**  
   [https://www.kamalaboueidd.site/#contact](https://www.kamalaboueidd.site/#contact)

Please include:
- A clear description of the vulnerability and its potential impact.
- Step-by-step reproduction instructions or a minimal proof of concept.
- The affected URL, file path, or Cloudflare Worker endpoint.

We aim to acknowledge reports within **48 hours** and resolve verified issues promptly.

## Architectural Security Principles

- **Strict Edge Proxy Allowlist:** `workers/proxy` only forwards requests to verified hostnames listed in `workers/proxy/allowlist.json`, blocking arbitrary internal/SSRF targets.
- **Zero Credential Storage:** Fetchly does not store user accounts, passwords, or third-party API keys on its servers. Any API key tested in the Explorer stays strictly in your browser session.
- **Sandboxed Code Execution:** Client-side JavaScript, TypeScript, and HTML/CSS execution in the Online IDE runs inside isolated `sandbox` iframes.
- **Privacy by Design:** See [https://fetchly.kamaal.online/security](https://fetchly.kamaal.online/security) and [https://fetchly.kamaal.online/privacy](https://fetchly.kamaal.online/privacy) for full details.
