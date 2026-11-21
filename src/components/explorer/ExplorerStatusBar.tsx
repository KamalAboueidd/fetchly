import React from 'react';
import { useSnapshot } from 'valtio';
import { explorerStore } from './store';

interface StatusBarProps {
  totalApis: number;
  totalCollections?: number;
  totalCategories: number;
  matchingCount?: number;
}

export const ExplorerStatusBar: React.FC<StatusBarProps> = ({
  totalApis,
  totalCategories,
  matchingCount,
}) => {
  const snap = useSnapshot(explorerStore);
  const isFilterActive =
    snap.searchQuery.trim().length > 0 || snap.authFilter !== 'all' || snap.corsFilter;

  const shown = matchingCount !== undefined ? matchingCount : totalApis;

  return (
    <footer
      aria-label="Workspace Status"
      className="h-[24px] min-h-[24px] max-h-[24px] px-3 flex items-center justify-between border-t border-[var(--exp-border)] bg-[var(--exp-surface)] text-[11px] font-mono text-[var(--exp-muted)] select-none z-10"
    >
      <div className="flex items-center gap-2">
        {isFilterActive ? (
          <span>{shown} of {totalApis} APIs</span>
        ) : (
          <span>{totalApis} APIs · {totalCategories} categories</span>
        )}
      </div>
      <div className="hidden sm:flex items-center gap-2.5 text-[10.5px] font-mono text-[var(--exp-muted)]">
        <a href="/terms" className="hover:text-[var(--exp-text)] transition-colors">Terms</a>
        <span className="opacity-30">·</span>
        <a href="/privacy" className="hover:text-[var(--exp-text)] transition-colors">Privacy</a>
        <span className="opacity-30">·</span>
        <a href="/security" className="hover:text-[var(--exp-text)] transition-colors">Security</a>
        <span className="opacity-30">·</span>
        <a href="/status" className="hover:text-[var(--exp-text)] transition-colors">Status</a>
        <span className="opacity-30">·</span>
        <a href="/proxy" className="hover:text-[var(--exp-text)] transition-colors">Proxy</a>
        <span className="opacity-30">·</span>
        <a href="/docs" className="hover:text-[var(--exp-text)] transition-colors">Docs</a>
      </div>
    </footer>
  );
};
