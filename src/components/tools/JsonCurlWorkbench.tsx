import React, { useState, useMemo } from 'react';
import { Copy, Check, Download, AlertCircle, Braces, Terminal } from 'lucide-react';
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
    label: 'E-Commerce',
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
    label: 'User Profile',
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
    label: 'GET Weather',
    cmd: `curl -X GET "https://api.open-meteo.com/v1/forecast?latitude=31.2001&longitude=29.9187&current_weather=true" -H "Accept: application/json"`,
  },
  {
    label: 'POST JSON',
    cmd: `curl -X POST "https://jsonplaceholder.typicode.com/posts" \\\n  -H "Content-Type: application/json" \\\n  -d '{"title":"Fetchly","body":"Hello world","userId":1}'`,
  },
  {
    label: 'Bearer Auth',
    cmd: `curl "https://api.github.com/user/repos?per_page=10" \\\n  -H "Authorization: Bearer YOUR_TOKEN" \\\n  -H "Accept: application/vnd.github+json"`,
  },
];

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
    if (!trimmed) return { ok: false as const, error: 'Paste valid JSON to generate models.' };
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
        error: err instanceof Error ? `Invalid JSON: ${err.message}` : 'Invalid JSON payload.',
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
      {/* Mode Switcher Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div className="inline-flex items-center gap-5" role="tablist" aria-label="Converter mode">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'json'}
            onClick={() => setMode('json')}
            className={`inline-flex items-center gap-2 text-sm font-semibold pb-1 border-b-2 transition-colors cursor-pointer ${
              mode === 'json'
                ? 'border-[var(--accent)] text-[var(--text)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            <Braces size={15} className={mode === 'json' ? 'text-[var(--accent)]' : ''} />
            <span>JSON → Models</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={mode === 'curl'}
            onClick={() => setMode('curl')}
            className={`inline-flex items-center gap-2 text-sm font-semibold pb-1 border-b-2 transition-colors cursor-pointer ${
              mode === 'curl'
                ? 'border-[var(--accent)] text-[var(--text)]'
                : 'border-transparent text-[var(--text-muted)] hover:text-[var(--text)]'
            }`}
          >
            <Terminal size={15} className={mode === 'curl' ? 'text-[var(--accent)]' : ''} />
            <span>cURL → Code</span>
          </button>
        </div>

        {/* Sample Presets */}
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="font-mono text-[11px] text-[var(--text-muted)] uppercase">Samples:</span>
          {mode === 'json'
            ? JSON_SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => {
                    setJsonInput(s.json);
                    setRootName(s.root);
                  }}
                  className="px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] font-medium transition-colors cursor-pointer"
                >
                  {s.label}
                </button>
              ))
            : CURL_SAMPLES.map((s) => (
                <button
                  key={s.label}
                  type="button"
                  onClick={() => setCurlInput(s.cmd)}
                  className="px-2.5 py-1 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] font-medium transition-colors cursor-pointer"
                >
                  {s.label}
                </button>
              ))}
        </div>
      </div>

      {/* Main 2-Column Responsive Workbench */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Pane: Input */}
        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--border)] flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {mode === 'json' ? 'Input JSON' : 'Input cURL Command'}
            </span>

            {mode === 'json' && (
              <div className="flex items-center gap-2">
                <label htmlFor="root-type-name" className="text-[11px] font-mono text-[var(--text-muted)]">
                  Root:
                </label>
                <input
                  id="root-type-name"
                  type="text"
                  value={rootName}
                  onChange={(e) => setRootName(e.target.value)}
                  className="w-36 h-7 px-2.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] text-xs font-mono text-[var(--text)] focus:outline-none focus:border-[var(--text)]/40"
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
                ? '{\n  "id": 1,\n  "name": "Fetchly"\n}'
                : 'curl -X GET "https://api.example.com/v1/data" -H "Accept: application/json"'
            }
            className="flex-1 w-full p-4 bg-transparent font-mono text-xs sm:text-[13px] text-[var(--text)] leading-relaxed focus:outline-none resize-none min-h-[300px] lg:min-h-[420px]"
          />

          {/* Parsed summary bar for cURL */}
          {mode === 'curl' && curlOutput.ok && (
            <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--bg)]/60 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono text-[var(--text-muted)]">
              <span className="font-bold text-[var(--accent)]">{curlOutput.parsed.method}</span>
              <span className="truncate max-w-full sm:max-w-[340px] text-[var(--text)]">
                {curlOutput.parsed.url}
              </span>
              <span>· {Object.keys(curlOutput.parsed.headers).length} headers</span>
              {curlOutput.parsed.body && <span>· body</span>}
            </div>
          )}
        </div>

        {/* Right Pane: Generated Output (Dark Code Surface) */}
        <div className="rounded-2xl border border-[var(--code-border)] bg-[var(--code-bg)] overflow-hidden flex flex-col">
          <div className="px-4 py-3 border-b border-[var(--code-border)] flex flex-wrap items-center justify-between gap-3">
            {/* Language Tabs — clean text-only active state */}
            <div className="flex items-center gap-3.5 text-xs font-mono">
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

            {/* Copy + Download */}
            <div className="flex items-center gap-3 text-xs font-mono">
              <button
                type="button"
                onClick={handleCopy}
                disabled={!activeCode}
                className="inline-flex items-center gap-1.5 text-[var(--code-muted)] hover:text-white disabled:opacity-40 transition-colors cursor-pointer"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                <span className={copied ? 'text-emerald-400' : ''}>{copied ? 'Copied' : 'Copy'}</span>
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

          <div className="flex-1 p-4 overflow-auto dark-scroll min-h-[300px] lg:min-h-[420px]">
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
