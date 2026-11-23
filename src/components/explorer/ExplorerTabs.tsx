import React, { useRef } from 'react';
import { useSnapshot } from 'valtio';
import { X, Code } from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import type { ExplorerApiItem } from './types';

interface TabsProps {
  apis: Record<string, ExplorerApiItem>;
}

export const ExplorerTabs: React.FC<TabsProps> = ({ apis }) => {
  const snap = useSnapshot(explorerStore);
  const tabListRef = useRef<HTMLDivElement>(null);

  if (snap.openTabs.length === 0) {
    return null;
  }

  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      const nextIndex = (index + 1) % snap.openTabs.length;
      const nextId = snap.openTabs[nextIndex];
      explorerActions.setActiveTab(nextId);
      const buttons = tabListRef.current?.querySelectorAll<HTMLButtonElement>('button[role="tab"]');
      buttons?.[nextIndex]?.focus();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      const prevIndex = (index - 1 + snap.openTabs.length) % snap.openTabs.length;
      const prevId = snap.openTabs[prevIndex];
      explorerActions.setActiveTab(prevId);
      const buttons = tabListRef.current?.querySelectorAll<HTMLButtonElement>('button[role="tab"]');
      buttons?.[prevIndex]?.focus();
    }
  };

  return (
    <div
      ref={tabListRef}
      role="tablist"
      aria-label="Open API Tabs"
      className="h-9 flex items-stretch border-b border-[var(--exp-border)] bg-[var(--exp-surface)] overflow-x-auto overflow-y-hidden select-none dark-scroll"
    >
      {snap.openTabs.map((tabId, index) => {
        const api = apis[tabId];
        const isActive = snap.activeTab === tabId;

        return (
          <div
            key={tabId}
            className={`group relative flex items-center border-r border-[var(--exp-border)] transition-colors duration-150 ${
              snap.isRunning ? 'opacity-60 cursor-not-allowed pointer-events-none' : ''
            } ${
              isActive
                ? 'bg-[var(--exp-bg)] text-[var(--exp-accent)] border-b-2 border-b-[var(--exp-accent)] font-bold'
                : 'text-[var(--exp-muted)] hover:text-[var(--exp-accent)] bg-transparent font-semibold'
            }`}
          >
            <button
              type="button"
              role="tab"
              id={`tab-${tabId}`}
              disabled={snap.isRunning}
              aria-selected={isActive}
              aria-controls={`panel-${tabId}`}
              tabIndex={isActive && !snap.isRunning ? 0 : -1}
              onClick={() => explorerActions.setActiveTab(tabId)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className="h-full flex items-center gap-2 pl-3.5 pr-2 text-xs font-mono focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)] focus-visible:z-10 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              <Code size={13} className="text-[var(--exp-muted)]" aria-hidden="true" />
              <span className="truncate max-w-[160px]">{api?.name ?? tabId}</span>
            </button>

            <button
              type="button"
              disabled={snap.isRunning}
              aria-label={`Close tab ${api?.name ?? tabId}`}
              onClick={(e) => {
                e.stopPropagation();
                explorerActions.closeTab(tabId);
              }}
              className="p-1 mr-2 text-[var(--exp-muted)] hover:text-[var(--exp-text)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)] disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <X size={12} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
