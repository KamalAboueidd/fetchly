import React, { useState, useMemo, useRef, useEffect } from 'react';
import { useSnapshot } from 'valtio';
import {
  ChevronRight,
  ChevronDown,
  Folder,
  FolderOpen,
  Code,
  Search,
  X,
  Loader2,
  CloudSun,
  Terminal,
  Atom,
  BookOpen,
  DollarSign,
  Database,
  Boxes,
  Image as ImageIcon,
  Gamepad2,
  Sparkles,
  Smile,
  Cat,
  Book,
  Languages,
  BarChart3,
  Network,
  Calendar,
  MapPin,
  Compass,
  Coins,
  Clock,
  Rocket,
  MoonStar,
  CalendarCheck,
  Smartphone,
  ShoppingBag,
  Briefcase,
  Bot,
} from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import type { ExplorerGroupItem, ExplorerApiItem } from './types';
import logo from '../../assets/logo.webp';

interface SidebarProps {
  collections: ExplorerGroupItem[];
  categories: ExplorerGroupItem[];
  apis: Record<string, ExplorerApiItem>;
}

// Map each category to a representative semantic icon
function getCategoryIcon(name: string) {
  const n = (name || '').toLowerCase();
  if (n.includes('weather')) return CloudSun;
  if (n.includes('dev tools') || n.includes('tool')) return Terminal;
  if (n.includes('science')) return Atom;
  if (n.includes('reference')) return BookOpen;
  if (n.includes('finance')) return DollarSign;
  if (n.includes('database')) return Database;
  if (n.includes('mock data') || n.includes('mock')) return Boxes;
  if (n.includes('image') || n.includes('media')) return ImageIcon;
  if (n.includes('game')) return Gamepad2;
  if (n.includes('entertainment')) return Sparkles;
  if (n.includes('anime')) return Smile;
  if (n.includes('animal')) return Cat;
  if (n.includes('book')) return Book;
  if (n.includes('language')) return Languages;
  if (n.includes('data')) return BarChart3;
  if (n.includes('network')) return Network;
  if (n.includes('calendar')) return Calendar;
  if (n.includes('location')) return MapPin;
  if (n.includes('map') || n.includes('geo')) return Compass;
  if (n.includes('crypto')) return Coins;
  if (n.includes('time')) return Clock;
  if (n.includes('space')) return Rocket;
  if (n.includes('arabic') || n.includes('islamic') || n.includes('quran')) return MoonStar;
  return Folder;
}

// Map each collection to a representative semantic icon
function getCollectionIcon(id: string) {
  const i = (id || '').toLowerCase();
  if (i.includes('booking')) return CalendarCheck;
  if (i.includes('flutter')) return Smartphone;
  if (i.includes('ecommerce') || i.includes('commerce') || i.includes('shop')) return ShoppingBag;
  if (i.includes('portfolio')) return Briefcase;
  if (i.includes('ai') || i.includes('bot') || i.includes('chat')) return Bot;
  return Folder;
}

// Utility: Normalize search text by ignoring case, whitespace, hyphens, underscores, dots, etc.
function normalizeSearchText(str: string): string {
  return (str || '').toLowerCase().replace(/[\s\-_./\\+]/g, '');
}

