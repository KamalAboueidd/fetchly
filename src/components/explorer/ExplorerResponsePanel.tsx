import React, { useState, useMemo } from 'react';
import {
  Check,
  Copy,
  Clock,
  HardDrive,
  AlertTriangle,
  RotateCcw,
  ExternalLink,
  Terminal,
  Activity,
} from 'lucide-react';
import type { ExplorerApiItem } from './types';
import { Button } from '../ui/Button';
import { PROXY_READY } from '../../config';
import { safeExternalHref } from '../../lib/external-link';
import { JsonTreeViewer } from './JsonTreeViewer';
import { JsonDiagramViewer } from './JsonDiagramViewer';
import { tryParseJson } from './jsonPathUtils';

export interface LiveResponse {
  status: number | null;
  statusText: string;
  timeMs: number;
  sizeBytes: number;
  body: string;
  isError: boolean;
  errorType?: 'network' | 'timeout' | 'http' | 'validation';
  isHtml?: boolean;
  contentType?: string;
  headers?: Record<string, string>;
  urlRequested: string;
  isProxy?: boolean;
  proxySuccessAfterDirectFailure?: boolean;
}

interface ResponsePanelProps {
  api: ExplorerApiItem;
  response: LiveResponse | null;
  isLoading: boolean;
  onClear: () => void;
  onSendViaProxy?: () => void;
  onResetUrl?: () => void;
}

