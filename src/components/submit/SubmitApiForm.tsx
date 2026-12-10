import React, { useState, useRef, useEffect } from 'react';
import {
  Play,
  Check,
  Copy,
  Send,
  ExternalLink,
  ChevronDown,
  AlertCircle,
  Clock,
  ShieldCheck,
  Globe,
} from 'lucide-react';
import { ASSISTANT_URL } from '../../config';
import {
  probeEndpointLive,
  buildCatalogEntry,
  buildGithubIssueUrl,
  type EndpointProbeResult,
} from './apiValidator';

interface SubmitApiFormProps {
  categories: string[];
}

export const SubmitApiForm: React.FC<SubmitApiFormProps> = ({ categories }) => {
  const [testUrl, setTestUrl] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(categories[0] || 'Dev Tools');
  const [auth, setAuth] = useState<'none' | 'key'>('none');
  const [docsUrl, setDocsUrl] = useState('');
  const [description, setDescription] = useState('');
  const [submitterEmail, setSubmitterEmail] = useState('');

  const [catOpen, setCatOpen] = useState(false);
  const catRef = useRef<HTMLDivElement>(null);

  const [probing, setProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<EndpointProbeResult | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [copiedJson, setCopiedJson] = useState(false);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (catRef.current && !catRef.current.contains(e.target as Node)) setCatOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setCatOpen(false);
    };
    if (catOpen) {
      document.addEventListener('mousedown', onOutside);
      document.addEventListener('keydown', onKey);
    }
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('keydown', onKey);
    };
  }, [catOpen]);

  const handleProbe = async () => {
    if (!testUrl.trim()) return;
    setProbing(true);
    setSubmitError('');
    const result = await probeEndpointLive(testUrl);
    setProbeResult(result);
    setProbing(false);
  };

  const draft = {
    name: name || 'Untitled API',
    category,
    description: description || 'Public REST API endpoint.',
    testUrl,
    docsUrl,
    auth,
    corsReady: probeResult?.corsReady ?? false,
  };

  const handleCopyJson = async () => {
    try {
      const json = JSON.stringify(buildCatalogEntry(draft), null, 2);
      await navigator.clipboard.writeText(json);
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');

    if (!testUrl.trim() || !name.trim() || !description.trim()) {
      setSubmitError('Please provide the test URL, API name, and a short description.');
      return;
    }

    setSubmitting(true);
    try {
      const entry = buildCatalogEntry(draft);

      // 1) Add to public Community Voting Board in D1
      await fetch(`${ASSISTANT_URL}/submissions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: entry.name,
          category: entry.category,
          description: entry.description,
          test_url: entry.test_url,
          docs_url: entry.docs,
          auth: entry.auth,
          cors_ready: entry.cors,
          submitter: submitterEmail.trim(),
        }),
      }).catch(() => {});

      // 2) Notify Kamal's inbox via /contact worker
      const res = await fetch(`${ASSISTANT_URL}/contact`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          name: submitterEmail.trim() || 'Community Contributor',
          topic: `API Submission: ${entry.name} (${entry.category})`,
          preferred_channel: submitterEmail.trim() ? 'Email' : 'GitHub',
          contact: submitterEmail.trim() || entry.docs || entry.host || 'anonymous',
          message: `New API suggestion via /submit\n\nLive probe: ${
            probeResult ? `${probeResult.status ?? probeResult.statusText} (${probeResult.latencyMs}ms, CORS: ${probeResult.corsReady})` : 'Not probed'
          }\n\n${JSON.stringify(entry, null, 2)}`,
        }),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      window.dispatchEvent(new CustomEvent('fetchly:submission-added'));
      setSubmitted(true);
    } catch {
      setSubmitError('Could not submit right now. You can copy the catalog JSON or open a GitHub issue below.');
    } finally {
      setSubmitting(false);
    }
  };

  const resetAll = () => {
    setTestUrl('');
    setName('');
    setDocsUrl('');
    setDescription('');
    setProbeResult(null);
    setSubmitted(false);
    setSubmitError('');
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-7 sm:p-10 text-center space-y-4">
        <div className="text-emerald-600 flex items-center justify-center mx-auto">
          <Check size={28} strokeWidth={2.5} />
        </div>
        <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text)]">
          API submitted for review
        </h2>
        <p className="text-sm sm:text-[15px] text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
          Thanks for contributing <strong className="text-[var(--text)]">{name}</strong>. We received the verified payload and will add it to the live catalog shortly.
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={resetAll}
            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-semibold text-[var(--text)] hover:border-[var(--text)]/30 transition-colors cursor-pointer"
          >
            Submit another API
          </button>
          <a
            href="/explorer"
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#111111] text-white text-sm font-semibold hover:bg-[#2A2A2A] transition-colors"
          >
            Back to Explorer →
          </a>
        </div>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8 space-y-6"
      noValidate
    >
      {/* Step 1: Test URL + Live Probe */}
      <div className="space-y-2">
        <label htmlFor="submit-url" className="block text-xs font-semibold text-[var(--text)]">
          1. Live GET Endpoint URL
        </label>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <input
            id="submit-url"
            type="url"
            required
            value={testUrl}
            onChange={(e) => setTestUrl(e.target.value)}
            placeholder="https://api.example.com/v1/items?limit=5"
            className="flex-1 h-11 px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm font-mono text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--text)]/40 transition-colors"
          />
          <button
            type="button"
            onClick={handleProbe}
            disabled={probing || !testUrl.trim()}
            className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-95 disabled:opacity-50 transition-opacity cursor-pointer whitespace-nowrap"
          >
            {probing ? (
              <>
                <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
                <span>Testing…</span>
              </>
            ) : (
              <>
                <Play size={14} />
                <span>Test Live</span>
              </>
            )}
          </button>
        </div>

        {/* Live Probe Result Strip */}
        {probeResult && (
          <div className="pt-2 space-y-3">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs font-mono">
              <span
                className={`font-bold ${
                  probeResult.ok ? 'text-emerald-600' : 'text-red-600'
                }`}
              >
                {probeResult.status
                  ? `${probeResult.status} ${probeResult.statusText}`
                  : probeResult.statusText}
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                <Clock size={12} />
                {probeResult.latencyMs} ms
              </span>
              <span className="inline-flex items-center gap-1 text-[var(--text-muted)]">
                <ShieldCheck size={12} className={probeResult.corsReady ? 'text-emerald-600' : ''} />
                {probeResult.corsReady ? 'CORS Ready' : 'Needs Proxy / Check CORS'}
              </span>
              {probeResult.isJson && (
                <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                  <Globe size={12} />
                  Valid JSON
                </span>
              )}
            </div>

            {probeResult.error && (
              <p className="text-xs text-red-600 flex items-center gap-1.5">
                <AlertCircle size={13} className="flex-shrink-0" />
                <span>{probeResult.error}</span>
              </p>
            )}

            {probeResult.preview && (
              <pre className="p-3.5 rounded-xl bg-[var(--code-bg)] text-[var(--code-text)] text-[11.5px] font-mono overflow-x-auto max-h-44 leading-relaxed dark-scroll">
                {probeResult.preview}
              </pre>
            )}
          </div>
        )}
      </div>

      {/* Step 2: API Metadata */}
      <div className="pt-2 border-t border-[var(--border)] space-y-4">
        <p className="text-xs font-semibold text-[var(--text)]">2. Endpoint Details</p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="submit-name" className="block text-xs font-medium text-[var(--text-muted)]">
              API Name
            </label>
            <input
              id="submit-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Open-Meteo Marine"
              className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--text)]/40"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[var(--text-muted)]">
              Category
            </label>
            <div ref={catRef} className="relative">
              <button
                type="button"
                onClick={() => setCatOpen((v) => !v)}
                className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm font-medium text-[var(--text)] flex items-center justify-between gap-2 cursor-pointer"
              >
                <span className="truncate">{category}</span>
                <ChevronDown
                  size={15}
                  className={`text-[var(--text-muted)] transition-transform ${catOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {catOpen && (
                <div className="absolute left-0 right-0 mt-1.5 max-h-60 overflow-y-auto rounded-xl bg-[var(--surface)] border border-[var(--border)] shadow-[0_12px_32px_rgba(0,0,0,0.08)] p-1.5 z-40">
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => {
                        setCategory(cat);
                        setCatOpen(false);
                      }}
                      className={`w-full px-3 py-2 rounded-lg text-left text-sm flex items-center justify-between cursor-pointer ${
                        cat === category
                          ? 'bg-[var(--bg)] text-[var(--text)] font-semibold'
                          : 'text-[var(--text-muted)] hover:bg-[var(--bg)]/60 hover:text-[var(--text)]'
                      }`}
                    >
                      <span className="truncate">{cat}</span>
                      {cat === category && <Check size={14} className="text-[var(--accent)]" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label htmlFor="submit-docs" className="block text-xs font-medium text-[var(--text-muted)]">
              Official Docs URL
            </label>
            <input
              id="submit-docs"
              type="url"
              value={docsUrl}
              onChange={(e) => setDocsUrl(e.target.value)}
              placeholder="https://docs.example.com"
              className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--text)]/40"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-[var(--text-muted)]">
              Authentication
            </span>
            <div className="grid grid-cols-2 gap-2 h-11">
              {([
                { id: 'none', label: 'No API Key' },
                { id: 'key', label: 'API Key (Free Tier)' },
              ] as const).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAuth(opt.id)}
                  className={`rounded-xl text-xs font-semibold border transition-colors cursor-pointer ${
                    auth === opt.id
                      ? 'bg-[var(--accent)] text-white border-[var(--accent)]'
                      : 'bg-[var(--bg)] text-[var(--text-muted)] border-[var(--border)] hover:text-[var(--text)]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="submit-desc" className="block text-xs font-medium text-[var(--text-muted)]">
            Short Description
          </label>
          <textarea
            id="submit-desc"
            required
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="One or two sentences explaining what data this endpoint returns."
            className="w-full p-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--text)]/40 resize-y"
          />
        </div>

        <div className="space-y-1.5">
          <label htmlFor="submit-email" className="block text-xs font-medium text-[var(--text-muted)]">
            Your Email or GitHub Handle <span className="opacity-60">(optional, for credit)</span>
          </label>
          <input
            id="submit-email"
            type="text"
            value={submitterEmail}
            onChange={(e) => setSubmitterEmail(e.target.value)}
            placeholder="@username or you@example.com"
            className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm text-[var(--text)] placeholder:text-[var(--text-muted)]/60 focus:outline-none focus:border-[var(--text)]/40"
          />
        </div>
      </div>

      {/* Error message — clean text only, zero background or border */}
      {submitError && (
        <p className="text-xs text-red-600 flex items-center gap-1.5">
          <AlertCircle size={14} className="flex-shrink-0" />
          <span>{submitError}</span>
        </p>
      )}

      {/* Actions */}
      <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs font-semibold">
          <button
            type="button"
            onClick={handleCopyJson}
            className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text)] transition-colors cursor-pointer"
          >
            {copiedJson ? <Check size={13} className="text-emerald-600" /> : <Copy size={13} />}
            <span>{copiedJson ? 'Copied Catalog JSON' : 'Copy Catalog JSON'}</span>
          </button>

          <a
            href={buildGithubIssueUrl(draft)}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--accent)] transition-colors"
          >
            <span>Open GitHub Issue</span>
            <ExternalLink size={12} />
          </a>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#111111] text-white text-sm font-semibold hover:bg-[#2A2A2A] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
        >
          {submitting ? (
            <>
              <span className="w-3.5 h-3.5 rounded-full border-2 border-white/30 border-t-white animate-spin" />
              <span>Submitting…</span>
            </>
          ) : (
            <>
              <Send size={14} />
              <span>Submit to Fetchly</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
};

export default SubmitApiForm;
