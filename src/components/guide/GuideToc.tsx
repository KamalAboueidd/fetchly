import React, { useState, useEffect } from 'react';
import { Check, CheckCircle2, Circle, Search, Menu, X, ArrowUpRight } from 'lucide-react';

interface TocItem {
  id: string;
  label: string;
}

const TOC_SECTIONS: TocItem[] = [
  { id: 'hero', label: '1. Overview & Live Demo' },
  { id: 'goals', label: '2. Starter Stacks' },
  { id: 'journey', label: '3. Request Journey' },
  { id: 'quickstart', label: '4. Quick Start (4 Steps)' },
  { id: 'features', label: '5. Platform Features' },
  { id: 'snippet-builder', label: '6. Snippet Builder' },
  { id: 'mistakes', label: '7. Common Mistakes' },
  { id: 'faq', label: '8. FAQ & Explorer CTA' },
];

export const GuideToc: React.FC = () => {
  const [activeId, setActiveId] = useState<string>('hero');
  const [progress, setProgress] = useState(0);
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [checklist, setChecklist] = useState({
    demo: false,
    snippet: false,
    explorer: false,
  });

  // Track scroll position and reading progress
  useEffect(() => {
    const handleScroll = () => {
      const totalScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (totalScroll > 0) {
        const currentProgress = (window.scrollY / totalScroll) * 100;
        setProgress(Math.min(100, Math.max(0, currentProgress)));
      }

      // Check current visible section
      for (let i = TOC_SECTIONS.length - 1; i >= 0; i--) {
        const el = document.getElementById(TOC_SECTIONS[i].id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 200) {
            setActiveId(TOC_SECTIONS[i].id);
            break;
          }
        }
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Sync checklist from localStorage
  const loadChecklist = () => {
    if (typeof window !== 'undefined') {
      try {
        const stored = localStorage.getItem('fetchly_guide_checklist');
        if (stored) {
          setChecklist(JSON.parse(stored));
        }
      } catch {}
    }
  };

  useEffect(() => {
    loadChecklist();
    window.addEventListener('fetchly_checklist_updated', loadChecklist);
    return () => window.removeEventListener('fetchly_checklist_updated', loadChecklist);
  }, []);

  const toggleChecklistItem = (key: 'demo' | 'snippet' | 'explorer') => {
    const updated = { ...checklist, [key]: !checklist[key] };
    setChecklist(updated);
    if (typeof window !== 'undefined') {
      localStorage.setItem('fetchly_guide_checklist', JSON.stringify(updated));
    }
  };

  const completedCount = Object.values(checklist).filter(Boolean).length;

  const scrollTo = (id: string) => {
    setMobileDrawerOpen(false);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <>
      {/* Mobile Sticky Section Header Bar */}
      <div className="lg:hidden sticky top-16 z-30 bg-[var(--surface)]/95 backdrop-blur-md border-b border-[var(--border)] px-4 py-2.5 flex items-center justify-between">
        <button
          type="button"
          onClick={() => setMobileDrawerOpen(true)}
          className="inline-flex items-center gap-2 text-xs font-mono font-medium text-[var(--text)]"
        >
          <Menu size={14} className="text-[var(--accent)]" />
          <span>Table of Contents</span>
          <span className="text-[11px] text-[var(--text-muted)]">({completedCount}/3 done)</span>
        </button>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('fetchly_open_search'))}
          className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]"
          aria-label="Search guide"
        >
          <Search size={14} />
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileDrawerOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex flex-col justify-end lg:hidden">
          <div className="bg-[var(--surface)] border-t border-[var(--border)] rounded-t-2xl p-6 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-4 border-b border-[var(--border)] mb-4">
              <span className="text-sm font-semibold text-[var(--text)]">Guide Navigation</span>
              <button
                type="button"
                onClick={() => setMobileDrawerOpen(false)}
                className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex flex-col gap-2">
              {TOC_SECTIONS.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => scrollTo(sec.id)}
                  className={`text-left py-2 px-3 rounded-lg text-xs font-mono transition-colors ${
                    activeId === sec.id
                      ? 'bg-[var(--surface-2)] text-[var(--accent)] font-bold'
                      : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                  }`}
                >
                  {sec.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Desktop Sticky Table of Contents Sidebar */}
      <aside className="hidden lg:block sticky top-28 w-64 flex-shrink-0 self-start">
        {/* Reading Progress Line */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-mono text-[var(--text-muted)] mb-1.5">
            <span>Reading Progress</span>
            <span>{Math.round(progress)}%</span>
          </div>
          <div className="w-full h-1 bg-[var(--surface-2)] rounded-full overflow-hidden">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-150"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>

        {/* Quick Search Trigger */}
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent('fetchly_open_search'))}
          className="w-full mb-6 p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-left flex items-center justify-between text-xs text-[var(--text-muted)] hover:border-[var(--accent)]/50 transition-colors"
        >
          <span className="flex items-center gap-2">
            <Search size={13} />
            <span>Search guide...</span>
          </span>
          <kbd className="px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)] text-[10px] font-mono">
            ⌘K
          </kbd>
        </button>

        {/* Section Links */}
        <div className="flex flex-col gap-1 border-l border-[var(--border)] pl-3">
          {TOC_SECTIONS.map((sec) => {
            const isActive = activeId === sec.id;
            return (
              <button
                key={sec.id}
                type="button"
                onClick={() => scrollTo(sec.id)}
                className={`text-left py-1.5 text-xs font-mono transition-colors relative ${
                  isActive
                    ? 'text-[var(--accent)] font-semibold -ml-[13px] pl-3 border-l-2 border-[var(--accent)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text)]'
                }`}
              >
                {sec.label}
              </button>
            );
          })}
        </div>

        {/* "Your First Call" Interactive Checklist */}
        <div className="mt-8 p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-[var(--accent)]">
              Your First Call
            </span>
            <span className="text-[11px] font-mono text-[var(--text-muted)]">
              {completedCount}/3 done
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={() => toggleChecklistItem('demo')}
              className="flex items-center gap-2.5 text-left text-xs text-[var(--text)] group"
            >
              {checklist.demo ? (
                <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
              ) : (
                <Circle size={14} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] flex-shrink-0" />
              )}
              <span className={checklist.demo ? 'line-through text-[var(--text-muted)]' : ''}>
                Run the live demo
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleChecklistItem('snippet')}
              className="flex items-center gap-2.5 text-left text-xs text-[var(--text)] group"
            >
              {checklist.snippet ? (
                <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
              ) : (
                <Circle size={14} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] flex-shrink-0" />
              )}
              <span className={checklist.snippet ? 'line-through text-[var(--text-muted)]' : ''}>
                Copy a code snippet
              </span>
            </button>

            <button
              type="button"
              onClick={() => toggleChecklistItem('explorer')}
              className="flex items-center gap-2.5 text-left text-xs text-[var(--text)] group"
            >
              {checklist.explorer ? (
                <CheckCircle2 size={14} className="text-emerald-500 flex-shrink-0" />
              ) : (
                <Circle size={14} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] flex-shrink-0" />
              )}
              <span className={checklist.explorer ? 'line-through text-[var(--text-muted)]' : ''}>
                Open the Explorer
              </span>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
};
