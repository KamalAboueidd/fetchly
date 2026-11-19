import React from 'react';
import { useSnapshot } from 'valtio';
import { Menu, X } from 'lucide-react';
import { explorerStore, explorerActions } from './store';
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
}) => {
  const snap = useSnapshot(explorerStore);

  return (
    <div className="w-full h-full flex flex-col bg-[var(--code-bg)] text-[var(--code-text)] overflow-hidden font-sans">
      {/* Mobile Header Bar (< 1024px) */}
      <div className="lg:hidden h-10 px-4 flex items-center justify-between border-b border-[var(--footer-border)] bg-[var(--footer-bg)] flex-shrink-0">
        <button
          type="button"
          onClick={() => explorerActions.setMobileSidebarOpen(true)}
          className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--code-muted)] hover:text-[var(--code-text)] transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
          aria-label="Open Explorer Menu"
        >
          <Menu size={16} aria-hidden="true" />
          <span>Explorer</span>
        </button>
        <span className="text-xs font-mono text-[var(--code-muted)]">
          {snap.activeTab ? (apis[snap.activeTab]?.name ?? snap.activeTab) : 'No file'}
        </span>
      </div>

      {/* Main Workspace Body */}
      <div className="flex-1 flex min-h-0 relative overflow-hidden">
        {/* Desktop Sidebar (>= 1024px) */}
        <div className="hidden lg:block flex-shrink-0 border-r border-[var(--footer-border)]">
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
            <div className="relative w-[280px] max-w-[85vw] h-full bg-[var(--footer-bg)] border-r border-[var(--footer-border)] shadow-xl flex flex-col z-10 transition-transform duration-150 ease-out">
              <div className="h-10 px-4 flex items-center justify-between border-b border-[var(--footer-border)]">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--code-muted)]">
                  Explorer
                </span>
                <button
                  type="button"
                  onClick={() => explorerActions.setMobileSidebarOpen(false)}
                  className="p-1 text-[var(--code-muted)] hover:text-[var(--code-text)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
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
        <div className="flex-1 flex flex-col min-w-0 bg-[var(--code-bg)]">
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

