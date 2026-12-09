import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ChevronDown, Search, Check, Key, ShieldCheck, X } from 'lucide-react';
import type { ApiEntry } from '../../types/api';
import { EmptyPlugFigure } from '../common/EmptyPlugFigure';
import type { StatusHistory } from '../../lib/status';
import { toneOf, TONE_BAR_COLORS } from '../health';

interface ApiPickerProps {
  currentApi?: ApiEntry | null;
  slotIndex: number;
  allApis: ApiEntry[];
  selectedIds: string[];
  statusHistory?: StatusHistory;
  onSelect: (slotIndex: number, newId: string) => void;
  onOpenChange?: (isOpen: boolean) => void;
  isMobileModal?: boolean;
  onCloseMobileModal?: () => void;
  placeholder?: string;
  defaultOpen?: boolean;
}

export const ApiPicker: React.FC<ApiPickerProps> = ({
  currentApi,
  slotIndex,
  allApis,
  selectedIds,
  statusHistory,
  onSelect,
  onOpenChange,
  isMobileModal = false,
  onCloseMobileModal,
  placeholder = 'Select an API...',
  defaultOpen = false,
}) => {
  const [isOpen, setIsOpen] = useState(isMobileModal || defaultOpen);
  const [searchQuery, setSearchQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Inform parent when dropdown opens/closes
  useEffect(() => {
    if (!isMobileModal) {
      onOpenChange?.(isOpen);
    }
  }, [isOpen, onOpenChange, isMobileModal]);

  // Click outside / Escape close listener
  useEffect(() => {
    if (!isOpen || isMobileModal) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleGlobalKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleGlobalKeyDown);
    };
  }, [isOpen, isMobileModal]);

  // Auto-focus search input when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Group APIs: current API's category first, then other categories
  const targetCategory = currentApi?.category;

  // Helper for smart search (case-insensitive & hyphen/space/dot-agnostic)
  const smartMatch = (target: string | undefined | null, query: string): boolean => {
    if (!target) return false;
    const t = target.toLowerCase();
    const q = query.toLowerCase().trim();
    if (t.includes(q)) return true;

    const normTarget = t.replace(/[-_.\s]/g, '');
    const normQuery = q.replace(/[-_.\s]/g, '');
    if (normQuery && normTarget.includes(normQuery)) return true;

    const tokens = q.split(/[-_.\s]+/).filter(Boolean);
    if (tokens.length > 1 && tokens.every((tok) => t.includes(tok) || normTarget.includes(tok))) {
      return true;
    }

    return false;
  };

  // Flattened items for keyboard navigation
  const groupedApis = useMemo(() => {
    const q = searchQuery.trim();
    const filtered = allApis.filter((a) => {
      if (!q) return true;
      return (
        smartMatch(a.name, q) ||
        smartMatch(a.category, q) ||
        smartMatch(a.id, q)
      );
    });

    if (q) {
      return [{ category: 'Search Results', apis: filtered }];
    }

    const sameCatApis: ApiEntry[] = [];
    const otherCatMap: Record<string, ApiEntry[]> = {};

    for (const a of filtered) {
      if (targetCategory && a.category === targetCategory) {
        sameCatApis.push(a);
      } else {
        if (!otherCatMap[a.category]) {
          otherCatMap[a.category] = [];
        }
        otherCatMap[a.category].push(a);
      }
    }

    const groups: Array<{ category: string; apis: ApiEntry[] }> = [];

    if (targetCategory && sameCatApis.length > 0) {
      groups.push({
        category: `Same Category (${targetCategory})`,
        apis: sameCatApis.sort((a, b) => a.name.localeCompare(b.name)),
      });
    }

    const otherCatNames = Object.keys(otherCatMap).sort();
    for (const cat of otherCatNames) {
      groups.push({
        category: cat,
        apis: otherCatMap[cat].sort((a, b) => a.name.localeCompare(b.name)),
      });
    }

    return groups;
  }, [allApis, searchQuery, targetCategory]);

  const flatList = useMemo(() => {
    const list: ApiEntry[] = [];
    for (const grp of groupedApis) {
      for (const a of grp.apis) {
        list.push(a);
      }
    }
    return list;
  }, [groupedApis]);

  // Keyboard navigation inside list
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        setIsOpen(true);
      }
      return;
    }

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlightedIndex((prev) => (prev + 1) % Math.max(flatList.length, 1));
      scrollHighlightedIntoView((highlightedIndex + 1) % Math.max(flatList.length, 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlightedIndex((prev) =>
        prev <= 0 ? Math.max(flatList.length - 1, 0) : prev - 1
      );
      scrollHighlightedIntoView(
        highlightedIndex <= 0 ? Math.max(flatList.length - 1, 0) : highlightedIndex - 1
      );
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const target = flatList[highlightedIndex];
      if (target) {
        // Check if disabled
        const otherSlotIdx = selectedIds.findIndex(
          (id, idx) => idx !== slotIndex && id === target.id
        );
        if (otherSlotIdx === -1) {
          handleSelect(target.id);
        }
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setIsOpen(false);
      setSearchQuery('');
      if (isMobileModal) {
        onCloseMobileModal?.();
      }
    }
  };

  const scrollHighlightedIntoView = (index: number) => {
    if (!listRef.current) return;
    const items = listRef.current.querySelectorAll('[data-api-item]');
    const targetItem = items[index] as HTMLElement;
    if (targetItem) {
      targetItem.scrollIntoView({ block: 'nearest' });
    }
  };

  const handleSelect = (apiId: string) => {
    onSelect(slotIndex, apiId);
    setIsOpen(false);
    setSearchQuery('');
    if (isMobileModal) {
      onCloseMobileModal?.();
    }
  };

  // Helper for status dot
  const getStatusDotColor = (apiId: string) => {
    const runs = statusHistory?.runs || [];
    if (runs.length === 0) return 'bg-slate-300 dark:bg-slate-600';
    const latestRun = runs[runs.length - 1];
    const res = latestRun?.results?.[apiId];
    if (!res) return 'bg-slate-300 dark:bg-slate-600';
    const tone = toneOf(res.l, res.p === 1);
    return TONE_BAR_COLORS[tone];
  };

  // Content for the listbox
  const listboxContent = (
    <div className="flex flex-col h-full max-h-[380px] bg-[var(--surface)] text-[var(--text)]">
      {/* Search Header */}
      <div className="p-2.5 border-b border-[var(--border)] bg-[var(--surface-2)]/40 sticky top-0 z-10 flex items-center gap-2">
        <Search size={14} className="text-[var(--text-muted)] flex-shrink-0" />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => {
            setSearchQuery(e.target.value);
            setHighlightedIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Filter by name, ID, or category..."
          className="w-full bg-transparent text-xs text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none font-sans"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery('')}
            className="text-[var(--text-muted)] hover:text-[var(--text)] p-0.5"
          >
            <X size={13} />
          </button>
        )}
      </div>

      {/* Grouped Options List */}
      <div
        ref={listRef}
        role="listbox"
        className="flex-1 overflow-y-auto p-1.5 space-y-3 dark-scroll"
      >
        {flatList.length === 0 ? (
          <div className="py-6 flex flex-col items-center text-center text-xs text-[var(--text-muted)] gap-1.5">
            <EmptyPlugFigure size="sm" />
            <span>No APIs match &quot;{searchQuery}&quot;</span>
          </div>
        ) : (
          groupedApis.map((group) => {
            if (group.apis.length === 0) return null;
            return (
              <div key={group.category} className="space-y-1">
                <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--accent)] font-semibold">
                  {group.category}
                </div>
                <div className="space-y-0.5">
                  {group.apis.map((api) => {
                    const globalIdx = flatList.findIndex((a) => a.id === api.id);
                    const isSelectedCurrent = currentApi?.id === api.id;

                    // Check if selected in another slot
                    const otherSlotIdx = selectedIds.findIndex(
                      (id, idx) => idx !== slotIndex && id === api.id
                    );
                    const isAlreadySelected = otherSlotIdx !== -1;
                    const slotNumber = `#${otherSlotIdx + 1}`;
                    const isHighlighted = globalIdx === highlightedIndex;

                    return (
                      <div
                        key={api.id}
                        data-api-item
                        role="option"
                        aria-selected={isSelectedCurrent}
                        aria-disabled={isAlreadySelected}
                        onClick={() => {
                          if (!isAlreadySelected) {
                            handleSelect(api.id);
                          }
                        }}
                        onMouseEnter={() => setHighlightedIndex(globalIdx)}
                        className={`flex items-center justify-between gap-3 px-3 py-2 rounded-lg text-xs transition-colors cursor-pointer select-none ${
                          isAlreadySelected
                            ? 'opacity-40 bg-[var(--surface-2)]/20 cursor-not-allowed'
                            : isSelectedCurrent
                            ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-semibold'
                            : isHighlighted
                            ? 'bg-[var(--surface-2)] text-[var(--text)]'
                            : 'text-[var(--text)] hover:bg-[var(--surface-2)]/60'
                        }`}
                      >
                        {/* Left: Status dot + Name + Badges */}
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span
                            className={`w-2 h-2 rounded-full flex-shrink-0 ${getStatusDotColor(
                              api.id
                            )}`}
                            aria-hidden="true"
                          />
                          <span className="truncate font-medium">{api.name}</span>

                          {api.auth !== 'none' ? (
                            <span
                              title="API Key required"
                              className="text-amber-500 flex-shrink-0 flex items-center"
                            >
                              <Key size={11} />
                            </span>
                          ) : (
                            <span
                              title="No key required"
                              className="text-emerald-500 flex-shrink-0 flex items-center"
                            >
                              <ShieldCheck size={11} />
                            </span>
                          )}

                          {api.cors_expected && (
                            <span
                              title="CORS Supported"
                              className="text-[10px] font-mono font-medium text-emerald-600 dark:text-emerald-400 flex-shrink-0"
                            >
                              CORS
                            </span>
                          )}
                        </div>

                        {/* Right: "Already in #2", search category label, or checkmark */}
                        <div className="flex items-center gap-2 flex-shrink-0 text-[10px] font-mono">
                          {isAlreadySelected ? (
                            <span className="text-amber-600 dark:text-amber-400 font-medium">
                              Already in {slotNumber}
                            </span>
                          ) : searchQuery.trim().length > 0 ? (
                            <span className="text-[var(--text-muted)] uppercase tracking-wider truncate max-w-[90px]">
                              {api.category}
                            </span>
                          ) : null}
                          {isSelectedCurrent && (
                            <Check size={13} className="text-[var(--accent)] flex-shrink-0" />
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );

  // If mobile modal view
  if (isMobileModal) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col justify-end bg-black/60 backdrop-blur-xs">
        <div className="w-full max-h-[85vh] bg-[var(--surface)] rounded-t-2xl border-t border-[var(--border)] overflow-hidden shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-200">
          <div className="p-3.5 border-b border-[var(--border)] flex items-center justify-between bg-[var(--surface-2)]/60">
            <span className="text-xs font-semibold text-[var(--text)] uppercase tracking-wider font-mono">
              Choose API for Slot #{slotIndex + 1}
            </span>
            <button
              type="button"
              onClick={onCloseMobileModal}
              className="p-1 rounded-lg hover:bg-[var(--surface-2)] text-[var(--text-muted)]"
            >
              <X size={16} />
            </button>
          </div>
          <div className="flex-1 overflow-hidden">{listboxContent}</div>
        </div>
      </div>
    );
  }

  // Desktop inline dropdown
  return (
    <div ref={containerRef} className="relative w-full">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Select API for slot ${slotIndex + 1}. Currently: ${
          currentApi?.name || placeholder
        }`}
        className="w-full text-xs font-semibold py-2.5 pl-3.5 pr-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--text-muted)]/40 focus:outline-none transition-all cursor-pointer flex items-center justify-between gap-2 shadow-xs group"
      >
        <div className="truncate text-left flex-1 min-w-0">
          <span className="block truncate font-semibold text-[var(--text)]">
            {currentApi?.name || placeholder}
          </span>
          {currentApi && (
            <span className="block truncate text-[10px] font-normal text-[var(--text-muted)] font-mono">
              {currentApi.category}
            </span>
          )}
        </div>

        <ChevronDown
          size={14}
          className={`text-[var(--text-muted)] group-hover:text-[var(--text)] transition-transform duration-200 flex-shrink-0 ${
            isOpen ? 'rotate-180 text-[var(--accent)]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Floating Dropdown Panel with smooth entry */}
      {isOpen && (
        <div
          className={`absolute top-full mt-1.5 z-40 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-xl overflow-hidden min-w-[300px] sm:min-w-[340px] max-w-[420px] animate-in fade-in zoom-in-95 duration-150 origin-top ${
            slotIndex >= 2 ? 'right-0' : 'left-0'
          }`}
        >
          {listboxContent}
        </div>
      )}
    </div>
  );
};
