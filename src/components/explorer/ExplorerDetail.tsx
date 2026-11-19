import React, { useState } from 'react';
import { useSnapshot } from 'valtio';
import {
  ExternalLink,
  Copy,
  Check,
  Key,
  ShieldAlert,
  ShieldCheck,
  FileText,
  Terminal,
  Globe,
  Info,
} from 'lucide-react';
import { explorerStore } from './store';
import type { ExplorerApiItem } from './types';

interface DetailProps {
  apis: Record<string, ExplorerApiItem>;
  explorerTryItReady?: boolean;
}

export const ExplorerDetail: React.FC<DetailProps> = ({ apis, explorerTryItReady = false }) => {
  const snap = useSnapshot(explorerStore);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  if (!snap.activeTab || !apis[snap.activeTab]) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center p-8 text-center bg-[var(--code-bg)] text-[var(--code-muted)] select-none">
        <FileText size={32} className="mb-3 opacity-40 text-[var(--code-muted)]" aria-hidden="true" />
        <p className="text-sm font-medium text-[var(--code-text)]">No API selected</p>
        <p className="text-xs text-[var(--code-muted)] mt-1">Select an API from the sidebar tree to inspect its full documentation.</p>
      </div>
    );
  }

  const api = apis[snap.activeTab];

  // Auth Badge & Details
  const authLower = (api.auth || '').toLowerCase();
  const isNoKey = authLower === 'none';
  const isService = authLower === 'service';
  const isKey = !isNoKey && !isService;

  let authBadgeLabel = 'No Key Required';
  if (isService) {
    authBadgeLabel = 'Service Backend';
  } else if (isKey) {
    authBadgeLabel = 'API Key Required';
  }

  // Method
  const method = api.method || 'GET';

  // Copy Handlers
  const handleCopyUrl = async () => {
    if (!api.test_url) return;
    try {
      await navigator.clipboard.writeText(api.test_url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  // Quickstart Snippet Code
  const hasHeaders = api.headers && Object.keys(api.headers).length > 0;
  const headersSnippet = hasHeaders ? `, {\n  headers: ${JSON.stringify(api.headers, null, 2).replace(/\n/g, '\n  ')}\n}` : '';
  const quickCode = api.test_url
    ? `const response = await fetch("${api.test_url}"${headersSnippet});\nconst data = await response.json();\nconsole.log(data);`
    : `// Hosted backend without direct public test endpoint\n// Refer to official documentation for SDK connection`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(quickCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  return (
    <div
      role="tabpanel"
      id={`panel-${api.id}`}
      aria-labelledby={`tab-${api.id}`}
      className="flex-1 h-full overflow-y-auto bg-[var(--code-bg)] text-[var(--code-text)] p-4 sm:p-8 dark-scroll"
    >
      <div className="max-w-4xl space-y-8">
        {/* Top Header & Actions */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-[var(--footer-border)] pb-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--code-text)]">
                {api.name}
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 text-xs font-mono font-semibold border border-[var(--footer-border)] rounded text-[var(--code-text)] bg-[var(--footer-bg)]">
                {method}
              </span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-mono rounded border ${
                  isNoKey
                    ? 'border-[var(--footer-border)] text-[var(--code-text)] bg-[var(--footer-bg)]'
                    : 'border-[var(--footer-border)] text-[var(--code-text)] bg-[var(--footer-bg)]'
                }`}
              >
                {isNoKey ? <ShieldCheck size={12} aria-hidden="true" /> : <Key size={12} aria-hidden="true" />}
                <span>{authBadgeLabel}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--code-muted)]">
              <span className="text-[var(--code-text)] font-medium">{api.category}</span>
              {api.collections.length > 0 && (
                <>
                  <span>·</span>
                  <div className="flex items-center gap-1.5">
                    {api.collections.map((col) => (
                      <span
                        key={col}
                        className="px-2 py-0.5 rounded text-[11px] font-mono border border-[var(--footer-border)] bg-[var(--footer-bg)] text-[var(--code-muted)]"
                      >
                        {col}
                      </span>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Action Row */}
          <div className="flex items-center gap-2.5 flex-shrink-0">
            {api.docs && (
              <a
                href={api.docs}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--footer-border)] text-[var(--code-text)] bg-[var(--footer-bg)] hover:border-[var(--code-text)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                <Globe size={13} aria-hidden="true" />
                <span>Official Docs</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              disabled={!explorerTryItReady}
              aria-disabled={!explorerTryItReady}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold uppercase tracking-wider border border-[var(--footer-border)] text-[var(--code-muted)] bg-transparent rounded cursor-not-allowed opacity-60"
            >
              <span>Try it</span>
              {!explorerTryItReady && (
                <span className="text-[10px] lowercase font-mono border border-[var(--footer-border)] px-1 py-0.2 rounded text-[var(--code-muted)]">
                  Soon
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Section 1: Endpoint & Quick Test URL */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--code-muted)]">
              Endpoint URL
            </span>
            {api.test_url && (
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--code-muted)] hover:text-[var(--code-text)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
              >
                {copiedUrl ? (
                  <>
                    <Check size={13} className="text-[var(--accent)]" aria-hidden="true" />
                    <span className="text-[var(--accent)]">Copied URL!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} aria-hidden="true" />
                    <span>Copy URL</span>
                  </>
                )}
              </button>
            )}
          </div>

          <div className="p-3 sm:p-4 rounded border border-[var(--footer-border)] bg-[var(--footer-bg)] font-mono text-xs sm:text-sm text-[var(--code-text)] break-all select-all flex items-center justify-between gap-3">
            <span>{api.test_url || 'No public shared endpoint (refer to provider connection guide)'}</span>
          </div>
        </div>

        {/* Section 2: Authentication Requirements (Displayed when API requires key or service) */}
        {!isNoKey && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Key size={14} className="text-[var(--code-text)]" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--code-muted)]">
                Authentication Guide
              </span>
            </div>

            <div className="p-4 rounded border border-[var(--footer-border)] bg-[var(--footer-bg)] space-y-3 text-sm">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {api.key_in && (
                  <div>
                    <span className="block text-xs text-[var(--code-muted)] uppercase tracking-wider mb-1">
                      Key Placement
                    </span>
                    <span className="font-mono text-xs text-[var(--code-text)]">
                      {api.key_in === 'header' ? 'HTTP Header' : 'Query Parameter (?key=...)'}
                    </span>
                  </div>
                )}

                {api.key_name && (
                  <div>
                    <span className="block text-xs text-[var(--code-muted)] uppercase tracking-wider mb-1">
                      Parameter Name
                    </span>
                    <span className="font-mono text-xs text-[var(--code-text)]">
                      {api.key_name}
                    </span>
                  </div>
                )}

                <div>
                  <span className="block text-xs text-[var(--code-muted)] uppercase tracking-wider mb-1">
                    Credit Card Required
                  </span>
                  <span className="text-xs text-[var(--code-text)]">
                    {api.key_card_required === true
                      ? 'Yes'
                      : api.key_card_required === false
                      ? 'No credit card needed'
                      : 'Unverified in docs'}
                  </span>
                </div>

                {api.key_signup_url && (
                  <div>
                    <span className="block text-xs text-[var(--code-muted)] uppercase tracking-wider mb-1">
                      Get API Key
                    </span>
                    <a
                      href={api.key_signup_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-[var(--code-text)] hover:text-[var(--code-muted)] transition-colors duration-150 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
                    >
                      <span>Sign up for Free Key</span>
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Section 3: Specifications & Honest Notes */}
        <div className="space-y-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--code-muted)]">
            API Specifications & Policy
          </span>

          <div className="rounded border border-[var(--footer-border)] bg-[var(--footer-bg)] divide-y divide-[var(--footer-border)] text-sm">
            {/* Free Tier Limit */}
            <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
              <span className="w-36 text-xs uppercase tracking-wider text-[var(--code-muted)] flex-shrink-0">
                Free Limit
              </span>
              <span className="text-sm text-[var(--code-text)]">
                {api.free_limit || 'Unverified'}
              </span>
            </div>

            {/* CORS Policy */}
            <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
              <span className="w-36 text-xs uppercase tracking-wider text-[var(--code-muted)] flex-shrink-0">
                CORS Support
              </span>
              <span className="font-mono text-sm text-[var(--code-text)]">
                {api.cors_expected === true ? 'Yes (Browser friendly)' : 'No / Restricted (Call from server/proxy)'}
              </span>
            </div>

            {/* Status */}
            <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
              <span className="w-36 text-xs uppercase tracking-wider text-[var(--code-muted)] flex-shrink-0">
                Audit Status
              </span>
              <span className="font-mono text-xs uppercase text-[var(--code-muted)]">
                {api.status || 'unverified'}
              </span>
            </div>

            {/* Honest Notes */}
            <div className="p-3.5 sm:p-4 flex flex-col sm:flex-row sm:items-baseline gap-1 sm:gap-6">
              <span className="w-36 text-xs uppercase tracking-wider text-[var(--code-muted)] flex-shrink-0">
                Developer Note
              </span>
              <span className="text-sm text-[var(--code-text)] leading-relaxed">
                {api.note || 'No special usage quirks noted.'}
              </span>
            </div>
          </div>
        </div>

        {/* Section 4: Quickstart Code Snippet */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--code-muted)]">
              <Terminal size={14} aria-hidden="true" />
              <span>Integration Example (JavaScript)</span>
            </div>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--code-muted)] hover:text-[var(--code-text)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              {copiedCode ? (
                <>
                  <Check size={13} className="text-[var(--accent)]" aria-hidden="true" />
                  <span className="text-[var(--accent)]">Copied Code!</span>
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          <div className="p-4 rounded border border-[var(--footer-border)] bg-[var(--footer-bg)] font-mono text-xs sm:text-sm text-[var(--code-text)] overflow-x-auto dark-scroll select-all">
            <pre className="leading-relaxed whitespace-pre font-mono">{quickCode}</pre>
          </div>
        </div>
      </div>
    </div>
  );
};
