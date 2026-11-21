import React, { useState, useMemo, useRef, useEffect, useCallback } from 'react';
import { useSnapshot } from 'valtio';
import {
  ChevronRight,
  Search,
  X,
  Code,
  Folder,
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
  Download,
} from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import type { ExplorerGroupItem, ExplorerApiItem } from './types';
import { SIDEBAR_GROUP_MIN } from '../../config';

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

// Normalize search text by ignoring case, whitespace, hyphens, underscores, dots, etc.
function normalizeSearchText(str: string): string {
  return (str || '').toLowerCase().replace(/[\s\-_./\\+]/g, '');
}

interface TreeItemDescriptor {
  domId: string;
  key: string;
  level: number;
  isExpandable: boolean;
  isExpanded?: boolean;
  parentId?: string;
  apiId?: string;
}

export const ExplorerSidebar: React.FC<SidebarProps> = ({ collections, categories, apis }) => {
  const snap = useSnapshot(explorerStore);
  const treeContainerRef = useRef<HTMLDivElement>(null);
  const [activeTreeId, setActiveTreeId] = useState<string | null>(null);
  const [selectedTreeDomId, setSelectedTreeDomId] = useState<string | null>(null);

  const isFilterActive =
    snap.searchQuery.trim().length > 0 || snap.authFilter !== 'all' || snap.corsFilter;

  // Filter APIs based on search query, auth filter, and cors filter (B4)
  const matchingApiIds = useMemo(() => {
    const rawQ = snap.searchQuery.trim().toLowerCase();
    const normQ = normalizeSearchText(rawQ);
    const words = rawQ.split(/\s+/).filter(Boolean);

    const matches = new Set<string>();

    for (const api of Object.values(apis)) {
      // Auth filter check
      if (snap.authFilter === 'none' && api.auth !== 'none') continue;
      if (snap.authFilter === 'key' && api.auth !== 'key') continue;
      if (snap.authFilter === 'service' && api.auth !== 'service') continue;

      // CORS filter check
      if (snap.corsFilter && api.cors_expected !== true) continue;

      // Search query check
      if (normQ) {
        const nameNorm = normalizeSearchText(api.name);
        const idNorm = normalizeSearchText(api.id);
        const catNorm = normalizeSearchText(api.category);
        const noteNorm = api.note ? normalizeSearchText(api.note) : '';

        const directMatch =
          nameNorm.includes(normQ) ||
          idNorm.includes(normQ) ||
          catNorm.includes(normQ) ||
          (api.collections && api.collections.some((col) => normalizeSearchText(col).includes(normQ))) ||
          (normQ.length >= 3 && noteNorm.includes(normQ));

        if (!directMatch) {
          if (words.length > 1) {
            const fullHaystack = `${api.name} ${api.category} ${api.note || ''}`.toLowerCase();
            const normHaystack = normalizeSearchText(fullHaystack);
            const allWords = words.every(
              (w) => fullHaystack.includes(w) || normHaystack.includes(normalizeSearchText(w))
            );
            if (!allWords) continue;
          } else {
            continue;
          }
        }
      }

      matches.add(api.id);
    }

    return matches;
  }, [apis, snap.searchQuery, snap.authFilter, snap.corsFilter]);

  // Compute processed Collections with subgroups (B1)
  const processedCollections = useMemo(() => {
    return collections
      .map((col) => {
        const matchingIds = col.apiIds.filter((id) => matchingApiIds.has(id));
        const totalInCol = col.apiIds.length;
        const hasSubgroups = totalInCol >= SIDEBAR_GROUP_MIN;

        if (!hasSubgroups) {
          const flatApis = matchingIds
            .map((id) => apis[id])
            .filter(Boolean)
            .sort((a, b) => a.name.localeCompare(b.name));

          return {
            col,
            matchingIds,
            hasSubgroups: false as const,
            flatApis,
          };
        }

        // Subgroups by category inside collection
        const groupMap: Record<string, ExplorerApiItem[]> = {};
        for (const id of matchingIds) {
          const api = apis[id];
          if (!api) continue;
          const cat = api.category || 'Other';
          if (!groupMap[cat]) groupMap[cat] = [];
          groupMap[cat].push(api);
        }

        const subgroups = Object.entries(groupMap)
          .map(([categoryName, subApis]) => ({
            categoryName,
            count: subApis.length,
            apis: subApis.sort((a, b) => a.name.localeCompare(b.name)),
          }))
          .sort((a, b) => {
            if (b.count !== a.count) return b.count - a.count;
            return a.categoryName.localeCompare(b.categoryName);
          });

        return {
          col,
          matchingIds,
          hasSubgroups: true as const,
          subgroups,
        };
      })
      .filter((item) => (isFilterActive ? item.matchingIds.length > 0 : true));
  }, [collections, matchingApiIds, apis, isFilterActive]);

  // Compute processed Categories (B1)
  const processedCategories = useMemo(() => {
    return categories
      .map((cat) => {
        const matchingIds = cat.apiIds.filter((id) => matchingApiIds.has(id));
        const catApis = matchingIds
          .map((id) => apis[id])
          .filter(Boolean)
          .sort((a, b) => a.name.localeCompare(b.name));

        return {
          cat,
          matchingIds,
          apis: catApis,
        };
      })
      .filter((item) => (isFilterActive ? item.matchingIds.length > 0 : true));
  }, [categories, matchingApiIds, apis, isFilterActive]);

  // Compute ordered visible tree items for roving tabIndex & WAI-ARIA keyboard navigation (B5)
  const visibleTreeItems = useMemo(() => {
    const items: TreeItemDescriptor[] = [];

    const isCollectionsOpen = isFilterActive || !!snap.expandedGroups['root:collections'];
    const isCategoriesOpen = isFilterActive || !!snap.expandedGroups['root:categories'];

    // Collections Root
    if (processedCollections.length > 0) {
      const rootColId = 'tree:root:collections';
      items.push({
        domId: rootColId,
        key: 'root:collections',
        level: 0,
        isExpandable: true,
        isExpanded: isCollectionsOpen,
      });

      if (isCollectionsOpen) {
        for (const c of processedCollections) {
          const colKey = `col:${c.col.id}`;
          const isColExpanded = isFilterActive || !!snap.expandedGroups[colKey];
          const colDomId = `tree:${colKey}`;

          items.push({
            domId: colDomId,
            key: colKey,
            level: 1,
            isExpandable: true,
            isExpanded: isColExpanded,
            parentId: rootColId,
          });

          if (isColExpanded) {
            if (c.hasSubgroups) {
              for (const sub of c.subgroups) {
                const subKey = `col:${c.col.id}:cat:${sub.categoryName}`;
                const isSubExpanded = isFilterActive || !!snap.expandedGroups[subKey];
                const subDomId = `tree:${subKey}`;

                items.push({
                  domId: subDomId,
                  key: subKey,
                  level: 2,
                  isExpandable: true,
                  isExpanded: isSubExpanded,
                  parentId: colDomId,
                });

                if (isSubExpanded) {
                  for (const api of sub.apis) {
                    const apiDomId = `tree:col:${c.col.id}:cat:${sub.categoryName}:api:${api.id}`;
                    items.push({
                      domId: apiDomId,
                      key: api.id,
                      level: 3,
                      isExpandable: false,
                      parentId: subDomId,
                      apiId: api.id,
                    });
                  }
                }
              }
            } else {
              for (const api of c.flatApis) {
                const apiDomId = `tree:col:${c.col.id}:api:${api.id}`;
                items.push({
                  domId: apiDomId,
                  key: api.id,
                  level: 2,
                  isExpandable: false,
                  parentId: colDomId,
                  apiId: api.id,
                });
              }
            }
          }
        }
      }
    }

    // Categories Root
    if (processedCategories.length > 0) {
      const rootCatId = 'tree:root:categories';
      items.push({
        domId: rootCatId,
        key: 'root:categories',
        level: 0,
        isExpandable: true,
        isExpanded: isCategoriesOpen,
      });

      if (isCategoriesOpen) {
        for (const catItem of processedCategories) {
          const catKey = `cat:${catItem.cat.id}`;
          const isCatExpanded = isFilterActive || !!snap.expandedGroups[catKey];
          const catDomId = `tree:${catKey}`;

          items.push({
            domId: catDomId,
            key: catKey,
            level: 1,
            isExpandable: true,
            isExpanded: isCatExpanded,
            parentId: rootCatId,
          });

          if (isCatExpanded) {
            for (const api of catItem.apis) {
              const apiDomId = `tree:cat:${catItem.cat.id}:api:${api.id}`;
              items.push({
                domId: apiDomId,
                key: api.id,
                level: 2,
                isExpandable: false,
                parentId: catDomId,
                apiId: api.id,
              });
            }
          }
        }
      }
    }

    return items;
  }, [
    processedCollections,
    processedCategories,
    isFilterActive,
    snap.expandedGroups,
  ]);

  // Set initial activeTreeId to the activeTab API or first item (B5 roving tabIndex)
  useEffect(() => {
    if (visibleTreeItems.length === 0) {
      setActiveTreeId(null);
      setSelectedTreeDomId(null);
      return;
    }

    if (!activeTreeId || !visibleTreeItems.some((i) => i.domId === activeTreeId)) {
      if (snap.activeTab) {
        const found = visibleTreeItems.find((i) => i.apiId === snap.activeTab);
        if (found) {
          setActiveTreeId(found.domId);
          setSelectedTreeDomId(found.domId);
          return;
        }
      }
      setActiveTreeId(visibleTreeItems[0].domId);
    }
  }, [visibleTreeItems, snap.activeTab, activeTreeId]);

  // Keep selectedTreeDomId in sync with activeTab without multiple duplicates
  useEffect(() => {
    if (!snap.activeTab) {
      setSelectedTreeDomId(null);
      return;
    }
    if (selectedTreeDomId && selectedTreeDomId.endsWith(`:api:${snap.activeTab}`)) {
      return;
    }
    const matching = visibleTreeItems.find((i) => i.apiId === snap.activeTab);
    if (matching) {
      setSelectedTreeDomId(matching.domId);
    }
  }, [snap.activeTab, visibleTreeItems, selectedTreeDomId]);

  // Scroll activeTab API into view respecting prefers-reduced-motion (B3)
  useEffect(() => {
    if (!snap.activeTab || !treeContainerRef.current) return;

    const el = treeContainerRef.current.querySelector(
      `[data-api-id="${CSS.escape(snap.activeTab)}"]`
    ) as HTMLElement | null;

    if (el) {
      const prefersReducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      el.scrollIntoView({
        block: 'nearest',
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
      });
    }
  }, [snap.activeTab]);

  // WAI-ARIA Tree Keyboard Handler (B5)
  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLDivElement>) => {
      if (visibleTreeItems.length === 0) return;

      const currentIndex = visibleTreeItems.findIndex((i) => i.domId === activeTreeId);
      const safeIndex = currentIndex === -1 ? 0 : currentIndex;
      const currentItem = visibleTreeItems[safeIndex];

      switch (e.key) {
        case 'ArrowDown': {
          e.preventDefault();
          const nextIndex = Math.min(safeIndex + 1, visibleTreeItems.length - 1);
          const nextItem = visibleTreeItems[nextIndex];
          setActiveTreeId(nextItem.domId);
          const el = document.getElementById(nextItem.domId);
          el?.focus();
          break;
        }
        case 'ArrowUp': {
          e.preventDefault();
          const prevIndex = Math.max(safeIndex - 1, 0);
          const prevItem = visibleTreeItems[prevIndex];
          setActiveTreeId(prevItem.domId);
          const el = document.getElementById(prevItem.domId);
          el?.focus();
          break;
        }
        case 'ArrowRight': {
          e.preventDefault();
          if (currentItem.isExpandable) {
            if (!currentItem.isExpanded) {
              explorerActions.setGroupExpanded(currentItem.key, true);
            } else if (safeIndex + 1 < visibleTreeItems.length) {
              const childItem = visibleTreeItems[safeIndex + 1];
              setActiveTreeId(childItem.domId);
              document.getElementById(childItem.domId)?.focus();
            }
          }
          break;
        }
        case 'ArrowLeft': {
          e.preventDefault();
          if (currentItem.isExpandable && currentItem.isExpanded) {
            explorerActions.setGroupExpanded(currentItem.key, false);
          } else if (currentItem.parentId) {
            const parentItem = visibleTreeItems.find((i) => i.domId === currentItem.parentId);
            if (parentItem) {
              setActiveTreeId(parentItem.domId);
              document.getElementById(parentItem.domId)?.focus();
            }
          }
          break;
        }
        case 'Home': {
          e.preventDefault();
          const firstItem = visibleTreeItems[0];
          setActiveTreeId(firstItem.domId);
          document.getElementById(firstItem.domId)?.focus();
          break;
        }
        case 'End': {
          e.preventDefault();
          const lastItem = visibleTreeItems[visibleTreeItems.length - 1];
          setActiveTreeId(lastItem.domId);
          document.getElementById(lastItem.domId)?.focus();
          break;
        }
        case 'Enter':
        case ' ': {
          e.preventDefault();
          if (currentItem.isExpandable) {
            explorerActions.toggleGroup(currentItem.key);
          } else if (currentItem.apiId) {
            explorerActions.openApi(currentItem.apiId, true, apis, collections, categories);
          }
          break;
        }
        default:
          break;
      }
    },
    [visibleTreeItems, activeTreeId, apis, collections, categories]
  );

  return (
    <div className="w-[280px] h-full flex flex-col bg-[var(--exp-surface)] text-[var(--exp-text)] select-none overflow-hidden font-sans">
      {/* Sidebar Top Header */}
      <div className="h-9 px-3 flex items-center justify-between border-b border-[var(--exp-border)] flex-shrink-0">
        <span className="text-[11px] font-medium text-[var(--exp-muted)]">
          Workspace files
        </span>
      </div>

      {/* Quick Search Input (B4) */}
      <div className="p-2 border-b border-[var(--exp-border)] flex-shrink-0 space-y-2">
        <div className="flex items-center gap-1.5 px-2 py-1 rounded bg-[var(--exp-bg)] border border-[var(--exp-border)] text-xs text-[var(--exp-text)]">
          <Search size={12} className="text-[var(--exp-muted)] flex-shrink-0" />
          <input
            type="text"
            value={snap.searchQuery}
            onChange={(e) => explorerActions.setSearchQuery(e.target.value)}
            placeholder="Search APIs by name, category..."
            className="w-full bg-transparent border-0 text-xs text-[var(--exp-text)] placeholder-[var(--exp-muted)]/60 focus:outline-none"
          />
          {snap.searchQuery && (
            <button
              type="button"
              onClick={() => explorerActions.setSearchQuery('')}
              className="p-0.5 text-[var(--exp-muted)] hover:text-[var(--exp-text)] transition-colors duration-150"
              aria-label="Clear search"
            >
              <X size={11} />
            </button>
          )}
        </div>

        {/* Filter Toggle Chips (B4) */}
        <div className="flex items-center gap-1 flex-wrap">
          <button
            type="button"
            aria-pressed={snap.authFilter === 'none'}
            onClick={() => explorerActions.toggleAuthFilter('none')}
            className={`h-5 px-2 text-[10px] rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
              snap.authFilter === 'none'
                ? 'border-[var(--exp-accent)] text-[var(--exp-accent)] bg-[var(--exp-bg)] font-medium'
                : 'border-[var(--exp-border)] text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:border-[var(--exp-muted)]/60 bg-transparent'
            }`}
          >
            No key
          </button>

          <button
            type="button"
            aria-pressed={snap.authFilter === 'key'}
            onClick={() => explorerActions.toggleAuthFilter('key')}
            className={`h-5 px-2 text-[10px] rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
              snap.authFilter === 'key'
                ? 'border-[var(--exp-accent)] text-[var(--exp-accent)] bg-[var(--exp-bg)] font-medium'
                : 'border-[var(--exp-border)] text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:border-[var(--exp-muted)]/60 bg-transparent'
            }`}
          >
            Needs key
          </button>

          <button
            type="button"
            aria-pressed={snap.authFilter === 'service'}
            onClick={() => explorerActions.toggleAuthFilter('service')}
            className={`h-5 px-2 text-[10px] rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
              snap.authFilter === 'service'
                ? 'border-[var(--exp-accent)] text-[var(--exp-accent)] bg-[var(--exp-bg)] font-medium'
                : 'border-[var(--exp-border)] text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:border-[var(--exp-muted)]/60 bg-transparent'
            }`}
          >
            Service
          </button>

          <button
            type="button"
            aria-pressed={snap.corsFilter}
            onClick={() => explorerActions.toggleCorsFilter()}
            className={`h-5 px-2 text-[10px] rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
              snap.corsFilter
                ? 'border-[var(--exp-accent)] text-[var(--exp-accent)] bg-[var(--exp-bg)] font-medium'
                : 'border-[var(--exp-border)] text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:border-[var(--exp-muted)]/60 bg-transparent'
            }`}
          >
            CORS expected
          </button>
        </div>
      </div>

      {/* Tree Content Area (B1, B2, B3, B4, B5) */}
      <div
        ref={treeContainerRef}
        role="tree"
        aria-label="API Explorer Navigation"
        onKeyDown={handleKeyDown}
        className="flex-1 overflow-y-auto overflow-x-hidden py-1 text-xs dark-scroll focus:outline-none"
      >
        {/* Empty State when filters yield 0 results (B4) */}
        {isFilterActive && matchingApiIds.size === 0 ? (
          <div className="px-4 py-10 flex flex-col items-center justify-center text-center space-y-3">
            <p className="text-xs text-[var(--exp-muted)] leading-relaxed">
              No APIs match your current filters.
            </p>
            <button
              type="button"
              onClick={() => explorerActions.clearFilters()}
              className="text-xs text-[var(--exp-text)] border border-[var(--exp-border)] rounded px-3 py-1 hover:bg-[var(--exp-bg)] transition-colors duration-150 font-medium focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)]"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <div className="space-y-0.5">
            {/* Collections Group */}
            {processedCollections.length > 0 && (() => {
              const rootKey = 'root:collections';
              const isColRootOpen = isFilterActive || !!snap.expandedGroups[rootKey];
              const rootDomId = 'tree:root:collections';
              const isRootActive = activeTreeId === rootDomId;

              return (
                <div>
                  {/* Root Collections Item */}
                  <div
                    id={rootDomId}
                    role="treeitem"
                    aria-expanded={isColRootOpen}
                    tabIndex={isRootActive ? 0 : -1}
                    onFocus={() => setActiveTreeId(rootDomId)}
                    onClick={() => explorerActions.toggleGroup(rootKey)}
                    className={`h-7 px-2 flex items-center justify-between cursor-pointer rounded transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
                      isRootActive ? 'bg-[var(--exp-bg)]' : 'hover:bg-[var(--exp-bg)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <ChevronRight
                        size={12}
                        className={`text-[var(--exp-muted)] transition-transform duration-150 flex-shrink-0 ${
                          isColRootOpen ? 'rotate-90 text-[var(--exp-text)]' : ''
                        }`}
                      />
                      <Folder size={13} className="text-[var(--exp-muted)] flex-shrink-0" />
                      <span className="font-medium text-[var(--exp-text)] truncate">
                        Collections
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--exp-muted)] ml-1 flex-shrink-0">
                      {processedCollections.length}
                    </span>
                  </div>

                  {/* Collections List */}
                  {isColRootOpen && (
                    <div role="group">
                      {processedCollections.map(({ col, matchingIds, hasSubgroups, flatApis, subgroups }) => {
                        const colKey = `col:${col.id}`;
                        const isColExpanded = isFilterActive || !!snap.expandedGroups[colKey];
                        const colDomId = `tree:${colKey}`;
                        const isColActive = activeTreeId === colDomId;
                        const ColIcon = getCollectionIcon(col.id);

                        return (
                          <div key={col.id}>
                            {/* Collection Item (Level 1: pl-5) */}
                            <div
                              id={colDomId}
                              role="treeitem"
                              aria-expanded={isColExpanded}
                              tabIndex={isColActive ? 0 : -1}
                              onFocus={() => setActiveTreeId(colDomId)}
                              onClick={() => explorerActions.toggleGroup(colKey)}
                              className={`h-7 pl-5 pr-2 flex items-center justify-between cursor-pointer rounded transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
                                isColActive ? 'bg-[var(--exp-bg)]' : 'hover:bg-[var(--exp-bg)]'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <ChevronRight
                                  size={12}
                                  className={`text-[var(--exp-muted)] transition-transform duration-150 flex-shrink-0 ${
                                    isColExpanded ? 'rotate-90 text-[var(--exp-text)]' : ''
                                  }`}
                                />
                                <ColIcon size={13} className="text-[var(--exp-muted)] flex-shrink-0" />
                                <span className="text-[var(--exp-text)] truncate">
                                  {col.name}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 flex-shrink-0">
                                <a
                                  href={`/exports/${col.id}.postman.json`}
                                  download={`${col.id}.postman.json`}
                                  aria-label={`Download ${col.name} for Postman`}
                                  title={`Download ${col.name} for Postman`}
                                  onClick={(e) => e.stopPropagation()}
                                  className="p-1 rounded text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:bg-[var(--exp-bg)] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)]"
                                >
                                  <Download size={12} aria-hidden="true" />
                                </a>
                                <span className="text-[10px] font-mono text-[var(--exp-muted)]">
                                  {isFilterActive ? matchingIds.length : col.count}
                                </span>
                              </div>
                            </div>

                            {/* Collection Contents */}
                            {isColExpanded && (
                              <div role="group">
                                {hasSubgroups ? (
                                  /* Subgroups by Category (Level 2: pl-8) */
                                  subgroups.map((sub) => {
                                    const subKey = `col:${col.id}:cat:${sub.categoryName}`;
                                    const isSubExpanded = isFilterActive || !!snap.expandedGroups[subKey];
                                    const subDomId = `tree:${subKey}`;
                                    const isSubActive = activeTreeId === subDomId;
                                    const SubCatIcon = getCategoryIcon(sub.categoryName);

                                    return (
                                      <div key={sub.categoryName}>
                                        <div
                                          id={subDomId}
                                          role="treeitem"
                                          aria-expanded={isSubExpanded}
                                          tabIndex={isSubActive ? 0 : -1}
                                          onFocus={() => setActiveTreeId(subDomId)}
                                          onClick={() => explorerActions.toggleGroup(subKey)}
                                          className={`h-7 pl-8 pr-2 flex items-center justify-between cursor-pointer rounded transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
                                            isSubActive ? 'bg-[var(--exp-bg)]' : 'hover:bg-[var(--exp-bg)]'
                                          }`}
                                        >
                                          <div className="flex items-center gap-1.5 truncate">
                                            <ChevronRight
                                              size={12}
                                              className={`text-[var(--exp-muted)] transition-transform duration-150 flex-shrink-0 ${
                                                isSubExpanded ? 'rotate-90 text-[var(--exp-text)]' : ''
                                              }`}
                                            />
                                            <SubCatIcon size={12} className="text-[var(--exp-muted)] flex-shrink-0" />
                                            <span className="text-[var(--exp-text)] truncate text-[11px]">
                                              {sub.categoryName}
                                            </span>
                                          </div>
                                          <span className="text-[10px] font-mono text-[var(--exp-muted)] ml-1 flex-shrink-0">
                                            {sub.count}
                                          </span>
                                        </div>

                                        {/* Subgroup APIs (Level 3: pl-11) */}
                                        {isSubExpanded && (
                                          <div role="group">
                                            {sub.apis.map((api) => {
                                              const apiDomId = `tree:col:${col.id}:cat:${sub.categoryName}:api:${api.id}`;
                                              const isApiActive = activeTreeId === apiDomId;
                                              const isSelected = selectedTreeDomId === apiDomId;

                                              return (
                                                <div
                                                  key={api.id}
                                                  id={apiDomId}
                                                  role="treeitem"
                                                  data-api-id={api.id}
                                                  aria-selected={isSelected}
                                                  tabIndex={isApiActive ? 0 : -1}
                                                  onFocus={() => {
                                                    setActiveTreeId(apiDomId);
                                                    setSelectedTreeDomId(apiDomId);
                                                  }}
                                                  onClick={() => {
                                                    setSelectedTreeDomId(apiDomId);
                                                    setActiveTreeId(apiDomId);
                                                    explorerActions.openApi(
                                                      api.id,
                                                      true,
                                                      apis,
                                                      collections,
                                                      categories
                                                    );
                                                  }}
                                                  className={`h-7 pl-11 pr-2 flex items-center justify-between cursor-pointer rounded transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
                                                    isSelected
                                                      ? 'bg-[var(--exp-accent)]/10 text-[var(--exp-accent)] font-medium'
                                                      : isApiActive
                                                      ? 'bg-[var(--exp-surface-2)] text-[var(--exp-text)]'
                                                      : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:bg-[var(--exp-bg)]'
                                                  }`}
                                                >
                                                  <div className="flex items-center gap-1.5 truncate">
                                                    <Code size={12} className={isSelected ? 'text-[var(--exp-accent)] flex-shrink-0' : 'text-[var(--exp-muted)] flex-shrink-0'} />
                                                    <span className="truncate">{api.name}</span>
                                                  </div>
                                                  {api.auth && api.auth !== 'none' && (
                                                    <span className="text-[10px] font-mono text-[var(--exp-muted)] ml-1 flex-shrink-0">
                                                      {api.auth}
                                                    </span>
                                                  )}
                                                </div>
                                              );
                                            })}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })
                                ) : (
                                  /* Flat Collection APIs (Level 2: pl-8) */
                                  flatApis.map((api) => {
                                    const apiDomId = `tree:col:${col.id}:api:${api.id}`;
                                    const isApiActive = activeTreeId === apiDomId;
                                    const isSelected = selectedTreeDomId === apiDomId;

                                    return (
                                      <div
                                        key={api.id}
                                        id={apiDomId}
                                        role="treeitem"
                                        data-api-id={api.id}
                                        aria-selected={isSelected}
                                        tabIndex={isApiActive ? 0 : -1}
                                        onFocus={() => {
                                          setActiveTreeId(apiDomId);
                                          setSelectedTreeDomId(apiDomId);
                                        }}
                                        onClick={() => {
                                          setSelectedTreeDomId(apiDomId);
                                          setActiveTreeId(apiDomId);
                                          explorerActions.openApi(
                                            api.id,
                                            true,
                                            apis,
                                            collections,
                                            categories
                                          );
                                        }}
                                        className={`h-7 pl-8 pr-2 flex items-center justify-between cursor-pointer rounded transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
                                          isSelected
                                            ? 'bg-[var(--exp-accent)]/10 text-[var(--exp-accent)] font-medium'
                                            : isApiActive
                                            ? 'bg-[var(--exp-surface-2)] text-[var(--exp-text)]'
                                            : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:bg-[var(--exp-bg)]'
                                        }`}
                                      >
                                        <div className="flex items-center gap-1.5 truncate">
                                          <Code size={12} className={isSelected ? 'text-[var(--exp-accent)] flex-shrink-0' : 'text-[var(--exp-muted)] flex-shrink-0'} />
                                          <span className="truncate">{api.name}</span>
                                        </div>
                                        {api.auth && api.auth !== 'none' && (
                                          <span className="text-[10px] font-mono text-[var(--exp-muted)] ml-1 flex-shrink-0">
                                            {api.auth}
                                          </span>
                                        )}
                                      </div>
                                    );
                                  })
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })()}

            {/* Categories Group (Top-level Categories keeps current structure) */}
            {processedCategories.length > 0 && (() => {
              const rootKey = 'root:categories';
              const isCatRootOpen = isFilterActive || !!snap.expandedGroups[rootKey];
              const rootDomId = 'tree:root:categories';
              const isRootActive = activeTreeId === rootDomId;

              return (
                <div className="pt-1">
                  {/* Root Categories Item */}
                  <div
                    id={rootDomId}
                    role="treeitem"
                    aria-expanded={isCatRootOpen}
                    tabIndex={isRootActive ? 0 : -1}
                    onFocus={() => setActiveTreeId(rootDomId)}
                    onClick={() => explorerActions.toggleGroup(rootKey)}
                    className={`h-7 px-2 flex items-center justify-between cursor-pointer rounded transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
                      isRootActive ? 'bg-[var(--exp-bg)]' : 'hover:bg-[var(--exp-bg)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 truncate">
                      <ChevronRight
                        size={12}
                        className={`text-[var(--exp-muted)] transition-transform duration-150 flex-shrink-0 ${
                          isCatRootOpen ? 'rotate-90 text-[var(--exp-text)]' : ''
                        }`}
                      />
                      <Folder size={13} className="text-[var(--exp-muted)] flex-shrink-0" />
                      <span className="font-medium text-[var(--exp-text)] truncate">
                        Categories
                      </span>
                    </div>
                    <span className="text-[11px] font-mono text-[var(--exp-muted)] ml-1 flex-shrink-0">
                      {processedCategories.length}
                    </span>
                  </div>

                  {/* Categories List */}
                  {isCatRootOpen && (
                    <div role="group">
                      {processedCategories.map(({ cat, matchingIds, apis: catApis }) => {
                        const catKey = `cat:${cat.id}`;
                        const isCatExpanded = isFilterActive || !!snap.expandedGroups[catKey];
                        const catDomId = `tree:${catKey}`;
                        const isCatActive = activeTreeId === catDomId;
                        const CatIcon = getCategoryIcon(cat.name || cat.id);

                        return (
                          <div key={cat.id}>
                            {/* Category Item (Level 1: pl-5) */}
                            <div
                              id={catDomId}
                              role="treeitem"
                              aria-expanded={isCatExpanded}
                              tabIndex={isCatActive ? 0 : -1}
                              onFocus={() => setActiveTreeId(catDomId)}
                              onClick={() => explorerActions.toggleGroup(catKey)}
                              className={`h-7 pl-5 pr-2 flex items-center justify-between cursor-pointer rounded transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
                                isCatActive ? 'bg-[var(--exp-bg)]' : 'hover:bg-[var(--exp-bg)]'
                              }`}
                            >
                              <div className="flex items-center gap-1.5 truncate">
                                <ChevronRight
                                  size={12}
                                  className={`text-[var(--exp-muted)] transition-transform duration-150 flex-shrink-0 ${
                                    isCatExpanded ? 'rotate-90 text-[var(--exp-text)]' : ''
                                  }`}
                                />
                                <CatIcon size={13} className="text-[var(--exp-muted)] flex-shrink-0" />
                                <span className="text-[var(--exp-text)] truncate">
                                  {cat.name}
                                </span>
                              </div>
                              <span className="text-[10px] font-mono text-[var(--exp-muted)] ml-1 flex-shrink-0">
                                {isFilterActive ? matchingIds.length : cat.count}
                              </span>
                            </div>

                            {/* Category APIs (Level 2: pl-8) */}
                            {isCatExpanded && (
                              <div role="group">
                                {catApis.map((api) => {
                                  const apiDomId = `tree:cat:${cat.id}:api:${api.id}`;
                                  const isApiActive = activeTreeId === apiDomId;
                                  const isSelected = selectedTreeDomId === apiDomId;

                                  return (
                                    <div
                                      key={api.id}
                                      id={apiDomId}
                                      role="treeitem"
                                      data-api-id={api.id}
                                      aria-selected={isSelected}
                                      tabIndex={isApiActive ? 0 : -1}
                                      onFocus={() => {
                                        setActiveTreeId(apiDomId);
                                        setSelectedTreeDomId(apiDomId);
                                      }}
                                      onClick={() => {
                                        setSelectedTreeDomId(apiDomId);
                                        setActiveTreeId(apiDomId);
                                        explorerActions.openApi(
                                          api.id,
                                          true,
                                          apis,
                                          collections,
                                          categories
                                        );
                                      }}
                                      className={`h-7 pl-8 pr-2 flex items-center justify-between cursor-pointer rounded transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--exp-accent)] ${
                                        isSelected
                                          ? 'bg-[var(--exp-accent)]/10 text-[var(--exp-accent)] font-medium'
                                          : isApiActive
                                          ? 'bg-[var(--exp-surface-2)] text-[var(--exp-text)]'
                                          : 'text-[var(--exp-muted)] hover:text-[var(--exp-text)] hover:bg-[var(--exp-bg)]'
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 truncate">
                                        <Code size={12} className={isSelected ? 'text-[var(--exp-accent)] flex-shrink-0' : 'text-[var(--exp-muted)] flex-shrink-0'} />
                                        <span className="truncate">{api.name}</span>
                                      </div>
                                      {api.auth && api.auth !== 'none' && (
                                        <span className="text-[10px] font-mono text-[var(--exp-muted)] ml-1 flex-shrink-0">
                                          {api.auth}
                                        </span>
                                      )}
                                    </div>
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
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
};
