import React from 'react';

export const ExplorerStatusBar: React.FC = () => {
  return (
    <footer
      aria-label="Legal and Documentation Links"
      style={{ borderTopColor: 'color-mix(in srgb, var(--exp-border) 28%, transparent)' }}
      className="w-full pt-4 pb-6 flex flex-nowrap items-center justify-center gap-x-1.5 sm:gap-x-2.5 text-[10px] sm:text-xs font-mono text-[var(--exp-muted)] select-none border-t mt-16 whitespace-nowrap overflow-x-auto no-scrollbar"
    >
      <a href="/terms" className="hover:text-[var(--exp-text)] transition-colors">Terms</a>
      <span className="opacity-25">·</span>
      <a href="/privacy" className="hover:text-[var(--exp-text)] transition-colors">Privacy</a>
      <span className="opacity-25">·</span>
      <a href="/security" className="hover:text-[var(--exp-text)] transition-colors">Security</a>
      <span className="opacity-25">·</span>
      <a href="/status" className="hover:text-[var(--exp-text)] transition-colors">Status</a>
      <span className="opacity-25">·</span>
      <a href="/proxy" className="hover:text-[var(--exp-text)] transition-colors">Proxy</a>
      <span className="opacity-25">·</span>
      <a href="/docs" className="hover:text-[var(--exp-text)] transition-colors">Docs</a>
    </footer>
  );
};

export default ExplorerStatusBar;
