import React, { useState, useEffect, useRef, useMemo } from 'react';
import { ChevronDown, Search, Check, X } from 'lucide-react';
import type { ApiEntry } from '../../types/api';
import { EmptyPlugFigure } from '../common/EmptyPlugFigure';

interface CompareApiDropdownProps {
  currentApi: ApiEntry;
  slotIndex: number;
  allApis: ApiEntry[];
  categories: string[];
  apisByCategory: Record<string, ApiEntry[]>;
  selectedIds: string[];
  onSelect: (slotIndex: number, newId: string) => void;
}

export const CompareApiDropdown: React.FC<CompareApiDropdownProps> = ({
  currentApi,
  slotIndex,
  allApis,
  categories,
  apisByCategory,
  selectedIds,
  onSelect,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Close when clicking outside or pressing Escape
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setIsOpen(false);
        setSearchQuery('');
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);

    // Auto-focus search input when opened
    setTimeout(() => {
      searchInputRef.current?.focus();
    }, 50);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  // Filtered APIs when search is typed
  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return null;
    return allApis.filter(
      (a) =>
        a.name.toLowerCase().includes(q) ||
        a.category.toLowerCase().includes(q) ||
        a.id.toLowerCase().includes(q)
    );
  }, [allApis, searchQuery]);

  return (
    <div ref={dropdownRef} className="relative w-full">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-label={`Select API for column ${slotIndex + 1}. Currently selected: ${currentApi.name}`}
        className="w-full text-xs font-semibold py-2.5 pl-3.5 pr-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] hover:border-[var(--accent)]/60 focus:outline-none focus:border-[var(--accent)] focus:ring-1 focus:ring-[var(--accent)] transition-all cursor-pointer flex items-center justify-between gap-2 shadow-xs group"
      >
        <div className="truncate text-left">
          <span className="block truncate font-semibold text-[var(--text)]">
            {currentApi.name}
          </span>
          <span className="block truncate text-[10px] font-normal text-[var(--text-muted)]">
            {currentApi.category}
          </span>
        </div>

        {/* Custom Arrow Icon - Inset to the left with mr-1.5 for breathing room */}
        <ChevronDown
          size={14}
          className={`text-[var(--text-muted)] group-hover:text-[var(--text)] transition-transform duration-200 flex-shrink-0 mr-1.5 ${
            isOpen ? 'rotate-180 text-[var(--accent)]' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      {/* Modern Popover Dropdown Menu */}
      {isOpen && (
        <div
          role="listbox"
          className="absolute top-full left-0 right-0 mt-1.5 z-50 rounded-xl border border-[var(--border)] bg-[var(--surface)] shadow-2xl overflow-hidden min-w-[270px] backdrop-blur-md"
        >
          {/* Search Header */}
          <div className="p-2 border-b border-[var(--border)] bg-[var(--surface)] flex items-center gap-1.5">
            <Search size={13} className="text-[var(--text-muted)] flex-shrink-0 ml-1" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={`Search ${allApis.length} APIs by name or category...`}
              className="w-full bg-transparent border-0 text-xs text-[var(--text)] placeholder-[var(--text-muted)]/70 focus:outline-none py-1 px-1"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="p-1 text-[var(--text-muted)] hover:text-[var(--text)] rounded transition-colors"
                aria-label="Clear search"
              >
                <X size={12} />
              </button>
            )}
          </div>

          {/* List Content */}
          <div className="max-h-[300px] overflow-y-auto dark-scroll p-1.5 space-y-1">
            {searchResults !== null ? (
              // Search Results View
              searchResults.length > 0 ? (
                searchResults.map((item) => {
                  const isCurrent = item.id === currentApi.id;
                  const isAlreadySelected = selectedIds.includes(item.id) && !isCurrent;

                  if (isAlreadySelected) {
                    return (
                      <div
                        key={item.id}
                        className="px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between opacity-40 cursor-not-allowed bg-[var(--surface-2)]/30 text-[var(--text-muted)] select-none"
                        title="Already selected in comparison"
                      >
                        <div className="truncate">
                          <span className="font-medium text-[var(--text-muted)] truncate block">
                            {item.name}
                          </span>
                          <span className="text-[10px] text-[var(--text-muted)] truncate block">
                            {item.category}
                          </span>
                        </div>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text-muted)] flex-shrink-0 ml-2">
                          In comparison
                        </span>
                      </div>
                    );
                  }

                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={isCurrent}
                      onClick={() => {
                        onSelect(slotIndex, item.id);
                        setIsOpen(false);
                        setSearchQuery('');
                      }}
                      className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${
                        isCurrent
                          ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-semibold'
                          : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                      }`}
                    >
                      <div className="truncate">
                        <span className="truncate block font-medium">
                          {item.name}
                        </span>
                        <span className="text-[10px] text-[var(--text-muted)] truncate block font-normal">
                          {item.category}
                        </span>
                      </div>
                      {isCurrent && (
                        <Check size={13} className="text-[var(--accent)] flex-shrink-0 ml-2" />
                      )}
                    </button>
                  );
                })
              ) : (
                <div className="py-6 flex flex-col items-center text-center text-xs text-[var(--text-muted)] gap-1.5">
                  <EmptyPlugFigure size="sm" />
                  <span>No APIs matching &quot;{searchQuery}&quot;</span>
                </div>
              )
            ) : (
              // Grouped by Category View
              categories.map((cat) => {
                const catApis = apisByCategory[cat] || [];
                return (
                  <div key={cat} className="space-y-0.5">
                    {/* Category Sticky Subheader */}
                    <div className="px-2.5 py-1 text-[10px] font-mono uppercase tracking-wider text-[var(--accent)] font-semibold sticky top-0 bg-[var(--surface)]/95 backdrop-blur-xs z-10 border-b border-[var(--border)]/50">
                      {cat}
                    </div>

                    {catApis.map((item) => {
                      const isCurrent = item.id === currentApi.id;
                      const isAlreadySelected = selectedIds.includes(item.id) && !isCurrent;

                      if (isAlreadySelected) {
                        return (
                          <div
                            key={item.id}
                            className="px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between opacity-40 cursor-not-allowed bg-[var(--surface-2)]/30 text-[var(--text-muted)] select-none"
                            title="Already selected in comparison"
                          >
                            <span className="truncate text-[var(--text-muted)]">
                              {item.name}
                            </span>
                            <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[var(--surface-2)] text-[var(--text-muted)] flex-shrink-0 ml-2">
                              In comparison
                            </span>
                          </div>
                        );
                      }

                      return (
                        <button
                          key={item.id}
                          type="button"
                          role="option"
                          aria-selected={isCurrent}
                          onClick={() => {
                            onSelect(slotIndex, item.id);
                            setIsOpen(false);
                            setSearchQuery('');
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs flex items-center justify-between transition-colors ${
                            isCurrent
                              ? 'bg-[var(--accent)]/10 text-[var(--accent)] font-semibold'
                              : 'text-[var(--text)] hover:bg-[var(--surface-2)]'
                          }`}
                        >
                          <span className="truncate">{item.name}</span>
                          {isCurrent && (
                            <Check size={13} className="text-[var(--accent)] flex-shrink-0 ml-2" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CompareApiDropdown;

