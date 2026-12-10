import React, { useState, useMemo } from 'react';
import { Copy, Check, Download, AlertCircle, Braces, Terminal, Sparkles, Trash2 } from 'lucide-react';
import { toTypeScript, toZod, toDart } from '../../lib/models';
import { parseCurlCommand, generateCodeFromCurl, type CodeTarget } from './curlParser';

type WorkbenchMode = 'json' | 'curl';
type ModelTarget = 'typescript' | 'zod' | 'dart';

const JSON_SAMPLES: { label: string; root: string; json: string }[] = [
  {
    label: 'Weather',
    root: 'WeatherResponse',
    json: JSON.stringify(
      {
        latitude: 31.2001,
        longitude: 29.9187,
        timezone: 'Africa/Cairo',
        current_weather: {
          temperature: 24.6,
          windspeed: 14.2,
          is_day: 1,
          time: '2026-12-10T12:00',
        },
      },
      null,
      2
    ),
  },
  {
    label: 'Product',
    root: 'Product',
    json: JSON.stringify(
      {
        id: 104,
        title: 'Mechanical Keyboard',
        price: 89.99,
        in_stock: true,
        tags: ['wireless', 'rgb', 'compact'],
        rating: { rate: 4.8, count: 215 },
      },
      null,
      2
    ),
  },
  {
    label: 'User',
    root: 'UserProfile',
    json: JSON.stringify(
      {
        id: 'usr_9821',
        name: 'Kamal Abou Eid',
        verified: true,
        location: { city: 'Alexandria', country: 'Egypt' },
        roles: ['engineer', 'maintainer'],
      },
      null,
      2
    ),
  },
];

const CURL_SAMPLES: { label: string; cmd: string }[] = [
  {
    label: 'GET Request',
    cmd: `curl -X GET "https://api.open-meteo.com/v1/forecast?latitude=31.2001&longitude=29.9187&current_weather=true" -H "Accept: application/json"`,
  },
  {
    label: 'POST JSON',
    cmd: `curl -X POST "https://jsonplaceholder.typicode.com/posts" \\\n  -H "Content-Type: application/json" \\\n  -d '{"title":"Fetchly","body":"Hello world","userId":1}'`,
  },
  {
    label: 'With API Token',
    cmd: `curl "https://api.github.com/user/repos?per_page=10" \\\n  -H "Authorization: Bearer YOUR_TOKEN" \\\n  -H "Accept: application/vnd.github+json"`,
  },
];

const OUTPUT_HINTS: Record<ModelTarget | CodeTarget, string> = {
  typescript: 'Paste into a .ts file for full editor autocomplete and type safety.',
  zod: 'Runtime validation schema — safely validates incoming API data.',
  dart: 'Ready-to-use Flutter/Dart model class with automatic fromJson() parsing.',
  javascript: 'Modern native fetch() snippet — works in browsers and Node.js 18+.',
  react: 'Reusable React hook with loading, error state, and AbortController cleanup.',
  flutter: 'Async Dart function using package:http — ready for your Flutter repository.',
  python: 'Clean Python requests snippet with status checking and timeout.',
};

