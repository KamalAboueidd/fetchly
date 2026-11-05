import React, { useState, useRef, useEffect } from 'react';
import type { FeaturedCodeData } from '../../lib/code-snippets';

interface CodeCardProps {
  data: FeaturedCodeData;
}

export const CodeCard: React.FC<CodeCardProps> = ({ data }) => {
  const [activeTab, setActiveTab] = useState<'curl' | 'javascript' | 'react' | 'flutter'>('curl');
  const tabsListRef = useRef<HTMLDivElement>(null);

  const tabs: { id: 'curl' | 'javascript' | 'react' | 'flutter'; label: string }[] = [
    { id: 'curl', label: 'cURL' },
    { id: 'javascript', label: 'JavaScript' },
    { id: 'react', label: 'React' },
    { id: 'flutter', label: 'Flutter' },
  ];

  // WAI-ARIA arrow key navigation for tabs
  const handleKeyDown = (e: React.KeyboardEvent, index: number) => {
    let newIndex = index;
    if (e.key === 'ArrowRight') {
      newIndex = (index + 1) % tabs.length;
    } else if (e.key === 'ArrowLeft') {
      newIndex = (index - 1 + tabs.length) % tabs.length;
    } else if (e.key === 'Home') {
      newIndex = 0;
    } else if (e.key === 'End') {
      newIndex = tabs.length - 1;
    } else {
      return;
    }
    e.preventDefault();
    const nextTab = tabs[newIndex];
    setActiveTab(nextTab.id);
    const buttons = tabsListRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons?.[newIndex]?.focus();
  };

  return (
    <div className="relative w-full max-w-none lg:max-w-[600px] text-left">
      {/* Central Connector Node on Left Edge (where both input curves meet) */}
      <span
        id="code-anchor-left"
        className="hidden lg:flex items-center justify-center absolute -left-[9px] top-1/2 -translate-y-1/2 w-[18px] h-[18px] rounded-full bg-white shadow-md border border-[var(--border)] pointer-events-none z-30"
        aria-hidden="true"
      >
        <span className="w-3.5 h-3.5 rounded-full bg-[var(--accent)]" />
        <span className="absolute -inset-1 rounded-full bg-[var(--accent)] opacity-20 pointer-events-none" />
      </span>

      {/* Central Connector Node on Right Edge (where both output curves leave) */}
      <span
        id="code-anchor-right"
        className="hidden lg:flex items-center justify-center absolute -right-[9px] top-1/2 -translate-y-1/2 w-[18px] h-[18px] rounded-full bg-white shadow-md border border-[var(--border)] pointer-events-none z-30"
        aria-hidden="true"
      >
        <span className="w-3.5 h-3.5 rounded-full bg-[var(--accent)]" />
        <span className="absolute -inset-1 rounded-full bg-[var(--accent)] opacity-20 pointer-events-none" />
      </span>

      <div
        id="code-card-root"
        className="relative w-full min-h-[500px] sm:min-h-[560px] rounded-none sm:rounded-[24px] bg-[var(--code-bg)] border-0 lg:border lg:border-[var(--code-border)] shadow-none lg:shadow-[0_40px_80px_rgba(0,0,0,0.18)] overflow-hidden text-left"
      >

      {/* 1. Header: Tab list */}
      <div className="flex items-center px-4 sm:px-5 py-3 border-b border-[var(--code-border)]">
        <div
          ref={tabsListRef}
          role="tablist"
          aria-label="Code snippet languages"
          className="flex items-center gap-1.5"
        >
          {tabs.map((tab, idx) => {
            const isSelected = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                id={`tab-${tab.id}`}
                aria-selected={isSelected}
                aria-controls={`panel-${tab.id}`}
                tabIndex={isSelected ? 0 : -1}
                onClick={() => setActiveTab(tab.id)}
                onKeyDown={(e) => handleKeyDown(e, idx)}
                className={`px-3 py-1.5 rounded-[8px] text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)] ${
                  isSelected
                    ? 'bg-[var(--code-border)] text-white'
                    : 'text-[var(--code-muted)] hover:text-[var(--code-text)]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Meta row */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-2.5 border-b border-[var(--code-border)]/60 text-[12px] font-mono">
        <span className="text-[var(--code-muted)] truncate max-w-[240px] sm:max-w-none">
          {data.api.host}
        </span>
        <div className="flex items-center gap-2 flex-shrink-0">
          <span className="text-[var(--code-muted)] font-sans text-[11px] font-medium">
            No key
          </span>
          <span className="text-[var(--code-border)] font-sans text-[11px]">·</span>
          <span className="text-[var(--code-muted)] font-sans text-[11px] font-medium">
            CORS
          </span>
        </div>
      </div>

      {/* 3. Code Panels: all pre-rendered at build time, instant CSS display toggle */}
      <div className="relative px-4 sm:px-5 py-3 min-h-[160px] max-h-[200px] overflow-y-auto dark-scroll font-mono text-[13px] leading-[1.4] code-fade-mask focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]" tabIndex={0} role="region" aria-label="Code example">
        {data.snippets.map((snippet) => {
          const isSelected = activeTab === snippet.id;
          return (
            <div
              key={snippet.id}
              role="tabpanel"
              id={`panel-${snippet.id}`}
              aria-labelledby={`tab-${snippet.id}`}
              hidden={!isSelected}
              className={isSelected ? 'block' : 'hidden'}
            >
              <div
                className="shiki-code-wrapper select-text"
                dangerouslySetInnerHTML={{ __html: snippet.highlightedHtml }}
              />
            </div>
          );
        })}
      </div>

      {/* 4. Divider */}
      <div className="border-t border-[var(--code-border)]" />

      {/* 5. Response Panel */}
      <div className="px-4 sm:px-5 py-3.5 bg-[#08090B]">
        <div className="flex items-center justify-between text-[12px] font-mono mb-2.5">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[var(--ok)]" aria-hidden="true" />
            <span className="text-white font-medium text-[12px]">
              {data.responseSample.statusText}
            </span>
          </div>
          <span className="text-[var(--code-muted)] text-[12px]">
            {data.responseSample.responseTimeMs} ms
          </span>
        </div>

        {/* Truncated JSON response with line numbers */}
        <div
          className="relative max-h-[140px] overflow-y-auto dark-scroll font-mono text-[12px] leading-[1.35] code-fade-mask focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent)]"
          tabIndex={0}
          role="region"
          aria-label="API response JSON"
        >
          <div
            className="shiki-code-wrapper select-text"
            dangerouslySetInnerHTML={{ __html: data.responseSample.highlightedHtml }}
          />
        </div>
      </div>
    </div>
  </div>
  );
};

export default CodeCard;
