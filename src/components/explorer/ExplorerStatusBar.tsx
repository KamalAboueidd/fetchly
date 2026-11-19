import React from 'react';

interface StatusBarProps {
  totalApis: number;
  totalCollections: number;
  totalCategories: number;
}

export const ExplorerStatusBar: React.FC<StatusBarProps> = ({
  totalApis,
  totalCollections,
  totalCategories,
}) => {
  return (
    <footer
      aria-label="Workspace Status"
      className="h-[24px] min-h-[24px] max-h-[24px] px-3 flex items-center justify-between border-t border-[var(--footer-border)] bg-[var(--footer-bg)] text-[11px] font-mono text-[var(--code-muted)] select-none z-10"
    >
      <div className="flex items-center gap-2">
        <span>{totalApis} APIs · {totalCollections} collections · {totalCategories} categories</span>
      </div>
      <div className="flex items-center gap-3">
        <span className="hidden sm:inline">UTF-8</span>
        <span>JSON</span>
      </div>
    </footer>
  );
};

