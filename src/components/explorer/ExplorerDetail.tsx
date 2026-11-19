import React, { useState, useEffect, useMemo } from 'react';
import { useSnapshot } from 'valtio';
import {
  ExternalLink,
  Copy,
  Check,
  Key,
  ShieldCheck,
  FileText,
  Play,
  RotateCw,
  Layers,
  RotateCcw,
  Globe,
  Sliders,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import { explorerStore } from './store';
import type { ExplorerApiItem } from './types';
import { ExplorerResponsePanel, type LiveResponse } from './ExplorerResponsePanel';
import { getApiInsights } from './apiInsights';

interface DetailProps {
  apis: Record<string, ExplorerApiItem>;
  explorerTryItReady?: boolean;
}

interface QueryParam {
  id: string;
  key: string;
  value: string;
  enabled: boolean;
}

// Utility: Parse query parameters from a full URL string
function parseParamsFromUrl(url: string): { baseUrl: string; params: QueryParam[] } {
  try {
    const qIndex = url.indexOf('?');
    if (qIndex === -1) {
      return { baseUrl: url, params: [] };
    }
    const baseUrl = url.slice(0, qIndex);
    const queryString = url.slice(qIndex + 1);
    const searchParams = new URLSearchParams(queryString);
    const params: QueryParam[] = [];
    let counter = 0;
    searchParams.forEach((value, key) => {
      params.push({
        id: `param-${counter++}`,
        key,
        value,
        enabled: true,
      });
    });
    return { baseUrl, params };
  } catch {
    return { baseUrl: url, params: [] };
  }
}

// Utility: Build URL from baseUrl and param list
function buildUrlFromParams(baseUrl: string, params: QueryParam[]): string {
  const activeParams = params.filter((p) => p.enabled && p.key.trim().length > 0);
  if (activeParams.length === 0) return baseUrl;
  const searchParams = new URLSearchParams();
  for (const p of activeParams) {
    searchParams.append(p.key.trim(), p.value);
  }
  return `${baseUrl}?${searchParams.toString()}`;
}

export const ExplorerDetail: React.FC<DetailProps> = ({ apis, explorerTryItReady = true }) => {
  const snap = useSnapshot(explorerStore);
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Playground Editable URL & Query Params State
  const [editableUrl, setEditableUrl] = useState('');
  const [paramsList, setParamsList] = useState<QueryParam[]>([]);
  const [baseUrlState, setBaseUrlState] = useState('');
  const [isParamsOpen, setIsParamsOpen] = useState(true);

  // Live Try It State
  const [liveResponse, setLiveResponse] = useState<LiveResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [customKey, setCustomKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  // Reset states whenever user selects a different tab/API
  useEffect(() => {
    if (snap.activeTab && apis[snap.activeTab]) {
      const initialUrl = apis[snap.activeTab].test_url || '';
      setEditableUrl(initialUrl);
      const parsed = parseParamsFromUrl(initialUrl);
      setBaseUrlState(parsed.baseUrl);
      setParamsList(parsed.params);
      setIsParamsOpen(parsed.params.length > 0);
    } else {
      setEditableUrl('');
      setBaseUrlState('');
      setParamsList([]);
      setIsParamsOpen(false);
    }
    setLiveResponse(null);
    setIsLoading(false);
    setCustomKey('');
    setShowKeyInput(false);
  }, [snap.activeTab, apis]);

  if (!snap.activeTab || !apis[snap.activeTab]) {
    return (
      <div className="flex-1 h-full flex flex-col items-center justify-center p-8 text-center bg-[var(--exp-bg)] text-[var(--exp-muted)] select-none">
        <FileText size={36} className="mb-3 opacity-30 text-[var(--exp-muted)]" aria-hidden="true" />
        <p className="text-sm font-semibold text-[var(--exp-text)]">No API selected</p>
        <p className="text-xs text-[var(--exp-muted)] mt-1 max-w-sm">
          Select an API from the sidebar tree to inspect its complete reference, live interactive playground, and response.
        </p>
      </div>
    );
  }

  const api = apis[snap.activeTab];
  const insights = getApiInsights(api);

  // Handle URL change from raw text input
  const handleUrlInputChange = (newUrl: string) => {
    setEditableUrl(newUrl);
    const parsed = parseParamsFromUrl(newUrl);
    setBaseUrlState(parsed.baseUrl);
    setParamsList(parsed.params);
  };

  // Handle Query Param value update
  const handleParamChange = (id: string, field: 'key' | 'value' | 'enabled', val: any) => {
    const updated = paramsList.map((p) => (p.id === id ? { ...p, [field]: val } : p));
    setParamsList(updated);
    const rebuilt = buildUrlFromParams(baseUrlState, updated);
    setEditableUrl(rebuilt);
  };

  // Add new query parameter row
  const handleAddParam = () => {
    const newId = `param-${Date.now()}`;
    const updated = [...paramsList, { id: newId, key: '', value: '', enabled: true }];
    setParamsList(updated);
    setIsParamsOpen(true);
  };

  // Add or update query parameter from documented parameters reference
  const handleAddOrUpdateParam = (key: string, value: string) => {
    const existingIndex = paramsList.findIndex((p) => p.key === key);
    let updated: QueryParam[];
    if (existingIndex >= 0) {
      updated = paramsList.map((p, idx) => (idx === existingIndex ? { ...p, value, enabled: true } : p));
    } else {
      updated = [...paramsList, { id: `param-${Date.now()}`, key, value, enabled: true }];
    }
    setParamsList(updated);
    setIsParamsOpen(true);
    const rebuilt = buildUrlFromParams(baseUrlState, updated);
    setEditableUrl(rebuilt);
  };

  // Remove a query parameter row
  const handleRemoveParam = (id: string) => {
    const updated = paramsList.filter((p) => p.id !== id);
    setParamsList(updated);
    const rebuilt = buildUrlFromParams(baseUrlState, updated);
    setEditableUrl(rebuilt);
  };

  // Reset to original URL
  const handleResetUrl = () => {
    const originalUrl = api.test_url || '';
    setEditableUrl(originalUrl);
    const parsed = parseParamsFromUrl(originalUrl);
    setBaseUrlState(parsed.baseUrl);
    setParamsList(parsed.params);
  };

  // Auth Details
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

  const method = api.method || 'GET';
  const hasTestUrl = Boolean(editableUrl.trim() || api.test_url);
  const isUrlModified = api.test_url && editableUrl.trim() !== api.test_url.trim();

  // Copy Handlers
  const handleCopyUrl = async () => {
    const urlToCopy = editableUrl.trim() || api.test_url;
    if (!urlToCopy) return;
    try {
      await navigator.clipboard.writeText(urlToCopy);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  // Quickstart Snippet Code
  const activeUrl = editableUrl.trim() || api.test_url;
  const hasHeaders = api.headers && Object.keys(api.headers).length > 0;
  const headersSnippet = hasHeaders ? `, {\n  headers: ${JSON.stringify(api.headers, null, 2).replace(/\n/g, '\n  ')}\n}` : '';
  const quickCode = activeUrl
    ? `const response = await fetch("${activeUrl}"${headersSnippet});\nconst data = await response.json();\nconsole.log(data);`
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

  // Execute Try It (with 25s timeout and detailed diagnostics)
  const handleExecuteTryIt = async () => {
    const requestUrl = editableUrl.trim() || api.test_url;
    if (!requestUrl || isLoading) return;

    setIsLoading(true);
    setLiveResponse(null);
    const startTime = performance.now();

    let targetUrl = requestUrl;
    if (customKey.trim()) {
      targetUrl = targetUrl.replace('{KEY}', encodeURIComponent(customKey.trim()));
    }

    const reqHeaders: Record<string, string> = {
      Accept: 'application/json',
      ...(api.headers || {}),
    };

    if (customKey.trim() && api.key_in === 'header') {
      const headerName = api.key_name || 'Authorization';
      reqHeaders[headerName] =
        headerName.toLowerCase() === 'authorization' && !customKey.trim().toLowerCase().startsWith('bearer ')
          ? `Bearer ${customKey.trim()}`
          : customKey.trim();
    }

    // 25-second timeout controller
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 25000);

    try {
      const res = await fetch(targetUrl, {
        method: api.method || 'GET',
        headers: reqHeaders,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const timeMs = Math.round(performance.now() - startTime);
      const text = await res.text();
      const sizeBytes = new Blob([text]).size;

      let bodyFormatted = text;
      try {
        const parsed = JSON.parse(text);
        bodyFormatted = JSON.stringify(parsed, null, 2);
      } catch {
        // preserve text
      }

      const respHeaders: Record<string, string> = {};
      res.headers.forEach((val, key) => {
        respHeaders[key] = val;
      });

      setLiveResponse({
        status: res.status,
        statusText: res.statusText || (res.ok ? 'OK' : 'Error'),
        timeMs,
        sizeBytes,
        body: bodyFormatted,
        isError: !res.ok,
        errorType: res.ok ? undefined : 'http',
        headers: respHeaders,
        urlRequested: targetUrl,
      });
    } catch (err: any) {
      clearTimeout(timeoutId);
      const timeMs = Math.round(performance.now() - startTime);
      const isTimeout = err?.name === 'AbortError';
      const isTypeError = err instanceof TypeError;

      setLiveResponse({
        status: null,
        statusText: isTimeout ? 'Timeout (25s)' : isTypeError ? 'CORS / Network Error' : 'Request Failed',
        timeMs,
        sizeBytes: 0,
        body: isTimeout
          ? 'Request timed out after 25 seconds.\n\nDiagnostic Causes:\n1. Local ISP/DNS latency or routing slowdown in Egypt.\n2. Provider endpoint is currently under high load or rate-limiting.\n3. Calling directly from browser web origin may require a server proxy.'
          : `Network error: ${err?.message || 'Failed to fetch'}.\n\nNote: The provider server may not have returned CORS headers for direct browser calls.`,
        isError: true,
        errorType: isTimeout ? 'timeout' : isTypeError ? 'cors' : 'network',
        urlRequested: targetUrl,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="tabpanel"
      id={`panel-${api.id}`}
      aria-labelledby={`tab-${api.id}`}
      className="flex-1 h-full overflow-y-auto bg-[var(--exp-bg)] text-[var(--exp-text)] p-4 sm:p-8 dark-scroll"
    >
      <div className="max-w-4xl space-y-8">
        {/* Top Header & Action Row */}
        <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-4 border-b border-[var(--exp-border)] pb-6">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--exp-text)]">
                {api.name}
              </h1>
              <span className="inline-flex items-center px-2 py-0.5 text-xs font-mono font-semibold border border-[var(--exp-border)] rounded text-[var(--exp-text)] bg-[var(--exp-surface)]">
                {method}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-mono rounded border border-[var(--exp-border)] text-[var(--exp-text)] bg-[var(--exp-surface)]">
                {isNoKey ? <ShieldCheck size={12} aria-hidden="true" /> : <Key size={12} aria-hidden="true" />}
                <span>{authBadgeLabel}</span>
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--exp-muted)]">
              <span className="text-[var(--exp-text)] font-medium">{api.category}</span>
              {api.collections.length > 0 && (
                <>
                  <span>·</span>
                  <div className="flex items-center gap-1.5">
                    {api.collections.map((col) => (
                      <span
                        key={col}
                        className="px-2 py-0.5 rounded text-[11px] font-mono border border-[var(--exp-border)] bg-[var(--exp-surface)] text-[var(--exp-muted)]"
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-[var(--exp-border)] text-[var(--exp-text)] bg-[var(--exp-surface)] hover:text-[var(--exp-accent)] hover:border-[var(--exp-accent)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
              >
                <Globe size={13} aria-hidden="true" />
                <span>Official Docs</span>
                <ExternalLink size={12} aria-hidden="true" />
              </a>
            )}

            {/* Live Try It Trigger Button */}
            <button
              type="button"
              disabled={!hasTestUrl || isLoading}
              onClick={handleExecuteTryIt}
              className={`inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold rounded transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)] ${
                !hasTestUrl
                  ? 'border border-[var(--exp-border)] text-[var(--exp-muted)] opacity-50 cursor-not-allowed bg-transparent'
                  : isLoading
                  ? 'bg-[var(--exp-accent)] text-white opacity-80 cursor-wait'
                  : 'bg-[var(--exp-accent)] text-white hover:opacity-90 shadow-sm cursor-pointer'
              }`}
              title={hasTestUrl ? 'Send live request to this endpoint' : 'No public test endpoint'}
            >
              {isLoading ? (
                <>
                  <RotateCw size={13} className="animate-spin" aria-hidden="true" />
                  <span>Running...</span>
                </>
              ) : (
                <>
                  <Play size={12} fill="currentColor" aria-hidden="true" />
                  <span>Try it</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Section 1: Interactive Endpoint & Query Parameters Playground */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                Endpoint Playground
              </span>
              <span className="text-[11px] text-[var(--exp-muted)] font-mono">
                (edit URL or parameters below)
              </span>
            </div>

            <div className="flex items-center gap-3">
              {isUrlModified && (
                <button
                  type="button"
                  onClick={handleResetUrl}
                  className="inline-flex items-center gap-1 text-[11px] text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                  title="Reset to original test endpoint"
                >
                  <RotateCcw size={11} aria-hidden="true" />
                  <span>Reset URL</span>
                </button>
              )}

              {hasTestUrl && (
                <button
                  type="button"
                  onClick={handleCopyUrl}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
                >
                  {copiedUrl ? (
                    <>
                      <Check size={13} className="text-[var(--exp-accent)]" aria-hidden="true" />
                      <span className="text-[var(--exp-accent)]">Copied!</span>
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
          </div>

          {/* Editable URL Input Bar */}
          <div className="rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] p-2 sm:p-2.5 flex items-center gap-2">
            <span className="px-2 py-1 text-xs font-mono font-semibold rounded bg-[var(--exp-surface-elevated)] border border-[var(--exp-border)] text-[var(--exp-text)] select-none flex-shrink-0">
              {method}
            </span>
            <input
              type="text"
              value={editableUrl}
              onChange={(e) => handleUrlInputChange(e.target.value)}
              placeholder="https://api.example.com/v1/..."
              className="flex-1 bg-transparent border-0 font-mono text-xs sm:text-sm text-[var(--exp-text)] focus:outline-none placeholder-[var(--exp-muted)]/50"
            />
          </div>

          {/* Collapsible Query Parameters Table */}
          <div className="rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] overflow-hidden">
            <div className="h-9 px-3 flex items-center justify-between border-b border-[var(--exp-border)] bg-[var(--exp-surface-elevated)] select-none">
              <button
                type="button"
                onClick={() => setIsParamsOpen(!isParamsOpen)}
                className="flex items-center gap-2 text-xs font-semibold text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
              >
                {isParamsOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                <span>Query Parameters</span>
                {paramsList.length > 0 && (
                  <span className="px-1.5 py-0.2 rounded text-[10px] font-mono bg-[var(--exp-bg)] border border-[var(--exp-border)] text-[var(--exp-accent)]">
                    {paramsList.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleAddParam}
                className="inline-flex items-center gap-1 text-[11px] font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                title="Add new query parameter"
              >
                <Plus size={12} />
                <span>Add Param</span>
              </button>
            </div>

            {isParamsOpen && (
              <div className="p-2 sm:p-3 space-y-2">
                {paramsList.length === 0 ? (
                  <div className="py-2.5 text-center text-xs text-[var(--exp-muted)]">
                    No active query parameters.{' '}
                    {insights.parameters && insights.parameters.some((p) => p.in === 'query') ? (
                      <span>
                        Click <strong>+ Test</strong> in the Documented Parameters table below to inject a query parameter, or{' '}
                      </span>
                    ) : null}
                    <button
                      type="button"
                      onClick={handleAddParam}
                      className="text-[var(--exp-accent)] hover:underline font-medium"
                    >
                      Add Custom Param
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {paramsList.map((param) => (
                      <div
                        key={param.id}
                        className="flex items-center gap-2 font-mono text-xs"
                      >
                        <input
                          type="text"
                          value={param.key}
                          onChange={(e) => handleParamChange(param.id, 'key', e.target.value)}
                          placeholder="key (e.g. limit)"
                          className="w-1/3 sm:w-1/4 px-2 py-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)] text-[var(--exp-text)] focus:outline-none focus:border-[var(--exp-accent)]"
                        />
                        <span className="text-[var(--exp-muted)]">=</span>
                        <input
                          type="text"
                          value={param.value}
                          onChange={(e) => handleParamChange(param.id, 'value', e.target.value)}
                          placeholder="value (e.g. 10)"
                          className="flex-1 px-2 py-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)] text-[var(--exp-text)] focus:outline-none focus:border-[var(--exp-accent)]"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveParam(param.id)}
                          className="p-1 text-[var(--exp-muted)] hover:text-[#F78C6C] transition-colors duration-150 rounded"
                          title="Delete parameter"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Optional Custom API Key Input for Keyed APIs */}
          {isKey && (
            <div className="pt-1">
              {!showKeyInput ? (
                <button
                  type="button"
                  onClick={() => setShowKeyInput(true)}
                  className="text-xs text-[var(--exp-muted)] hover:text-[var(--exp-accent)] underline transition-colors duration-150"
                >
                  + Have your own API key? Click here to test with it
                </button>
              ) : (
                <div className="p-3 rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] flex flex-col sm:flex-row items-stretch sm:items-center gap-2 text-xs">
                  <span className="text-[var(--exp-muted)] font-mono select-none flex-shrink-0">
                    Your {api.key_name || 'API Key'}:
                  </span>
                  <input
                    type="password"
                    value={customKey}
                    onChange={(e) => setCustomKey(e.target.value)}
                    placeholder="Enter key to inject into request..."
                    className="flex-1 px-2.5 py-1.5 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)] text-[var(--exp-text)] font-mono focus:outline-none focus:border-[var(--exp-accent)] text-xs"
                  />
                  <button
                    type="button"
                    onClick={handleExecuteTryIt}
                    disabled={isLoading}
                    className="px-3 py-1.5 rounded bg-[var(--exp-accent)] text-white font-medium hover:opacity-90 transition-opacity duration-150 flex-shrink-0"
                  >
                    Test with Key
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Live Response Panel (Appears when Try It is clicked) */}
        <ExplorerResponsePanel
          api={api}
          response={liveResponse}
          isLoading={isLoading}
          onClear={() => setLiveResponse(null)}
        />

        {/* Section 2: Deep Reference & Documentation */}
        <div className="space-y-4">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
            Developer Insights & Documentation
          </span>

          <div className="space-y-6 text-sm font-sans">
            {/* What this API delivers */}
            <div className="space-y-1">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                What this API delivers
              </span>
              <p className="text-[var(--exp-text)] leading-relaxed text-sm">
                {insights.whatItDoes}
              </p>
            </div>

            {/* Response structure */}
            <div className="space-y-1">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                Response Payload Format
              </span>
              <p className="font-mono text-xs text-[var(--exp-accent)] py-0.5">
                {insights.responseFormat}
              </p>
            </div>

            {/* How to query & use this endpoint */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                How to query & use this endpoint
              </span>
              <div className="space-y-2 text-xs text-[var(--exp-text)]">
                {insights.howToUse.map((step, idx) => (
                  <div key={idx} className="flex items-start gap-2.5 py-0.5">
                    <span className="font-mono text-[var(--exp-accent)] font-semibold select-none flex-shrink-0">
                      {idx + 1}.
                    </span>
                    <p className="leading-relaxed">{step}</p>
                  </div>
                ))}
              </div>
            </div>

            {/* Documented Parameters (From Official Docs) */}
            {insights.parameters && insights.parameters.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                    Documented Parameters (Official Reference)
                  </span>
                  <span className="text-[11px] font-mono text-[var(--exp-muted)]">
                    {insights.parameters.length} parameters documented
                  </span>
                </div>

                <div className="overflow-x-auto dark-scroll">
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="text-[var(--exp-muted)] font-mono border-b border-[var(--exp-border)]">
                      <tr>
                        <th className="py-2 pr-4 font-medium">Parameter</th>
                        <th className="py-2 pr-4 font-medium">Type</th>
                        <th className="py-2 pr-4 font-medium">Placement</th>
                        <th className="py-2 pr-4 font-medium">Required</th>
                        <th className="py-2 pr-4 font-medium">Description</th>
                        <th className="py-2 font-medium text-right">Playground</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--exp-border)]">
                      {insights.parameters.map((param) => {
                        const isQuery = param.in === 'query';
                        return (
                          <tr key={param.name} className="hover:text-[var(--exp-accent)] transition-colors">
                            <td className="py-2.5 pr-4 font-mono text-[var(--exp-accent)] font-semibold">
                              {param.name}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-[var(--exp-muted)] text-[11px]">
                              {param.type}
                            </td>
                            <td className="py-2.5 pr-4 font-mono text-[11px]">
                              <span
                                className={`px-1.5 py-0.5 rounded uppercase font-semibold text-[10px] ${
                                  isQuery
                                    ? 'bg-[var(--exp-accent)]/15 text-[var(--exp-accent)] border border-[var(--exp-accent)]/30'
                                    : 'bg-purple-500/15 text-purple-400 border border-purple-500/30'
                                }`}
                              >
                                {param.in}
                              </span>
                            </td>
                            <td className="py-2.5 pr-4 text-[11px] font-mono">
                              {param.required ? (
                                <span className="text-[#F78C6C] font-semibold">required</span>
                              ) : (
                                <span className="text-[var(--exp-muted)]">optional</span>
                              )}
                            </td>
                            <td className="py-2.5 pr-4 text-[var(--exp-text)] max-w-sm">
                              <p className="leading-relaxed">{param.description}</p>
                              {param.allowedValues && param.allowedValues.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1 mt-1">
                                  <span className="text-[10px] text-[var(--exp-muted)] select-none">Options:</span>
                                  {param.allowedValues.map((val) => (
                                    <code
                                      key={val}
                                      className="px-1.5 py-0.2 rounded bg-[var(--exp-surface)] text-[10px] text-[var(--exp-accent)] font-mono border border-[var(--exp-border)]"
                                    >
                                      {val}
                                    </code>
                                  ))}
                                </div>
                              )}
                            </td>
                            <td className="py-2.5 text-right flex-shrink-0">
                              {isQuery ? (
                                <button
                                  type="button"
                                  onClick={() => handleAddOrUpdateParam(param.name, param.defaultValue || '')}
                                  className="px-2.5 py-1 text-[11px] font-mono rounded bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[var(--exp-text)] hover:text-[var(--exp-accent)] hover:border-[var(--exp-accent)] transition-colors duration-150"
                                  title={`Inject ?${param.name}=${param.defaultValue || ''} into playground`}
                                >
                                  + Test
                                </button>
                              ) : (
                                <span className="text-[10px] font-mono text-[var(--exp-muted)] px-1.5 py-0.5 select-none">
                                  in URL path
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* Ready-to-run example queries */}
            {insights.exampleQueries && insights.exampleQueries.length > 0 && (
              <div className="space-y-2">
                <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                  Ready-to-run example queries
                </span>
                <div className="flex flex-wrap gap-2">
                  {insights.exampleQueries.map((ex, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleUrlInputChange(ex.query)}
                      className="px-2.5 py-1 text-xs font-mono rounded bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[var(--exp-text)] hover:text-[var(--exp-accent)] hover:border-[var(--exp-accent)] transition-colors duration-150"
                      title={ex.description}
                    >
                      {ex.label}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* What you can build with it */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                What you can build with it
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                {insights.appIdeas.map((idea, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-2 py-1 text-[var(--exp-text)]"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-[var(--exp-accent)] mt-1.5 flex-shrink-0" />
                    <span className="leading-relaxed">{idea}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Primary data attributes */}
            <div className="space-y-2">
              <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                Primary data attributes & fields
              </span>
              <div className="overflow-x-auto dark-scroll">
                <table className="w-full text-left text-xs font-sans">
                  <thead className="text-[var(--exp-muted)] font-mono border-b border-[var(--exp-border)]">
                    <tr>
                      <th className="py-2 pr-4 font-medium">Field</th>
                      <th className="py-2 pr-4 font-medium">Type</th>
                      <th className="py-2 font-medium">Description</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[var(--exp-border)]">
                    {insights.keyFields.map((field) => (
                      <tr key={field.name} className="hover:text-[var(--exp-accent)] transition-colors">
                        <td className="py-2.5 pr-4 font-mono text-[var(--exp-accent)] font-medium">
                          {field.name}
                        </td>
                        <td className="py-2.5 pr-4 font-mono text-[var(--exp-muted)] text-[11px]">
                          {field.type}
                        </td>
                        <td className="py-2.5 text-[var(--exp-text)]">
                          {field.description}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>

        {/* Section 3: Authentication Guide (Displayed when API requires key or service) */}
        {!isNoKey && (
          <div className="space-y-3">
            <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
              Authentication Guide
            </span>

            <div className="font-sans text-xs divide-y divide-[var(--exp-border)] border-t border-b border-[var(--exp-border)]">
              {api.key_in && (
                <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                  <span className="text-[var(--exp-muted)] uppercase tracking-wider">Key Placement</span>
                  <span className="sm:col-span-2 font-mono text-[var(--exp-text)]">
                    {api.key_in === 'header' ? 'HTTP Header' : 'Query Parameter (?key=...)'}
                  </span>
                </div>
              )}

              {api.key_name && (
                <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                  <span className="text-[var(--exp-muted)] uppercase tracking-wider">Parameter Name</span>
                  <span className="sm:col-span-2 font-mono text-[var(--exp-text)]">
                    {api.key_name}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                <span className="text-[var(--exp-muted)] uppercase tracking-wider">Credit Card Required</span>
                <span className="sm:col-span-2 font-mono text-[var(--exp-text)]">
                  {api.key_card_required === true
                    ? 'Yes'
                    : api.key_card_required === false
                    ? 'No (100% Free tier)'
                    : 'Not specified'}
                </span>
              </div>

              {api.free_limit && (
                <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                  <span className="text-[var(--exp-muted)] uppercase tracking-wider">Free Tier Quota</span>
                  <span className="sm:col-span-2 font-mono text-[var(--exp-text)]">
                    {api.free_limit}
                  </span>
                </div>
              )}

              {api.key_signup_url && (
                <div className="py-2.5">
                  <a
                    href={api.key_signup_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs text-[var(--exp-accent)] hover:underline font-medium"
                  >
                    <span>Get API key from provider developer portal</span>
                    <ExternalLink size={12} aria-hidden="true" />
                  </a>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Section 4: Specifications & Policy Table */}
        <div className="space-y-3">
          <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
            API Specifications & Policy
          </span>

          <div className="font-sans text-xs divide-y divide-[var(--exp-border)] border-t border-b border-[var(--exp-border)]">
            <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
              <span className="text-[var(--exp-muted)] uppercase tracking-wider">CORS Support</span>
              <span className="sm:col-span-2 font-mono text-[var(--exp-text)]">
                {api.cors_expected === 'yes'
                  ? 'Yes (Browser friendly)'
                  : api.cors_expected === 'no'
                  ? 'No (Backend server required)'
                  : 'Unverified'}
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
              <span className="text-[var(--exp-muted)] uppercase tracking-wider">Audit Status</span>
              <span className="sm:col-span-2 font-mono uppercase text-[var(--exp-text)]">
                {api.status || 'unverified'}
              </span>
            </div>

            {api.note && (
              <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                <span className="text-[var(--exp-muted)] uppercase tracking-wider">Developer Note</span>
                <span className="sm:col-span-2 text-[var(--exp-text)] leading-relaxed">
                  {api.note}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Section 5: Integration Example Code */}
        <div className="space-y-2.5 pb-8">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
              Integration Example (JavaScript)
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
            >
              {copiedCode ? (
                <>
                  <Check size={13} className="text-[var(--exp-accent)]" aria-hidden="true" />
                  <span className="text-[var(--exp-accent)]">Copied!</span>
                </>
              ) : (
                <>
                  <Copy size={13} aria-hidden="true" />
                  <span>Copy Code</span>
                </>
              )}
            </button>
          </div>

          <div className="rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] p-3 sm:p-4 overflow-x-auto dark-scroll">
            <pre className="font-mono text-xs text-[var(--exp-text)] leading-relaxed select-all">
              {quickCode}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
};
