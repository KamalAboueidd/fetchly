import React, { useRef } from 'react';
import { useSnapshot } from 'valtio';
import { X, FileText, Menu } from 'lucide-react';
import { explorerStore, explorerActions } from './explorerStore';
import type { ExplorerApiItem } from './types';

interface TabBarProps {
  apisById: Record<string, ExplorerApiItem>;
}

export const ExplorerTabBar: React.FC<TabBarProps> = ({ apisById }) => {
  const snap = useSnapshot(explorerStore);
  const tabListRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    const tabsCount = snap.openTabs.length;
    if (tabsCount === 0) return;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIndex = (index + 1) % tabsCount;
      const nextId = snap.openTabs[nextIndex];
      explorerActions.setActiveTab(nextId);
      // focus corresponding button
      const buttons = tabListRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[nextIndex]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIndex = (index - 1 + tabsCount) % tabsCount;
      const prevId = snap.openTabs[prevIndex];
      explorerActions.setActiveTab(prevId);
      const buttons = tabListRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
      buttons?.[prevIndex]?.focus();
    }
  };

  return (
    <div
      ref={tabListRef}
      role="tablist"
      aria-label="Open API Tabs"
      className="h-[40px] w-full flex items-center bg-[var(--footer-bg)] border-b border-[var(--footer-border)] overflow-x-auto shrink-0 select-none scrollbar-none"
    >
      {/* Mobile Menu Toggle Button */}
      <button
        type="button"
        onClick={() => explorerActions.toggleMobileDrawer()}
        className="lg:hidden h-full px-3 flex items-center gap-1.5 text-[var(--code-muted)] hover:text-white border-r border-[var(--footer-border)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
        aria-label="Open Explorer Menu"
      >
        <Menu className="w-4 h-4 shrink-0" />
        <span className="text-[12px] font-medium">Menu</span>
      </button>

      {snap.openTabs.map((apiId, index) => {
        const api = apisById[apiId];
        const isActive = snap.activeTab === apiId;
        const title = api ? api.name : apiId;

        return (
          <div
            key={apiId}
            role="tab"
            aria-selected={isActive}
            tabIndex={isActive ? 0 : -1}
            onClick={() => explorerActions.setActiveTab(apiId)}
            onKeyDown={(e) => handleKeyDown(e, index)}
            className={`h-full flex items-center gap-2 px-3 border-r border-[var(--footer-border)] text-[12px] cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)] ${
              isActive
                ? 'bg-[var(--code-bg)] text-white border-b-2 border-b-[var(--accent)] font-medium'
                : 'text-[var(--code-muted)] hover:text-[var(--code-text)] hover:bg-[var(--code-bg)]'
            }`}
          >
            <FileText className="w-3.5 h-3.5 shrink-0 text-[var(--code-muted)]" />
            <span className="truncate max-w-[140px] sm:max-w-[200px]">{title}</span>
            <button
              type="button"
              onClick={(e) => explorerActions.closeTab(apiId, e)}
              className="p-0.5 rounded text-[var(--code-muted)] hover:text-white hover:bg-[var(--footer-border)] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[var(--accent)]"
              aria-label={`Close ${title} tab`}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
