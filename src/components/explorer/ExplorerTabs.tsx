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
    return (
      <div className="h-10 border-b border-[var(--footer-border)] bg-[var(--footer-bg)] flex items-center px-4">
        <span className="text-xs text-[var(--code-muted)] font-mono">No files open</span>
      </div>
    );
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
      className="h-10 flex items-stretch border-b border-[var(--footer-border)] bg-[var(--footer-bg)] overflow-x-auto overflow-y-hidden select-none dark-scroll"
    >
      {snap.openTabs.map((tabId, index) => {
        const api = apis[tabId];
        const isActive = snap.activeTab === tabId;

        return (
          <div
            key={tabId}
            className={`group relative flex items-center border-r border-[var(--footer-border)] transition-colors duration-150 ${
              isActive
                ? 'bg-[var(--code-bg)] text-[var(--code-text)] border-b-2 border-b-[var(--accent)]'
                : 'text-[var(--code-muted)] hover:text-[var(--code-text)] bg-transparent'
            }`}
          >
            <button
              type="button"
              role="tab"
              id={`tab-${tabId}`}
              aria-selected={isActive}
              aria-controls={`panel-${tabId}`}
              tabIndex={isActive ? 0 : -1}
              onClick={() => explorerActions.setActiveTab(tabId)}
              onKeyDown={(e) => handleKeyDown(e, index)}
              className="h-full flex items-center gap-2 pl-3.5 pr-2 text-xs font-mono focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)] focus-visible:z-10"
            >
              <Code size={13} className="text-[var(--code-muted)]" aria-hidden="true" />
              <span className="truncate max-w-[160px]">{api?.name ?? tabId}</span>
            </button>

            <button
              type="button"
              aria-label={`Close tab ${api?.name ?? tabId}`}
              onClick={(e) => {
                e.stopPropagation();
                explorerActions.closeTab(tabId);
              }}
              className="p-1 mr-2 text-[var(--code-muted)] hover:text-[var(--code-text)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--accent)]"
            >
              <X size={13} aria-hidden="true" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