export const ExplorerSidebar: React.FC<SidebarProps> = ({ collections, categories, apis }) => {
  const snap = useSnapshot(explorerStore);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const t = setTimeout(() => setIsMounted(true), 120);
    return () => clearTimeout(t);
  }, []);

  // Logo source resolution (Astro image import compatibility)
  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  const isCollectionsOpen = !!snap.expandedGroups['root:collections'];
  const isCategoriesOpen = !!snap.expandedGroups['root:categories'];

  // Handle search typing with instant loader spinner feedback
  const handleSearchChange = (value: string) => {
    setSearchQuery(value);
    setIsSearching(true);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      setIsSearching(false);
    }, 240);
  };

  useEffect(() => {
    return () => {
      if (searchTimeoutRef.current) {
        clearTimeout(searchTimeoutRef.current);
      }
    };
  }, []);

  // Filtered APIs when search query is entered (supports normalization, word tokens, and case-insensitivity)
  const filteredApis = useMemo(() => {
    const rawQ = searchQuery.trim().toLowerCase();
    if (!rawQ) return [];

    const normQ = normalizeSearchText(rawQ);
    const words = rawQ.split(/\s+/).filter(Boolean);

    return Object.values(apis).filter((a) => {
      const nameNorm = normalizeSearchText(a.name);
      const idNorm = normalizeSearchText(a.id);
      const catNorm = normalizeSearchText(a.category);
      const noteNorm = a.note ? normalizeSearchText(a.note) : '';

      // Direct normalized match on name, id, category
      if (
        nameNorm.includes(normQ) ||
        idNorm.includes(normQ) ||
        catNorm.includes(normQ)
      ) {
        return true;
      }

      // Check collections
      if (a.collections && a.collections.some((col) => normalizeSearchText(col).includes(normQ))) {
        return true;
      }

      // Only search deep notes/descriptions for queries with >= 3 chars so single letters like 's' don't match everything
      if (normQ.length >= 3 && noteNorm.includes(normQ)) {
        return true;
      }

      // Multi-word token match
      if (words.length > 1) {
        const fullHaystack = `${a.name.toLowerCase()} ${a.category.toLowerCase()} ${a.note || ''}`.toLowerCase();
        return words.every((w) => fullHaystack.includes(w) || normalizeSearchText(fullHaystack).includes(normalizeSearchText(w)));
      }

      return false;
    });
  }, [apis, searchQuery]);

  return (
    <div
      role="tree"
      aria-label="API Explorer Navigation"
      className="w-[280px] h-full flex flex-col bg-[var(--exp-surface)] text-[var(--exp-text)] select-none overflow-hidden"
    >
      {/* Sidebar Header */}
      <div className="h-9 px-4 flex items-center justify-between border-b border-[var(--exp-border)] flex-shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
          Workspace Files
        </span>
      </div>

      {/* Quick Search Input with Live Spinner on typing */}
      <div className="p-2 border-b border-[var(--exp-border)] flex-shrink-0">
        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)] text-xs text-[var(--exp-text)]">
          {/* Search icon turns into spinning loader while typing */}
          {isSearching ? (
            <Loader2 size={12} className="text-[var(--exp-accent)] animate-spin flex-shrink-0" />
          ) : (
            <Search size={12} className="text-[var(--exp-muted)] flex-shrink-0" />
          )}

          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearchChange(e.target.value)}
            placeholder="Search APIs by name, category..."
            className="w-full bg-transparent border-0 text-xs text-[var(--exp-text)] placeholder-[var(--exp-muted)]/60 focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setIsSearching(false);
              }}
              className="p-0.5 text-[var(--exp-muted)] hover:text-[var(--exp-text)]"
              aria-label="Clear search"
            >
              <X size={11} />
            </button>
          )}
        </div>
      </div>

      {/* Tree Content */}
      <div className="flex-1 overflow-y-auto overflow-x-hidden py-2 text-sm font-sans dark-scroll">
        {searchQuery.trim() ? (
          <div className="px-2 space-y-1">
            <span className="block px-2 text-[10px] font-mono text-[var(--exp-muted)] uppercase tracking-wider mb-1">
              Search Results ({filteredApis.length})
            </span>
            {filteredApis.length === 0 ? (
              <div className="px-3 py-10 flex flex-col items-center justify-center text-center select-none space-y-2.5">
                <img
                  src={logoSrc}
                  alt=""
                  className="w-8 h-8 grayscale opacity-30 object-contain"
                />
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[var(--exp-text)] opacity-80">
                    No matching APIs found
                  </p>
                  <p className="text-[11px] text-[var(--exp-muted)] max-w-[190px] leading-relaxed">
                    No results for &ldquo;{searchQuery}&rdquo;. Try another name or category.
                  </p>
                </div>
              </div>
            ) : (
              filteredApis.map((api) => {
                const isSelected = snap.activeTab === api.id;
                return (
                  <button
                    key={api.id}
                    type="button"
                    disabled={snap.isRunning}
                    onClick={() => {
                      explorerActions.openApi(api.id);
                    }}
                    className={`w-full flex items-center justify-between px-2 py-1.5 text-xs rounded transition-colors duration-150 ${
                      snap.isRunning ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
                    } ${
                      isSelected
                        ? 'bg-[var(--exp-bg)] text-[var(--exp-accent)] border-l-2 border-[var(--exp-accent)] font-medium'
                        : 'text-[var(--exp-muted)] hover:text-[var(--exp-accent)] hover:bg-[var(--exp-bg)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <Code size={12} className="flex-shrink-0 text-[var(--exp-muted)]" />
                      <span className="truncate">{api.name}</span>
                    </div>
                    <span className="text-[10px] font-mono text-[var(--exp-muted)] ml-1 flex-shrink-0">
                      {api.category}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        ) : !isMounted ? (
          /* Sidebar Tree Shimmer Skeleton */
          <div className="p-3 space-y-3 animate-pulse select-none font-mono text-xs">
            {/* Collections Skeleton */}
            <div className="space-y-2">
              <div className="flex items-center justify-between py-1 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-[var(--exp-border)]" />
                  <div className="w-20 h-3 rounded bg-[var(--exp-border)]" />
                </div>
                <div className="w-5 h-2.5 rounded bg-[var(--exp-border)]/60" />
              </div>
              <div className="pl-5 space-y-2 border-l border-[var(--exp-border)]/40 ml-2">
                <div className="flex items-center justify-between py-0.5">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-[var(--exp-border)]/60" />
                    <div className="w-24 h-2.5 rounded bg-[var(--exp-border)]/60" />
                  </div>
                  <div className="w-6 h-2 rounded bg-[var(--exp-border)]/40" />
                </div>
                <div className="flex items-center justify-between py-0.5">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-[var(--exp-border)]/60" />
                    <div className="w-28 h-2.5 rounded bg-[var(--exp-border)]/60" />
                  </div>
                  <div className="w-5 h-2 rounded bg-[var(--exp-border)]/40" />
                </div>
              </div>
            </div>

            {/* Categories Skeleton */}
            <div className="space-y-2 pt-2">
              <div className="flex items-center justify-between py-1 px-1">
                <div className="flex items-center gap-2">
                  <div className="w-3 h-3 rounded bg-[var(--exp-border)]" />
                  <div className="w-24 h-3 rounded bg-[var(--exp-border)]" />
                </div>
                <div className="w-5 h-2.5 rounded bg-[var(--exp-border)]/60" />
              </div>
              <div className="pl-5 space-y-2 border-l border-[var(--exp-border)]/40 ml-2">
                <div className="flex items-center justify-between py-0.5">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-[var(--exp-border)]/60" />
                    <div className="w-26 h-2.5 rounded bg-[var(--exp-border)]/60" />
                  </div>
                  <div className="w-5 h-2 rounded bg-[var(--exp-border)]/40" />
                </div>
                <div className="flex items-center justify-between py-0.5">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded bg-[var(--exp-border)]/60" />
                    <div className="w-18 h-2.5 rounded bg-[var(--exp-border)]/60" />
                  </div>
                  <div className="w-6 h-2 rounded bg-[var(--exp-border)]/40" />
                </div>
              </div>
            </div>
          </div>
        ) : (
          <>
        {/* Group 1: Collections */}
        <div>
          <button
            type="button"
            role="treeitem"
            aria-expanded={isCollectionsOpen}
            onClick={() => explorerActions.toggleGroup('root:collections')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                explorerActions.toggleGroup('root:collections');
              }
            }}
            className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)] hover:text-[var(--exp-text)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
          >
            <div className="flex items-center gap-1.5">
              {isCollectionsOpen ? (
                <ChevronDown size={14} aria-hidden="true" />
              ) : (
                <ChevronRight size={14} aria-hidden="true" />
              )}
              <span>Collections</span>
            </div>
            <span className="text-[11px] font-mono text-[var(--exp-muted)]">
              {collections.length}
            </span>
          </button>

          {isCollectionsOpen && (
            <div role="group" className="pl-2">
              {collections.map((col) => {
                const groupKey = `col:${col.id}`;
                const isGroupExpanded = !!snap.expandedGroups[groupKey];
                const ColIcon = getCollectionIcon(col.id || col.name);

                return (
                  <div key={col.id} className="my-0.5">
                    <button
                      type="button"
                      role="treeitem"
                      aria-expanded={isGroupExpanded}
                      onClick={() => explorerActions.toggleGroup(groupKey)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          explorerActions.toggleGroup(groupKey);
                        }
                      }}
                      className="w-full flex items-center justify-between px-2 py-1 rounded text-xs text-[var(--exp-text)] hover:bg-[var(--exp-bg)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <ChevronRight
                          size={11}
                          className={`text-[var(--exp-muted)] transition-transform duration-150 flex-shrink-0 ${
                            isGroupExpanded ? 'rotate-90 text-[var(--exp-text)]' : ''
                          }`}
                        />
                        <ColIcon size={13} className="text-[var(--exp-muted)] flex-shrink-0" aria-hidden="true" />
                        <span className="truncate">{col.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--exp-muted)] ml-2">
                        {col.count}
                      </span>
                    </button>

                    {isGroupExpanded && (
                      <div role="group" className="pl-4 border-l border-[var(--exp-border)] ml-3 my-0.5 space-y-0.5">
                        {col.apiIds.map((apiId) => {
                          const api = apis[apiId];
                          if (!api) return null;
                          const isSelected = snap.activeTab === apiId;

                          return (
                            <button
                              key={apiId}
                              type="button"
                              role="treeitem"
                              disabled={snap.isRunning}
                              aria-selected={isSelected}
                              onClick={() => explorerActions.openApi(apiId)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  explorerActions.openApi(apiId);
                                }
                              }}
                              className={`w-full flex items-center gap-1.5 px-2 py-1 text-xs rounded transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)] ${
                                snap.isRunning ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
                              } ${
                                isSelected
                                  ? 'bg-[var(--exp-bg)] text-[var(--exp-accent)] border-l-2 border-[var(--exp-accent)] pl-1.5 font-medium'
                                  : 'text-[var(--exp-muted)] hover:text-[var(--exp-accent)] hover:bg-[var(--exp-bg)]'
                              }`}
                            >
                              <Code size={12} className="flex-shrink-0 text-[var(--exp-muted)]" aria-hidden="true" />
                              <span className="truncate">{api.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Group 2: Categories */}
        <div className="mt-3">
          <button
            type="button"
            role="treeitem"
            aria-expanded={isCategoriesOpen}
            onClick={() => explorerActions.toggleGroup('root:categories')}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                explorerActions.toggleGroup('root:categories');
              }
            }}
            className="w-full flex items-center justify-between px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)] hover:text-[var(--exp-text)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
          >
            <div className="flex items-center gap-1.5">
              {isCategoriesOpen ? (
                <ChevronDown size={14} aria-hidden="true" />
              ) : (
                <ChevronRight size={14} aria-hidden="true" />
              )}
              <span>Categories</span>
            </div>
            <span className="text-[11px] font-mono text-[var(--exp-muted)]">
              {categories.length}
            </span>
          </button>

          {isCategoriesOpen && (
            <div role="group" className="pl-2">
              {categories.map((cat) => {
                const groupKey = `cat:${cat.id}`;
                const isGroupExpanded = !!snap.expandedGroups[groupKey];
                const CatIcon = getCategoryIcon(cat.name || cat.id);

                return (
                  <div key={cat.id} className="my-0.5">
                    <button
                      type="button"
                      role="treeitem"
                      aria-expanded={isGroupExpanded}
                      onClick={() => explorerActions.toggleGroup(groupKey)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          explorerActions.toggleGroup(groupKey);
                        }
                      }}
                      className="w-full flex items-center justify-between px-2 py-1 rounded text-xs text-[var(--exp-text)] hover:bg-[var(--exp-bg)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
                    >
                      <div className="flex items-center gap-1.5 truncate">
                        <ChevronRight
                          size={11}
                          className={`text-[var(--exp-muted)] transition-transform duration-150 flex-shrink-0 ${
                            isGroupExpanded ? 'rotate-90 text-[var(--exp-text)]' : ''
                          }`}
                        />
                        <CatIcon size={13} className="text-[var(--exp-muted)] flex-shrink-0" aria-hidden="true" />
                        <span className="truncate">{cat.name}</span>
                      </div>
                      <span className="text-[10px] font-mono text-[var(--exp-muted)] ml-2">
                        {cat.count}
                      </span>
                    </button>

                    {isGroupExpanded && (
                      <div role="group" className="pl-4 border-l border-[var(--exp-border)] ml-3 my-0.5 space-y-0.5">
                        {cat.apiIds.map((apiId) => {
                          const api = apis[apiId];
                          if (!api) return null;
                          const isSelected = snap.activeTab === apiId;

                          return (
                            <button
                              key={apiId}
                              type="button"
                              role="treeitem"
                              disabled={snap.isRunning}
                              aria-selected={isSelected}
                              onClick={() => explorerActions.openApi(apiId)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  explorerActions.openApi(apiId);
                                }
                              }}
                              className={`w-full flex items-center gap-1.5 px-2 py-1 text-xs rounded transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)] ${
                                snap.isRunning ? 'opacity-50 cursor-not-allowed pointer-events-none' : ''
                              } ${
                                isSelected
                                  ? 'bg-[var(--exp-bg)] text-[var(--exp-accent)] border-l-2 border-[var(--exp-accent)] pl-1.5 font-medium'
                                  : 'text-[var(--exp-muted)] hover:text-[var(--exp-accent)] hover:bg-[var(--exp-bg)]'
                              }`}
                            >
                              <Code size={12} className="flex-shrink-0 text-[var(--exp-muted)]" aria-hidden="true" />
                              <span className="truncate">{api.name}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
        </>
        )}
      </div>
    </div>
  );
};
