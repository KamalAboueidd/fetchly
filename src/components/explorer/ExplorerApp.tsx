import React, { useEffect } from 'react';
import { useSnapshot } from 'valtio';
import { X } from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import { ExplorerTitlebar } from './ExplorerTitlebar';
import { ExplorerSidebar } from './ExplorerSidebar';
import { ExplorerTabs } from './ExplorerTabs';
import { ExplorerDetail } from './ExplorerDetail';
import { ExplorerStatusBar } from './ExplorerStatusBar';
import type { ExplorerProps } from './types';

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

  return (
    <div
      className="explorer-workspace w-full h-full flex flex-col bg-[var(--exp-bg)] text-[var(--exp-text)] overflow-hidden font-sans transition-colors duration-150"
      data-theme={snap.theme}
    >
      {/* Top Workspace Titlebar (Back arrow, Brand, Theme Switcher, GitHub link) */}
      <ExplorerTitlebar apis={apis} />

      {/* Main Workspace Body */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Desktop Sidebar (>= 1024px) */}
        <div className="hidden lg:block flex-shrink-0 border-r border-[var(--exp-border)]">
          <ExplorerSidebar
            collections={collections}
            categories={categories}
            apis={apis}
          />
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
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--exp-muted)]">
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

      {/* Bottom Status Bar */}
      <ExplorerStatusBar
        totalApis={totalApis}
        totalCollections={totalCollections}
        totalCategories={totalCategories}
      />
    </div>
  );
};

export default ExplorerApp;
