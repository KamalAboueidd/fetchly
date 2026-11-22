import React, { useState, useEffect, useMemo } from 'react';
import type { ApiEntry } from '../../types/api';
import { Play, Copy, Check, Search, RotateCcw, Code, Key } from 'lucide-react';

interface SnippetBuilderProps {
  apis: ApiEntry[];
}

type Lang = 'fetch' | 'axios' | 'curl';

export const SnippetBuilder: React.FC<SnippetBuilderProps> = ({ apis }) => {
  const [selectedApiId, setSelectedApiId] = useState<string>('open-meteo');
  const [searchQuery, setSearchQuery] = useState('');
  const [lang, setLang] = useState<Lang>('fetch');
  const [keyPlacement, setKeyPlacement] = useState<'header' | 'query'>('header');
  const [copied, setCopied] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [runResult, setRunResult] = useState<any>(null);
  const [runError, setRunError] = useState<string | null>(null);

  // Listen to goal change events from GoalPicker
  useEffect(() => {
    const handleGoalChange = (e: any) => {
      const defaultId = e?.detail?.goal?.defaultApiId;
      if (defaultId && apis.some((a) => a.id === defaultId)) {
        setSelectedApiId(defaultId);
        setRunResult(null);
        setRunError(null);
      }
    };
    window.addEventListener('fetchly_goal_changed', handleGoalChange);
    return () => window.removeEventListener('fetchly_goal_changed', handleGoalChange);
  }, [apis]);

  const selectedApi = useMemo(() => {
    return apis.find((a) => a.id === selectedApiId) || apis[0];
  }, [apis, selectedApiId]);

  const filteredApis = useMemo(() => {
    if (!searchQuery.trim()) return apis.slice(0, 30);
    const q = searchQuery.toLowerCase();
    return apis
      .filter((a) => a.name.toLowerCase().includes(q) || a.category.toLowerCase().includes(q) || a.id.toLowerCase().includes(q))
      .slice(0, 30);
  }, [apis, searchQuery]);

  const needsKey = selectedApi.auth !== 'none';
  const url = selectedApi.test_url || `https://${selectedApi.host}/`;

  // Generate code snippet according to language and auth
  const codeSnippet = useMemo(() => {
    const isHeaderAuth = keyPlacement === 'header';

    if (lang === 'fetch') {
      if (!needsKey) {
        return `// Direct fetch call (Zero key required)
const response = await fetch("${url}");
const data = await response.json();
console.log(data);`;
      }
      if (isHeaderAuth) {
        return `// Secure client/server fetch with Authorization Header
const response = await fetch("${url}", {
  headers: {
    "Authorization": "Bearer YOUR_API_KEY",
    "Accept": "application/json"
  }
});
const data = await response.json();
console.log(data);`;
      } else {
        const joinChar = url.includes('?') ? '&' : '?';
        return `// Fetch with query parameter authentication
const response = await fetch("${url}${joinChar}api_key=YOUR_API_KEY");
const data = await response.json();
console.log(data);`;
      }
    }

    if (lang === 'axios') {
      if (!needsKey) {
        return `import axios from 'axios';

const { data } = await axios.get("${url}");
console.log(data);`;
      }
      if (isHeaderAuth) {
        return `import axios from 'axios';

const { data } = await axios.get("${url}", {
  headers: {
    Authorization: "Bearer YOUR_API_KEY"
  }
});
console.log(data);`;
      } else {
        return `import axios from 'axios';

const { data } = await axios.get("${url}", {
  params: {
    api_key: "YOUR_API_KEY"
  }
});
console.log(data);`;
      }
    }

    if (lang === 'curl') {
      if (!needsKey) {
        return `curl -X GET "${url}" \\
  -H "Accept: application/json"`;
      }
      if (isHeaderAuth) {
        return `curl -X GET "${url}" \\
  -H "Authorization: Bearer YOUR_API_KEY" \\
  -H "Accept: application/json"`;
      } else {
        const joinChar = url.includes('?') ? '&' : '?';
        return `curl -X GET "${url}${joinChar}api_key=YOUR_API_KEY"`;
      }
    }

    return '';
  }, [selectedApi, lang, keyPlacement, needsKey, url]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(codeSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);

      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('fetchly_guide_checklist');
        const list = stored ? JSON.parse(stored) : {};
        list.snippet = true;
        localStorage.setItem('fetchly_guide_checklist', JSON.stringify(list));
        window.dispatchEvent(new Event('fetchly_checklist_updated'));
      }
    } catch {}
  };

  const handleRun = async () => {
    if (needsKey) return;
    setIsRunning(true);
    setRunError(null);
    setRunResult(null);

    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
      const data = await res.json();
      setRunResult(data);
    } catch (err: any) {
      setRunError(err?.message || 'Failed to execute endpoint.');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <section id="snippet-builder" className="py-14 sm:py-20 border-b border-[var(--border)]">
      <div className="max-w-[70ch]">
        <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
          Interactive Code Generator
        </span>
        <h2 className="mt-2 text-2xl sm:text-3xl font-semibold text-[var(--text)] tracking-tight">
          Live snippet builder
        </h2>
        <p className="mt-2 text-base sm:text-[17px] text-[var(--text-muted)] leading-relaxed">
          Select any public endpoint from our 231-API directory, pick your preferred client library, and generate working production code instantly.
        </p>
      </div>

      <div className="mt-8 rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-md overflow-hidden">
        {/* Top Controls Strip */}
        <div className="p-4 border-b border-[var(--border)] bg-[var(--surface-2)] flex flex-wrap items-center justify-between gap-4">
          {/* API Selector Dropdown */}
          <div className="relative min-w-[260px] flex-1 max-w-sm">
            <select
              value={selectedApiId}
              onChange={(e) => {
                setSelectedApiId(e.target.value);
                setRunResult(null);
                setRunError(null);
              }}
              className="w-full h-10 px-3.5 pr-8 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-xs font-mono font-medium focus:outline-none focus:ring-1 focus:ring-[var(--accent)]"
            >
              {apis.map((api) => (
                <option key={api.id} value={api.id}>
                  {api.name} ({api.category}) — {api.auth === 'none' ? 'No key' : 'Key req'}
                </option>
              ))}
            </select>
          </div>

          {/* Language Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[var(--surface)] border border-[var(--border)]">
            {(['fetch', 'axios', 'curl'] as Lang[]).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setLang(tab)}
                className={`px-3 py-1.5 rounded-lg text-xs font-mono font-semibold transition-colors ${
                  lang === tab
                    ? 'bg-[#F2481B] text-white shadow-xs'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {tab === 'fetch' ? 'Fetch (JS)' : tab === 'axios' ? 'Axios' : 'cURL'}
              </button>
            ))}
          </div>

          {/* Key Placement (Only shown if API needs key) */}
          {needsKey && (
            <div className="flex items-center gap-2 text-xs font-mono text-[var(--text-muted)]">
              <Key size={13} className="text-amber-500" />
              <span>Placement:</span>
              <div className="inline-flex rounded-lg border border-[var(--border)] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setKeyPlacement('header')}
                  className={`px-2.5 py-1 text-xs ${
                    keyPlacement === 'header'
                      ? 'bg-[var(--accent)] text-white font-bold'
                      : 'bg-[var(--surface)] text-[var(--text-muted)]'
                  }`}
                >
                  Header
                </button>
                <button
                  type="button"
                  onClick={() => setKeyPlacement('query')}
                  className={`px-2.5 py-1 text-xs ${
                    keyPlacement === 'query'
                      ? 'bg-[var(--accent)] text-white font-bold'
                      : 'bg-[var(--surface)] text-[var(--text-muted)]'
                  }`}
                >
                  Query Param
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Code Display Area */}
        <div className="relative p-5 bg-[var(--surface)] font-mono text-[13px] leading-relaxed">
          <pre className="overflow-x-auto text-[var(--text)] whitespace-pre font-mono">
            <code>{codeSnippet}</code>
          </pre>

          {/* Floating Action Buttons */}
          <div className="mt-4 pt-4 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 text-xs font-mono text-[var(--text-muted)]">
              <span>Auth: <strong className="text-[var(--text)]">{selectedApi.auth}</strong></span>
              <span>•</span>
              <span>CORS: <strong className={selectedApi.cors ? 'text-emerald-500' : 'text-amber-500'}>{selectedApi.cors ? 'Enabled' : 'Proxy Required'}</strong></span>
            </div>

            <div className="flex items-center gap-2">
              {!needsKey && (
                <button
                  type="button"
                  onClick={handleRun}
                  disabled={isRunning}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] text-xs font-semibold hover:border-[var(--accent)] transition-colors"
                >
                  {isRunning ? (
                    <>
                      <RotateCcw size={13} className="animate-spin" />
                      <span>Running...</span>
                    </>
                  ) : (
                    <>
                      <Play size={13} fill="currentColor" />
                      <span>Test Endpoint</span>
                    </>
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#F2481B] hover:bg-[#d63b12] text-white text-xs font-semibold transition-colors"
              >
                {copied ? (
                  <>
                    <Check size={13} />
                    <span>Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy Snippet</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Live Run Response Viewer (If run) */}
        {(runResult || runError) && (
          <div className="p-4 border-t border-[var(--border)] bg-[var(--surface-2)]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
                Live Server Response
              </span>
              <button
                type="button"
                onClick={() => {
                  setRunResult(null);
                  setRunError(null);
                }}
                className="text-xs font-mono text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                Dismiss
              </button>
            </div>

            {runError ? (
              <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs font-mono">
                {runError}
              </div>
            ) : (
              <pre className="p-3 rounded-lg bg-[var(--surface)] border border-[var(--border)] text-xs font-mono max-h-48 overflow-auto text-[var(--text)]">
                <code>{JSON.stringify(runResult, null, 2)}</code>
              </pre>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
