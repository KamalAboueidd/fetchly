import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useSnapshot } from 'valtio';
import { Search, Loader2, X, Layers, Folder, Key, ShieldCheck, ArrowRight, CornerDownLeft } from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import type { ExplorerApiItem, ExplorerGroupItem } from './types';

interface Props {
  apis: Record<string, ExplorerApiItem>;
  collections: ExplorerGroupItem[];
  categories: ExplorerGroupItem[];
}

export const ExplorerSearchModal: React.FC<Props> = ({ apis, collections, categories }) => {
  const snap = useSnapshot(explorerStore);
  const isOpen = snap.isSearchModalOpen;

  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<'all' | 'none' | 'key' | 'cors'>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [isTyping, setIsTyping] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const typingTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Focus input on open, reset query
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setFilterType('all');
      setActiveIndex(0);
      setIsTyping(false);
      const timer = setTimeout(() => inputRef.current?.focus(), 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  const handleQueryChange = (val: string) => {
    setQuery(val);
    setActiveIndex(0);
    setIsTyping(true);
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      setIsTyping(false);
    }, 220);
  };

  useEffect(() => {
    return () => {
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    };
  }, []);

  // Lock body scroll when search modal is open
  useEffect(() => {
    if (isOpen) {
      const origOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = origOverflow;
      };
    }
  }, [isOpen]);

  // Filtered matching items
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const allApis = Object.values(apis);

    return allApis.filter((api) => {
      // Filter by tag
      if (filterType === 'none' && api.auth !== 'none') return false;
      if (filterType === 'key' && api.auth !== 'key') return false;
      if (filterType === 'cors' && !api.cors_expected) return false;

      // Filter by text
      if (!q) return true;
      const nameMatch = api.name.toLowerCase().includes(q);
      const idMatch = api.id.toLowerCase().includes(q);
      const catMatch = (api.category || '').toLowerCase().includes(q);
      const noteMatch = (api.note || '').toLowerCase().includes(q);
      return nameMatch || idMatch || catMatch || noteMatch;
    }).slice(0, 30);
  }, [apis, query, filterType]);

  // Keyboard navigation inside modal
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        explorerActions.setSearchModalOpen(false);
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev - 1 + results.length) % results.length : 0));
      } else if (e.key === 'Enter') {
        if (results.length > 0 && results[activeIndex]) {
          e.preventDefault();
          const target = results[activeIndex];
          explorerActions.openApi(target.id, true, apis, collections, categories);
          explorerActions.setSearchModalOpen(false);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, results, activeIndex, apis, collections, categories]);

  // Scroll active item into view
  useEffect(() => {
    if (listRef.current) {
      const activeEl = listRef.current.querySelector<HTMLElement>(`[data-search-index="${activeIndex}"]`);
      if (activeEl) {
        activeEl.scrollIntoView({ block: 'nearest' });
      }
    }
  }, [activeIndex]);

  if (!isOpen) return null;

  const handleSelectApi = (apiId: string) => {
    explorerActions.openApi(apiId, true, apis, collections, categories);
    explorerActions.setSearchModalOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-12 sm:pt-20 px-3 sm:px-4 bg-black/60 dark:bg-black/80 backdrop-blur-md animate-in fade-in duration-150 select-none overscroll-none"
      role="dialog"
      aria-modal="true"
      aria-label="Search APIs and Collections"
      onClick={() => explorerActions.setSearchModalOpen(false)}
      onWheel={(e) => e.stopPropagation()}
    >
      <div
        className="relative w-full max-w-xl rounded-2xl bg-[var(--exp-surface)] border border-[var(--exp-border)] text-[var(--exp-text)] shadow-2xl overflow-hidden flex flex-col max-h-[min(560px,85vh)] animate-in zoom-in-[0.98] duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header Input Row */}
        <div className="flex items-center gap-2.5 px-4 py-3.5 border-b border-[var(--exp-border)] bg-[var(--exp-surface)] flex-shrink-0">
          {isTyping ? (
            <Loader2
              size={18}
              className="animate-spin text-[var(--exp-accent)] shrink-0"
              aria-label="Searching..."
            />
          ) : (
            <Search
              size={18}
              className={`transition-colors duration-150 shrink-0 ${
                query ? 'text-[var(--exp-accent)]' : 'text-[var(--exp-muted)]'
              }`}
            />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
            placeholder="Search APIs by name, category, protocol..."
            className="w-full bg-transparent border-0 text-sm font-medium text-[var(--exp-text)] placeholder-[var(--exp-muted)]/70 focus:outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                inputRef.current?.focus();
              }}
              className="p-1 text-[var(--exp-muted)] hover:text-[var(--exp-text)] transition-colors rounded cursor-pointer border-0 bg-transparent"
              aria-label="Clear search"
            >
              <X size={15} />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-mono rounded border border-[var(--exp-border)] bg-[var(--exp-bg)] text-[var(--exp-muted)] shadow-xs">
              esc
            </kbd>
          )}
        </div>

        {/* Filter Chips Bar (Image 2 design reference) */}
        <div className="flex items-center gap-1.5 px-4 py-2 border-b border-[var(--exp-border)] bg-[var(--exp-bg)]/50 overflow-x-auto dark-scroll flex-shrink-0">
          <button
            type="button"
            onClick={() => setFilterType('all')}
            className={`h-6 px-2.5 text-[11px] font-medium rounded-lg transition-colors cursor-pointer border-0 ${
              filterType === 'all'
                ? 'bg-[var(--exp-accent)] text-white shadow-xs'
                : 'bg-[var(--exp-surface)] text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
            }`}
          >
            All APIs
          </button>
          <button
            type="button"
            onClick={() => setFilterType('none')}
            className={`h-6 px-2.5 text-[11px] font-medium rounded-lg transition-colors cursor-pointer border-0 flex items-center gap-1 ${
              filterType === 'none'
                ? 'bg-[var(--exp-accent)] text-white shadow-xs'
                : 'bg-[var(--exp-surface)] text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
            }`}
          >
            <ShieldCheck size={12} />
            <span>No key</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterType('key')}
            className={`h-6 px-2.5 text-[11px] font-medium rounded-lg transition-colors cursor-pointer border-0 flex items-center gap-1 ${
              filterType === 'key'
                ? 'bg-[var(--exp-accent)] text-white shadow-xs'
                : 'bg-[var(--exp-surface)] text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
            }`}
          >
            <Key size={12} />
            <span>Needs key</span>
          </button>
          <button
            type="button"
            onClick={() => setFilterType('cors')}
            className={`h-6 px-2.5 text-[11px] font-medium rounded-lg transition-colors cursor-pointer border-0 ${
              filterType === 'cors'
                ? 'bg-[var(--exp-accent)] text-white shadow-xs'
                : 'bg-[var(--exp-surface)] text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
            }`}
          >
            CORS expected
          </button>
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto dark-scroll p-2 space-y-1 min-h-[160px]"
          role="listbox"
        >
          {results.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <p className="text-xs font-medium text-[var(--exp-text)]">No APIs found</p>
              <p className="text-[11px] text-[var(--exp-muted)]">
                Try searching by different keyword, category, or clear active filter.
              </p>
            </div>
          ) : (
            results.map((api, index) => {
              const isSelected = index === activeIndex;
              const isNoKey = (api.auth || '').toLowerCase() === 'none';

              return (
                <div
                  key={api.id}
                  data-search-index={index}
                  role="option"
                  aria-selected={isSelected}
                  onClick={() => handleSelectApi(api.id)}
                  onMouseEnter={() => setActiveIndex(index)}
                  className={`w-full px-3 py-2 rounded-xl flex items-center justify-between gap-3 text-left cursor-pointer transition-colors duration-150 ${
                    isSelected
                      ? 'bg-[var(--exp-surface-elevated)] text-[var(--exp-text)] shadow-xs'
                      : 'hover:bg-[var(--exp-surface-elevated)]/60 text-[var(--exp-text)]'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div
                      className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 text-xs font-mono font-bold ${
                        isSelected
                          ? 'bg-[var(--exp-accent)] text-white'
                          : 'bg-[var(--exp-bg)] text-[var(--exp-muted)]'
                      }`}
                    >
                      {api.method || 'GET'}
                    </div>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold truncate text-[var(--exp-text)]">
                          {api.name}
                        </span>
                        <span className="text-[10px] font-mono text-[var(--exp-muted)] bg-[var(--exp-bg)] px-1.5 py-0.5 rounded">
                          {api.category}
                        </span>
                      </div>
                      {api.note && (
                        <p className="text-[11px] text-[var(--exp-muted)] truncate max-w-sm">
                          {api.note}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isNoKey ? (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-emerald-500">
                        <ShieldCheck size={12} />
                        <span className="hidden sm:inline">Free</span>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-[10px] font-medium text-[var(--exp-muted)]">
                        <Key size={12} />
                        <span className="hidden sm:inline">Key</span>
                      </span>
                    )}
                    {isSelected && (
                      <CornerDownLeft size={13} className="text-[var(--exp-accent)] hidden sm:inline" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info bar (Image 2 style) */}
        <div className="h-9 px-4 border-t border-[var(--exp-border)] bg-[var(--exp-surface)] flex items-center justify-between text-[11px] text-[var(--exp-muted)] flex-shrink-0 select-none">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1 font-mono">
              <kbd className="px-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)]">↑</kbd>
              <kbd className="px-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)]">↓</kbd>
              <span>Move</span>
            </span>
            <span className="flex items-center gap-1 font-mono">
              <kbd className="px-1.5 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)]">↵</kbd>
              <span>Open</span>
            </span>
            <span className="flex items-center gap-1 font-mono">
              <kbd className="px-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)]">esc</kbd>
              <span>Close</span>
            </span>
          </div>

          <div className="font-mono text-[10px]">
            {results.length} {results.length === 1 ? 'API' : 'APIs'}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExplorerSearchModal;
