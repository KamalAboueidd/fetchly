import React, { useState, useEffect, useRef } from 'react';
import {
  Code2,
  RotateCw,
  Copy,
  Check,
  ExternalLink,
  ShieldCheck,
  AlertCircle,
  Send,
  RotateCcw,
} from 'lucide-react';
import type { ExplorerApiItem } from './types';
import type { LiveResponse } from './ExplorerResponsePanel';
import { ASSISTANT_URL } from '../../config';
import logo from '../../assets/logo.webp';

export type AiTargetId =
  | 'typescript'
  | 'javascript'
  | 'react-hook'
  | 'nextjs-route'
  | 'node-express'
  | 'python'
  | 'flutter';

export interface AiGeneratedResult {
  filename: string;
  summary: string;
  code: string;
  ideLanguage: string;
  groundedWithSchema: boolean;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'assistant';
  text: string;
}

interface PersistedBuilderState {
  target: AiTargetId;
  cache: Record<string, AiGeneratedResult>;
  chatByTarget: Record<string, ChatTurn[]>;
}

interface Props {
  api: ExplorerApiItem;
  method: string;
  editableUrl: string;
  tsSchema?: string;
  sampleJson?: string;
  liveResponse?: LiveResponse | null;
}

const TARGET_OPTIONS: { id: AiTargetId; label: string }[] = [
  { id: 'typescript', label: 'TypeScript' },
  { id: 'javascript', label: 'JavaScript' },
  { id: 'react-hook', label: 'React Hook' },
  { id: 'nextjs-route', label: 'Next.js' },
  { id: 'node-express', label: 'Node / Express' },
  { id: 'python', label: 'Python' },
  { id: 'flutter', label: 'Flutter' },
];

const QUICK_PROMPTS = [
  'I want to filter & map only the main fields',
  'How should I handle errors & retries?',
  'Add 60s in-memory caching',
];

const TOKEN_REGEX =
  /(\/\/[^\n]*|\/\*[\s\S]*?\*\/|#[^\n]*|`(?:\\[\s\S]|[^`])*`|"(?:\\[\s\S]|[^"])*"|'(?:\\[\s\S]|[^'])*'|\b(?:export|import|from|async|await|function|const|let|var|return|if|else|try|catch|finally|throw|new|interface|type|class|extends|implements|def|with|as|for|in|while|raise|final|Future|void|true|false|null|undefined|None|True|False)\b|\b\d+(?:\.\d+)?\b|\b[A-Z][A-Za-z0-9_]*\b)/g;

const KEYWORDS = new Set([
  'export', 'import', 'from', 'async', 'await', 'function', 'const', 'let', 'var',
  'return', 'if', 'else', 'try', 'catch', 'finally', 'throw', 'new', 'interface',
  'type', 'class', 'extends', 'implements', 'def', 'with', 'as', 'for', 'in',
  'while', 'raise', 'final', 'Future', 'void',
]);

const BOOLS = new Set(['true', 'false', 'null', 'undefined', 'None', 'True', 'False']);

function HighlightedCode({ code }: { code: string }) {
  const parts = code.split(TOKEN_REGEX);
  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (part.startsWith('//') || part.startsWith('/*') || part.startsWith('#')) {
          return (
            <span key={idx} className="text-[var(--exp-muted)] italic">
              {part}
            </span>
          );
        }
        if (part.startsWith('"') || part.startsWith("'") || part.startsWith('`')) {
          return (
            <span key={idx} className="text-emerald-600 dark:text-emerald-400">
              {part}
            </span>
          );
        }
        if (KEYWORDS.has(part)) {
          return (
            <span key={idx} className="text-purple-600 dark:text-purple-400 font-medium">
              {part}
            </span>
          );
        }
        if (BOOLS.has(part) || /^\d+(?:\.\d+)?$/.test(part)) {
          return (
            <span key={idx} className="text-amber-600 dark:text-amber-400">
              {part}
            </span>
          );
        }
        if (/^[A-Z][A-Za-z0-9_]*$/.test(part)) {
          return (
            <span key={idx} className="text-sky-600 dark:text-sky-400">
              {part}
            </span>
          );
        }
        return <React.Fragment key={idx}>{part}</React.Fragment>;
      })}
    </>
  );
}

