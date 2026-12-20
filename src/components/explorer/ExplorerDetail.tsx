import React, { useState, useEffect, useRef } from 'react';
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
  RotateCcw,
  Globe,
  Plus,
  Trash2,
  ChevronDown,
  ChevronUp,
  BookOpen,
  AlertTriangle,
  X,
  Zap,
  Share2,
  ArrowLeftRight,
  Code2,
  FileJson,
  Braces, HelpCircle, Sparkles,
} from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import type { ExplorerApiItem } from './types';
import { ExplorerResponsePanel, type LiveResponse } from './ExplorerResponsePanel';
import { ExplorerAiCodePanel } from './ExplorerAiCodePanel';
import { generateCodeSnippet } from './snippetGenerator';
import { reportApiTelemetry } from './telemetry';
import { getApiInsights } from './apiInsights';
import { Button } from '../../components/ui/Button';
import { PROXY_URL, PROXY_READY, SAMPLE_MAX_ITEMS } from '../../config';
import { toTypeScript, toDart, toZod, toPascalCase } from '../../lib/models/index';
import { safeExternalHref } from '../../lib/external-link';
import { getRateLimitMetadata } from '../../lib/rateLimits';
import { ExplorerStatusBar } from './ExplorerStatusBar';
import logo from '../../assets/logo.webp';

