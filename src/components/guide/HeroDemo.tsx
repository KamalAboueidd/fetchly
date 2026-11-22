import React, { useState } from 'react';
import { Play, Copy, Check, RotateCcw, ArrowRight, Activity, Terminal } from 'lucide-react';

export const HeroDemo: React.FC = () => {
  const [isRunning, setIsRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [latency, setLatency] = useState<number | null>(null);
  const [responseJson, setResponseJson] = useState<any>(null);

  const endpointUrl =
    'https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current_weather=true';

  const handleRun = async () => {
    setIsRunning(true);
    setError(null);
    const start = performance.now();

    try {
      const res = await fetch(endpointUrl);
      const measured = Math.round(performance.now() - start);
      setLatency(measured);
      setStatus(res.status);

      if (!res.ok) {
        throw new Error(`HTTP Error: ${res.status} ${res.statusText}`);
      }

      const data = await res.json();
      setResponseJson(data);
      setHasRun(true);

      // Track progress in checklist
      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('fetchly_guide_checklist');
        const list = stored ? JSON.parse(stored) : {};
        list.demo = true;
        localStorage.setItem('fetchly_guide_checklist', JSON.stringify(list));
        window.dispatchEvent(new Event('fetchly_checklist_updated'));
      }
    } catch (err: any) {
      setError(err?.message || 'Network request failed or blocked by client.');
      setHasRun(true);
    } finally {
      setIsRunning(false);
    }
  };

  const jsSnippet = `// Direct zero-friction call (No API key needed, CORS enabled)
const res = await fetch("${endpointUrl}");
const data = await res.json();
console.log("Current Temperature:", data.current_weather.temperature + "°C");`;

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(jsSnippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);

      if (typeof window !== 'undefined') {
        const stored = localStorage.getItem('fetchly_guide_checklist');
        const list = stored ? JSON.parse(stored) : {};
        list.snippet = true;
        localStorage.setItem('fetchly_guide_checklist', JSON.stringify(list));
        window.dispatchEvent(new Event('fetchly_checklist_updated'));
      }
    } catch {
      // Fallback
    }
  };

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section id="hero" className="relative pt-6 sm:pt-10 pb-14 sm:pb-20 border-b border-[var(--border)]">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
        {/* Left Column: Headline and Pitch */}
        <div className="lg:col-span-6 flex flex-col items-start">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[var(--surface-2)] border border-[var(--border)] text-xs font-mono font-medium text-[var(--accent)] mb-4">
            <span className="w-2 h-2 rounded-full bg-[var(--accent)] animate-pulse" />
            Interactive Developer Guide
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-[46px] font-semibold text-[var(--text)] tracking-[-0.03em] leading-[1.15]">
            From idea to a working API call in two minutes.
          </h1>

          <p className="mt-4 text-base sm:text-lg text-[var(--text-muted)] leading-relaxed max-w-[62ch]">
            Skip signup walls, CORS headaches, and hidden paywalls. Test real endpoints live in your browser, inspect verified edge telemetry, and export production-ready code instantly.
          </p>

          {/* Action CTAs */}
          <div className="mt-7 flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <a
              href="/explorer"
              onClick={() => {
                if (typeof window !== 'undefined') {
                  const stored = localStorage.getItem('fetchly_guide_checklist');
                  const list = stored ? JSON.parse(stored) : {};
                  list.explorer = true;
                  localStorage.setItem('fetchly_guide_checklist', JSON.stringify(list));
                }
              }}
              className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#F2481B] text-white text-sm font-semibold tracking-[-0.01em] hover:bg-[#d63b12] transition-colors shadow-sm"
            >
              <span>Open Explorer</span>
              <ArrowRight size={15} />
            </a>

            <button
              type="button"
              onClick={() => scrollToSection('goals')}
              className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-sm font-medium hover:bg-[var(--surface-2)] transition-colors"
            >
              <span>Take the 2-minute tour</span>
            </button>
          </div>

          {/* Micro Value Proposition Badges */}
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-mono text-[var(--text-muted)]">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>231+ Verified Endpoints</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Browser-ready (CORS OK)</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Zero Account Needed</span>
            </div>
          </div>
        </div>

        {/* Right Column: Live Interactive Runner Card */}
        <div className="lg:col-span-6 w-full">
          <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] shadow-md overflow-hidden">
            {/* Terminal Top Bar */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--surface-2)]">
              <div className="flex items-center gap-2">
                <span className="w-3 h-3 rounded-full bg-red-400/80 inline-block" />
                <span className="w-3 h-3 rounded-full bg-amber-400/80 inline-block" />
                <span className="w-3 h-3 rounded-full bg-emerald-400/80 inline-block" />
                <span className="ml-2 text-xs font-mono text-[var(--text-muted)] font-medium">
                  Live Request Playground
                </span>
              </div>

              {hasRun && status && (
                <div className="flex items-center gap-2 text-xs font-mono">
                  <span className="px-2 py-0.5 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold border border-emerald-500/20">
                    {status} OK
                  </span>
                  {latency && (
                    <span className="text-[var(--text-muted)] flex items-center gap-1">
                      <Activity size={12} className="text-emerald-500" />
                      {latency}ms
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Request URL Strip */}
            <div className="p-4 border-b border-[var(--border)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[var(--surface)]">
              <div className="flex items-center gap-2 min-w-0 font-mono text-xs overflow-hidden">
                <span className="px-2 py-1 rounded bg-blue-500/10 text-blue-600 dark:text-blue-400 font-bold flex-shrink-0">
                  GET
                </span>
                <span className="truncate text-[var(--text)] select-all" title={endpointUrl}>
                  https://api.open-meteo.com/v1/forecast?...
                </span>
              </div>

              <button
                type="button"
                onClick={handleRun}
                disabled={isRunning}
                className="inline-flex items-center justify-center gap-2 h-9 px-4 rounded-lg bg-[#F2481B] hover:bg-[#d63b12] text-white text-xs font-semibold select-none flex-shrink-0 disabled:opacity-50 transition-colors"
              >
                {isRunning ? (
                  <>
                    <RotateCcw size={13} className="animate-spin" />
                    <span>Executing...</span>
                  </>
                ) : (
                  <>
                    <Play size={13} fill="currentColor" />
                    <span>{hasRun ? 'Run Again' : 'Run Request'}</span>
                  </>
                )}
              </button>
            </div>

            {/* Body View Area */}
            <div className="p-4 bg-[var(--surface)] font-mono text-[13px] leading-relaxed max-h-[310px] overflow-auto">
              {!hasRun && !isRunning && (
                <div className="py-10 text-center text-[var(--text-muted)]">
                  <Terminal size={28} className="mx-auto mb-2 opacity-40 text-[var(--accent)]" />
                  <p className="text-xs">Press <strong>Run Request</strong> to fetch live weather telemetry from Open-Meteo.</p>
                  <p className="text-[11px] text-[var(--text-muted)] opacity-70 mt-1">Real zero-key endpoint • Tested & CORS enabled</p>
                </div>
              )}

              {isRunning && (
                <div className="py-10 flex flex-col items-center justify-center gap-2 text-[var(--text-muted)]">
                  <RotateCcw size={24} className="animate-spin text-[var(--accent)]" />
                  <span className="text-xs">Probing Open-Meteo edge servers...</span>
                </div>
              )}

              {error && (
                <div className="p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs">
                  <p className="font-bold">Request failed:</p>
                  <p className="mt-1 font-mono">{error}</p>
                  <button
                    type="button"
                    onClick={handleRun}
                    className="mt-3 px-3 py-1 rounded bg-red-500 text-white font-sans text-xs font-medium hover:bg-red-600"
                  >
                    Retry
                  </button>
                </div>
              )}

              {hasRun && !error && responseJson && (
                <pre className="text-[var(--text)] text-xs overflow-x-auto whitespace-pre">
                  <code>{JSON.stringify(responseJson, null, 2)}</code>
                </pre>
              )}
            </div>

            {/* Bottom Actions Bar */}
            <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-between">
              <span className="text-[11px] font-mono text-[var(--text-muted)]">
                Catalog: <code className="text-[var(--text)]">open-meteo</code> (Weather)
              </span>

              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--text)] hover:text-[var(--accent)] transition-colors"
              >
                {copied ? (
                  <>
                    <Check size={13} className="text-[var(--accent)]" />
                    <span className="text-[var(--accent)] font-semibold">Copied JS!</span>
                  </>
                ) : (
                  <>
                    <Copy size={13} />
                    <span>Copy as JavaScript</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