function encodeIdeShareState(data: unknown): string {
  const json = JSON.stringify(data);
  const bytes = new TextEncoder().encode(json);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

const STORAGE_PREFIX = 'fetchly_ai_builder_v1:';

function loadSessionState(apiId: string): PersistedBuilderState | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(`${STORAGE_PREFIX}${apiId}`);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedBuilderState;
  } catch {
    return null;
  }
}

function saveSessionState(apiId: string, state: PersistedBuilderState) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(`${STORAGE_PREFIX}${apiId}`, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

export const ExplorerAiCodePanel: React.FC<Props> = ({
  api,
  method,
  editableUrl,
  tsSchema,
  sampleJson,
  liveResponse,
}) => {
  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  const [target, setTarget] = useState<AiTargetId>(() => loadSessionState(api.id)?.target || 'typescript');
  const [promptInput, setPromptInput] = useState('');
  const [isChatting, setIsChatting] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [cache, setCache] = useState<Record<string, AiGeneratedResult>>(() => loadSessionState(api.id)?.cache || {});
  const [chatByTarget, setChatByTarget] = useState<Record<string, ChatTurn[]>>(
    () => loadSessionState(api.id)?.chatByTarget || {}
  );
  const chatEndRef = useRef<HTMLDivElement>(null);
  const codeOutputRef = useRef<HTMLDivElement>(null);

  // Restore endpoint-specific session state whenever api.id changes
  useEffect(() => {
    const saved = loadSessionState(api.id);
    setTarget(saved?.target || 'typescript');
    setCache(saved?.cache || {});
    setChatByTarget(saved?.chatByTarget || {});
    setError(null);
    setCopied(false);
    setPromptInput('');
  }, [api.id]);

  // Persist to sessionStorage (survives reload, clears on tab/browser close)
  useEffect(() => {
    saveSessionState(api.id, { target, cache, chatByTarget });
  }, [api.id, target, cache, chatByTarget]);

  const currentResult = cache[target] || null;
  const chatHistory = chatByTarget[target] || [];

  useEffect(() => {
    setError(null);
    setCopied(false);
  }, [target]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [chatHistory.length, isChatting, isGenerating]);

  const effectiveSampleJson =
    liveResponse &&
    liveResponse.status &&
    liveResponse.status < 400 &&
    (liveResponse.body?.trim().startsWith('{') || liveResponse.body?.trim().startsWith('['))
      ? liveResponse.body
      : sampleJson || '';

  const hasSchemaContext = Boolean(tsSchema || effectiveSampleJson);

  const buildApiPayload = () => ({
    id: api.id,
    name: api.name,
    category: api.category,
    url: editableUrl || api.test_url || '',
    method: method || 'GET',
    auth: api.auth,
    cors_expected: api.cors_expected,
    free_limit: api.free_limit,
    note: api.note,
    headers: api.headers,
  });

  // Conversational chat turn (talks with user about requirements before/between code generation)
  const handleSendChat = async (instructionOverride?: string) => {
    const text = (instructionOverride ?? promptInput).trim();
    if (!text || isChatting || isGenerating) return;

    const userTurn: ChatTurn = { id: `u-${Date.now()}`, role: 'user', text };
    const nextHistory = [...chatHistory, userTurn];

    setChatByTarget((prev) => ({
      ...prev,
      [target]: nextHistory,
    }));
    if (instructionOverride === undefined) {
      setPromptInput('');
    }
    setIsChatting(true);
    setError(null);

    try {
      const apiHistory = nextHistory.slice(0, -1).map((t) => ({ role: t.role, content: t.text }));
      if (currentResult) {
        apiHistory.push({
          role: 'assistant',
          content: `Current generated code (${currentResult.filename}):\n${currentResult.code.slice(0, 1200)}`,
        });
      }

      const endpoint = `${ASSISTANT_URL || 'https://fetchly-assistant.kamalaboueid.workers.dev'}/generate-code`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api: buildApiPayload(),
          target,
          mode: 'chat',
          customPrompt: text,
          sampleJson: effectiveSampleJson,
          tsSchema: tsSchema || '',
          history: apiHistory,
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.reply) {
        throw new Error(data.error || 'Could not get a reply. Please try again.');
      }

      setChatByTarget((prev) => ({
        ...prev,
        [target]: [...(prev[target] || []), { id: `a-${Date.now()}`, role: 'assistant', text: data.reply }],
      }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Chat failed.');
    } finally {
      setIsChatting(false);
    }
  };

  // Explicit Generate Code action -> builds right-side code using full chat context
  const handleGenerateCode = async () => {
    if (isGenerating || isChatting) return;
    setIsGenerating(true);
    setError(null);
    setCopied(false);

    try {
      const apiHistory = chatHistory.map((t) => ({ role: t.role, content: t.text }));
      if (currentResult) {
        apiHistory.push({
          role: 'assistant',
          content: `Previous generated code (${currentResult.filename}):\n${currentResult.code.slice(0, 1200)}`,
        });
      }

      const endpoint = `${ASSISTANT_URL || 'https://fetchly-assistant.kamalaboueid.workers.dev'}/generate-code`;
      const resp = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          api: buildApiPayload(),
          target,
          mode: 'generate',
          customPrompt: promptInput.trim(),
          sampleJson: effectiveSampleJson,
          tsSchema: tsSchema || '',
          history: apiHistory,
        }),
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok || !data.code) {
        throw new Error(data.error || 'Failed to generate code. Please try again.');
      }

      const result = data as AiGeneratedResult;
      setCache((prev) => ({
        ...prev,
        [target]: result,
      }));

      const latestUserMsg =
        promptInput.trim() ||
        [...chatHistory].reverse().find((t) => t.role === 'user')?.text ||
        '';
      const isArabicConv = /[\u0600-\u06FF]/.test(latestUserMsg);
      const confirmationText = isArabicConv
        ? `تم توليد ${result.filename} على اليمين — ${result.summary}`
        : `Generated ${result.filename} on the right — ${result.summary}`;

      setChatByTarget((prev) => ({
        ...prev,
        [target]: [
          ...(prev[target] || []),
          {
            id: `a-${Date.now()}`,
            role: 'assistant',
            text: confirmationText,
          },
        ],
      }));

      if (typeof window !== 'undefined' && window.innerWidth < 1280) {
        setTimeout(() => {
          codeOutputRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 60);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not generate code.');
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    handleSendChat();
  };

  const handleResetChat = () => {
    setChatByTarget((prev) => ({ ...prev, [target]: [] }));
    setCache((prev) => {
      const next = { ...prev };
      delete next[target];
      return next;
    });
    setError(null);
  };

  const handleCopy = async () => {
    if (!currentResult?.code) return;
    try {
      await navigator.clipboard.writeText(currentResult.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleOpenInIde = () => {
    if (!currentResult?.code) return;
    const ideLang =
      currentResult.ideLanguage === 'typescript' ||
      currentResult.ideLanguage === 'javascript' ||
      currentResult.ideLanguage === 'python' ||
      currentResult.ideLanguage === 'dart'
        ? currentResult.ideLanguage
        : 'typescript';

    const payload = {
      templateId: 'blank',
      projectName: `${api.name} Integration`,
      activeFileId: 'ai-main',
      files: [
        {
          id: 'ai-main',
          name: currentResult.filename,
          path: `/${currentResult.filename}`,
          language: ideLang,
          content: currentResult.code,
        },
      ],
    };

    const encoded = encodeIdeShareState(payload);
    window.open(`/code/compiler/ide#share=${encoded}`, '_blank', 'noopener,noreferrer');
  };

  const targetLabel = TARGET_OPTIONS.find((t) => t.id === target)?.label || 'TypeScript';

  return (
    <div className="space-y-3">
      {/* Compact Top Control Bar (Outside Cards): Target Stack on Left, Verified Status & Generate on Right */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2.5">
        {/* Compact Target Stack Pills */}
        <div className="flex flex-wrap items-center gap-1">
          <span className="text-[9px] font-mono uppercase tracking-wider text-[var(--exp-muted)] font-semibold mr-1">
            Stack
          </span>
          {TARGET_OPTIONS.map((opt) => {
            const active = target === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => setTarget(opt.id)}
                className={`px-1.5 py-[2px] rounded text-[9.5px] sm:text-[10px] leading-tight font-mono transition-colors cursor-pointer border outline-none focus:outline-none ${
                  active
                    ? 'bg-[var(--exp-accent)] text-white border-transparent font-semibold'
                    : 'bg-[var(--exp-surface)] text-[var(--exp-muted)] border-[var(--exp-border)] hover:text-[var(--exp-text)]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Right Status & Generate CTA (Aligned above Output Card) */}
        <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 lg:justify-end">
          <span className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-mono font-bold text-emerald-500">
            <ShieldCheck size={12} />
            <span>
              {hasSchemaContext
                ? 'Verified endpoint + JSON schema'
                : 'Verified endpoint spec'}
            </span>
          </span>

          {api.auth !== 'none' && (
            <span className="text-[10px] sm:text-[11px] font-mono font-bold text-amber-500">
              Uses env key
            </span>
          )}

          <button
            type="button"
            onClick={handleGenerateCode}
            disabled={isGenerating || isChatting}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[var(--exp-accent)] text-white text-[11px] font-semibold hover:opacity-90 disabled:opacity-50 transition-opacity cursor-pointer border-0"
          >
            {isGenerating ? (
              <>
                <RotateCw size={11} className="animate-spin" />
                <span>Generating…</span>
              </>
            ) : (
              <>
                <Code2 size={12} />
                <span>{currentResult ? 'Regenerate Code' : 'Generate Code'}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main Split Cards: Clean Chat on Left, Clean Output on Right */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-stretch">
        {/* Left Column: Pure Fetchly AI Chat Card */}
        <div className="xl:col-span-5 rounded-xl border border-[var(--exp-border)] bg-[var(--exp-surface)] overflow-hidden flex flex-col h-[500px] xl:h-[calc(100vh-17.5rem)] 2xl:h-[calc(100vh-21.5rem)] 2xl:max-h-[660px] xl:min-h-[460px]">
          {/* Header */}
          <div className="px-3.5 py-2.5 sm:px-4 sm:py-3 border-b border-[var(--exp-border)] bg-[var(--exp-surface-elevated)] flex items-center justify-between gap-2 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <img src={logoSrc} alt="" className="w-3.5 h-3.5 sm:w-4 sm:h-4 rounded-sm object-contain shrink-0" />
              <span className="text-xs sm:text-sm font-bold text-[var(--exp-text)] truncate">
                Fetchly AI — {api.name}
              </span>
            </div>
            {chatHistory.length > 0 && (
              <button
                type="button"
                onClick={handleResetChat}
                className="inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-mono text-[var(--exp-muted)] hover:text-[var(--exp-text)] transition-colors cursor-pointer bg-transparent border-0 shrink-0"
                title="Clear chat & generated code for this stack"
              >
                <RotateCcw size={10} />
                <span>Reset</span>
              </button>
            )}
          </div>

        {/* Chat Thread */}
        <div className="flex-1 p-4 space-y-3.5 overflow-y-auto dark-scroll bg-[var(--exp-bg)]">
          {chatHistory.length === 0 ? (
            <div className="space-y-3 text-sm text-[var(--exp-muted)]">
              <p className="leading-relaxed">
                Chat with <strong className="text-[var(--exp-text)]">Fetchly AI</strong> about what you&apos;re building with <strong className="text-[var(--exp-text)]">{api.name}</strong> (filters, caching, error handling, or data mapping) — then click <strong className="text-[var(--exp-text)]">Generate Code</strong> to build your <strong className="text-[var(--exp-text)]">{targetLabel}</strong> file on the right.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {QUICK_PROMPTS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => handleSendChat(q)}
                    disabled={isChatting || isGenerating}
                    className="px-2.5 py-1.5 rounded-md border border-[var(--exp-border)] bg-[var(--exp-surface)] text-xs text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:border-[var(--exp-accent)]/50 transition-colors cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            chatHistory.map((turn) => (
              <div
                key={turn.id}
                className={`flex flex-col ${turn.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  dir="auto"
                  className={`max-w-[90%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                    turn.role === 'user'
                      ? 'bg-[var(--exp-surface-elevated)] text-[var(--exp-text)] border border-[var(--exp-border)]'
                      : 'bg-transparent text-[var(--exp-text)] px-0'
                  }`}
                >
                  {turn.text}
                </div>
              </div>
            ))
          )}

          {(isChatting || isGenerating) && (
            <div className="inline-flex items-center gap-2 text-[13px] font-mono text-[var(--exp-muted)]">
              <RotateCw size={13} className="animate-spin text-[var(--exp-accent)]" />
              <span>{isGenerating ? `Generating ${targetLabel} code…` : 'Fetchly AI is thinking…'}</span>
            </div>
          )}

          {error && (
            <div className="inline-flex items-center gap-1.5 text-sm text-red-400">
              <AlertCircle size={14} className="shrink-0" />
              <span>{error}</span>
            </div>
          )}
          <div ref={chatEndRef} />
        </div>

        {/* Chat Input */}
        <form onSubmit={handleSubmit} className="p-3 border-t border-[var(--exp-border)] bg-[var(--exp-surface)] flex items-center gap-2 shrink-0">
          <input
            type="text"
            value={promptInput}
            onChange={(e) => setPromptInput(e.target.value)}
            placeholder="Tell Fetchly AI what you want to build…"
            maxLength={400}
            className="flex-1 min-w-0 px-3.5 py-2.5 rounded-lg border border-[var(--exp-border)] bg-[var(--exp-bg)] text-sm text-[var(--exp-text)] placeholder:text-[var(--exp-muted)]/70 outline-none focus:border-[var(--exp-accent)]"
          />
          <button
            type="submit"
            disabled={!promptInput.trim() || isChatting || isGenerating}
            className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-[var(--exp-accent)] text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer border-0 shrink-0"
            aria-label="Send message"
            title="Send message"
          >
            {isChatting ? <RotateCw size={14} className="animate-spin" /> : <Send size={14} />}
          </button>
        </form>
      </div>

      {/* Right Column: Clean Generated Code Output */}
      <div
        ref={codeOutputRef}
        className="xl:col-span-7 rounded-xl border border-[var(--exp-border)] bg-[var(--exp-surface)] overflow-hidden flex flex-col h-[500px] xl:h-[calc(100vh-17.5rem)] 2xl:h-[calc(100vh-21.5rem)] 2xl:max-h-[660px] xl:min-h-[460px] scroll-mt-4"
      >
        <div className="px-3 py-2.5 sm:px-4 sm:py-3 border-b border-[var(--exp-border)] bg-[var(--exp-surface-elevated)] flex flex-wrap items-center justify-between gap-2 shrink-0">
          <div className="min-w-0 flex-1">
            <div className="text-[11px] sm:text-sm font-mono font-bold text-[var(--exp-text)] truncate">
              {currentResult ? currentResult.filename : `${targetLabel} Output`}
            </div>
            {currentResult && (
              <div className="text-[10px] sm:text-[11px] text-[var(--exp-muted)] truncate">
                {currentResult.summary}
              </div>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handleCopy}
              disabled={!currentResult?.code}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-md border border-[var(--exp-border)] bg-[var(--exp-bg)] text-[10px] sm:text-xs font-mono text-[var(--exp-muted)] hover:text-[var(--exp-text)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              {copied ? (
                <>
                  <Check size={11} className="text-[var(--exp-accent)]" />
                  <span className="text-[var(--exp-accent)]">Copied</span>
                </>
              ) : (
                <>
                  <Copy size={11} />
                  <span>Copy Code</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenInIde}
              disabled={!currentResult?.code}
              className="inline-flex items-center gap-1 sm:gap-1.5 px-2 py-1 sm:px-2.5 sm:py-1.5 rounded-md border border-[var(--exp-border)] bg-[var(--exp-bg)] text-[10px] sm:text-xs font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer"
            >
              <ExternalLink size={11} />
              <span>Open in IDE</span>
            </button>
          </div>
        </div>

        <div className="flex-1 p-3.5 sm:p-4 font-mono text-xs sm:text-[13.5px] overflow-x-auto overflow-y-auto dark-scroll bg-[var(--exp-bg)]">
          {isGenerating && !currentResult ? (
            <div className="h-full min-h-[320px] flex flex-col items-center justify-center gap-2 text-[var(--exp-muted)]">
              <RotateCw size={18} className="animate-spin text-[var(--exp-accent)]" />
              <span>Generating clean {targetLabel} code…</span>
            </div>
          ) : currentResult ? (
            <pre className="text-[var(--exp-text)] leading-relaxed whitespace-pre select-text">
              <HighlightedCode code={currentResult.code} />
            </pre>
          ) : (
            <div className="h-full min-h-[260px] flex flex-col items-center justify-center text-center px-4 text-[var(--exp-muted)] space-y-3">
              <img src={logoSrc} alt="" className="w-8 h-8 rounded-md object-contain opacity-60 grayscale" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-[var(--exp-text)]">
                  Ready to build {api.name}
                </p>
                <p className="text-xs max-w-md leading-relaxed opacity-80">
                  Discuss what you need in the chat on the left, then click <strong>Generate Code</strong> to build your clean, runnable <strong>{targetLabel}</strong> integration here.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
      </div>
    </div>
  );
};

export default ExplorerAiCodePanel;
