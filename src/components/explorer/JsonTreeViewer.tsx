import React, { useState, useMemo } from 'react';
import { ChevronRight, ChevronDown, Search, Check, Copy, X } from 'lucide-react';
import {
  formatJsonPath,
  nodeMatchesQuery,
  countMatches,
  type PathSegment,
  type PathSyntax,
} from './jsonPathUtils';

interface JsonTreeViewerProps {
  data: unknown;
}

interface TreeNodeProps {
  label: PathSegment | null;
  value: unknown;
  path: PathSegment[];
  depth: number;
  query: string;
  syntax: PathSyntax;
  copiedPath: string | null;
  onCopyPath: (formatted: string) => void;
}

const MAX_CHILDREN_PREVIEW = 100;

const JsonTreeNode: React.FC<TreeNodeProps> = ({
  label,
  value,
  path,
  depth,
  query,
  syntax,
  copiedPath,
  onCopyPath,
}) => {
  const isArray = Array.isArray(value);
  const isObject = value !== null && typeof value === 'object' && !isArray;
  const isExpandable = isArray || isObject;

  const [expanded, setExpanded] = useState(depth < 2);
  const [showAll, setShowAll] = useState(false);

  const formattedPath = useMemo(() => formatJsonPath(path, syntax), [path, syntax]);
  const isCopied = copiedPath === formattedPath;

  if (query && !nodeMatchesQuery(label, value, query)) {
    return null;
  }

  const isExpanded = query.trim().length > 0 ? true : expanded;

  const renderPrimitive = (val: unknown) => {
    if (val === null) {
      return <span className="text-[var(--exp-muted)] italic">null</span>;
    }
    if (typeof val === 'boolean') {
      return <span className="text-[var(--exp-accent)] font-semibold">{String(val)}</span>;
    }
    if (typeof val === 'number') {
      return <span className="text-[var(--syn-number,var(--exp-accent))]">{val}</span>;
    }
    if (typeof val === 'string') {
      const display = val.length > 140 ? `${val.slice(0, 140)}…` : val;
      return <span className="text-[var(--ok,#10b981)] break-all">&quot;{display}&quot;</span>;
    }
    return <span className="text-[var(--exp-text)]">{String(val)}</span>;
  };

  const entries: Array<[PathSegment, unknown]> = isArray
    ? (value as unknown[]).map((item, idx) => [idx, item])
    : isObject
    ? Object.entries(value as Record<string, unknown>)
    : [];

  const visibleEntries = showAll ? entries : entries.slice(0, MAX_CHILDREN_PREVIEW);
  const remaining = entries.length - visibleEntries.length;

  const q = query.trim().toLowerCase();
  const isDirectMatch =
    q.length > 0 &&
    ((label !== null && String(label).toLowerCase().includes(q)) ||
      (!isExpandable && String(value).toLowerCase().includes(q)));

  return (
    <div className="leading-relaxed">
      <div
        className={`group flex items-start gap-1 py-0.5 px-1.5 -mx-1.5 rounded transition-colors ${
          isDirectMatch
            ? 'bg-[var(--exp-accent)]/10'
            : 'hover:bg-[var(--exp-surface)]/70'
        }`}
      >
        {isExpandable ? (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            className="mt-0.5 text-[var(--exp-muted)] hover:text-[var(--exp-text)] flex-shrink-0 cursor-pointer"
            aria-label={isExpanded ? 'Collapse node' : 'Expand node'}
          >
            {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
          </button>
        ) : (
          <span className="w-3 flex-shrink-0" aria-hidden="true" />
        )}

        <div className="min-w-0 flex-1 flex flex-wrap items-baseline gap-x-1.5">
          {label !== null && (
            <button
              type="button"
              onClick={() => onCopyPath(formattedPath)}
              title={`Copy path: ${formattedPath}`}
              className="text-left font-mono text-[var(--exp-text)] font-semibold hover:text-[var(--exp-accent)] transition-colors cursor-pointer"
            >
              {typeof label === 'number' ? `[${label}]` : `"${label}"`}
              <span className="text-[var(--exp-muted)] font-normal">:</span>
            </button>
          )}

          {isExpandable ? (
            <button
              type="button"
              onClick={() => setExpanded((v) => !v)}
              className="text-[var(--exp-muted)] hover:text-[var(--exp-text)] text-[11px] cursor-pointer"
            >
              {isArray ? `[ ${entries.length} ]` : `{ ${entries.length} }`}
            </button>
          ) : (
            renderPrimitive(value)
          )}
        </div>

        {path.length > 0 && (
          <button
            type="button"
            onClick={() => onCopyPath(formattedPath)}
            title={`Copy ${formattedPath}`}
            className={`ml-auto inline-flex items-center gap-1 text-[10px] font-mono flex-shrink-0 transition-opacity cursor-pointer ${
              isCopied
                ? 'opacity-100 text-[var(--ok,#10b981)] font-semibold'
                : 'opacity-0 group-hover:opacity-100 focus:opacity-100 text-[var(--exp-muted)] hover:text-[var(--exp-accent)]'
            }`}
          >
            {isCopied ? (
              <>
                <Check size={10} />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy size={10} />
                <span className="hidden sm:inline">Path</span>
              </>
            )}
          </button>
        )}
      </div>

      {isExpandable && isExpanded && (
        <div className="pl-4 border-l border-[var(--exp-border)]/70 ml-1.5">
          {visibleEntries.map(([childKey, childVal]) => (
            <JsonTreeNode
              key={String(childKey)}
              label={childKey}
              value={childVal}
              path={[...path, childKey]}
              depth={depth + 1}
              query={query}
              syntax={syntax}
              copiedPath={copiedPath}
              onCopyPath={onCopyPath}
            />
          ))}
          {remaining > 0 && (
            <button
              type="button"
              onClick={() => setShowAll(true)}
              className="my-1 text-[11px] font-mono text-[var(--exp-accent)] hover:underline cursor-pointer"
            >
              Show {remaining} more items…
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export const JsonTreeViewer: React.FC<JsonTreeViewerProps> = ({ data }) => {
  const [query, setQuery] = useState('');
  const [syntax, setSyntax] = useState<PathSyntax>('js');
  const [copiedPath, setCopiedPath] = useState<string | null>(null);

  const matchCount = useMemo(() => countMatches(data, query), [data, query]);

  const handleCopyPath = async (formatted: string) => {
    try {
      await navigator.clipboard.writeText(formatted);
      setCopiedPath(formatted);
      setTimeout(() => {
        setCopiedPath((curr) => (curr === formatted ? null : curr));
      }, 2200);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-3 select-none">
      {/* Search + Path Syntax Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-2 pb-2.5 border-b border-[var(--exp-border)]">
        <div className="relative flex-1 min-w-0">
          <Search
            size={12}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--exp-muted)] pointer-events-none"
          />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search keys or values..."
            aria-label="Search inside JSON response"
            className="w-full h-8 pl-7 pr-7 rounded-md bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[11.5px] font-mono text-[var(--exp-text)] placeholder:text-[var(--exp-muted)]/70 focus:outline-none focus:border-[var(--exp-text)]/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="Clear search"
              className="absolute right-2 top-1/2 -translate-y-1/2 text-[var(--exp-muted)] hover:text-[var(--exp-text)] cursor-pointer"
            >
              <X size={12} />
            </button>
          )}
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 text-[11px] font-mono">
          {query.trim() && (
            <span className="text-[var(--exp-muted)]">
              {matchCount} {matchCount === 1 ? 'match' : 'matches'}
            </span>
          )}
          <div className="flex items-center gap-2" role="group" aria-label="Copied path syntax">
            <span className="text-[10px] text-[var(--exp-muted)] uppercase">Path:</span>
            {(['js', 'dart', 'python'] as PathSyntax[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setSyntax(lang)}
                className={`uppercase transition-colors cursor-pointer ${
                  syntax === lang
                    ? 'text-[var(--exp-accent)] font-bold'
                    : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Last copied path banner */}
      {copiedPath && (
        <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-[var(--ok,#10b981)]">
          <span className="truncate">
            Copied: <strong className="text-[var(--exp-text)]">{copiedPath}</strong>
          </span>
        </div>
      )}

      {/* Interactive Tree */}
      <div className="text-xs font-mono">
        <JsonTreeNode
          label={null}
          value={data}
          path={[]}
          depth={0}
          query={query}
          syntax={syntax}
          copiedPath={copiedPath}
          onCopyPath={handleCopyPath}
        />
      </div>
    </div>
  );
};

export default JsonTreeViewer;
