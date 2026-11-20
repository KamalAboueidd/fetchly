# Fetchly Proxy Worker

A Cloudflare Worker proxy fallback for Fetchly API Explorer.

## Deployment Commands

1. Authenticate with Cloudflare:
   ```bash
   npx wrangler login
   ```
2. Deploy the Worker:
   ```bash
   npx wrangler deploy
   ```

## Allowed Origins

Set the `ALLOWED_ORIGINS` variable in `wrangler.toml` (comma-separated list of allowed web origins, e.g. `http://localhost:4321,https://fetchly.dev`), or as an environment variable in Cloudflare:
```toml
[vars]
ALLOWED_ORIGINS = "http://localhost:4321"
```

## Regenerating the Allowlist

The allowlist is generated from `src/data/fetchly-apis.json` for all testable APIs with `auth: "none"`:
```bash
npm run gen:allowlist
```
This writes the sorted unique hostnames to `workers/proxy/allowlist.json`.

## Verification Status & Unverified Parts

- **Verified locally**: URL validation, exact hostname matching against allowlist, port checks, forward headers (`Accept` only, `User-Agent: Fetchly-proxy/1.0`), manual redirect traversal with allowlist checks (max 3 hops), 15s timeout, 1 MB body truncation with `X-Fetchly-Truncated: 1`, CORS origin matching against `ALLOWED_ORIGINS` with `Vary: Origin`.
- **Unverified parts**:
  - Live deployment to Cloudflare (`npx wrangler deploy` was not run as per instructions "Do NOT deploy anything").
  - Cloudflare Workers Rate Limiting binding syntax: Cloudflare's rate-limiting binding requires a configured namespace binding in the Cloudflare Dashboard and account entitlement. Per task instructions, left as a clearly marked TODO rather than guessing unverified binding syntax.