export const JsonCurlWorkbench: React.FC = () => {
  const [mode, setMode] = useState<WorkbenchMode>('json');

  // JSON -> Models state
  const [jsonInput, setJsonInput] = useState(JSON_SAMPLES[0].json);
  const [rootName, setRootName] = useState(JSON_SAMPLES[0].root);
  const [modelTarget, setModelTarget] = useState<ModelTarget>('typescript');

  // cURL -> Code state
  const [curlInput, setCurlInput] = useState(CURL_SAMPLES[0].cmd);
  const [codeTarget, setCodeTarget] = useState<CodeTarget>('javascript');

  const [copied, setCopied] = useState(false);

  const modelOutput = useMemo(() => {
    const trimmed = jsonInput.trim();
    if (!trimmed) {
      return { ok: false as const, error: 'Paste any JSON response on the left — or click a sample button above.' };
    }
    try {
      const parsed = JSON.parse(trimmed);
      const safeRoot = (rootName.trim() || 'ApiResponse').replace(/[^a-zA-Z0-9_]/g, '') || 'ApiResponse';
      const code =
        modelTarget === 'typescript'
          ? toTypeScript(parsed, safeRoot)
          : modelTarget === 'zod'
          ? toZod(parsed, safeRoot)
          : toDart(parsed, safeRoot);
      return { ok: true as const, code };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON format.',
      };
    }
  }, [jsonInput, rootName, modelTarget]);

  const curlOutput = useMemo(() => {
    const parsed = parseCurlCommand(curlInput);
    if (!parsed.ok) return parsed;
    return {
      ok: true as const,
      parsed: parsed.data,
      code: generateCodeFromCurl(parsed.data, codeTarget),
    };
  }, [curlInput, codeTarget]);

  const activeCode =
    mode === 'json'
      ? modelOutput.ok
        ? modelOutput.code
        : ''
      : curlOutput.ok
      ? curlOutput.code
      : '';

  const activeHint = mode === 'json' ? OUTPUT_HINTS[modelTarget] : OUTPUT_HINTS[codeTarget];

  const handleFormatJson = () => {
    try {
      const parsed = JSON.parse(jsonInput);
      setJsonInput(JSON.stringify(parsed, null, 2));
    } catch {
      // ignore invalid json
    }
  };

  const handleCopy = async () => {
    if (!activeCode) return;
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  const handleDownload = () => {
    if (!activeCode) return;
    const ext =
      mode === 'json'
        ? modelTarget === 'dart'
          ? 'dart'
          : 'ts'
        : codeTarget === 'flutter'
        ? 'dart'
        : codeTarget === 'python'
        ? 'py'
        : codeTarget === 'react'
        ? 'tsx'
        : 'js';
    const filename =
      mode === 'json'
        ? `${(rootName.trim() || 'model').toLowerCase()}.${ext}`
        : `request.${ext}`;
    const blob = new Blob([activeCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Clear Visual Mode Selector (Explains each tool in plain English) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5" role="tablist" aria-label="Choose converter tool">
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'json'}
          onClick={() => setMode('json')}
          className={`text-left p-4 sm:p-5 rounded-2xl border transition-colors cursor-pointer ${
            mode === 'json'
              ? 'border-[var(--accent)] bg-[var(--surface)]'
              : 'border-[var(--border)] bg-[var(--surface)]/60 hover:border-[var(--text)]/25'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-bold text-[var(--text)]">
              <Braces size={16} className={mode === 'json' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'} />
              <span>JSON → Data Models</span>
            </span>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">TS · Zod · Dart</span>
          </div>
          <p className="mt-1.5 text-xs sm:text-[13px] text-[var(--text-muted)] leading-relaxed">
            Have a JSON response from an API? Paste it here to generate clean TypeScript interfaces, Zod schemas, or Flutter Dart classes automatically.
          </p>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={mode === 'curl'}
          onClick={() => setMode('curl')}
          className={`text-left p-4 sm:p-5 rounded-2xl border transition-colors cursor-pointer ${
            mode === 'curl'
              ? 'border-[var(--accent)] bg-[var(--surface)]'
              : 'border-[var(--border)] bg-[var(--surface)]/60 hover:border-[var(--text)]/25'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-sm sm:text-[15px] font-bold text-[var(--text)]">
              <Terminal size={16} className={mode === 'curl' ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]'} />
              <span>cURL → Working App Code</span>
            </span>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">JS · React · Flutter · Py</span>
          </div>
          <p className="mt-1.5 text-xs sm:text-[13px] text-[var(--text-muted)] leading-relaxed">
            Copied a terminal <code className="font-mono text-[var(--text)]">curl</code> example from API docs? Convert it into ready-to-run code for your app.
          </p>
        </button>
      </div>

      {/* Main 2-Step Responsive Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* STEP 1: Input Pane */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-mono font-bold text-[var(--accent)]">STEP 1</span>
              <span className="text-xs font-semibold text-[var(--text)]">
                {mode === 'json' ? 'Paste your JSON' : 'Paste your cURL command'}
              </span>
            </div>

            <div className="flex items-center gap-3 text-[11.5px] font-mono">
              {mode === 'json' && (
                <button
                  type="button"
                  onClick={handleFormatJson}
                  className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                  title="Prettify JSON"
                >
                  <Sparkles size={12} />
                  <span>Format</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => (mode === 'json' ? setJsonInput('') : setCurlInput(''))}
                className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-red-600 transition-colors cursor-pointer"
                title="Clear input"
              >
                <Trash2 size={12} />
                <span>Clear</span>
              </button>
            </div>
          </div>

          {/* Try a Sample + Optional Class Name Strip */}
          <div className="px-4 py-2.5 border-b border-[var(--border)]/70 bg-[var(--bg)]/50 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-[var(--text-muted)] font-medium mr-1">Try example:</span>
              {mode === 'json'
                ? JSON_SAMPLES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => {
                        setJsonInput(s.json);
                        setRootName(s.root);
                      }}
                      className="px-2.5 py-0.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                    >
                      {s.label}
                    </button>
                  ))
                : CURL_SAMPLES.map((s) => (
                    <button
                      key={s.label}
                      type="button"
                      onClick={() => setCurlInput(s.cmd)}
                      className="px-2.5 py-0.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[11px] font-medium text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
                    >
                      {s.label}
                    </button>
                  ))}
            </div>

            {mode === 'json' && (
              <div className="flex items-center gap-1.5">
                <label htmlFor="root-type-name" className="text-[11px] text-[var(--text-muted)]">
                  Model name:
                </label>
                <input
                  id="root-type-name"
                  type="text"
                  value={rootName}
                  onChange={(e) => setRootName(e.target.value)}
                  className="w-32 h-6 px-2 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[11px] font-mono text-[var(--text)] focus:outline-none focus:border-[var(--text)]/40"
                />
              </div>
            )}
          </div>

          <textarea
            value={mode === 'json' ? jsonInput : curlInput}
            onChange={(e) => (mode === 'json' ? setJsonInput(e.target.value) : setCurlInput(e.target.value))}
            spellCheck={false}
            rows={14}
            aria-label={mode === 'json' ? 'JSON input' : 'cURL command input'}
            placeholder={
              mode === 'json'
                ? 'Paste any JSON response here, e.g.:\n{\n  "id": 1,\n  "name": "Fetchly"\n}'
                : 'Paste any cURL command here, e.g.:\ncurl -X GET "https://api.example.com/v1/data"'
            }
            className="flex-1 w-full p-4 bg-transparent font-mono text-xs sm:text-[13px] text-[var(--text)] leading-relaxed focus:outline-none resize-none min-h-[280px] lg:min-h-[390px]"
          />

          {/* Parsed summary bar for cURL */}
          {mode === 'curl' && curlOutput.ok && (
            <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--bg)]/60 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="font-bold text-[var(--accent)]">{curlOutput.parsed.method}</span>
              <span className="truncate max-w-full sm:max-w-[340px] text-[var(--text)]">
                {curlOutput.parsed.url}
              </span>
              <span>· {Object.keys(curlOutput.parsed.headers).length} headers</span>
              {curlOutput.parsed.body && <span>· JSON body</span>}
            </div>
          )}
        </div>

        {/* STEP 2: Output Pane (Dark Code Surface) */}
        <div className="rounded-2xl border border-[var(--code-border)] bg-[var(--code-bg)] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--code-border)] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 text-xs font-mono">
              <span className="text-[11px] font-bold text-[var(--accent)]">STEP 2</span>
              {mode === 'json'
                ? ([
                    { id: 'typescript', label: 'TypeScript' },
                    { id: 'zod', label: 'Zod' },
                    { id: 'dart', label: 'Dart' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setModelTarget(tab.id)}
                      className={`transition-colors cursor-pointer ${
                        modelTarget === tab.id
                          ? 'text-white font-semibold'
                          : 'text-[var(--code-muted)] hover:text-[var(--code-text)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))
                : ([
                    { id: 'javascript', label: 'JavaScript' },
                    { id: 'react', label: 'React' },
                    { id: 'flutter', label: 'Flutter' },
                    { id: 'python', label: 'Python' },
                  ] as const).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setCodeTarget(tab.id)}
                      className={`transition-colors cursor-pointer ${
                        codeTarget === tab.id
                          ? 'text-white font-semibold'
                          : 'text-[var(--code-muted)] hover:text-[var(--code-text)]'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
            </div>

            <div className="flex items-center gap-3 text-xs font-mono">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!activeCode}
                className="inline-flex items-center gap-1.5 text-[var(--code-muted)] hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span className={copied ? 'text-emerald-400 font-semibold' : ''}>
                  {copied ? 'Copied!' : 'Copy Code'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleDownload}
                disabled={!activeCode}
                className="inline-flex items-center gap-1.5 text-[var(--code-muted)] hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
                title="Download file"
              >
                <Download size={13} />
                <span className="hidden sm:inline">Download</span>
              </button>
            </div>
          </div>

          {/* Plain-English explanation of what this output does */}
          <div className="px-4 py-2 border-b border-[var(--code-border)]/70 text-[11.5px] text-[var(--code-muted)]">
            {activeHint}
          </div>

          <div className="flex-1 p-4 overflow-auto dark-scroll min-h-[280px] lg:min-h-[390px]">
            {mode === 'json' && !modelOutput.ok ? (
              <p className="text-xs font-mono text-red-400 flex items-center gap-1.5">
                <AlertCircle size={14} className="flex-shrink-0" />
                <span>{modelOutput.error}</span>
              </p>
            ) : mode === 'curl' && !curlOutput.ok ? (
              <p className="text-xs font-mono text-red-400 flex items-center gap-1.5">
                <AlertCircle size={14} className="flex-shrink-0" />
                <span>{curlOutput.error}</span>
              </p>
            ) : (
              <pre className="font-mono text-xs sm:text-[13px] text-[var(--code-text)] leading-relaxed whitespace-pre">
                {activeCode}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default JsonCurlWorkbench;