export const ExplorerResponsePanel: React.FC<ResponsePanelProps> = ({
  api,
  response,
  isLoading,
  onClear,
  onSendViaProxy,
  onResetUrl,
}) => {
  const [activeTab, setActiveTab] = useState<'body' | 'tree' | 'diagram' | 'headers'>('body');
  const [copied, setCopied] = useState(false);
  const [copiedCurl, setCopiedCurl] = useState(false);
  const [showRawHtml, setShowRawHtml] = useState(false);

  const parsedJson = useMemo(() => {
    if (!response || response.isHtml || !response.body) return null;
    const res = tryParseJson(response.body);
    return res.ok ? res.data : null;
  }, [response]);

  if (!isLoading && !response) {
    return null;
  }

  const handleCopy = async () => {
    if (!response) return;
    try {
      const content =
        activeTab === 'headers'
          ? JSON.stringify(response.headers || {}, null, 2)
          : response.body;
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
  const isTimeout = response?.errorType === 'timeout';
  const isNetworkFail = response?.errorType === 'network';
  const isValidationFail = response?.errorType === 'validation';
  const isHttpError = response?.errorType === 'http';
  const isHtmlResponse = Boolean(response?.isHtml);
  const isAuthNone = typeof api.auth === 'string' && api.auth.trim().toLowerCase() === 'none';
  const showProxyButton = PROXY_READY && isAuthNone && !response?.isProxy && (isTimeout || isNetworkFail);

  const getHttpErrorHint = (status: number | null): string => {
    if (!status) return '';
    if (status === 400) return 'Bad Request — Check your query parameters or request syntax.';
    if (status === 401) return 'Unauthorized — This endpoint requires a valid API key or authentication token.';
    if (status === 403) return 'Forbidden — Access denied by the API server (missing key, invalid origin, or blocked).';
    if (status === 404) return 'Not Found — This route does not exist on the host. Check the path or reset to the verified URL.';
    if (status === 405) return 'Method Not Allowed — This endpoint does not support this HTTP method.';
    if (status === 429) return 'Rate Limit Exceeded — Too many requests sent. Wait a moment before retrying.';
    if (status >= 500) return 'Upstream Server Error — The API provider encountered an internal error.';
    return `Request returned HTTP ${status}.`;
  };

  return (
    <div className="rounded-lg border border-[var(--exp-border)] bg-[var(--exp-bg)] overflow-hidden space-y-0 transition-all duration-150">
      {/* Panel Top Status Bar */}
      <div className="h-10 px-3 sm:px-4 flex items-center justify-between border-b border-[var(--exp-border)] bg-transparent select-none gap-2">
        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-nowrap overflow-hidden">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[var(--exp-text)] uppercase tracking-wider flex-shrink-0 whitespace-nowrap">
            <Activity size={12} className="text-[var(--exp-accent)] flex-shrink-0" aria-hidden="true" />
            <span>Response</span>
          </span>

          {isLoading ? (
            <span className="text-[11px] font-mono text-[var(--exp-accent)] font-bold whitespace-nowrap">
              Sending request...
            </span>
          ) : response ? (
            <div className="flex items-center gap-2 sm:gap-2.5 min-w-0 flex-nowrap">
              {/* HTTP Status Badge - borderless & backgroundless */}
              <span
                className={`text-[11px] font-mono font-bold whitespace-nowrap flex-shrink-0 ${
                  isSuccess ? 'text-[var(--ok)]' : 'text-[var(--syn-number)]'
                }`}
              >
                {response.status ? `${response.status} ${response.statusText}` : response.statusText}
              </span>

              {/* Latency */}
              <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[var(--exp-text)] whitespace-nowrap flex-shrink-0">
                <Clock size={11} aria-hidden="true" />
                <span>{response.timeMs} ms</span>
              </span>

              {/* Proxy indicator */}
              {response.isProxy && (
                <span className="inline-flex text-[10px] font-mono text-[var(--exp-accent)] font-bold whitespace-nowrap flex-shrink-0">
                  (proxy)
                </span>
              )}

              {/* Size */}
              {response.sizeBytes > 0 && (
                <span className="inline-flex items-center gap-1 text-[11px] font-mono font-bold text-[var(--exp-text)] whitespace-nowrap flex-shrink-0">
                  <HardDrive size={11} aria-hidden="true" />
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
          <div className="flex items-center gap-2.5 sm:gap-3 flex-shrink-0 whitespace-nowrap">
            {/* View Switcher: Body / Tree / Headers (borderless, no boxed background) */}
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={() => setActiveTab('body')}
                className={`text-[11px] font-mono transition-colors duration-150 cursor-pointer ${
                  activeTab === 'body'
                    ? 'text-[var(--exp-accent)] font-bold'
                    : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
                }`}
              >
                Body
              </button>
              {parsedJson !== null && (
                <>
                  <span className="text-[var(--exp-border)] font-bold">/</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('tree')}
                    className={`text-[11px] font-mono transition-colors duration-150 cursor-pointer ${
                      activeTab === 'tree'
                        ? 'text-[var(--exp-accent)] font-bold'
                        : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
                    }`}
                  >
                    Tree
                  </button>
                  <span className="text-[var(--exp-border)] font-bold">/</span>
                  <button
                    type="button"
                    onClick={() => setActiveTab('diagram')}
                    className={`text-[11px] font-mono transition-colors duration-150 cursor-pointer ${
                      activeTab === 'diagram'
                        ? 'text-[var(--exp-accent)] font-bold'
                        : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
                    }`}
                  >
                    Diagram
                  </button>
                </>
              )}
              <span className="text-[var(--exp-border)] font-bold">/</span>
              <button
                type="button"
                onClick={() => setActiveTab('headers')}
                className={`text-[11px] font-mono transition-colors duration-150 cursor-pointer ${
                  activeTab === 'headers'
                    ? 'text-[var(--exp-accent)] font-bold'
                    : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
                }`}
              >
                Headers
              </button>
            </div>

            {/* Copy Button (borderless & backgroundless) */}
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] bg-transparent transition-colors duration-150"
              title="Copy response content"
            >
              {copied ? (
                <>
                  <Check size={11} className="text-[var(--exp-accent)]" aria-hidden="true" />
                  <span className="text-[var(--exp-accent)] text-[11px]">Copied</span>
                </>
              ) : (
                <>
                  <Copy size={11} aria-hidden="true" />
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
              <RotateCcw size={12} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>

      {/* Panel Content Body */}
      <div
        className={`p-4 font-mono text-xs overflow-y-auto dark-scroll ${
          activeTab === 'diagram' ? 'max-h-none select-none' : 'max-h-[420px] select-all'
        }`}
      >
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
            {/* If Proxy Request - clearly label result */}
            {response.isProxy && (
              <div className="mb-4 py-2 text-xs font-sans space-y-1 select-none">
                <div className="font-medium text-[var(--exp-text)]">
                  Sent from Fetchly&apos;s server, not from your browser.
                </div>
                {response.proxySuccessAfterDirectFailure && (
                  <p className="text-[var(--exp-muted)] leading-relaxed">
                    The server could reach this API but your browser could not. In a browser app you will likely need your own backend or a proxy.
                  </p>
                )}
              </div>
            )}

            {/* If Timeout detected - flat, borderless, backgroundless */}
            {isTimeout && (
              <div className="mb-4 py-2 text-xs font-sans space-y-2 select-none">
                <div className="flex items-center gap-2 font-semibold text-[var(--syn-number)]">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>No response</span>
                </div>
                <p className="text-[var(--exp-text)] leading-relaxed">
                  No response after 15 seconds.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  {safeExternalHref(response.urlRequested) && (
                    <a
                      href={safeExternalHref(response.urlRequested)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-accent)] hover:underline"
                    >
                      <span>Open directly in browser</span>
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors"
                  >
                    <Copy size={12} aria-hidden="true" />
                    <span>{copiedCurl ? 'Copied cURL!' : 'Copy cURL'}</span>
                  </button>
                  {showProxyButton && onSendViaProxy && (
                    <Button
                      variant="black"
                      size="sm"
                      onClick={onSendViaProxy}
                      disabled={isLoading}
                    >
                      Send via Fetchly proxy
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* If fetch rejected (TypeError / network error) - flat, borderless, backgroundless */}
            {isNetworkFail && (
              <div className="mb-4 py-2 text-xs font-sans space-y-2 select-none">
                <div className="flex items-center gap-2 font-semibold text-[var(--syn-number)]">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>Request failed</span>
                </div>
                <p className="text-[var(--exp-text)] leading-relaxed">
                  The browser could not complete this request. From JavaScript, CORS, DNS, a dropped connection and an ad blocker all look the same. Open the browser console (F12) to see the exact reason.
                </p>
                <div className="flex flex-wrap items-center gap-4 pt-1">
                  {safeExternalHref(response.urlRequested) && (
                    <a
                      href={safeExternalHref(response.urlRequested)!}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-accent)] hover:underline"
                    >
                      <span>Open directly in browser</span>
                      <ExternalLink size={12} aria-hidden="true" />
                    </a>
                  )}
                  <button
                    type="button"
                    onClick={handleCopyCurl}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors"
                  >
                    <Copy size={12} aria-hidden="true" />
                    <span>{copiedCurl ? 'Copied cURL!' : 'Copy cURL'}</span>
                  </button>
                  {showProxyButton && onSendViaProxy && (
                    <Button
                      variant="black"
                      size="sm"
                      onClick={onSendViaProxy}
                      disabled={isLoading}
                    >
                      Send via Fetchly proxy
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* If Invalid URL / Validation error */}
            {isValidationFail && (
              <div className="mb-4 py-2 text-xs font-sans space-y-2 select-none">
                <div className="flex items-center gap-2 font-semibold text-[var(--syn-number)]">
                  <AlertTriangle size={15} aria-hidden="true" />
                  <span>Invalid request URL</span>
                </div>
                <p className="text-[var(--exp-text)] leading-relaxed">
                  {response.body}
                </p>
                {onResetUrl && (
                  <button
                    type="button"
                    onClick={onResetUrl}
                    className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--exp-accent)] hover:underline cursor-pointer"
                  >
                    <RotateCcw size={12} aria-hidden="true" />
                    <span>Reset to default endpoint</span>
                  </button>
                )}
              </div>
            )}

            {/* If HTTP error (4xx / 5xx) or HTML returned instead of JSON */}
            {(isHttpError || isHtmlResponse) && (
              <div className="mb-3 pb-3 border-b border-[var(--exp-border)] text-xs font-sans space-y-2 select-none">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2 font-semibold text-[var(--syn-number)]">
                    <AlertTriangle size={15} aria-hidden="true" />
                    <span>
                      {isHtmlResponse
                        ? `Endpoint returned HTML instead of JSON${response.status ? ` (HTTP ${response.status})` : ''}`
                        : `HTTP ${response.status} ${response.statusText}`}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    {isHtmlResponse && (
                      <button
                        type="button"
                        onClick={() => setShowRawHtml((v) => !v)}
                        className="text-[11px] font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors cursor-pointer"
                      >
                        {showRawHtml ? 'Hide raw HTML' : 'Show raw HTML'}
                      </button>
                    )}
                    {onResetUrl && (
                      <button
                        type="button"
                        onClick={onResetUrl}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--exp-accent)] hover:underline cursor-pointer"
                      >
                        <RotateCcw size={11} aria-hidden="true" />
                        <span>Reset URL</span>
                      </button>
                    )}
                  </div>
                </div>
                <p className="text-[var(--exp-muted)] leading-relaxed">
                  {isHttpError
                    ? getHttpErrorHint(response.status)
                    : 'The endpoint returned a web page rather than an API JSON payload.'}
                </p>
              </div>
            )}

            {activeTab === 'diagram' && parsedJson !== null ? (
              <JsonDiagramViewer data={parsedJson} apiName={api.name} />
            ) : activeTab === 'tree' && parsedJson !== null ? (
              <JsonTreeViewer data={parsedJson} />
            ) : activeTab === 'body' || ((activeTab === 'tree' || activeTab === 'diagram') && parsedJson === null) ? (
              isValidationFail ? null : isHtmlResponse && !showRawHtml ? null : (
                <pre className="text-[var(--exp-text)] whitespace-pre-wrap break-words leading-relaxed">
                  {response.body.length > 150000
                    ? `${response.body.slice(0, 150000)}\n\n... [Truncated for display — ${Math.round(response.sizeBytes / 1024)} KB total. Use Copy to copy full response]`
                    : response.body || '(Empty response body)'}
                </pre>
              )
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
