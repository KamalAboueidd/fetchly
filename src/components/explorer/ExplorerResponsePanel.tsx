import React, { useState } from 'react';
import {
  Check,
  Copy,
  Clock,
  HardDrive,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  Terminal,
} from 'lucide-react';
import type { ExplorerApiItem } from './types';

export interface LiveResponse {
  status: number | null;
  statusText: string;
  timeMs: number;
  sizeBytes: number;
  body: string;
  isError: boolean;
  errorType?: 'cors' | 'network' | 'timeout' | 'http';
  headers?: Record<string, string>;
  urlRequested: string;
}

interface ResponsePanelProps {
  api: ExplorerApiItem;
  response: LiveResponse | null;
  isLoading: boolean;
  onClear: () => void;
}

export const ExplorerResponsePanel: React.FC<ResponsePanelProps> = ({
  api,
  response,
  isLoading,
  onClear,
}) => {
  const [activeTab, setActiveTab] = useState<'body' | 'headers'>('body');
  const [copied, setCopied] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);

  if (!isLoading && !response) {
    return null;
  }

  const handleCopy = async () => {
    if (!response) return;
    try {
      const content =
        activeTab === 'body'
          ? response.body
          : JSON.stringify(response.headers || {}, null, 2);
      await navigator.clipboard.writeText(content);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleCopyCurl = async () => {
    if (!response) return;
    const curl = `curl -X ${api.method || 'GET'} "${response.urlRequested}"`;
    try {
      await navigator.clipboard.writeText(curl);
      setCopiedCurl(true);
      setTimeout(() => setCopiedCurl(false), 2000);
    } catch {
      // ignore
    }
  };

  const isSuccess = response && response.status && response.status >= 200 && response.status < 300;
  const isCors = response?.errorType === 'cors';
  const isTimeout = response?.errorType === 'timeout';

  return (
    <div className="rounded-lg border border-[var(--exp-border)] bg-[var(--exp-bg)] overflow-hidden space-y-0 transition-all duration-150">
      {/* Panel Top Status Bar */}
      <div className="h-11 px-3 sm:px-4 flex items-center justify-between border-b border-[var(--exp-border)] bg-transparent select-none">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
            Response
          </span>

          {isLoading ? (
            <span className="text-xs font-mono text-[var(--exp-accent)]">
              Sending request...
            </span>
          ) : response ? (
            <div className="flex items-center gap-2 sm:gap-3">
              {/* HTTP Status Badge - borderless & backgroundless */}
              <span
                className={`text-xs font-mono font-semibold ${
                  isSuccess ? 'text-[#27C93F]' : 'text-[#F78C6C]'
                }`}
              >
                {response.status ? `${response.status} ${response.statusText}` : response.statusText}
              </span>

              {/* Latency */}
              <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono text-[var(--exp-muted)]">
                <Clock size={12} aria-hidden="true" />
                <span>{response.timeMs} ms</span>
              </span>

              {/* Size */}
              {response.sizeBytes > 0 && (
                <span className="hidden sm:inline-flex items-center gap-1 text-xs font-mono text-[var(--exp-muted)]">
                  <HardDrive size={12} aria-hidden="true" />
                  <span>
                    {response.sizeBytes < 1024
                      ? `${response.sizeBytes} B`
                      : `${(response.sizeBytes / 1024).toFixed(1)} KB`}
                  </span>
                </span>
              )}
            </div>
          ) : null}
        </div>

        {/* Right Controls: Tabs + Copy + Clear */}
        {response && !isLoading && (
          <div className="flex items-center gap-3">
            {/* View Switcher: Body / Headers (borderless, no boxed background) */}
            <div className="flex items-center gap-2 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('body')}
                className={`text-[11px] font-mono transition-colors duration-150 ${
                  activeTab === 'body'
                    ? 'text-[var(--exp-accent)] font-semibold'
                    : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
                }`}
              >
                Body
              </button>
              <span className="text-[var(--exp-muted)] opacity-40">/</span>
              <button
                type="button"
                onClick={() => setActiveTab('headers')}
                className={`text-[11px] font-mono transition-colors duration-150 ${
                  activeTab === 'headers'
                    ? 'text-[var(--exp-accent)] font-semibold'
                    : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
                }`}
              >
                Headers
              </button>
            </div>

            {/* Copy Button (borderless & backgroundless) */}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-xs font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] bg-transparent transition-colors duration-150"
              title="Copy response content"
            >
              {copied ? (
                <>
                  <Check size={12} className="text-[var(--exp-accent)]" aria-hidden="true" />
                  <span className="text-[var(--exp-accent)] text-[11px]">Copied</span>
                </>
              ) : (
                <>
                  <Copy size={12} aria-hidden="true" />
                  <span className="text-[11px]">Copy</span>
                </>
              )}
            </button>

            {/* Clear Button */}
            <button
              type="button"
              onClick={onClear}
              className="p-1 text-[var(--exp-muted)] hover:text-[var(--exp-accent)] bg-transparent transition-colors duration-150"
              title="Clear response"
            >
              <RotateCcw size={13} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Panel Content Body */}
      <div className="p-4 font-mono text-xs max-h-[420px] overflow-y-auto dark-scroll select-all">
        {isLoading ? (
          <div className="space-y-3 font-mono text-xs select-none">
            <div className="text-[var(--exp-accent)] font-semibold text-[11px]">
              Resolving endpoint & awaiting payload...
            </div>

            {/* Shimmer Response Code Lines */}
            <div className="space-y-2 pt-1 opacity-70 animate-pulse font-mono text-xs">
              <div className="flex items-center gap-2">
                <span className="text-[var(--exp-muted)] opacity-50 text-[10px]">1</span>
                <span className="text-[var(--exp-text)] font-semibold">&#123;</span>
              </div>
              <div className="flex items-center gap-2 pl-4">
                <span className="text-[var(--exp-muted)] opacity-50 text-[10px]">2</span>
                <span className="w-16 h-2 rounded bg-[var(--exp-border)] inline-block" />
                <span className="text-[var(--exp-muted)]">:</span>
                <span className="w-28 h-2 rounded bg-[var(--exp-accent)]/20 inline-block" />
              </div>
              <div className="flex items-center gap-2 pl-4">
                <span className="text-[var(--exp-muted)] opacity-50 text-[10px]">3</span>
                <span className="w-20 h-2 rounded bg-[var(--exp-border)] inline-block" />
                <span className="text-[var(--exp-muted)]">:</span>
                <span className="w-44 h-2 rounded bg-[var(--exp-border)] inline-block" />
              </div>
              <div className="flex items-center gap-2 pl-4">
                <span className="text-[var(--exp-muted)] opacity-50 text-[10px]">4</span>
                <span className="w-14 h-2 rounded bg-[var(--exp-border)] inline-block" />
                <span className="text-[var(--exp-muted)]">: [</span>
                <span className="w-32 h-2 rounded bg-[var(--exp-accent)]/30 inline-block" />
                <span className="text-[var(--exp-muted)]">]</span>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-[var(--exp-muted)] opacity-50 text-[10px]">5</span>
                <span className="text-[var(--exp-text)] font-semibold">&#125;</span>
              </div>
            </div>
          </div>
        ) : response ? (
          <div>
            {/* If Timeout detected - flat, borderless, backgroundless */}
            {isTimeout && (
              <div className="mb-4 py-2 text-xs font-sans space-y-2 select-none">
                <div className="flex items-center gap-2 font-semibold text-[#F78C6C]">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>Request Timed Out (10s latency limit)</span>
                </div>
                <p className="text-[var(--exp-text)] leading-relaxed">
                  The request exceeded 10 seconds. Local network / Egyptian ISP DNS routing or provider throttling can introduce latency on direct browser calls. You can open the endpoint directly in a new tab or execute with cURL:
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <a
                    href={response.urlRequested}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-accent)] hover:underline"
                  >
                    <span>Open in new tab</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors"
                  >
                    <Copy size={12} aria-hidden="true" />
                    <span>{copiedCurl ? 'Copied cURL!' : 'Copy cURL'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* If CORS block detected - flat, borderless, backgroundless */}
            {isCors && (
              <div className="mb-4 py-2 text-xs font-sans space-y-2 select-none">
                <div className="flex items-center gap-2 font-semibold text-[#F78C6C]">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>CORS Restriction Detected</span>
                </div>
                <p className="text-[var(--exp-text)] leading-relaxed">
                  The provider server did not return a permissive <code className="font-mono text-xs text-[var(--exp-accent)]">Access-Control-Allow-Origin</code> header for direct browser fetches. In frontend projects, call this endpoint through your backend server, Next.js API route handler, or a proxy.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <a
                    href={response.urlRequested}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-accent)] hover:underline"
                  >
                    <span>Open directly in browser</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors"
                  >
                    <Copy size={12} aria-hidden="true" />
                    <span>{copiedCurl ? 'Copied cURL!' : 'Copy cURL'}</span>
                  </button>
                </div>
              </div>
            )}

            {activeTab === 'body' ? (
              <pre className="text-[var(--exp-text)] whitespace-pre-wrap leading-relaxed">
                {response.body || '(Empty response body)'}
              </pre>
            ) : (
              <div className="space-y-1 text-xs">
                {response.headers && Object.keys(response.headers).length > 0 ? (
                  Object.entries(response.headers).map(([key, value]) => (
                    <div key={key} className="flex gap-2 py-0.5">
                      <span className="text-[var(--exp-muted)] select-none w-48 truncate">{key}:</span>
                      <span className="text-[var(--exp-text)] break-all">{value}</span>
                    </div>
                  ))
                ) : (
                  <p className="text-[var(--exp-muted)]">No response headers captured by browser security.</p>
                )}
              </div>
            )}
          </div>
        ) : null}
      </div>
    </div>
  );
};
