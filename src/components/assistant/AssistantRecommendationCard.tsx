import React, { useState } from 'react';
import type { AssistantRecommendation } from './types.ts';
import { safeExternalHref } from '../../lib/external-link';
import { getRateLimitMetadata } from '../../lib/rateLimits';
import { ExternalLink, Code, Check, Copy } from 'lucide-react';

interface Props {
  recommendation: AssistantRecommendation;
}

export const AssistantRecommendationCard: React.FC<Props> = ({ recommendation }) => {
  const [showCode, setShowCode] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const { id, name, category, auth, cors_expected, docs, free_limit, reason } = recommendation;

  const authLabel =
    auth === 'none'
      ? 'No key'
      : auth === 'key'
      ? 'Key required'
      : 'Account or service';

  const corsLabel = cors_expected ? 'CORS expected' : 'CORS not expected';

  const limitMeta = getRateLimitMetadata(recommendation);
  const limitLabel = limitMeta.compactSummary;

  const safeDocsUrl = safeExternalHref(docs);

  const snippetCode =
    auth === 'key'
      ? `// JavaScript / React fetch example\nconst response = await fetch('https://api.example.com/data', {\n  headers: { 'Authorization': 'Bearer {KEY}' }\n});\nconst data = await response.json();`
      : `// JavaScript / React fetch example\nconst response = await fetch('https://api.example.com/data');\nconst data = await response.json();`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(snippetCode);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    }
  };

  return (
    <div
      dir="ltr"
      className="w-full p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-opacity duration-200"
      style={{
        animation: 'fadeSlideIn 200ms ease-out'
      }}
    >
      <style>{`
        @keyframes fadeSlideIn {
          from { opacity: 0; transform: translateY(4px); }
          to { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          @keyframes fadeSlideIn {
            from { opacity: 1; transform: none; }
            to { opacity: 1; transform: none; }
          }
        }
      `}</style>

      {/* Row 1: API name and Category */}
      <div className="flex items-baseline justify-between gap-2 mb-2">
        <h4 className="text-sm font-semibold text-[var(--text)] tracking-tight">
          {name}
        </h4>
        <span className="text-xs text-[var(--text-muted)] font-mono">
          {category}
        </span>
      </div>

      {/* Row 2: Plain text parts separated by thin dividers */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)] mb-2.5">
        <span>{authLabel}</span>
        <span className="text-[var(--border)] select-none">|</span>
        <span>
          {corsLabel} <span className="opacity-70">(catalog note)</span>
        </span>
        <span className="text-[var(--border)] select-none">|</span>
        <span>{limitLabel}</span>
      </div>

      {/* Reason sentence */}
      {reason && (
        <p className="text-xs text-[var(--text)] leading-relaxed mb-3">
          {reason}
        </p>
      )}

      {/* Action Links */}
      <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[var(--border)] text-xs font-mono">
        <a
          href={`/explorer/${id}`}
          className="text-[var(--accent)] hover:opacity-80 transition-opacity underline underline-offset-2"
        >
          Open in Explorer
        </a>

        {safeDocsUrl && (
          <a
            href={safeDocsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors"
          >
            <span>Docs</span>
            <ExternalLink size={11} />
          </a>
        )}

        <button
          type="button"
          onClick={() => setShowCode(!showCode)}
          className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer p-0 bg-transparent border-0"
        >
          <Code size={11} />
          <span>{showCode ? 'Hide code' : 'Show code'}</span>
        </button>
      </div>

      {/* Expandable Code Snippet */}
      {showCode && (
        <div className="mt-3 rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--code-bg)] text-[var(--code-text)] text-xs font-mono">
          <div className="flex items-center justify-between px-3 py-1.5 bg-[var(--code-surface)] border-b border-[var(--code-border)] text-[11px] text-[var(--code-muted)] select-none">
            <span>JavaScript fetch</span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1 hover:text-[var(--code-text)] transition-colors duration-150 cursor-pointer p-0 bg-transparent border-0"
            >
              {copiedCode ? (
                <>
                  <Check size={11} className="text-[var(--ok)]" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={11} />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>
          <pre className="p-3 overflow-x-auto leading-relaxed">
            <code>{snippetCode}</code>
          </pre>
        </div>
      )}
    </div>
  );
};

export default AssistantRecommendationCard;
