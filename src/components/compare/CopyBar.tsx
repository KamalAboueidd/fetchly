import React, { useState, useEffect, useRef } from 'react';
import { Copy, Share2, Check } from 'lucide-react';
import type { ApiEntry } from '../../types/api';

interface CopyBarProps {
  selectedApis: ApiEntry[];
  isDropdownOpen: boolean;
  isLoading?: boolean;
  onShowToast: (message: string) => void;
  className?: string;
}

export const CopyBar: React.FC<CopyBarProps> = ({
  selectedApis,
  isDropdownOpen,
  isLoading = false,
  onShowToast,
  className = '',
}) => {
  const [copiedSnippet, setCopiedSnippet] = useState(false);
  const [copiedShare, setCopiedShare] = useState(false);
  const [justEnabled, setJustEnabled] = useState(false);
  const prevCanActRef = useRef(false);

  // Criteria:
  // 1. At least 2 APIs selected
  // 2. All distinct
  // 3. No dropdown open
  // 4. No data loading
  // 5. No slot in error state
  const hasMinApis = selectedApis.length >= 2;
  const isDistinct =
    new Set(selectedApis.map((a) => a.id)).size === selectedApis.length;
  const canAct =
    hasMinApis && isDistinct && !isDropdownOpen && !isLoading;

  // Single subtle pulse when transitioning from disabled to enabled
  useEffect(() => {
    if (canAct && !prevCanActRef.current) {
      setJustEnabled(true);
      const timer = setTimeout(() => setJustEnabled(false), 1000);
      return () => clearTimeout(timer);
    }
    prevCanActRef.current = canAct;
  }, [canAct]);

  // Dynamic disabled tooltip message
  const getDisabledTooltip = () => {
    if (canAct) return '';
    if (isDropdownOpen || isLoading) {
      return 'Finish choosing to copy';
    }
    if (!hasMinApis) {
      return 'Select at least 2 APIs to copy';
    }
    return 'Finish choosing to copy';
  };

  const disabledTooltip = getDisabledTooltip();

  // Generate parallel Promise.all JavaScript snippet
  const generateSnippet = () => {
    const apiSpecs = selectedApis.map((api) => {
      let targetUrl =
        api.test_url ||
        (api.host ? `https://${api.host}/` : `https://api.${api.id}.org/data`);

      const headers: Record<string, string> = {};
      const keyName = api.key_name || 'api_key';

      if (api.auth === 'key') {
        const keyIn = (api.key_in || 'query').toLowerCase();
        if (keyIn.includes('header')) {
          headers[keyName] = 'Bearer YOUR_API_KEY';
        } else {
          const sep = targetUrl.includes('?') ? '&' : '?';
          targetUrl = `${targetUrl}${sep}${keyName}=YOUR_API_KEY`;
        }
      }

      return {
        name: api.name,
        url: targetUrl,
        headers,
      };
    });

    return `// Benchmark & run ${selectedApis.length} APIs in parallel with Fetchly
async function compareApis() {
  const apis = [
${apiSpecs
  .map(
    (spec) =>
      `    {
      name: ${JSON.stringify(spec.name)},
      url: ${JSON.stringify(spec.url)},
      options: {
        headers: ${JSON.stringify(spec.headers, null, 2).replace(/\n/g, '\n        ')}
      }
    }`
  )
  .join(',\n')}
  ];

  console.log("Fetching " + apis.length + " APIs in parallel...");

  const results = await Promise.all(
    apis.map(async (api) => {
      const start = performance.now();
      try {
        const response = await fetch(api.url, api.options);
        const latency = Math.round(performance.now() - start);
        return {
          name: api.name,
          status: response.status,
          ok: response.ok,
          latency: \`\${latency} ms\`
        };
      } catch (err) {
        return {
          name: api.name,
          status: null,
          ok: false,
          error: err.message,
          latency: \`\${Math.round(performance.now() - start)} ms\`
        };
      }
    })
  );

  console.table(results);
  return results;
}

compareApis();`;
  };

  const handleCopySnippet = async () => {
    if (!canAct) return;
    try {
      const code = generateSnippet();
      await navigator.clipboard.writeText(code);
      setCopiedSnippet(true);
      onShowToast(`Copied · runs ${selectedApis.length} APIs in parallel`);
      setTimeout(() => setCopiedSnippet(false), 2200);
    } catch {
      onShowToast('Failed to copy to clipboard');
    }
  };

  const handleCopyShare = async () => {
    if (!canAct) return;
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedShare(true);
      onShowToast('Comparison link copied to clipboard');
      setTimeout(() => setCopiedShare(false), 2200);
    } catch {
      onShowToast('Failed to copy share URL');
    }
  };

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      {/* Copy Code Snippet Button */}
      <div className="relative group/copy">
        <button
          type="button"
          onClick={handleCopySnippet}
          disabled={!canAct}
          aria-disabled={!canAct}
          aria-label={!canAct ? disabledTooltip : 'Copy parallel JavaScript snippet'}
          className={`inline-flex items-center justify-center gap-2 h-9 px-3.5 rounded-xl text-xs font-semibold tracking-tight transition-all duration-150 select-none min-h-[44px] sm:min-h-[36px] border ${
            canAct
              ? copiedSnippet
                ? 'border-emerald-500/60 text-emerald-600 bg-transparent'
                : 'border-[var(--border)] text-[var(--text)] bg-transparent hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer'
              : 'border-[var(--border)] text-[var(--text-muted)] bg-transparent opacity-50 cursor-not-allowed'
          } ${justEnabled ? 'animate-[pulse_1s_ease-in-out_1]' : ''}`}
        >
          {copiedSnippet ? (
            <>
              <Check size={14} className="text-emerald-500 flex-shrink-0" />
              <span>Copied Code!</span>
            </>
          ) : (
            <>
              <Copy size={13} className="flex-shrink-0" />
              <span>Copy Parallel Snippet</span>
            </>
          )}
        </button>

        {/* Tooltip on disabled hover */}
        {!canAct && (
          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/copy:block z-30 px-3 py-1.5 rounded-xl bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] text-xs font-medium whitespace-nowrap shadow-lg pointer-events-none">
            {disabledTooltip}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[var(--border)]" />
          </div>
        )}
      </div>

      {/* Share Comparison Link Button */}
      <div className="relative group/share">
        <button
          type="button"
          onClick={handleCopyShare}
          disabled={!canAct}
          aria-disabled={!canAct}
          aria-label={!canAct ? disabledTooltip : 'Share comparison link'}
          className={`inline-flex items-center justify-center gap-2 h-9 px-3 rounded-xl border text-xs font-medium transition-all duration-150 select-none min-h-[44px] sm:min-h-[36px] ${
            canAct
              ? copiedShare
                ? 'border-[var(--accent)] text-[var(--accent)] bg-transparent'
                : 'border-[var(--border)] bg-transparent text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] cursor-pointer'
              : 'border-[var(--border)] bg-transparent text-[var(--text-muted)] opacity-50 cursor-not-allowed'
          }`}
        >
          {copiedShare ? (
            <>
              <Check size={14} className="text-[var(--accent)] flex-shrink-0" />
              <span className="text-[var(--accent)]">Copied URL!</span>
            </>
          ) : (
            <>
              <Share2 size={13} className="text-[var(--text-muted)] flex-shrink-0" />
              <span>Share Comparison</span>
            </>
          )}
        </button>

        {!canAct && (
          <div className="absolute bottom-full mb-2 left-1/2 -translate-x-1/2 hidden group-hover/share:block z-30 px-3 py-1.5 rounded-xl bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] text-xs font-medium whitespace-nowrap shadow-lg pointer-events-none">
            {disabledTooltip}
            <div className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-[var(--border)]" />
          </div>
        )}
      </div>
    </div>
  );
};