interface DetailProps {
  apis: Record<string, ExplorerApiItem>;
  explorerTryItReady?: boolean;
  totalApis?: number;
  totalCategories?: number;
  matchingCount?: number;
  onOpenHelp?: () => void;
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

type SnippetTab = 'js' | 'curl' | 'python' | 'dart' | 'sample' | 'models';
type ModelSubTab = 'ts' | 'dart' | 'zod';

interface ApiModelData {
  id: string;
  trimmed: boolean;
  sample_source: string;
  fetched_at: string;
  sample: string;
  ts: string;
  dart: string;
  zod: string;
}

interface ExplorerCodeAndModelBoxProps {
  api: ExplorerApiItem;
  method: string;
  editableUrl: string;
  snippetTab: SnippetTab;
  setSnippetTab: (tab: SnippetTab) => void;
  modelSubTab: ModelSubTab;
  setModelSubTab: (subTab: ModelSubTab) => void;
  modelData: ApiModelData | null | undefined;
  isLoadingModel: boolean;
  copiedCode: boolean;
  onCopy: () => void;
  productionMode: boolean;
  onToggleProduction: () => void;
  maxCodeHeight?: string;
  liveResponse?: LiveResponse | null;
}

const ExplorerCodeAndModelBox: React.FC<ExplorerCodeAndModelBoxProps> = ({
  api,
  method,
  editableUrl,
  snippetTab,
  setSnippetTab,
  modelSubTab,
  setModelSubTab,
  modelData,
  isLoadingModel,
  copiedCode,
  onCopy,
  productionMode,
  onToggleProduction,
  maxCodeHeight = 'max-h-80',
  liveResponse = null,
}) => {
  const currentSnippet = generateCodeSnippet(
    snippetTab === 'sample' || snippetTab === 'models' ? 'js' : snippetTab,
    editableUrl || api.test_url || '',
    method,
    productionMode
  );

  const isModelOrSample = snippetTab === 'sample' || snippetTab === 'models';
  const hasContentToCopy = isModelOrSample
    ? snippetTab === 'sample'
      ? Boolean(modelData?.sample)
      : Boolean(modelData)
    : Boolean(currentSnippet);

  return (
    <div className="rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] overflow-hidden">
      {/* Top Bar: Tabs & Copy */}
      <div className="min-h-8 px-2.5 py-1 flex items-center justify-between gap-1.5 border-b border-[var(--exp-border)] bg-[var(--exp-surface-elevated)] select-none">
        <div className="flex-1 min-w-0 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[10px] sm:text-[11px] font-mono">
          <button
            type="button"
            onClick={() => setSnippetTab('js')}
            className={`shrink-0 inline-flex items-center gap-1 transition-colors duration-150 ${
              snippetTab === 'js' ? 'text-[var(--exp-accent)] font-bold' : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
            }`}
          >
            <Code2 size={10} aria-hidden="true" />
            <span>JS</span>
          </button>
          <span className="shrink-0 text-[var(--exp-border)] select-none">|</span>
          <button
            type="button"
            onClick={() => setSnippetTab('curl')}
            className={`shrink-0 transition-colors duration-150 ${
              snippetTab === 'curl' ? 'text-[var(--exp-accent)] font-bold' : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
            }`}
          >
            cURL
          </button>
          <span className="shrink-0 text-[var(--exp-border)] select-none">|</span>
          <button
            type="button"
            onClick={() => setSnippetTab('python')}
            className={`shrink-0 transition-colors duration-150 ${
              snippetTab === 'python' ? 'text-[var(--exp-accent)] font-bold' : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
            }`}
          >
            Python
          </button>
          <span className="shrink-0 text-[var(--exp-border)] select-none">|</span>
          <button
            type="button"
            onClick={() => setSnippetTab('dart')}
            className={`shrink-0 transition-colors duration-150 ${
              snippetTab === 'dart' ? 'text-[var(--exp-accent)] font-bold' : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
            }`}
          >
            Flutter
          </button>
          <span className="shrink-0 text-[var(--exp-border)] select-none">|</span>
          <button
            type="button"
            onClick={() => setSnippetTab('sample')}
            className={`shrink-0 inline-flex items-center gap-1 transition-colors duration-150 ${
              snippetTab === 'sample' ? 'text-[var(--exp-accent)] font-bold' : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
            }`}
          >
            <FileJson size={10} aria-hidden="true" />
            <span>Sample</span>
          </button>
          <span className="shrink-0 text-[var(--exp-border)] select-none">|</span>
          <button
            type="button"
            onClick={() => setSnippetTab('models')}
            className={`shrink-0 inline-flex items-center gap-1 transition-colors duration-150 ${
              snippetTab === 'models' ? 'text-[var(--exp-accent)] font-bold' : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-semibold'
            }`}
          >
            <Braces size={10} aria-hidden="true" />
            <span>Models</span>
          </button>
        </div>

        <div className="shrink-0 ml-1 flex items-center gap-2">
          {!isModelOrSample && (
            <button
              type="button"
              onClick={onToggleProduction}
              title="Include timeout, retry backoff, and error handling"
              className={`text-[10px] font-mono transition-colors duration-150 cursor-pointer whitespace-nowrap ${
                productionMode
                  ? 'text-[var(--exp-accent)] font-bold'
                  : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] font-medium'
              }`}
            >
              {productionMode ? 'Retry: ON' : 'Retry'}
            </button>
          )}
          <button
            type="button"
            onClick={onCopy}
            disabled={!hasContentToCopy}
            className="pl-2 border-l border-[var(--exp-border)]/40 inline-flex items-center gap-1 text-[10px] sm:text-[11px] font-mono text-[var(--exp-muted)] hover:text-[var(--exp-accent)] disabled:opacity-30 disabled:pointer-events-none transition-colors duration-150 cursor-pointer"
          >
            {copiedCode ? (
              <>
                <Check size={12} className="text-[var(--exp-accent)] shrink-0" />
                <span className="text-[var(--exp-accent)]">Copied</span>
              </>
            ) : (
              <>
                <Copy size={12} className="shrink-0" />
                <span>Copy</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Models Sub-tabs Row */}
      {snippetTab === 'models' && (
        <div className="flex items-center gap-2 px-3 py-1.5 border-b border-[var(--exp-border)] bg-[var(--exp-surface-elevated)]/60 text-xs font-mono">
          <button
            type="button"
            onClick={() => setModelSubTab('ts')}
            className={`px-2 py-0.5 rounded text-[11px] transition-colors duration-150 ${
              modelSubTab === 'ts'
                ? 'bg-[var(--exp-accent)] text-white font-medium'
                : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
            }`}
          >
            TypeScript
          </button>
          <button
            type="button"
            onClick={() => setModelSubTab('dart')}
            className={`px-2 py-0.5 rounded text-[11px] transition-colors duration-150 ${
              modelSubTab === 'dart'
                ? 'bg-[var(--exp-accent)] text-white font-medium'
                : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
            }`}
          >
            Dart
          </button>
          <button
            type="button"
            onClick={() => setModelSubTab('zod')}
            className={`px-2 py-0.5 rounded text-[11px] transition-colors duration-150 ${
              modelSubTab === 'zod'
                ? 'bg-[var(--exp-accent)] text-white font-medium'
                : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
            }`}
          >
            Zod
          </button>
        </div>
      )}

      {/* Mandatory Label for Models */}
      {snippetTab === 'models' && modelData && (
        <div className="px-3 py-2 border-b border-[var(--exp-border)] bg-[var(--exp-surface)] text-[11px] text-[var(--exp-muted)] font-sans leading-relaxed">
          Generated from one saved response. Optional fields may be missing and number types may be approximate. Check the provider&apos;s docs.
        </div>
      )}

      {/* Mandatory Label for Sample */}
      {snippetTab === 'sample' && modelData && (
        <div className="px-3 py-2 border-b border-[var(--exp-border)] bg-[var(--exp-surface)] text-[11px] text-[var(--exp-muted)] font-sans leading-relaxed">
          Saved response from {modelData.fetched_at?.split('T')[0] || 'recent'} ({modelData.sample_source || 'github-actions'}). Trimmed to {SAMPLE_MAX_ITEMS} items per list. Not a live result.
        </div>
      )}

      {/* Content Area */}
      <div className={`p-3 font-mono text-xs overflow-x-auto overflow-y-auto dark-scroll bg-[var(--exp-bg)] ${maxCodeHeight}`}>
        {isModelOrSample ? (
          isLoadingModel ? (
            <div className="py-6 text-center text-xs text-[var(--exp-muted)] font-mono flex items-center justify-center gap-2">
              <RotateCw size={13} className="animate-spin text-[var(--exp-muted)]" />
              <span>Loading saved data…</span>
            </div>
          ) : !modelData ? (
            <div className="py-8 text-center text-xs text-[var(--exp-muted)] font-sans space-y-1.5">
              <p className="font-semibold text-[var(--exp-text)]">No saved sample yet</p>
              <p className="max-w-xs mx-auto leading-relaxed opacity-75">
                Click <strong className="text-[var(--exp-text)]">Send Live Request</strong> below to run this API and generate models in real time from the response.
              </p>
            </div>
          ) : snippetTab === 'sample' ? (
            <pre className="text-[var(--exp-text)] leading-relaxed select-text">
              {modelData.sample}
            </pre>
          ) : (
            <pre className="text-[var(--exp-text)] leading-relaxed select-text">
              {modelSubTab === 'ts' ? modelData.ts : modelSubTab === 'dart' ? modelData.dart : modelData.zod}
            </pre>
          )
        ) : (
          <pre className="text-[var(--exp-text)] leading-relaxed select-text">
            {currentSnippet}
          </pre>
        )}
      </div>
    </div>
  );
};

// Rich Shimmer Detail Skeleton for API Switching (matching visual design reference)
const DetailSkeleton: React.FC = () => (
  <div className="w-full space-y-8 exp-skeleton-shimmer select-none font-sans" aria-busy="true">
    {/* Header Skeleton */}
    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 border-b border-[var(--exp-border)] pb-6">
      <div className="space-y-3">
        {/* Title + Status chips */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="h-8 w-48 rounded-lg bg-[var(--exp-skeleton)]" />
          <div className="h-6 w-14 rounded-md bg-[var(--exp-skeleton)] opacity-80" />
          <div className="h-6 w-28 rounded-md bg-[var(--exp-skeleton)] opacity-70" />
        </div>
        <div className="flex items-center gap-2 pt-1">
          <div className="h-4 w-20 rounded-md bg-[var(--exp-skeleton)] opacity-70" />
          <div className="h-4 w-16 rounded-md bg-[var(--exp-skeleton)] opacity-60" />
          <div className="h-4 w-16 rounded-md bg-[var(--exp-skeleton)] opacity-60" />
        </div>
      </div>
      <div className="flex items-center gap-3">
        <div className="h-8 w-24 rounded-lg bg-[var(--exp-skeleton)] opacity-80" />
        <div className="h-8 w-28 rounded-lg bg-[var(--exp-skeleton)]" />
      </div>
    </div>

    {/* Content Grid: Left docs & chips, Right large preview card */}
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 lg:gap-10 items-start">
      {/* Left Column (Matching user design reference) */}
      <div className="xl:col-span-7 space-y-6">
        {/* 1. Header Pill */}
        <div className="h-6 w-36 rounded-lg bg-[var(--exp-skeleton)]" />

        {/* 2. Four Multiline Description Bars (Exact Reference Rhythm: 100%, 92%, 84%, 64%) */}
        <div className="space-y-2.5 pt-1">
          <div className="h-3.5 w-full rounded-md bg-[var(--exp-skeleton)]" />
          <div className="h-3.5 w-[92%] rounded-md bg-[var(--exp-skeleton)]" />
          <div className="h-3.5 w-[84%] rounded-md bg-[var(--exp-skeleton)]" />
          <div className="h-3.5 w-[64%] rounded-md bg-[var(--exp-skeleton)]" />
        </div>

        {/* 3. Category / Tag Pill Badges */}
        <div className="pt-2 flex items-center gap-2">
          <div className="h-7 w-28 rounded-lg bg-[var(--exp-skeleton)]" />
          <div className="h-7 w-20 rounded-lg bg-[var(--exp-skeleton)] opacity-70" />
        </div>

        {/* 4. Action Chips (Exact 4 Rounded Squares from Reference) */}
        <div className="flex items-center gap-3 pt-2">
          <div className="w-10 h-10 rounded-xl bg-[var(--exp-skeleton)]" />
          <div className="w-10 h-10 rounded-xl bg-[var(--exp-skeleton)]" />
          <div className="w-10 h-10 rounded-xl bg-[var(--exp-skeleton)]" />
          <div className="w-10 h-10 rounded-xl bg-[var(--exp-skeleton)]" />
        </div>

        {/* 5. Documented Parameters Table Skeleton */}
        <div className="space-y-3 pt-4">
          <div className="flex items-center justify-between">
            <div className="h-4 w-44 rounded-md bg-[var(--exp-skeleton)]" />
            <div className="h-4 w-20 rounded-md bg-[var(--exp-skeleton)] opacity-60" />
          </div>

          <div className="rounded-2xl border border-[var(--exp-skeleton-card-border)] bg-[var(--exp-skeleton-card)] p-4 space-y-3">
            <div className="h-7 w-full rounded-lg bg-[var(--exp-skeleton)]/50" />
            <div className="h-6 w-full rounded-lg bg-[var(--exp-skeleton)]/40" />
            <div className="h-6 w-full rounded-lg bg-[var(--exp-skeleton)]/40" />
            <div className="h-6 w-full rounded-lg bg-[var(--exp-skeleton)]/40" />
          </div>
        </div>
      </div>

      {/* Right Column: Large Rounded Card Container (Reference Right-Side Preview) */}
      <div className="xl:col-span-5 space-y-4">
        <div className="rounded-3xl border border-[var(--exp-skeleton-card-border)] bg-[var(--exp-skeleton-card)] p-6 space-y-5 min-h-[360px] flex flex-col justify-between shadow-sm">
          <div className="space-y-4">
            <div className="flex items-center justify-between border-b border-[var(--exp-skeleton-card-border)] pb-3">
              <div className="h-4 w-32 rounded-md bg-[var(--exp-skeleton)]" />
              <div className="h-4 w-16 rounded-md bg-[var(--exp-skeleton)] opacity-60" />
            </div>

            <div className="h-10 rounded-xl bg-[var(--exp-skeleton)]/40 border border-[var(--exp-skeleton-card-border)] px-3 flex items-center gap-2">
              <div className="h-4 w-12 rounded bg-[var(--exp-skeleton)]" />
              <div className="h-3 w-40 rounded bg-[var(--exp-skeleton)] opacity-70" />
            </div>

            <div className="h-44 rounded-2xl bg-[var(--exp-skeleton)]/30 border border-[var(--exp-skeleton-card-border)] p-4 flex flex-col justify-between">
              <div className="space-y-2">
                <div className="h-3 w-28 rounded bg-[var(--exp-skeleton)]" />
                <div className="h-2.5 w-48 rounded bg-[var(--exp-skeleton)] opacity-60" />
                <div className="h-2.5 w-36 rounded bg-[var(--exp-skeleton)] opacity-60" />
              </div>
              <div className="h-2.5 w-24 rounded bg-[var(--exp-skeleton)] opacity-40" />
            </div>
          </div>

          <div className="flex items-center justify-between pt-2">
            <div className="h-8 w-24 rounded-lg bg-[var(--exp-skeleton)] opacity-70" />
            <div className="h-9 w-28 rounded-xl bg-[var(--exp-skeleton)]" />
          </div>
        </div>
      </div>
    </div>
  </div>
);

const ApiBrandIcon: React.FC<{ api: ExplorerApiItem }> = ({ api }) => {
  const [sourceIndex, setSourceIndex] = useState(0);

  // Reset fallback chain when switching APIs
  useEffect(() => {
    setSourceIndex(0);
  }, [api.id]);

  // Derive clean domain (prefer docs website domain, fallback to API host)
  let domain = api.host || '';
  if (api.docs) {
    try {
      domain = new URL(api.docs).hostname;
    } catch {
      // keep host
    }
  }
  const cleanDomain = domain.replace(/^www\./i, '').trim();

  // Multi-source real icon chain: icon.horse (real high-res site logo) -> direct favicon.ico -> Google favicons -> initials
  const iconSources = cleanDomain
    ? [
        `https://icon.horse/icon/${encodeURIComponent(cleanDomain)}`,
        `https://${cleanDomain}/favicon.ico`,
        `https://www.google.com/s2/favicons?domain=${encodeURIComponent(cleanDomain)}&sz=128`,
      ]
    : [];

  const currentSrc = sourceIndex < iconSources.length ? iconSources[sourceIndex] : '';

  const initials =
    api.name
      .split(/[\s\-_/]+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0]?.toUpperCase() || '')
      .join('') || api.name.slice(0, 2).toUpperCase();

  return (
    <div className="w-7 h-7 sm:w-8 sm:h-8 flex items-center justify-center flex-shrink-0 select-none">
      {currentSrc ? (
        <img
          src={currentSrc}
          alt=""
          width={28}
          height={28}
          loading="lazy"
          onError={() => setSourceIndex((prev) => prev + 1)}
          className="w-7 h-7 sm:w-8 sm:h-8 object-contain rounded-md"
        />
      ) : (
        <span className="text-sm font-mono font-black text-[var(--exp-accent)] tracking-tight">
          {initials}
        </span>
      )}
    </div>
  );
};

// Session-level cache so previously visited API tabs open instantaneously with zero skeleton flash
const visitedApiCache = new Set<string>();
const liveResponseCache = new Map<string, LiveResponse>();

export const ExplorerDetail: React.FC<DetailProps> = ({
  apis,
  totalApis,
  totalCategories,
  matchingCount,
  onOpenHelp,
}) => {
  const snap = useSnapshot(explorerStore);

  // View state: 'doc' (Deep Documentation) or 'try' (Side-by-side Playground)
  const [activeView, setActiveView] = useState<'doc' | 'try' | 'ai'>('doc');
  const [snippetTab, setSnippetTab] = useState<SnippetTab>('js');
  const [productionCodeMode, setProductionCodeMode] = useState(false);
  const [modelSubTab, setModelSubTab] = useState<ModelSubTab>('ts');
  const [modelsCache, setModelsCache] = useState<Record<string, ApiModelData | null>>({});
  const [isLoadingModel, setIsLoadingModel] = useState(false);

  const [copiedUrl, setCopiedUrl] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  // Playground Editable URL & Query Params State
  const [editableUrl, setEditableUrl] = useState('');
  const [paramsList, setParamsList] = useState<QueryParam[]>([]);
  const [baseUrlState, setBaseUrlState] = useState('');
  const [isParamsOpen, setIsParamsOpen] = useState(true);

  // Live Try It State
  const [liveResponse, setLiveResponse] = useState<LiveResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadedApiId, setLoadedApiId] = useState<string | null>(null);
  const [customKey, setCustomKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);
  const [hadDirectFailure, setHadDirectFailure] = useState(false);
  const [showProxyModal, setShowProxyModal] = useState(false);
  const activeRequestControllerRef = useRef<AbortController | null>(null);
  const [keyToast, setKeyToast] = useState<{
    visible: boolean;
    title: string;
    message: string;
    requirement: string;
  } | null>(null);

  // Auto-dismiss key alert after 3 seconds
  useEffect(() => {
    if (!keyToast?.visible) return;
    const timer = setTimeout(() => {
      setKeyToast((prev) => (prev ? { ...prev, visible: false } : null));
    }, 3000);
    return () => clearTimeout(timer);
  }, [keyToast?.visible]);

  // Lock body/window scrolling when Proxy Opt-in Modal is visible so background doesn't shift
  useEffect(() => {
    if (showProxyModal) {
      const originalOverflow = document.body.style.overflow;
      const originalTouchAction = document.body.style.touchAction;
      document.body.style.overflow = 'hidden';
      document.body.style.touchAction = 'none';
      return () => {
        document.body.style.overflow = originalOverflow;
        document.body.style.touchAction = originalTouchAction;
      };
    }
  }, [showProxyModal]);

  const triggerKeyAlert = (apiItem?: ExplorerApiItem) => {
    const targetApi = apiItem || (snap.activeTab ? apis[snap.activeTab] : null);
    if (!targetApi) return;
    const isTargetNoKey =
      (targetApi.auth || '').toLowerCase() === 'none' ||
      targetApi.key_type === 'none' ||
      (!targetApi.auth && !targetApi.key_type);
    if (isTargetNoKey) return;

    const keyName = targetApi.key_name || (targetApi.key_in === 'header' ? 'Authorization' : 'apiKey');
    const location = targetApi.key_in === 'header' ? 'Header' : 'Param';
    const requirement = `${location}: ${keyName}`;

    setKeyToast({
      visible: true,
      title: 'API Key Required',
      message: `Requires ${keyName} (${location}) to authorize requests`,
      requirement,
    });
  };

  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  // Reset states whenever user selects a different tab/API; use cache for already-visited APIs (0ms instant switch)
  useEffect(() => {
    setShowProxyModal(false);
    const currentId = snap.activeTab;
    let timer: ReturnType<typeof setTimeout> | null = null;
    if (currentId && visitedApiCache.has(currentId)) {
      setLoadedApiId(currentId);
    } else {
      timer = setTimeout(() => {
        if (currentId) visitedApiCache.add(currentId);
        setLoadedApiId(currentId);
      }, 650);
    }

    if (snap.activeTab && apis[snap.activeTab]) {
      const initialUrl = apis[snap.activeTab].test_url || '';
      const parsed = parseParamsFromUrl(initialUrl);

      // On load, read location.search and apply to editable URL ONLY for parameter names already present in test_url (C1)
      if (typeof window !== 'undefined' && window.location.search) {
        const urlParams = new URLSearchParams(window.location.search);
        const updatedParams = parsed.params.map((p) => {
          if (urlParams.has(p.key)) {
            return { ...p, value: urlParams.get(p.key) || '', enabled: true };
          }
          return p;
        });
        const rebuilt = buildUrlFromParams(parsed.baseUrl, updatedParams);
        setEditableUrl(rebuilt);
        setBaseUrlState(parsed.baseUrl);
        setParamsList(updatedParams);
        setIsParamsOpen(updatedParams.length > 0);
      } else {
        setEditableUrl(initialUrl);
        setBaseUrlState(parsed.baseUrl);
        setParamsList(parsed.params);
        setIsParamsOpen(parsed.params.length > 0);
      }
    } else {
      setEditableUrl('');
      setBaseUrlState('');
      setParamsList([]);
      setIsParamsOpen(false);
    }
    setLiveResponse(currentId ? (liveResponseCache.get(currentId) ?? null) : null);
    setIsLoading(false);
    setCustomKey('');
    setShowKeyInput(false);
    setHadDirectFailure(false);

    if (typeof window !== 'undefined' && snap.activeTab) {
      try {
        const savedView = window.sessionStorage.getItem(`fetchly_ai_active_view_v1:${snap.activeTab}`);
        setActiveView(savedView === 'ai' ? 'ai' : 'doc');
      } catch {
        setActiveView('doc');
      }
    }

    if (snap.activeTab && apis[snap.activeTab]) {
      const curApi = apis[snap.activeTab];
      const curIsNoKey =
        (curApi.auth || '').toLowerCase() === 'none' ||
        curApi.key_type === 'none' ||
        (!curApi.auth && !curApi.key_type);
      if (!curIsNoKey) {
        triggerKeyAlert(curApi);
      }
    }

    return () => {
      if (timer) clearTimeout(timer);
    };
  }, [snap.activeTab, apis]);

  // Keep liveResponseCache in sync when a live response is received or cleared
  useEffect(() => {
    if (!snap.activeTab) return;
    if (liveResponse) {
      liveResponseCache.set(snap.activeTab, liveResponse);
    } else {
      liveResponseCache.delete(snap.activeTab);
    }
  }, [snap.activeTab, liveResponse]);

  // Persist activeView ('ai' vs 'doc') per API in sessionStorage across reloads
  useEffect(() => {
    if (typeof window === 'undefined' || !snap.activeTab) return;
    try {
      if (activeView === 'ai') {
        window.sessionStorage.setItem(`fetchly_ai_active_view_v1:${snap.activeTab}`, 'ai');
      } else {
        window.sessionStorage.removeItem(`fetchly_ai_active_view_v1:${snap.activeTab}`);
      }
    } catch {
      // ignore storage errors
    }
  }, [activeView, snap.activeTab]);

  // Lazy fetch models when user selects 'sample', 'models', or 'ai' view
  useEffect(() => {
    if ((snippetTab === 'sample' || snippetTab === 'models' || activeView === 'ai') && snap.activeTab) {
      const apiId = snap.activeTab;
      if (modelsCache[apiId] === undefined) {
        setIsLoadingModel(true);
        fetch(`/data/models/${apiId}.json`)
          .then((res) => {
            if (!res.ok) {
              setModelsCache((prev) => ({ ...prev, [apiId]: null }));
              return null;
            }
            return res.json();
          })
          .then((data) => {
            if (data) {
              setModelsCache((prev) => ({ ...prev, [apiId]: data }));
            }
          })
          .catch(() => {
            setModelsCache((prev) => ({ ...prev, [apiId]: null }));
          })
          .finally(() => {
            setIsLoadingModel(false);
          });
      }
    }
  }, [snippetTab, snap.activeTab, modelsCache]);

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
  const isDetailLoading = !visitedApiCache.has(api.id) && loadedApiId !== api.id;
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

  // Add or update query parameter from documented parameters reference without dropping required sibling params
  const handleAddOrUpdateParam = (key: string, value: string) => {
    const existingIndex = paramsList.findIndex((p) => p.key === key);
    let updated: QueryParam[];
    if (existingIndex >= 0) {
      updated = paramsList.map((p, idx) => (idx === existingIndex ? { ...p, value, enabled: true } : p));
    } else {
      updated = [...paramsList, { id: `param-${Date.now()}`, key, value, enabled: true }];
    }
    setParamsList(updated);
    const rebuilt = buildUrlFromParams(baseUrlState, updated);
    setEditableUrl(rebuilt);
    setIsParamsOpen(true);
    if (typeof window !== 'undefined') {
      if (window.innerWidth >= 1280) {
        setActiveView('doc');
        setTimeout(() => {
          document.getElementById('playground-column')?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }, 40);
      } else {
        setActiveView('try');
      }
    }
  };

  // Remove query parameter
  const handleRemoveParam = (id: string) => {
    const updated = paramsList.filter((p) => p.id !== id);
    setParamsList(updated);
    const rebuilt = buildUrlFromParams(baseUrlState, updated);
    setEditableUrl(rebuilt);
  };

  // Reset URL to original test endpoint
  const handleResetUrl = () => {
    const original = api.test_url || '';
    setEditableUrl(original);
    const parsed = parseParamsFromUrl(original);
    setBaseUrlState(parsed.baseUrl);
    setParamsList(parsed.params);
  };

  const authStr = (api.auth || '').toLowerCase();
  const isNoKey = authStr === 'none' || api.key_type === 'none' || (!api.auth && !api.key_type);
  const isKey = !isNoKey;
  const hasTestUrl = Boolean(editableUrl || api.test_url);
  const isUrlModified = editableUrl !== (api.test_url || '');
  const method = api.method || 'GET';

  const authBadgeLabel = isNoKey
    ? 'No Auth Required'
    : api.key_type === 'user_key' || authStr === 'key' || authStr === 'api key'
    ? 'API Key Required'
    : api.key_type === 'oauth2' || authStr === 'oauth2'
    ? 'OAuth 2.0'
    : api.key_type === 'service_account'
    ? 'Service Account'
    : (api.auth || 'Authenticated');

  // Copy current URL
  const handleCopyUrl = async () => {
    const url = editableUrl || api.test_url;
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2000);
    } catch {
      // ignore
    }
  };

  // Copy shareable link to this API with current query parameters (C1)
  const handleCopyShareLink = async () => {
    if (typeof window === 'undefined') return;
    const currentUrlObj = new URL(editableUrl || api.test_url || '', window.location.origin);
    const shareParams = new URLSearchParams();

    const keyName = (api.key_name || '').toLowerCase();
    const typedKey = customKey.trim();

    for (const [k, v] of currentUrlObj.searchParams.entries()) {
      if (api.key_in === 'query' && k.toLowerCase() === keyName) continue;
      if (typedKey && v === typedKey) continue;
      if (v === '{KEY}' || v.includes('{KEY}')) continue;
      shareParams.set(k, v);
    }

    const queryStr = shareParams.toString();
    const shareUrl = `${window.location.origin}/explorer/${api.id}${queryStr ? `?${queryStr}` : ''}`;

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      // ignore
    }
  };

  // Copy code snippet or generated model/sample
  const handleCopyCode = async () => {
    let textToCopy = '';
    const cached = modelsCache[api.id];
    if (snippetTab === 'sample') {
      textToCopy = cached?.sample || '';
    } else if (snippetTab === 'models') {
      if (cached) {
        if (modelSubTab === 'ts') textToCopy = cached.ts;
        else if (modelSubTab === 'dart') textToCopy = cached.dart;
        else if (modelSubTab === 'zod') textToCopy = cached.zod;
      }
    } else {
      textToCopy = generateCodeSnippet(snippetTab, editableUrl || api.test_url || '', method, productionCodeMode);
    }

    if (!textToCopy) return;

    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  const validatePlaygroundUrl = (rawUrl: string): string | null => {
    const trimmed = rawUrl.trim();
    if (!trimmed) return 'Request URL is empty. Enter a valid http:// or https:// URL.';
    if (!/^https?:\/\//i.test(trimmed)) {
      return 'URL must start with http:// or https:// (relative routes are not supported).';
    }
    if (/\s/.test(trimmed)) {
      return 'URL contains unencoded spaces. Encode spaces as %20 or use Query Parameters.';
    }
    try {
      new URL(trimmed);
    } catch {
      return 'Malformed URL. Check the host, path, or query parameters.';
    }
    const unresolvedBrace = trimmed.match(/\{([^}]+)\}/);
    if (unresolvedBrace && unresolvedBrace[1].toUpperCase() !== 'KEY') {
      return `Unresolved path parameter {${unresolvedBrace[1]}}. Replace it with a real value before sending.`;
    }
    return null;
  };

  const buildProcessedResponse = (
    res: Response,
    text: string,
    timeMs: number,
    targetUrl: string,
    extra: { isProxy?: boolean; proxySuccessAfterDirectFailure?: boolean } = {}
  ): LiveResponse => {
    const sizeBytes = new Blob([text]).size;
    const contentType = (res.headers.get('content-type') || '').toLowerCase();
    const trimmedText = text.trim();
    const isHtml =
      contentType.includes('text/html') ||
      /^<!doctype\s+html|^<html[\s>]/i.test(trimmedText);
    const isBinary =
      contentType.startsWith('image/') ||
      contentType.startsWith('audio/') ||
      contentType.startsWith('video/') ||
      contentType.includes('application/octet-stream') ||
      contentType.includes('application/pdf');

    let bodyFormatted = text;
    if (isBinary) {
      bodyFormatted = `[Binary ${contentType || 'payload'} — ${
        sizeBytes < 1024 ? `${sizeBytes} B` : `${(sizeBytes / 1024).toFixed(1)} KB`
      }]`;
    } else if (!isHtml && trimmedText.length > 0) {
      try {
        const parsed = JSON.parse(text);
        bodyFormatted = JSON.stringify(parsed, null, 2);
        if (res.ok && parsed && typeof parsed === 'object') {
          try {
            const rootName = toPascalCase(api.id) + 'Response';
            const ts = toTypeScript(parsed, rootName);
            const dart = toDart(parsed, rootName);
            const zod = toZod(parsed, rootName);
            setModelsCache((prev) => ({
              ...prev,
              [api.id]: {
                id: api.id,
                trimmed: false,
                sample_source: 'live-response',
                fetched_at: new Date().toISOString(),
                sample: bodyFormatted,
                ts,
                dart,
                zod,
              },
            }));
          } catch {
            // ignore model generation error on live response
          }
        }
      } catch {
        // preserve plain text / xml
      }
    }

    const respHeaders: Record<string, string> = {};
    res.headers.forEach((val, key) => {
      respHeaders[key] = val;
    });

    return {
      status: res.status,
      statusText: res.statusText || (res.ok ? 'OK' : 'Error'),
      timeMs,
      sizeBytes,
      body: bodyFormatted,
      isError: !res.ok,
      errorType: res.ok ? undefined : 'http',
      isHtml,
      contentType,
      headers: respHeaders,
      urlRequested: targetUrl,
      ...extra,
    };
  };

  const scrollToLiveResponse = () => {
    if (typeof window === 'undefined') return;
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const anchors = document.querySelectorAll<HTMLElement>('[data-live-response-anchor="true"]');
        for (const el of anchors) {
          if (el.offsetParent !== null) {
            el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
            const rect = el.getBoundingClientRect();
            if (rect.top > window.innerHeight * 0.65 || rect.top < 80) {
              el.scrollIntoView({ behavior: 'smooth', block: 'start' });
            }
            break;
          }
        }
      });
    });
  };

  // Send Live HTTP Request
  const handleExecuteTryIt = async (overrideUrl?: string) => {
    const requestUrl = (overrideUrl || editableUrl || api.test_url || '').trim();
    if (!requestUrl) return;

    let targetUrl = requestUrl.replace(/ /g, '%20');
    if (customKey.trim()) {
      targetUrl = targetUrl.replace('{KEY}', encodeURIComponent(customKey.trim()));
    } else if (targetUrl.includes('{KEY}') || isKey) {
      triggerKeyAlert(api);
    }

    const validationError = validatePlaygroundUrl(targetUrl);
    if (validationError) {
      setActiveView('try');
      setLiveResponse({
        status: null,
        statusText: 'Invalid URL',
        timeMs: 0,
        sizeBytes: 0,
        body: validationError,
        isError: true,
        errorType: 'validation',
        urlRequested: targetUrl,
      });
      scrollToLiveResponse();
      return;
    }

    if (activeRequestControllerRef.current) {
      activeRequestControllerRef.current.abort();
    }

    setActiveView('try');
    setIsLoading(true);
    explorerActions.setIsRunning(true);
    setLiveResponse(null);
    scrollToLiveResponse();
    const startTime = performance.now();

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

    let timedOut = false;
    const controller = new AbortController();
    activeRequestControllerRef.current = controller;
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);

    try {
      const res = await fetch(targetUrl, {
        method: api.method || 'GET',
        headers: reqHeaders,
        signal: controller.signal,
      });
      clearTimeout(timeoutId);
      if (activeRequestControllerRef.current !== controller) return;

      const timeMs = Math.round(performance.now() - startTime);
      const text = await res.text();
      const processed = buildProcessedResponse(res, text, timeMs, targetUrl);
      setLiveResponse(processed);
      reportApiTelemetry({
        api_id: api.id,
        api_name: api.name,
        category: api.category || 'Other',
        status_code: res.status,
        latency_ms: timeMs,
        is_error: !res.ok || Boolean(processed.isHtml),
        via_proxy: false,
      });

      if (res.ok) {
        setHadDirectFailure(false);
      } else if (res.status === 401 && !customKey.trim()) {
        setShowKeyInput(true);
        setKeyToast({
          visible: true,
          title: 'API Key Required',
          message: `${api.name} returned 401 Unauthorized — enter an API key or token.`,
          requirement: api.key_in === 'header' ? `Header: ${api.key_name || 'Authorization'}` : 'Auth Required',
        });
      } else if (res.status === 401 || res.status === 403 || isKey) {
        triggerKeyAlert(api);
      }
    } catch (err: any) {
      clearTimeout(timeoutId);
      // Ignore aborts triggered by a newer request replacing this one
      if (activeRequestControllerRef.current !== controller && !timedOut) {
        return;
      }
      setHadDirectFailure(true);
      const isAuthNone = typeof api.auth === 'string' && api.auth.trim().toLowerCase() === 'none';
      const hasKeyInUrl = customKey.trim().length > 0 && targetUrl.includes(customKey.trim());
      const hasKeyPlaceholder = targetUrl.includes('{KEY}');
      // C3: Proxy button/modal must NEVER appear when final URL contains typed key or API auth is not none
      if (PROXY_READY && PROXY_URL && isAuthNone && !hasKeyInUrl && !hasKeyPlaceholder && !customKey.trim()) {
        setShowProxyModal(true);
      }
      const timeMs = Math.round(performance.now() - startTime);
      const isTimeout = timedOut || err?.name === 'AbortError';

      setLiveResponse({
        status: null,
        statusText: isTimeout ? 'No response' : 'Request failed',
        timeMs,
        sizeBytes: 0,
        body: isTimeout
          ? 'No response after 15 seconds.'
          : 'The browser could not complete this request. From JavaScript, CORS, DNS, a dropped connection and an ad blocker all look the same. Open the browser console (F12) to see the exact reason.',
        isError: true,
        errorType: isTimeout ? 'timeout' : 'network',
        urlRequested: targetUrl,
      });
    } finally {
      if (activeRequestControllerRef.current === controller) {
        activeRequestControllerRef.current = null;
        setIsLoading(false);
        explorerActions.setIsRunning(false);
      }
    }
  };

  // Send Live HTTP Request via Fetchly Proxy (C3: enforced key safety)
  const handleExecuteProxy = async () => {
    const isAuthNone = typeof api.auth === 'string' && api.auth.trim().toLowerCase() === 'none';
    const requestUrl = editableUrl || api.test_url;
    const hasKeyInUrl = customKey.trim().length > 0 && (requestUrl?.includes(customKey.trim()) || false);
    if (!PROXY_READY || !PROXY_URL || !isAuthNone || hasKeyInUrl || Boolean(customKey.trim()) || !requestUrl) return;
    if (!requestUrl) return;

    setShowProxyModal(false);
    setActiveView('try');
    setIsLoading(true);
    explorerActions.setIsRunning(true);
    setLiveResponse(null);
    const startTime = performance.now();

    let targetUrl = requestUrl.replace(/ /g, '%20');
    if (customKey.trim()) {
      targetUrl = targetUrl.replace('{KEY}', encodeURIComponent(customKey.trim()));
    } else if (targetUrl.includes('{KEY}') || isKey) {
      triggerKeyAlert(api);
    }

    const proxyTargetUrl = `${PROXY_URL}?url=${encodeURIComponent(targetUrl)}`;

    let timedOut = false;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 15000);

    try {
      const res = await fetch(proxyTargetUrl, {
        method: 'GET',
        headers: {
          Accept: 'application/json',
        },
        signal: controller.signal,
      });
      clearTimeout(timeoutId);

      const timeMs = Math.round(performance.now() - startTime);
      const text = await res.text();
      setLiveResponse(
        buildProcessedResponse(res, text, timeMs, targetUrl, {
          isProxy: true,
          proxySuccessAfterDirectFailure: hadDirectFailure && res.ok,
        })
      );
    } catch (err: any) {
      clearTimeout(timeoutId);
      const timeMs = Math.round(performance.now() - startTime);
      const isTimeout = timedOut || err?.name === 'AbortError';

      setLiveResponse({
        status: null,
        statusText: isTimeout ? 'No response' : 'Request failed',
        timeMs,
        sizeBytes: 0,
        body: isTimeout
          ? 'No response after 15 seconds.'
          : 'The browser could not complete this request. From JavaScript, CORS, DNS, a dropped connection and an ad blocker all look the same. Open the browser console (F12) to see the exact reason.',
        isError: true,
        errorType: isTimeout ? 'timeout' : 'network',
        urlRequested: targetUrl,
        isProxy: true,
      });
    } finally {
      setIsLoading(false);
      explorerActions.setIsRunning(false);
    }
  };

  const currentSnippet = generateCodeSnippet('js', editableUrl || api.test_url || '', method);

  return (
    <div
      role="tabpanel"
      id={`panel-${api.id}`}
      aria-labelledby={`tab-${api.id}`}
      className="relative flex-1 h-full overflow-y-auto bg-[var(--exp-bg)] text-[var(--exp-text)] p-4 sm:p-8 dark-scroll"
    >
      {/* Top-Center Alert (Drops down smoothly from top, brand-colored bare icon, mobile optimized) */}
      {keyToast?.visible && (
        <aside
          role="alert"
          aria-live="assertive"
          className="alert-drop-down fixed top-3 sm:top-4 left-1/2 z-50 max-w-[92vw] sm:max-w-md w-auto shadow-[0_12px_36px_rgba(0,0,0,0.18)] dark:shadow-[0_12px_44px_rgba(0,0,0,0.6)] rounded-full border border-[var(--exp-border)] bg-[var(--exp-surface)]/95 text-[var(--exp-text)] py-2 sm:py-2.5 px-3.5 sm:px-4 flex items-center gap-2.5 sm:gap-3 backdrop-blur-xl select-none"
        >
          {/* Brand-Colored Key Icon (No background, brand identity color) */}
          <Key size={15} className="text-[var(--exp-accent)] shrink-0" />

          {/* Alert Content */}
          <div className="flex-1 min-w-0 pr-1">
            <span className="block text-[10px] sm:text-[11px] font-mono font-bold text-[var(--exp-accent)] uppercase tracking-wide">
              {keyToast.title}
            </span>
            <p className="text-[11px] sm:text-xs text-[var(--exp-text)] truncate mt-0.5 font-medium">
              {keyToast.message}
            </p>
          </div>

          {/* Dismiss button */}
          <button
            type="button"
            onClick={() => setKeyToast((prev) => (prev ? { ...prev, visible: false } : null))}
            className="p-1 rounded-full text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 flex-shrink-0 cursor-pointer border-0 bg-transparent"
            aria-label="Dismiss alert"
          >
            <X size={14} />
          </button>
        </aside>
      )}

      {isDetailLoading ? (
        <DetailSkeleton />
      ) : (
        <div className="max-w-none space-y-4 animate-in fade-in duration-300">
          {/* Top Header Row */}
          <div className={`${activeView === 'doc' ? 'flex' : 'hidden md:flex'} flex-col md:flex-row md:items-center md:justify-between gap-3 pb-1`}>
            <div className="space-y-1.5">
              <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-[11px] font-mono text-[var(--exp-muted)]">
                <a href="/" className="hover:text-[var(--exp-accent)] transition-colors">Home</a>
                <span aria-hidden="true">/</span>
                <a href="/explorer" className="hover:text-[var(--exp-accent)] transition-colors">Explorer</a>
                {api.category && (
                  <>
                    <span aria-hidden="true">/</span>
                    <a
                      href={`/categories/${api.category.toLowerCase().trim().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '')}`}
                      className="hover:text-[var(--exp-accent)] transition-colors"
                    >
                      {api.category}
                    </a>
                  </>
                )}
                <span aria-hidden="true">/</span>
                <span aria-current="page" className="text-[var(--exp-text)] font-semibold">{api.name}</span>
              </nav>
              <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
                <ApiBrandIcon api={api} />
                <h2 className="text-xl sm:text-3xl font-black tracking-tight text-[var(--exp-text)]">
                  {api.name}
                </h2>
                <span className="font-mono text-xs font-bold text-[var(--exp-accent)]">
                  {method}
                </span>
                {/* Mobile compact Try API button next to GET on the right */}
                <button
                  type="button"
                  disabled={!hasTestUrl || isLoading}
                  onClick={() => {
                    setActiveView('try');
                    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                    handleExecuteTryIt();
                  }}
                  className={`md:hidden ml-auto inline-flex items-center gap-1 font-semibold rounded-md transition-opacity duration-150 h-[24px] px-2 text-[11px] shrink-0 ${
                    !hasTestUrl
                      ? 'border border-[var(--exp-border)] text-[var(--exp-muted)] opacity-50 cursor-not-allowed bg-transparent'
                      : isLoading
                      ? 'bg-[var(--exp-surface-elevated)] text-[var(--exp-text)] opacity-80 cursor-wait border border-[var(--exp-border)]'
                      : 'bg-[var(--exp-surface-elevated)] text-[var(--exp-text)] hover:opacity-80 border border-[var(--exp-border)]'
                  }`}
                >
                  {isLoading ? (
                    <>
                      <RotateCw size={10} className="animate-spin" aria-hidden="true" />
                      <span>Running</span>
                    </>
                  ) : (
                    <>
                      <Play size={9} fill="currentColor" aria-hidden="true" />
                      <span>Try API</span>
                    </>
                  )}
                </button>
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold text-[var(--exp-text)]">
                  {isNoKey ? <ShieldCheck size={13} aria-hidden="true" /> : <Key size={13} aria-hidden="true" />}
                  <span>{authBadgeLabel}</span>
                </span>
              </div>

              {api.collections.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {api.collections.map((col) => (
                    <span
                      key={col}
                      className="text-[11px] font-mono font-semibold text-[var(--exp-accent)]"
                    >
                      #{col}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Header Action Buttons */}
            <div className="flex items-center gap-3 flex-shrink-0">
              <a
                href={`/compare?ids=${encodeURIComponent(api.id)}`}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                title="Compare this API with others"
              >
                <ArrowLeftRight size={13} aria-hidden="true" />
                <span>Compare</span>
              </a>

              {safeExternalHref(api.docs) && (
                <a
                  href={safeExternalHref(api.docs)!}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                >
                  <Globe size={13} aria-hidden="true" />
                  <span>Official Docs</span>
                  <ExternalLink size={12} aria-hidden="true" />
                </a>
              )}

              {/* Quick Switch to Playground / Try It */}
              <button
                type="button"
                disabled={!hasTestUrl || isLoading}
                onClick={() => {
                  const isDesktopSplit = typeof window !== 'undefined' && window.innerWidth >= 1280;
                  if (isDesktopSplit) {
                    if (activeView === 'ai') setActiveView('doc');
                    setTimeout(() => {
                      const runEl = document.getElementById('live-playground-run');
                      runEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 50);
                  } else {
                    setActiveView('try');
                    setTimeout(() => {
                      const runEl = document.getElementById('live-playground-run-mobile');
                      runEl?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }, 50);
                  }
                  handleExecuteTryIt();
                }}
                className={`hidden md:inline-flex items-center gap-1.5 font-semibold rounded-md transition-opacity duration-150 ${
                  !hasTestUrl
                    ? 'border border-[var(--exp-border)] text-[var(--exp-muted)] opacity-50 cursor-not-allowed bg-transparent h-[28px] px-2.5 text-xs'
                    : isLoading
                    ? 'bg-[var(--exp-surface-elevated)] text-[var(--exp-text)] opacity-80 cursor-wait border border-[var(--exp-border)] h-[28px] px-2.5 text-xs'
                    : 'bg-[var(--exp-surface-elevated)] text-[var(--exp-text)] hover:opacity-80 border border-[var(--exp-border)] h-[28px] px-2.5 text-xs'
                }`}
              >
                {isLoading ? (
                  <>
                    <RotateCw size={11} className="animate-spin" aria-hidden="true" />
                    <span>Running...</span>
                  </>
                ) : (
                  <>
                    <Play size={10} fill="currentColor" aria-hidden="true" />
                    <span>Try API</span>
                  </>
                )}
              </button>

              {onOpenHelp && (
                <button
                  type="button"
                  onClick={() => {
                    if (typeof window !== 'undefined') {
                      window.dispatchEvent(new CustomEvent('fetchly:close-assistant'));
                    }
                    onOpenHelp();
                  }}
                  data-help-trigger="true"
                  aria-label="Explorer Guide & Help"
                  title="Explorer Guide & Help"
                  className="hidden md:inline-flex items-center justify-center p-1 text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 cursor-pointer bg-transparent border-0 rounded"
                >
                  <HelpCircle size={15} aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          {/* View Switcher: Documentation & Live Run + Build with Fetchly AI (Desktop); 3 tabs on Tablet */}
          <div className="hidden md:flex items-center gap-3 sm:gap-6 border-b border-[var(--exp-border)] text-xs sm:text-sm font-mono overflow-x-auto">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setActiveView('doc');
                if (typeof window !== 'undefined') {
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }
              }}
              className={`pb-2.5 sm:pb-3 flex items-center gap-1.5 sm:gap-2 border-b-2 font-bold transition-colors duration-150 whitespace-nowrap ${
                isLoading ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''
              } ${
                activeView === 'doc' || (activeView === 'try' && typeof window !== 'undefined' && window.innerWidth >= 1280)
                  ? 'border-[var(--exp-accent)] text-[var(--exp-accent)]'
                  : 'border-transparent text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
              }`}
            >
              <BookOpen size={14} className="flex-shrink-0" />
              <span className="xl:hidden">Documentation &amp; Reference</span>
              <span className="hidden xl:inline">Documentation &amp; Live Run</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => setActiveView('try')}
              className={`xl:hidden pb-2.5 sm:pb-3 flex items-center gap-1.5 sm:gap-2 border-b-2 font-bold transition-colors duration-150 whitespace-nowrap ${
                isLoading ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''
              } ${
                activeView === 'try'
                  ? 'border-[var(--exp-accent)] text-[var(--exp-accent)]'
                  : 'border-transparent text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
              }`}
            >
              <Play size={12} fill="currentColor" className="flex-shrink-0" />
              <span>Playground</span>
              <span className="hidden sm:inline">&amp; Live Run</span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => setActiveView('ai')}
              className={`pb-2.5 sm:pb-3 flex items-center gap-1.5 sm:gap-2 border-b-2 font-bold transition-colors duration-150 whitespace-nowrap ${
                isLoading ? 'opacity-40 cursor-not-allowed pointer-events-none' : ''
              } ${
                activeView === 'ai'
                  ? 'border-[var(--exp-accent)] text-[var(--exp-accent)]'
                  : 'border-transparent text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
              }`}
            >
              <img
                src={logoSrc}
                alt=""
                className={`w-4 h-4 rounded-sm object-contain flex-shrink-0 transition-all duration-150 ${
                  activeView === 'ai' ? 'grayscale-0 opacity-100' : 'grayscale opacity-70'
                }`}
              />
              <span>Build with Fetchly AI</span>
            </button>
          </div>

        {/* ----------------- VIEW 1: DOCUMENTATION & LIVE RUN (SIDE-BY-SIDE ON XL) ----------------- */}
        <div className={`${activeView === 'doc' ? 'block' : activeView === 'try' ? 'hidden xl:block' : 'hidden'} animate-fadeIn`}>
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-8 items-start">
            {/* Left Column: Full Documentation & Reference (Natural full-page scroll) */}
            <div className="xl:col-span-7 space-y-8 min-w-0">
              {/* Developer Insights & Documentation Content */}
            <div className="space-y-6 text-sm font-sans">
              {/* What this API delivers */}
              <div className="space-y-1.5">
                <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  What this API delivers
                </span>
                <p className="text-[var(--exp-text)] leading-relaxed font-medium text-sm sm:text-base">
                  {insights.whatItDoes}
                </p>
              </div>

              {/* Response structure */}
              <div className="space-y-1.5">
                <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  Response Payload Format
                </span>
                <p className="font-mono text-xs sm:text-sm text-[var(--exp-accent)] font-bold py-0.5">
                  {insights.responseFormat}
                </p>
              </div>

              {/* How to query & use this endpoint */}
              <div className="space-y-2.5">
                <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  How to query & use this endpoint
                </span>
                <div className="space-y-2 text-xs sm:text-sm text-[var(--exp-text)] font-medium">
                  {insights.howToUse.map((step, idx) => (
                    <div key={idx} className="flex items-start gap-2.5 py-0.5">
                      <span className="font-mono text-[var(--exp-accent)] font-bold select-none flex-shrink-0">
                        {idx + 1}.
                      </span>
                      <p className="leading-relaxed">{step}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Documented Parameters (Official Reference) */}
              {insights.parameters && insights.parameters.length > 0 && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                      Documented Parameters (Official Reference)
                    </span>
                    <span className="text-xs font-mono text-[var(--exp-accent)] font-bold">
                      {insights.parameters.length} parameters documented
                    </span>
                  </div>

                  <div className="overflow-x-auto dark-scroll -mx-4 px-4 sm:mx-0 sm:px-0">
                    <table className="w-full text-left text-xs sm:text-sm font-sans min-w-[660px]">
                      <thead className="text-[var(--exp-text)] font-mono border-b border-[var(--exp-border)]">
                        <tr>
                          <th className="py-2.5 pr-4 font-bold whitespace-nowrap">Parameter</th>
                          <th className="py-2.5 pr-4 font-bold whitespace-nowrap">Type</th>
                          <th className="py-2.5 pr-4 font-bold whitespace-nowrap">Placement</th>
                          <th className="py-2.5 pr-4 font-bold whitespace-nowrap">Required</th>
                          <th className="py-2.5 pr-4 font-bold min-w-[240px]">Description</th>
                          <th className="py-2.5 font-bold text-right whitespace-nowrap">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[var(--exp-border)]">
                        {insights.parameters.map((param) => {
                          const isQuery = param.in === 'query';
                          return (
                            <tr key={param.name} className="hover:text-[var(--exp-accent)] transition-colors">
                              <td className="py-2.5 pr-4 font-mono text-[var(--exp-accent)] font-bold whitespace-nowrap">
                                {param.name}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-[var(--exp-muted)] text-xs font-semibold whitespace-nowrap">
                                {param.type}
                              </td>
                              <td className="py-2.5 pr-4 font-mono text-xs whitespace-nowrap">
                                {/* Clean text-only placement (no border, no boxed background) */}
                                <span
                                  className={`font-bold uppercase tracking-wider text-xs whitespace-nowrap ${
                                    isQuery ? 'text-[var(--exp-accent)]' : 'text-[var(--exp-text)]'
                                  }`}
                                >
                                  {param.in}
                                </span>
                              </td>
                              <td className="py-2.5 pr-4 text-xs font-mono whitespace-nowrap">
                                {param.required ? (
                                  <span className="text-[var(--syn-number)] font-bold">required</span>
                                ) : (
                                  <span className="text-[var(--exp-muted)] font-semibold">optional</span>
                                )}
                              </td>
                              <td className="py-2.5 pr-4 text-[var(--exp-text)] min-w-[240px] font-medium">
                                <p className="leading-relaxed">{param.description}</p>
                                {param.allowedValues && param.allowedValues.length > 0 && (
                                  <div className="flex flex-wrap items-center gap-1 mt-1.5">
                                    <span className="text-xs text-[var(--exp-muted)] font-semibold select-none">Options:</span>
                                    {param.allowedValues.map((val) => (
                                      <code
                                        key={val}
                                        className="px-1.5 py-0.2 rounded bg-[var(--exp-surface)] text-xs text-[var(--exp-accent)] font-mono font-bold border border-[var(--exp-border)]"
                                      >
                                        {val}
                                      </code>
                                    ))}
                                  </div>
                                )}
                              </td>
                              <td className="py-2.5 text-right flex-shrink-0 whitespace-nowrap">
                                {isQuery ? (
                                  <button
                                    type="button"
                                    onClick={() => handleAddOrUpdateParam(param.name, param.defaultValue || '')}
                                    className="text-xs sm:text-sm font-mono text-[var(--exp-accent)] font-bold hover:underline whitespace-nowrap"
                                    title={`Inject ?${param.name}=${param.defaultValue || ''} into playground`}
                                  >
                                    + Test in Playground
                                  </button>
                                ) : (
                                  <span className="text-xs font-mono text-[var(--exp-muted)] font-semibold px-1.5 py-0.5 select-none whitespace-nowrap">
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
                <div className="space-y-2.5">
                  <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                    Ready-to-run example queries
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {insights.exampleQueries.map((ex, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => {
                          handleUrlInputChange(ex.query);
                          setActiveView('try');
                        }}
                        className="px-3 py-1.5 text-xs sm:text-sm font-mono font-bold rounded bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[var(--exp-text)] hover:text-[var(--exp-accent)] hover:border-[var(--exp-accent)] transition-colors duration-150"
                        title={ex.description}
                      >
                        {ex.label}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* What you can build with it */}
              <div className="space-y-2.5">
                <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  What you can build with it
                </span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs sm:text-sm font-medium">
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
              <div className="space-y-2.5">
                <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  Primary data attributes & fields
                </span>
                <div className="overflow-x-auto dark-scroll -mx-4 px-4 sm:mx-0 sm:px-0">
                  <table className="w-full text-left text-xs sm:text-sm font-sans min-w-[520px]">
                    <thead className="text-[var(--exp-text)] font-mono border-b border-[var(--exp-border)]">
                      <tr>
                        <th className="py-2.5 pr-4 font-bold whitespace-nowrap">Field</th>
                        <th className="py-2.5 pr-4 font-bold whitespace-nowrap">Type</th>
                        <th className="py-2.5 font-bold min-w-[200px]">Description</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--exp-border)]">
                      {insights.keyFields.map((field) => (
                        <tr key={field.name} className="hover:text-[var(--exp-accent)] transition-colors">
                          <td className="py-2.5 pr-4 font-mono text-[var(--exp-accent)] font-bold whitespace-nowrap">
                            {field.name}
                          </td>
                          <td className="py-2.5 pr-4 font-mono text-[var(--exp-muted)] text-xs font-semibold whitespace-nowrap">
                            {field.type}
                          </td>
                          <td className="py-2.5 text-[var(--exp-text)] font-medium min-w-[200px]">
                            {field.description}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Authentication Guide (Displayed when API requires key or service) */}
            {!isNoKey && (
              <div className="space-y-3">
                <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  Authentication Guide
                </span>

                <div className="font-sans text-xs sm:text-sm divide-y divide-[var(--exp-border)] border-t border-b border-[var(--exp-border)]">
                  {api.key_in && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                      <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Key Placement</span>
                      <span className="sm:col-span-2 font-mono text-[var(--exp-text)] font-medium">
                        {api.key_in === 'header' ? 'HTTP Header' : 'Query Parameter (?key=...)'}
                      </span>
                    </div>
                  )}

                  {api.key_name && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                      <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Parameter Name</span>
                      <span className="sm:col-span-2 font-mono text-[var(--exp-text)] font-medium">
                        {api.key_name}
                      </span>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                    <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Credit Card Required</span>
                    <span className="sm:col-span-2 font-mono text-[var(--exp-text)] font-medium">
                      {api.key_card_required === true
                        ? 'Yes'
                        : api.key_card_required === false
                        ? 'No (100% Free tier)'
                        : 'Not specified'}
                    </span>
                  </div>

                  {api.free_limit && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                      <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Free Tier Quota</span>
                      <span className="sm:col-span-2 font-mono text-[var(--exp-text)] font-medium">
                        {api.free_limit}
                      </span>
                    </div>
                  )}

                  {safeExternalHref(api.key_signup_url) && (
                    <div className="py-2.5">
                      <a
                        href={safeExternalHref(api.key_signup_url)!}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[var(--exp-accent)] hover:underline font-bold"
                      >
                        <span>Get API key from provider developer portal</span>
                        <ExternalLink size={13} aria-hidden="true" />
                      </a>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Specifications & Policy Table */}
            <div className="space-y-3">
              <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                API Specifications & Policy
              </span>

              <div className="font-sans text-xs sm:text-sm divide-y divide-[var(--exp-border)] border-t border-b border-[var(--exp-border)]">
                <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                  <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">CORS Support</span>
                  <span className="sm:col-span-2 font-mono text-[var(--exp-text)] font-medium">
                    {api.cors_expected === true
                      ? 'Yes (Browser friendly)'
                      : api.cors_expected === false
                      ? 'No (Backend server required)'
                      : 'Unverified'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                  <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Audit Status</span>
                  <span className="sm:col-span-2 font-mono uppercase text-[var(--exp-accent)] font-bold">
                    {api.status || 'unverified'}
                  </span>
                </div>

                {api.note && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5">
                    <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Developer Note</span>
                    <span className="sm:col-span-2 text-[var(--exp-text)] leading-relaxed font-medium">
                      {api.note}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Rate Limits, Quota & Cache Expiry (Single Catalog Source of Truth) */}
            {(() => {
              const limitMeta = getRateLimitMetadata(api);
              const safeSourceUrl = safeExternalHref(limitMeta.sourceUrl);
              return (
                <div className="space-y-3">
                  <span className="block text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                    Rate Limits, Quota & Cache
                  </span>

                  <div className="font-sans text-xs sm:text-sm divide-y divide-[var(--exp-border)] border-t border-b border-[var(--exp-border)]">
                    <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5 gap-1">
                      <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Rate Limit</span>
                      <span className={`sm:col-span-2 font-mono ${limitMeta.hasDocumentedLimit ? 'text-[var(--exp-text)] font-medium' : 'text-[var(--exp-muted)]'}`}>
                        {limitMeta.rateLimitLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5 gap-1">
                      <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Daily / Monthly Quota</span>
                      <span className={`sm:col-span-2 font-mono ${limitMeta.quotaLabel !== 'Not published by provider' ? 'text-[var(--exp-text)] font-medium' : 'text-[var(--exp-muted)]'}`}>
                        {limitMeta.quotaLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5 gap-1">
                      <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Reset Window</span>
                      <span className={`sm:col-span-2 font-mono ${limitMeta.resetLabel !== 'Not published by provider' ? 'text-[var(--exp-text)] font-medium' : 'text-[var(--exp-muted)]'}`}>
                        {limitMeta.resetLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5 gap-1">
                      <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Scope</span>
                      <span className={`sm:col-span-2 font-mono ${limitMeta.scopeLabel !== 'Not published by provider' ? 'text-[var(--exp-text)] font-medium' : 'text-[var(--exp-muted)]'}`}>
                        {limitMeta.scopeLabel}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5 gap-1">
                      <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Cache Expiry</span>
                      <span className={`sm:col-span-2 font-mono ${limitMeta.hasDocumentedCache ? 'text-[var(--exp-text)] font-medium' : 'text-[var(--exp-muted)]'}`}>
                        {limitMeta.cacheLabel}
                      </span>
                    </div>

                    {limitMeta.note && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5 gap-1">
                        <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Limit Notes</span>
                        <span className="sm:col-span-2 text-[var(--exp-text)] leading-relaxed font-medium">
                          {limitMeta.note}
                        </span>
                      </div>
                    )}

                    {(safeSourceUrl || limitMeta.lastVerifiedAt) && (
                      <div className="grid grid-cols-1 sm:grid-cols-3 py-2.5 gap-1">
                        <span className="text-[var(--exp-text)] font-bold uppercase tracking-wider">Source & Verified</span>
                        <span className="sm:col-span-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-[var(--exp-muted)]">
                          {safeSourceUrl && (
                            <a
                              href={safeSourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[var(--exp-accent)] hover:underline font-semibold"
                            >
                              <span>Provider rate-limit docs</span>
                              <ExternalLink size={12} aria-hidden="true" />
                            </a>
                          )}
                          {limitMeta.lastVerifiedAt && (
                            <span>Verified {limitMeta.lastVerifiedAt}</span>
                          )}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* Integration Example (JavaScript) */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  Quickstart Integration (JavaScript)
                </span>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(currentSnippet);
                      setCopiedCode(true);
                      setTimeout(() => setCopiedCode(false), 2000);
                    } catch {
                      // ignore
                    }
                  }}
                  className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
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
                  {currentSnippet}
                </pre>
              </div>
            </div>

            {/* Related APIs in same category */}
            {(() => {
              const catSlug = (api.category || 'Other')
                .toLowerCase()
                .trim()
                .replace(/&/g, 'and')
                .replace(/[^a-z0-9]+/g, '-')
                .replace(/^-+|-+$/g, '');
              const related = Object.values(apis)
                .filter((item) => item.category === api.category && item.id !== api.id)
                .slice(0, 5);
              if (related.length === 0) return null;
              return (
                <div className="pt-5 border-t border-[var(--exp-border)] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--exp-text)]">
                      Related {api.category} APIs
                    </span>
                    <a
                      href={`/categories/${catSlug}`}
                      className="text-xs font-medium text-[var(--exp-accent)] hover:underline"
                    >
                      All {api.category} APIs
                    </a>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {related.map((rel) => (
                      <a
                        key={rel.id}
                        href={`/explorer/${rel.id}`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] text-xs font-medium text-[var(--exp-text)] hover:border-[var(--exp-accent)] hover:text-[var(--exp-accent)] transition-colors"
                      >
                        <span>{rel.name}</span>
                      </a>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Documentation Bottom Links: Compare & Suggestions (Only under Documentation) */}
            <div className="pt-6 pb-2 border-t border-[var(--exp-border)] flex items-center gap-3 text-xs text-[var(--exp-muted)] font-sans flex-wrap">
              <a
                href={`/compare?ids=${encodeURIComponent(api.id)}`}
                className="hover:text-[var(--exp-text)] transition-colors duration-150 underline underline-offset-4"
              >
                Compare
              </a>
              <span aria-hidden="true" className="opacity-40">·</span>
              <a
                href="/submit"
                className="hover:text-[var(--exp-text)] transition-colors duration-150 underline underline-offset-4"
              >
                Suggest an API
              </a>
              <span aria-hidden="true" className="opacity-40">·</span>
              <a
                href={`/contact?topic=bug&api=${encodeURIComponent(api.name)}&id=${encodeURIComponent(api.id)}`}
                className="hover:text-[var(--exp-text)] transition-colors duration-150 underline underline-offset-4"
              >
                Report a problem with this API
              </a>
            </div>

            {/* Mobile/Tablet link to switch to Playground (no border, no box) */}
            <div className="xl:hidden pt-2">
              <button
                type="button"
                onClick={() => {
                  setActiveView('try');
                  if (hasTestUrl && !liveResponse) handleExecuteTryIt();
                }}
                className="group inline-flex items-center gap-2 text-xs font-semibold text-[var(--exp-text)] hover:text-[var(--exp-accent)] transition-colors duration-150 cursor-pointer bg-transparent border-0 p-0"
              >
                <Play size={11} fill="currentColor" className="text-[var(--exp-accent)]" />
                <span className="border-b border-[var(--exp-border)] group-hover:border-[var(--exp-accent)] pb-0.5 transition-colors">
                  Open Playground
                </span>
                <span aria-hidden="true" className="transition-transform duration-150 group-hover:translate-x-0.5">→</span>
              </button>
            </div>
          </div>

          {/* Right Column: Live Interactive Playground (Sticky & independently scrollable on hover, no visible scrollbar) */}
          <div
            id="playground-column"
            className="hidden xl:block xl:col-span-5 xl:sticky xl:top-4 xl:max-h-[calc(100vh-110px)] xl:overflow-y-auto space-y-4 min-w-0 pb-6 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            <div className="flex items-center justify-between border-b border-[var(--exp-border)] pb-2.5">
              <div className="flex items-center gap-2">
                <Play size={12} fill="currentColor" className="text-[var(--exp-accent)]" />
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  Live Playground
                </span>
              </div>
              <span className="text-[11px] font-mono text-[var(--exp-accent)] font-bold">
                Side-by-Side Sandbox
              </span>
            </div>

            {/* Endpoint URL Bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--exp-text)]">
                  Request Endpoint
                </span>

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
                    <>
                      <button
                        type="button"
                        onClick={handleCopyShareLink}
                        className="inline-flex items-center gap-1.5 text-xs text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                        aria-label="Copy share link"
                      >
                        {copiedLink ? (
                          <>
                            <Check size={13} className="text-[var(--exp-accent)]" aria-hidden="true" />
                            <span aria-live="polite" className="text-[var(--exp-accent)] font-medium">Copied</span>
                          </>
                        ) : (
                          <>
                            <Share2 size={13} aria-hidden="true" />
                            <span aria-live="polite">Copy link</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={handleCopyUrl}
                        className="inline-flex items-center gap-1.5 text-xs text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                      >
                        {copiedUrl ? (
                          <>
                            <Check size={13} className="text-[var(--exp-accent)]" />
                            <span className="text-[var(--exp-accent)]">Copied!</span>
                          </>
                        ) : (
                          <>
                            <Copy size={13} aria-hidden="true" />
                            <span>Copy URL</span>
                          </>
                        )}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] p-2 sm:p-2.5 flex items-center gap-2">
                <span className="px-1 text-xs font-mono font-semibold text-[var(--exp-accent)] select-none flex-shrink-0">
                  {method}
                </span>
                <input
                  type="text"
                  value={editableUrl}
                  onChange={(e) => handleUrlInputChange(e.target.value)}
                  placeholder="https://api.example.com/v1/..."
                  className="flex-1 bg-transparent border-0 font-mono text-xs text-[var(--exp-text)] focus:outline-none placeholder-[var(--exp-muted)]/50"
                />
              </div>

              {/* Mixed Content Warning */}
              {typeof window !== 'undefined' &&
                window.location.protocol === 'https:' &&
                editableUrl.trim().toLowerCase().startsWith('http://') && (
                  <div className="flex items-center gap-1.5 text-xs text-[var(--syn-number)]">
                    <AlertTriangle size={13} aria-hidden="true" />
                    <span>This URL is not HTTPS, so browsers block it from a secure page.</span>
                  </div>
                )}
            </div>

            {/* Query Parameters Box */}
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
                      <button
                        type="button"
                        onClick={handleAddParam}
                        className="text-[var(--exp-accent)] hover:underline font-medium"
                      >
                        + Add Param
                      </button>
                    </div>
                  ) : (
                    <div className="space-y-1.5">
                      {paramsList.map((param) => (
                        <div key={param.id} className="flex items-center gap-2 font-mono text-xs">
                          <input
                            type="text"
                            value={param.key}
                            onChange={(e) => handleParamChange(param.id, 'key', e.target.value)}
                            placeholder="key"
                            className="w-1/3 px-2 py-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)] text-[var(--exp-text)] focus:outline-none focus:border-[var(--exp-accent)]"
                          />
                          <span className="text-[var(--exp-muted)]">=</span>
                          <input
                            type="text"
                            value={param.value}
                            onChange={(e) => handleParamChange(param.id, 'value', e.target.value)}
                            placeholder="value"
                            className="flex-1 px-2 py-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)] text-[var(--exp-text)] focus:outline-none focus:border-[var(--exp-accent)]"
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveParam(param.id)}
                            className="p-1 text-[var(--exp-muted)] hover:text-[var(--exp-muted)] transition-colors duration-150 rounded"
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

            {/* Optional Custom API Key Input */}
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
                  <div className="p-3 rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] flex flex-col gap-2 text-xs">
                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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
                    </div>
                    <p className="text-[11px] text-[var(--exp-muted)] font-sans">
                      Your key stays in this tab. It is sent only to the API.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Ready Code Snippet & Models Box */}
            <ExplorerCodeAndModelBox
              api={api}
              method={method}
              editableUrl={editableUrl}
              snippetTab={snippetTab}
              setSnippetTab={setSnippetTab}
              modelSubTab={modelSubTab}
              setModelSubTab={setModelSubTab}
              modelData={modelsCache[api.id]}
              isLoadingModel={isLoadingModel}
              copiedCode={copiedCode}
              onCopy={handleCopyCode}
              productionMode={productionCodeMode}
              onToggleProduction={() => setProductionCodeMode((v) => !v)}
              maxCodeHeight="max-h-60"
              liveResponse={liveResponse}
            />

            {/* Big Send Request Trigger Button */}
            <div id="live-playground-run" className="scroll-mt-4">
              {!hasTestUrl ? (
                <button
                  type="button"
                  disabled
                  className="w-full justify-center border border-[var(--exp-border)] text-[var(--exp-muted)] opacity-50 cursor-not-allowed bg-transparent rounded-[10px] h-[36px] text-[14px] font-semibold inline-flex items-center gap-2.5"
                >
                  Send Live Request
                </button>
              ) : isLoading ? (
                <Button variant="accent" size="sm" className="w-full justify-center gap-2.5 opacity-80 cursor-wait" disabled>
                  <RotateCw size={14} className="animate-spin" aria-hidden="true" />
                  <span>Sending…</span>
                </Button>
              ) : (
                <Button variant="accent" size="sm" className="w-full justify-center gap-2.5" onClick={() => handleExecuteTryIt()}>
                  <Play size={12} fill="currentColor" aria-hidden="true" />
                  <span>Send Live Request</span>
                </Button>
              )}
            </div>

            {/* Live Response Output Panel */}
            <div data-live-response-anchor="true" className="space-y-4 pt-1 scroll-mt-24">
              {isLoading || liveResponse ? (
                <ExplorerResponsePanel
                  api={api}
                  response={liveResponse}
                  isLoading={isLoading}
                  onClear={() => {
                    setLiveResponse(null);
                    setHadDirectFailure(false);

    if (typeof window !== 'undefined' && snap.activeTab) {
      try {
        const savedView = window.sessionStorage.getItem(`fetchly_ai_active_view_v1:${snap.activeTab}`);
        setActiveView(savedView === 'ai' ? 'ai' : 'doc');
      } catch {
        setActiveView('doc');
      }
    }
                  }}
                  onSendViaProxy={
                    PROXY_READY && (typeof api.auth === 'string' && api.auth.trim().toLowerCase() === 'none') && !customKey.trim()
                      ? () => setShowProxyModal(true)
                      : undefined
                  }
                  onResetUrl={api.test_url ? handleResetUrl : undefined}
                />
              ) : (
                <div className="rounded-lg border border-dashed border-[var(--exp-border)] p-6 flex flex-col items-center justify-center text-center bg-transparent min-h-[200px]">
                  <Play size={24} className="text-[var(--exp-muted)] mb-2" />
                  <h4 className="text-xs font-semibold text-[var(--exp-text)]">Live Response Sandbox</h4>
                  <p className="text-[11px] text-[var(--exp-muted)] mt-1 max-w-xs leading-relaxed">
                    Click <strong>Send Live Request</strong> to fire an HTTP request and inspect the response directly beside the documentation.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

        {/* ----------------- VIEW 3: DEDICATED BUILD WITH AI WORKSPACE ----------------- */}
        {activeView === 'ai' && (
          <div className="animate-fadeIn mb-8">
            <ExplorerAiCodePanel
              api={api}
              method={method}
              editableUrl={editableUrl}
              tsSchema={modelsCache[api.id]?.ts}
              sampleJson={modelsCache[api.id]?.sample}
              liveResponse={liveResponse}
            />
          </div>
        )}

        {/* ----------------- VIEW 2: SPLIT PLAYGROUND & LIVE RUN (SMALL SCREENS < xl ONLY) ----------------- */}
        {activeView === 'try' && (
          <div className="xl:hidden grid grid-cols-1 lg:grid-cols-2 gap-6 items-start animate-fadeIn">
            {/* Left Column: Request & Code Builder */}
            <div className="space-y-4">
              {/* Endpoint URL Bar */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
                    Request Endpoint
                  </span>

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
                      <>
                        <button
                          type="button"
                          onClick={handleCopyShareLink}
                          className="inline-flex items-center gap-1.5 text-xs text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
                          aria-label="Copy share link"
                        >
                          {copiedLink ? (
                            <>
                              <Check size={13} className="text-[var(--exp-accent)]" aria-hidden="true" />
                              <span aria-live="polite" className="text-[var(--exp-accent)] font-medium">Copied</span>
                            </>
                          ) : (
                            <>
                              <Share2 size={13} aria-hidden="true" />
                              <span aria-live="polite">Copy link</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleCopyUrl}
                          className="inline-flex items-center gap-1.5 text-xs text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150"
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
                      </>
                    )}
                  </div>
                </div>

                <div className="rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] p-2 sm:p-2.5 flex items-center gap-2">
                  <span className="px-1 text-xs font-mono font-semibold text-[var(--exp-accent)] select-none flex-shrink-0">
                    {method}
                  </span>
                  <input
                    type="text"
                    value={editableUrl}
                    onChange={(e) => handleUrlInputChange(e.target.value)}
                    placeholder="https://api.example.com/v1/..."
                    className="flex-1 bg-transparent border-0 font-mono text-xs text-[var(--exp-text)] focus:outline-none placeholder-[var(--exp-muted)]/50"
                  />
                </div>

                {/* Mixed Content Warning */}
                {typeof window !== 'undefined' &&
                  window.location.protocol === 'https:' &&
                  editableUrl.trim().toLowerCase().startsWith('http://') && (
                    <div className="flex items-center gap-1.5 text-xs text-[var(--syn-number)]">
                      <AlertTriangle size={13} aria-hidden="true" />
                      <span>This URL is not HTTPS, so browsers block it from a secure page.</span>
                    </div>
                  )}
              </div>

              {/* Query Parameters Box */}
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
                        <button
                          type="button"
                          onClick={handleAddParam}
                          className="text-[var(--exp-accent)] hover:underline font-medium"
                        >
                          + Add Param
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        {paramsList.map((param) => (
                          <div key={param.id} className="flex items-center gap-2 font-mono text-xs">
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
                              className="p-1 text-[var(--exp-muted)] hover:text-[var(--exp-muted)] transition-colors duration-150 rounded"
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

              {/* Optional Custom API Key Input */}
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
                    <div className="p-3 rounded border border-[var(--exp-border)] bg-[var(--exp-surface)] flex flex-col gap-2 text-xs">
                      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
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
                      </div>
                      <p className="text-[11px] text-[var(--exp-muted)] font-sans">
                        Your key stays in this tab. It is sent only to the API.
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* Ready Code Snippet & Models Box */}
              <ExplorerCodeAndModelBox
                api={api}
                method={method}
                editableUrl={editableUrl}
                snippetTab={snippetTab}
                setSnippetTab={setSnippetTab}
                modelSubTab={modelSubTab}
                setModelSubTab={setModelSubTab}
                modelData={modelsCache[api.id]}
                isLoadingModel={isLoadingModel}
                copiedCode={copiedCode}
                onCopy={handleCopyCode}
                productionMode={productionCodeMode}
                onToggleProduction={() => setProductionCodeMode((v) => !v)}
                maxCodeHeight="max-h-80"
                liveResponse={liveResponse}
              />

              {/* Big Send Request Trigger Button */}
              {!hasTestUrl ? (
                <button
                  type="button"
                  disabled
                  className="w-full justify-center border border-[var(--exp-border)] text-[var(--exp-muted)] opacity-50 cursor-not-allowed bg-transparent rounded-[10px] h-[36px] text-[14px] font-semibold inline-flex items-center gap-2.5"
                >
                  Send Live Request
                </button>
              ) : isLoading ? (
                <Button variant="accent" size="sm" className="w-full justify-center gap-2.5 opacity-80 cursor-wait" disabled>
                  <RotateCw size={14} className="animate-spin" aria-hidden="true" />
                  <span>Sending…</span>
                </Button>
              ) : (
                <Button variant="accent" size="sm" className="w-full justify-center gap-2.5" onClick={() => handleExecuteTryIt()}>
                  <Play size={12} fill="currentColor" aria-hidden="true" />
                  <span>Send Live Request</span>
                </Button>
              )}
            </div>

            {/* Right Column: Live Response Run */}
            <div data-live-response-anchor="true" className="space-y-4 scroll-mt-24">
              {isLoading || liveResponse ? (
                <ExplorerResponsePanel
                  api={api}
                  response={liveResponse}
                  isLoading={isLoading}
                  onClear={() => {
                    setLiveResponse(null);
                    setHadDirectFailure(false);

    if (typeof window !== 'undefined' && snap.activeTab) {
      try {
        const savedView = window.sessionStorage.getItem(`fetchly_ai_active_view_v1:${snap.activeTab}`);
        setActiveView(savedView === 'ai' ? 'ai' : 'doc');
      } catch {
        setActiveView('doc');
      }
    }
                  }}
                  onSendViaProxy={
                    PROXY_READY && (typeof api.auth === 'string' && api.auth.trim().toLowerCase() === 'none') && !customKey.trim()
                      ? () => setShowProxyModal(true)
                      : undefined
                  }
                  onResetUrl={api.test_url ? handleResetUrl : undefined}
                />
              ) : (
                <div className="rounded-lg border border-dashed border-[var(--exp-border)] p-8 sm:p-12 flex flex-col items-center justify-center text-center bg-transparent min-h-[380px]">
                  <Play size={32} className="text-[var(--exp-muted)] mb-3" />
                  <h4 className="text-sm font-semibold text-[var(--exp-text)]">Live Response Sandbox</h4>
                  <p className="text-xs text-[var(--exp-muted)] mt-1.5 max-w-sm leading-relaxed">
                    Click <strong>Send Live Request</strong> on the left to fire a real HTTP request and inspect the live response body, HTTP status, and latency right here side-by-side.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                    setActiveView('try');
                    if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
                    handleExecuteTryIt();
                  }}
                    className="mt-4 px-3.5 py-1.5 text-xs font-mono font-medium rounded border border-[var(--exp-border)] text-[var(--exp-text)] hover:text-[var(--exp-text)] hover:border-[var(--exp-border)] transition-colors duration-150"
                  >
                    Run Sample Request
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
      )}

      {/* Fetchly Proxy Opt-in Modal (C3: never rendered when final URL contains typed key or API auth is not none) */}
      {showProxyModal && (typeof api.auth === 'string' && api.auth.trim().toLowerCase() === 'none') && !customKey.trim() && (
        <div
          className={`fixed inset-0 z-50 flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-150 select-none overscroll-none touch-none ${
            snap.theme === 'dark' ? 'bg-black/80' : 'bg-black/40'
          }`}
          role="dialog"
          aria-modal="true"
          aria-labelledby="proxy-modal-title"
          onClick={() => setShowProxyModal(false)}
          onWheel={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
          onTouchMove={(e) => {
            e.stopPropagation();
            e.preventDefault();
          }}
        >
          <div
            className={`relative w-full max-w-sm rounded-3xl p-6 sm:p-7 text-center space-y-4 transition-colors duration-150 ${
              snap.theme === 'dark'
                ? 'bg-[#0a0a0a] text-white border border-white/10 shadow-[0_30px_100px_rgba(0,0,0,0.9)]'
                : 'bg-white text-zinc-900 border border-zinc-200/90 shadow-[0_30px_80px_rgba(0,0,0,0.15)]'
            }`}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Top Close Button */}
            <button
              type="button"
              onClick={() => setShowProxyModal(false)}
              className={`absolute top-4 right-4 p-1.5 transition-colors border-0 bg-transparent hover:bg-transparent cursor-pointer ${
                snap.theme === 'dark'
                  ? 'text-zinc-500 hover:text-[var(--accent)]'
                  : 'text-zinc-400 hover:text-[var(--accent)]'
              }`}
              aria-label="Close dialog"
            >
              <X size={15} aria-hidden="true" />
            </button>

            {/* Header: Fetchly + Cloudflare Logos (Backgroundless) */}
            <div className="flex flex-col items-center gap-2.5 pt-1">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 flex items-center justify-center">
                  <img src={logoSrc} alt="Fetchly" className="w-9 h-9 object-contain" />
                </div>
                <span className={`text-xs font-mono font-bold ${
                  snap.theme === 'dark' ? 'text-zinc-600' : 'text-zinc-400'
                }`}>➔</span>
                <div className="w-10 h-10 flex items-center justify-center">
                  {/* Official Cloudflare Cloud Icon */}
                  <svg viewBox="0 0 48 32" className="w-9 h-9 text-[#F38020]" fill="currentColor" aria-label="Cloudflare">
                    <path d="M38.5 13.5c-.8-5.3-5.3-9.5-10.8-9.5-4.5 0-8.4 2.8-9.9 6.8C16.8 10.3 15.4 10 14 10c-5 0-9 4-9 9 0 .4 0 .7.1 1.1C2.1 21.2 0 23.9 0 27c0 4.4 3.6 8 8 8h30.5c5.2 0 9.5-4.3 9.5-9.5 0-4.8-3.6-8.8-8.5-9.4l-.5-.6z" />
                  </svg>
                </div>
              </div>

              <div className="space-y-0.5">
                <h3 id="proxy-modal-title" className={`text-base sm:text-lg font-bold tracking-tight ${
                  snap.theme === 'dark' ? 'text-white' : 'text-zinc-900'
                }`}>
                  Direct Request Blocked
                </h3>
                <p className="text-xs text-zinc-500 font-mono">
                  {api.name}
                </p>
              </div>
            </div>

            {/* Concise Recap (Borderless) */}
            <div className={`text-xs leading-relaxed rounded-2xl p-3.5 text-center space-y-1 font-sans ${
              snap.theme === 'dark'
                ? 'bg-white/[0.04] text-zinc-300 border border-white/5'
                : 'bg-zinc-50 text-zinc-700 border border-zinc-200/60'
            }`}>
              <p>
                Direct browser request was blocked (CORS / network).
              </p>
              <p className={snap.theme === 'dark' ? 'text-zinc-400' : 'text-zinc-500'}>
                Fetchly can securely route and run it via Cloudflare proxy.
              </p>
            </div>

            {/* Trust & Safety (No background, no border, text color preserved) */}
            <div className={`flex items-center justify-center gap-1.5 py-1 text-xs font-medium ${
              snap.theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700'
            }`}>
              <ShieldCheck size={16} className="flex-shrink-0" />
              <span>100% Safe • Read-only GET • Cloudflare Edge</span>
            </div>

            {/* Action Buttons */}
            <div className="flex items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowProxyModal(false)}
                className={`flex-1 h-10 rounded-xl text-xs font-medium transition-colors bg-transparent border-0 outline-none cursor-pointer ${
                  snap.theme === 'dark'
                    ? 'text-zinc-400 hover:text-white hover:bg-white/5'
                    : 'text-zinc-600 hover:text-zinc-900 hover:bg-zinc-100'
                }`}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowProxyModal(false);
                  handleExecuteProxy();
                }}
                disabled={isLoading}
                className={`flex-1 h-10 rounded-xl text-xs font-semibold transition-colors shadow-md border-0 outline-none cursor-pointer ${
                  snap.theme === 'dark'
                    ? 'bg-white text-black hover:bg-zinc-200'
                    : 'bg-[#FC4628] text-white hover:bg-[#e03d20] shadow-orange-500/20'
                }`}
              >
                Fetch via Proxy
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minimal Centered Footer (Pushed well below initial viewport height) */}
      {!isDetailLoading && (
        <div className="mt-24 pt-6 pb-28 md:pb-6">
          <ExplorerStatusBar />
        </div>
      )}

      {/* Mobile Bottom Navigation Bar (< md) - Solid surface, no blur */}
      {!isDetailLoading && (
        <nav
          data-explorer-bottom-nav="true"
          aria-label="Explorer sections"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--exp-border)] bg-[var(--exp-surface)] pb-[env(safe-area-inset-bottom)] select-none"
        >
          <div className="grid grid-cols-3 h-14">
            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setActiveView('doc');
                if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center gap-1 bg-transparent border-0 outline-none cursor-pointer transition-colors duration-150 ${
                isLoading ? 'opacity-40 pointer-events-none' : ''
              } ${activeView === 'doc' ? 'text-[var(--exp-accent)]' : 'text-[var(--exp-muted)]'}`}
            >
              <BookOpen size={18} strokeWidth={activeView === 'doc' ? 2.2 : 1.75} />
              <span className={`text-[10px] font-mono ${activeView === 'doc' ? 'font-bold' : 'font-medium'}`}>
                Docs
              </span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setActiveView('try');
                if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center gap-1 bg-transparent border-0 outline-none cursor-pointer transition-colors duration-150 ${
                isLoading ? 'opacity-40 pointer-events-none' : ''
              } ${activeView === 'try' ? 'text-[var(--exp-accent)]' : 'text-[var(--exp-muted)]'}`}
            >
              <Play size={17} fill={activeView === 'try' ? 'currentColor' : 'none'} strokeWidth={1.9} />
              <span className={`text-[10px] font-mono ${activeView === 'try' ? 'font-bold' : 'font-medium'}`}>
                Live Run
              </span>
            </button>

            <button
              type="button"
              disabled={isLoading}
              onClick={() => {
                setActiveView('ai');
                if (typeof window !== 'undefined') window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`flex flex-col items-center justify-center gap-1 bg-transparent border-0 outline-none cursor-pointer transition-colors duration-150 ${
                isLoading ? 'opacity-40 pointer-events-none' : ''
              } ${activeView === 'ai' ? 'text-[var(--exp-accent)]' : 'text-[var(--exp-muted)]'}`}
            >
              <img
                src={logoSrc}
                alt=""
                className={`w-[18px] h-[18px] rounded-sm object-contain transition-all duration-150 ${
                  activeView === 'ai' ? 'grayscale-0 opacity-100' : 'grayscale opacity-65'
                }`}
              />
              <span className={`text-[10px] font-mono ${activeView === 'ai' ? 'font-bold' : 'font-medium'}`}>
                Fetchly AI
              </span>
            </button>
          </div>
        </nav>
      )}
    </div>
  );
};

export default ExplorerDetail;
