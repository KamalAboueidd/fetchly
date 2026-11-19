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
    <div className="rounded-lg border border-[var(--exp-border)] bg-[var(--exp-surface)] overflow-hidden space-y-0 transition-all duration-150">
      {/* Panel Top Status Bar */}
      <div className="h-11 px-3 sm:px-4 flex items-center justify-between border-b border-[var(--exp-border)] bg-[var(--exp-surface-elevated)] select-none">
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
            Response
          </span>

          {isLoading ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 text-xs font-mono rounded text-[var(--exp-accent)] animate-pulse">
              <span className="w-2 h-2 rounded-full bg-[var(--exp-accent)] animate-ping" />
              <span>Sending request...</span>
            </span>
          ) : response ? (
            <div className="flex items-center gap-2">
              {/* HTTP Status Badge */}
              <span
                className={`inline-flex items-center gap-1 px-2 py-0.5 text-xs font-mono font-semibold rounded border ${
                  isSuccess
                    ? 'border-[#27C93F]/40 text-[#27C93F] bg-[#27C93F]/10'
                    : 'border-[#F78C6C]/40 text-[#F78C6C] bg-[#F78C6C]/10'
                }`}
              >
                <span>{response.status ? `${response.status} ${response.statusText}` : response.statusText}</span>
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
          <div className="flex items-center gap-2">
            {/* View Switcher: Body / Headers */}
            <div className="flex items-center rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('body')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors duration-150 ${
                  activeTab === 'body'
                    ? 'bg-[var(--exp-surface-elevated)] text-[var(--exp-text)] font-semibold'
                    : 'text-[var(--exp-muted)] hover:text-[var(--exp-accent)]'
                }`}
              >
                Body
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('headers')}
                className={`px-2 py-0.5 rounded text-[11px] font-mono transition-colors duration-150 ${
                  activeTab === 'headers'
                    ? 'bg-[var(--exp-surface-elevated)] text-[var(--exp-text)] font-semibold'
                    : 'text-[var(--exp-muted)] hover:text-[var(--exp-accent)]'
                }`}
              >
                Headers
              </button>
            </div>

            {/* Copy Button */}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-mono rounded border border-[var(--exp-border)] text-[var(--exp-muted)] hover:text-[var(--exp-accent)] bg-[var(--exp-surface)] transition-colors duration-150"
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
              className="p-1 text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 rounded"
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
          <div className="space-y-2 py-6 text-center select-none">
            <div className="inline-block w-6 h-6 border-2 border-[var(--exp-accent)] border-t-transparent rounded-full animate-spin mb-2" />
            <p className="text-xs text-[var(--exp-muted)]">Connecting to provider endpoint...</p>
            <p className="text-[11px] text-[var(--exp-muted)] opacity-60 font-mono truncate max-w-md mx-auto">
              {api.test_url}
            </p>
          </div>
        ) : response ? (
          <div>
            {/* If Timeout detected */}
            {isTimeout && (
              <div className="mb-4 p-3.5 rounded border border-[#F78C6C]/30 bg-[#F78C6C]/10 text-xs font-sans space-y-2 select-none">
                <div className="flex items-center gap-2 font-semibold text-[#F78C6C]">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>Request Timed Out (25s latency limit)</span>
                </div>
                <p className="text-[var(--exp-text)] leading-relaxed">
                  The request exceeded 25 seconds. Local network / Egyptian ISP DNS routing or provider throttling can introduce latency on direct browser calls. You can open the endpoint directly in a new tab or execute with cURL:
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={response.urlRequested}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[var(--exp-text)] hover:text-[var(--exp-accent)] hover:border-[var(--exp-accent)] transition-colors duration-150"
                  >
                    <span>Open in new tab</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                  >
                    <Terminal size={12} aria-hidden="true" />
                    <span>{copiedCurl ? 'Copied cURL!' : 'Copy cURL'}</span>
                  </button>
                </div>
              </div>
            )}

            {/* If CORS block detected */}
            {isCors && (
              <div className="mb-4 p-3.5 rounded border border-[#F78C6C]/30 bg-[#F78C6C]/10 text-xs font-sans space-y-2 select-none">
                <div className="flex items-center gap-2 font-semibold text-[#F78C6C]">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>CORS Restriction Detected</span>
                </div>
                <p className="text-[var(--exp-text)] leading-relaxed">
                  The provider server did not return a permissive <code className="font-mono text-xs text-[var(--exp-accent)]">Access-Control-Allow-Origin</code> header for direct browser fetches. In frontend projects, call this endpoint through your backend server, Next.js API route handler, or a proxy.
                </p>
                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <a
                    href={response.urlRequested}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-medium bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[var(--exp-text)] hover:text-[var(--exp-accent)] hover:border-[var(--exp-accent)] transition-colors duration-150"
                  >
                    <span>Open directly in browser</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="inline-flex items-center gap-1.5 px-3 py-1 rounded text-xs font-mono bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                  >
                    <Terminal size={12} aria-hidden="true" />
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
