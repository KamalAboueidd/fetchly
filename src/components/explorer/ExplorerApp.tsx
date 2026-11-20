import React, { useState, useEffect } from 'react';
import { useSnapshot } from 'valtio';
import { X, Menu } from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import { ExplorerTitlebar } from './ExplorerTitlebar';
import { ExplorerSidebar } from './ExplorerSidebar';
import { ExplorerTabs } from './ExplorerTabs';
import { ExplorerDetail } from './ExplorerDetail';
import { ExplorerWorkspaceSkeleton } from './ExplorerWorkspaceSkeleton';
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

  // Initial Workspace Shimmer Duration (2 seconds)
  useEffect(() => {
    const timer = setTimeout(() => {
      setIsWorkspaceLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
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
      }
    }
    if (targetId && apis[targetId]) {
      explorerActions.openApi(targetId, false);
    }

    const handlePopState = () => {
      if (typeof window === 'undefined') return;
      const pathParts = window.location.pathname.split('/').filter(Boolean);
      if (pathParts[0] === 'explorer' && pathParts[1] && apis[pathParts[1]]) {
        explorerActions.openApi(pathParts[1], false);
      }
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [initialApiId, apis]);

  if (isWorkspaceLoading) {
    return <ExplorerWorkspaceSkeleton />;
  }

  return (
    <div
      className="explorer-workspace w-full h-full flex flex-col bg-[var(--exp-bg)] text-[var(--exp-text)] overflow-hidden font-sans transition-colors duration-150"
      data-theme={snap.theme}
    >
      {/* Top Workspace Titlebar (Back arrow, Brand, Theme Switcher, GitHub link) */}
      <ExplorerTitlebar apis={apis} />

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
          <ExplorerDetail apis={apis} explorerTryItReady={explorerTryItReady} />
        </div>
      </div>

      {/* Mobile Floating Action Capsule Pill (< 1024px) */}
      <div className="lg:hidden fixed bottom-6 left-1/2 -translate-x-1/2 z-40 select-none">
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
            <span className="text-[10px] font-mono text-[var(--exp-accent)] bg-[var(--exp-border)] px-1.5 py-0.2 rounded-full font-semibold">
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
    </div>
  );
};

export default ExplorerApp;
