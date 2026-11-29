import React, { useState, useEffect, useMemo } from 'react';
import { useSnapshot } from 'valtio';
import { X, Menu, HelpCircle, Monitor } from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import { ExplorerTitlebar } from './ExplorerTitlebar';
import { ExplorerSidebar } from './ExplorerSidebar';
import { ExplorerTabs } from './ExplorerTabs';
import { ExplorerDetail } from './ExplorerDetail';
import { ExplorerHelpMenu } from './ExplorerHelpMenu';
import { ExplorerWorkspaceSkeleton } from './ExplorerWorkspaceSkeleton';
import { ExplorerSearchModal } from './ExplorerSearchModal';
import type { ExplorerProps } from './types';
import logo from '../../assets/logo.webp';

export const ExplorerApp: React.FC<ExplorerProps> = ({
  collections,
  categories,
  apis,
  totalApis,
  totalCollections,
  totalCategories,
  explorerTryItReady = false,
  initialApiId = null,
}) => {
  const snap = useSnapshot(explorerStore);
  const [isWorkspaceLoading, setIsWorkspaceLoading] = useState(true);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isPillVisible, setIsPillVisible] = useState(true);
  const [showDesktopRecommendation, setShowDesktopRecommendation] = useState(false);

  // Close Help Menu when Assistant opens, and close Assistant when Help opens
  useEffect(() => {
    if (isHelpOpen && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fetchly:close-assistant'));
    }
  }, [isHelpOpen]);

  useEffect(() => {
    const handleCloseHelp = () => {
      setIsHelpOpen(false);
    };
    window.addEventListener('fetchly:close-help', handleCloseHelp);
    return () => window.removeEventListener('fetchly:close-help', handleCloseHelp);
  }, []);

  // Initial Workspace Shimmer Duration (2 seconds)
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsWorkspaceLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, []);

  // Show desktop recommendation dialog on mobile once per session
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const isMobile = window.innerWidth < 1024;
      const dismissed = sessionStorage.getItem('fetchly_desktop_hint_dismissed');
      if (isMobile && !dismissed) {
        setShowDesktopRecommendation(true);
      }
    }
  }, []);

  // Hide mobile floating action pill when scrolling down, show when scrolling up
  useEffect(() => {
    let lastScrollY = 0;
    const handleScroll = (e: Event) => {
      const target = e.target as HTMLElement | Document;
      const currentScrollY =
        target === document || target === document.documentElement
          ? window.pageYOffset || document.documentElement.scrollTop
          : (target as HTMLElement).scrollTop ?? 0;

      const diff = currentScrollY - lastScrollY;
      if (Math.abs(diff) > 8) {
        if (diff > 0 && currentScrollY > 30) {
          setIsPillVisible(false);
        } else {
          setIsPillVisible(true);
        }
        lastScrollY = currentScrollY;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true, capture: true });
    return () => window.removeEventListener('scroll', handleScroll, { capture: true });
  }, []);

  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  useEffect(() => {
    let targetId = initialApiId;
    if (!targetId && typeof window !== 'undefined') {
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      if (pathParts[0] === 'explorer' && pathParts[1] && apis[pathParts[1]]) {
        targetId = pathParts[1];
      } else {
        const params = new URLSearchParams(window.location.search);
        const catParam = params.get('category');
        const colParam = params.get('collection');
        if (catParam) {
          const matchedCat = categories.find(
            (c) => c.name.toLowerCase() === catParam.toLowerCase() || c.id.toLowerCase() === catParam.toLowerCase()
          );
          if (matchedCat && matchedCat.apiIds.length > 0) {
            explorerStore.expandedGroups['root:collections'] = false;
            explorerStore.expandedGroups['root:categories'] = true;
            explorerStore.expandedGroups[`cat:${matchedCat.id}`] = true;
            targetId = matchedCat.apiIds[0];
          }
        } else if (colParam) {
          const matchedCol = collections.find(
            (c) => c.id.toLowerCase() === colParam.toLowerCase() || c.name.toLowerCase() === colParam.toLowerCase()
          );
          if (matchedCol && matchedCol.apiIds.length > 0) {
            explorerStore.expandedGroups['root:collections'] = true;
            explorerStore.expandedGroups[`col:${matchedCol.id}`] = true;
            targetId = matchedCol.apiIds[0];
          }
        }
      }
    }
    if (targetId && apis[targetId]) {
      explorerActions.openApi(targetId, false, apis, collections, categories);
    }

    const handlePopState = () => {
      if (typeof window === 'undefined') return;
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      if (pathParts[0] === 'explorer' && pathParts[1] && apis[pathParts[1]]) {
        explorerActions.openApi(pathParts[1], false, apis, collections, categories);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [initialApiId, apis, collections, categories]);

  // Global Shortcut for Command Palette Search (Ctrl+K / Cmd+K / /)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        explorerActions.toggleSearchModal();
      } else if (e.key === '/' && !['INPUT', 'TEXTAREA'].includes((e.target as HTMLElement)?.tagName)) {
        e.preventDefault();
        explorerActions.setSearchModalOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isFilterActive =
    snap.searchQuery.trim().length > 0 || snap.authFilter !== 'all' || snap.corsFilter;

  const matchingCount = useMemo(() => {
    if (!isFilterActive) return totalApis;
    const rawQ = snap.searchQuery.trim().toLowerCase();
    const normQ = rawQ.replace(/[\s\-_./\\+]/g, '');
    const words = rawQ.split(/\s+/).filter(Boolean);

    let count = 0;
    for (const api of Object.values(apis)) {
      if (snap.authFilter === 'none' && api.auth !== 'none') continue;
      if (snap.authFilter === 'key' && api.auth !== 'key') continue;
      if (snap.authFilter === 'service' && api.auth !== 'service') continue;
      if (snap.corsFilter && api.cors_expected !== true) continue;

      if (normQ) {
        const nameNorm = api.name.toLowerCase().replace(/[\s\-_./\\+]/g, '');
        const idNorm = api.id.toLowerCase().replace(/[\s\-_./\\+]/g, '');
        const catNorm = (api.category || '').toLowerCase().replace(/[\s\-_./\\+]/g, '');
        const noteNorm = (api.note || '').toLowerCase().replace(/[\s\-_./\\+]/g, '');

        const directMatch =
          nameNorm.includes(normQ) ||
          idNorm.includes(normQ) ||
          catNorm.includes(normQ) ||
          (api.collections &&
            api.collections.some((col) => col.toLowerCase().replace(/[\s\-_./\\+]/g, '').includes(normQ))) ||
          (normQ.length >= 3 && noteNorm.includes(normQ));

        if (!directMatch) {
          if (words.length > 1) {
            const full = `${api.name} ${api.category} ${api.note || ''}`.toLowerCase();
            const normFull = full.replace(/[\s\-_./\\+]/g, '');
            const allWords = words.every(
              (w) => full.includes(w) || normFull.includes(w.replace(/[\s\-_./\\+]/g, ''))
            );
            if (!allWords) continue;
          } else {
            continue;
          }
        }
      }
      count++;
    }
    return count;
  }, [apis, snap.searchQuery, snap.authFilter, snap.corsFilter, isFilterActive, totalApis]);

  if (isWorkspaceLoading) {
    return <ExplorerWorkspaceSkeleton />;
  }

  return (
    <div
      className="explorer-workspace w-full h-full flex flex-col bg-[var(--exp-bg)] text-[var(--exp-text)] overflow-hidden font-sans transition-colors duration-150"
      data-theme={snap.theme}
    >
      {/* Top Workspace Titlebar (Back arrow, Brand, Help, Theme Switcher, GitHub link) */}
      <ExplorerTitlebar apis={apis} onOpenHelp={() => setIsHelpOpen((prev) => !prev)} />

      {/* Main Workspace Body */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Desktop Sidebar (>= 1024px) with smooth slide transition */}
        <div
          className={`hidden lg:block flex-shrink-0 overflow-hidden transition-[width,opacity] duration-300 ease-in-out motion-reduce:transition-none ${
            snap.isSidebarCollapsed
              ? 'w-0 opacity-0 border-r-0 pointer-events-none'
              : 'w-[280px] opacity-100 border-r border-[var(--exp-border)]'
          }`}
          aria-hidden={snap.isSidebarCollapsed}
        >
          <div className="w-[280px] h-full">
            <ExplorerSidebar
              collections={collections}
              categories={categories}
              apis={apis}
            />
          </div>
        </div>

        {/* Mobile Sidebar Drawer (< 1024px) */}
        {snap.isMobileSidebarOpen && (
          <div
            className="lg:hidden fixed inset-0 z-50 flex motion-reduce:transition-none"
            role="dialog"
            aria-modal="true"
            aria-label="API Explorer Drawer"
          >
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-black/60 transition-opacity duration-150 ease-out"
              onClick={() => explorerActions.setMobileSidebarOpen(false)}
              aria-hidden="true"
            />

            {/* Drawer Panel */}
            <div className="relative w-[280px] max-w-[85vw] h-full bg-[var(--exp-surface)] border-r border-[var(--exp-border)] shadow-2xl flex flex-col z-10 transition-transform duration-150 ease-out">
              <div className="h-10 px-4 flex items-center justify-between border-b border-[var(--exp-border)]">
                <span className="text-xs font-semibold text-[var(--exp-muted)]">
                  Explorer Files
                </span>
                <button
                  type="button"
                  onClick={() => explorerActions.setMobileSidebarOpen(false)}
                  className="p-1 text-[var(--exp-muted)] hover:text-[var(--exp-text)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
                  aria-label="Close Explorer Menu"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
              <div className="flex-1 min-h-0 overflow-y-auto dark-scroll">
                <ExplorerSidebar
                  collections={collections}
                  categories={categories}
                  apis={apis}
                />
              </div>
            </div>
          </div>
        )}

        {/* Editor Main Area */}
        <div className="flex-1 flex flex-col min-w-0 bg-[var(--exp-bg)]">
          {/* Tab Bar */}
          <ExplorerTabs apis={apis} />

          {/* Active Detail View */}
          <ExplorerDetail
            apis={apis}
            explorerTryItReady={explorerTryItReady}
            onOpenHelp={() => setIsHelpOpen((prev) => !prev)}
          />
        </div>
      </div>

      {/* Explorer Help Popover Menu */}
      <ExplorerHelpMenu
        isOpen={isHelpOpen}
        onClose={() => setIsHelpOpen(false)}
        activeApiName={snap.activeTab ? apis[snap.activeTab]?.name : undefined}
        activeApiId={snap.activeTab ? apis[snap.activeTab]?.id : undefined}
      />

      {/* Mobile Floating Action Capsule Pill (< 1024px) */}
      <div
        className={`lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40 select-none transition-all duration-300 ease-in-out ${
          isPillVisible ? 'translate-y-0 opacity-100' : 'translate-y-24 opacity-0 pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={() => explorerActions.setMobileSidebarOpen(true)}
          className="flex items-center gap-3 px-4 py-2 rounded-full border border-[var(--exp-border)] bg-[var(--exp-surface-elevated)]/95 backdrop-blur-md shadow-[0_8px_30px_rgba(0,0,0,0.7)] text-xs font-sans font-medium text-[var(--exp-text)] outline-none focus:outline-none focus-visible:outline-none focus:ring-0 active:outline-none focus:border-[var(--exp-border)] active:border-[var(--exp-border)] [-webkit-tap-highlight-color:transparent] transition-transform duration-150 active:scale-95 cursor-pointer"
          aria-label="Open APIs list"
        >
          {/* Left: Brand Icon + APIs label + Count */}
          <div className="flex items-center gap-1.5 text-[var(--exp-text)]">
            <img src={logoSrc} alt="" className="w-4 h-4 object-contain" />
            <span className="font-semibold tracking-tight">APIs</span>
            <span className="text-[11px] font-mono text-[var(--exp-accent)] font-semibold">
              {totalApis}
            </span>
          </div>

          <span className="text-[var(--exp-border)] select-none opacity-60" aria-hidden="true">|</span>

          {/* Right: Hamburger icon */}
          <div className="text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors">
            <Menu size={15} aria-hidden="true" />
          </div>
        </button>
      </div>

      {/* Mobile Desktop Recommendation Dialog with Backdrop Blur (English only, clean icon with no background box) */}
      {showDesktopRecommendation && (
        <div
          className="fixed inset-0 z-[100] h-[100dvh] w-screen flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="desktop-rec-title"
        >
          <div
            className="fixed inset-0"
            onClick={() => {
              sessionStorage.setItem('fetchly_desktop_hint_dismissed', '1');
              setShowDesktopRecommendation(false);
            }}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-sm rounded-2xl border border-[var(--exp-border)] bg-[var(--exp-surface)] p-6 shadow-2xl flex flex-col items-center text-center z-10 animate-in fade-in zoom-in-95 duration-200">
            {/* Monitor icon without any background box */}
            <div className="text-[var(--exp-accent)] mb-3 flex items-center justify-center">
              <Monitor size={30} />
            </div>
            <h3
              id="desktop-rec-title"
              className="text-base font-bold text-[var(--exp-text)] mb-2 font-sans tracking-tight"
            >
              Best Experienced on Desktop
            </h3>
            <p className="text-xs text-[var(--exp-muted)] leading-relaxed mb-5 font-sans">
              Testing endpoints, inspecting live responses, and viewing code snippets side-by-side are best experienced on desktop screens.
            </p>
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem('fetchly_desktop_hint_dismissed', '1');
                setShowDesktopRecommendation(false);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[var(--exp-accent)] text-white text-xs font-semibold hover:opacity-95 active:scale-95 transition-all shadow-md cursor-pointer outline-none"
            >
              Got it, continue on mobile
            </button>
          </div>
        </div>
      )}
      {/* Centered Command Palette Search Modal */}
      <ExplorerSearchModal
        apis={apis}
        collections={collections}
        categories={categories}
      />
    </div>
  );
};

export default ExplorerApp;
