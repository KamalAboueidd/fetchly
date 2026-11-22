import React from 'react';
import { useSnapshot } from 'valtio';
import { ArrowLeft, Sun, Moon, PanelLeftClose, PanelLeftOpen, HelpCircle, Search } from 'lucide-react';
import { explorerStore, explorerActions } from './store';
import type { ExplorerApiItem } from './types';
import logo from '../../assets/logo.webp';

interface TitlebarProps {
  apis: Record<string, ExplorerApiItem>;
  onOpenHelp?: () => void;
}

export const ExplorerTitlebar: React.FC<TitlebarProps> = ({ apis, onOpenHelp }) => {
  const snap = useSnapshot(explorerStore);
  const activeApi = snap.activeTab ? apis[snap.activeTab] : null;

  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  return (
    <header className="h-[44px] px-3 sm:px-4 flex items-center justify-between border-b border-[var(--exp-border)] bg-[var(--exp-surface)] flex-shrink-0 select-none z-20">
      {/* Left: Back Arrow + Brand */}
      <div className="flex items-center gap-2.5 sm:gap-3">
        {/* Back to Home Arrow Link */}
        <a
          href="/"
          aria-label="Back to home"
          className="inline-flex items-center gap-2 py-1 px-1.5 text-xs font-semibold !text-[var(--exp-text)] hover:!text-[var(--exp-accent)] no-underline transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
          style={{ color: 'inherit' }}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          <img src={logoSrc} alt="" className="w-4 h-4 object-contain" />
          <span className="tracking-tight font-sans">Fetchly</span>
        </a>

        <span className="text-[var(--exp-border)]" aria-hidden="true">/</span>
        <span className="text-xs font-mono font-medium text-[var(--exp-muted)]">Explorer</span>

        {/* Sidebar Toggle Button for Desktop */}
        <button
          type="button"
          onClick={explorerActions.toggleSidebar}
          className="hidden lg:inline-flex items-center justify-center p-1 text-[var(--exp-muted)] hover:text-[var(--exp-text)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
          title={snap.isSidebarCollapsed ? "Open sidebar" : "Collapse sidebar"}
          aria-label={snap.isSidebarCollapsed ? "Open sidebar" : "Collapse sidebar"}
        >
          {snap.isSidebarCollapsed ? (
            <PanelLeftOpen size={15} aria-hidden="true" />
          ) : (
            <PanelLeftClose size={15} aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Center: Active API Breadcrumb (Desktop) */}
      <div className="hidden md:flex items-center gap-2 text-xs font-mono text-[var(--exp-muted)] truncate max-w-[320px]">
        {activeApi ? (
          <>
            <span className="text-[var(--exp-muted)]">{activeApi.category}</span>
            <span className="text-[var(--exp-border)]">/</span>
            <span className="text-[var(--exp-text)] truncate">{activeApi.name}</span>
          </>
        ) : (
          <span className="text-[var(--exp-muted)]">Workspace</span>
        )}
      </div>

      {/* Right: Search, GitHub Link, Help Guide, Theme Toggle */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        {/* Quick Search Button (Backgroundless, hover brand orange) */}
        <button
          type="button"
          onClick={() => explorerActions.setSearchModalOpen(true)}
          className="p-1.5 sm:p-2 bg-transparent text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 rounded cursor-pointer border-0 flex items-center gap-1.5 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
          title="Search APIs (Ctrl+K)"
          aria-label="Search APIs"
        >
          <Search size={15} />
          <kbd className="hidden md:inline-flex items-center text-[10px] font-mono px-1.5 py-0.5 rounded border border-[var(--exp-border)] bg-[var(--exp-bg)] text-[var(--exp-muted)] leading-none">
            ⌘K
          </kbd>
        </button>

        {/* GitHub Repo Link (No background, hover = brand orange identity, opens in new tab) */}
        <a
          href="https://github.com/KamalAboueidd/fetchly"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Fetchly GitHub repository"
          className="p-1.5 sm:p-2 bg-transparent text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
          title="View on GitHub"
        >
          <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fillRule="evenodd"
              clipRule="evenodd"
              d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.53 1.032 1.53 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z"
            />
          </svg>
        </a>

        {/* Help Guide Button */}
        {onOpenHelp && (
          <button
            type="button"
            onClick={() => {
              if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('fetchly:close-assistant'));
              }
              onOpenHelp();
            }}
            data-help-trigger="true"
            aria-label="Explorer Guide & Help"
            className="p-1.5 sm:p-2 text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)] cursor-pointer bg-transparent border-0"
            title="Explorer Guide & Help"
          >
            <HelpCircle size={16} aria-hidden="true" />
          </button>
        )}

        {/* Theme Toggle Button */}
        <button
          type="button"
          onClick={explorerActions.toggleTheme}
          aria-label={`Switch to ${snap.theme === 'dark' ? 'light' : 'dark'} mode`}
          className="p-1.5 sm:p-2 text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors duration-150 rounded focus-visible:outline focus-visible:outline-2 focus-visible:outline-[var(--exp-accent)]"
          title={`Switch to ${snap.theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          {snap.theme === 'dark' ? (
            <Sun size={16} aria-hidden="true" />
          ) : (
            <Moon size={16} aria-hidden="true" />
          )}
        </button>
      </div>
    </header>
  );
};
