import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Search, X, ArrowRight, BookOpen, Layers, Zap, AlertTriangle } from 'lucide-react';
import { GUIDE_GOALS, GUIDE_FEATURES, COMMON_MISTAKES } from '../../data/guideData';

interface SearchResult {
  title: string;
  category: string;
  targetId: string;
  description: string;
}

export const GuideSearchModal: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  // Keyboard shortcut listener: Cmd/Ctrl + K
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsOpen((prev) => !prev);
      } else if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };

    const handleCustomOpen = () => setIsOpen(true);

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('fetchly_open_search', handleCustomOpen);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('fetchly_open_search', handleCustomOpen);
    };
  }, [isOpen]);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 50);
    } else {
      setQuery('');
    }
  }, [isOpen]);

  // Index guide contents
  const allItems: SearchResult[] = useMemo(() => {
    const list: SearchResult[] = [
      {
        title: 'Overview & Live Demo',
        category: 'Section',
        targetId: 'hero',
        description: 'Instant zero-key request runner testing Open-Meteo.',
      },
      {
        title: 'Starter Stacks (Archetypes)',
        category: 'Section',
        targetId: 'goals',
        description: 'Tailored API combinations for Travel, E-commerce, AI, and Mobile.',
      },
      {
        title: 'Request Lifecycle & CORS Journey',
        category: 'Section',
        targetId: 'journey',
        description: 'Interactive visualization of browser security and edge execution.',
      },
      {
        title: 'Quick Start (Find, Test, Copy, Ship)',
        category: 'Section',
        targetId: 'quickstart',
        description: 'Four-step guide with product screenshots and micro-callouts.',
      },
      {
        title: 'Live Snippet Builder',
        category: 'Section',
        targetId: 'snippet-builder',
        description: 'Interactive code generator for Fetch, Axios, and cURL.',
      },
      {
        title: 'Common Architectural Mistakes',
        category: 'Section',
        targetId: 'mistakes',
        description: 'Frontend API keys, CORS misunderstandings, rate limits, and 4xx status codes.',
      },
      {
        title: 'FAQ & Explorer Access',
        category: 'Section',
        targetId: 'faq',
        description: 'Directory policies, community contributions, and platform answers.',
      },
    ];

    // Add goals
    GUIDE_GOALS.forEach((g) => {
      list.push({
        title: g.name,
        category: 'Starter Stack',
        targetId: 'goals',
        description: g.tagline,
      });
    });

    // Add features
    GUIDE_FEATURES.forEach((f) => {
      list.push({
        title: f.title,
        category: 'Platform Feature',
        targetId: f.id,
        description: f.whatItIs,
      });
    });

    // Add mistakes
    COMMON_MISTAKES.forEach((m) => {
      list.push({
        title: m.title,
        category: 'Integration Fix',
        targetId: 'mistakes',
        description: m.summary,
      });
    });

    return list;
  }, []);

  const results = useMemo(() => {
    if (!query.trim()) return allItems.slice(0, 6);
    const q = query.toLowerCase();
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
    );
  }, [allItems, query]);

  const handleSelect = (targetId: string) => {
    setIsOpen(false);
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-start justify-center pt-20 px-4">
      <div className="w-full max-w-xl bg-[var(--surface)] border border-[var(--border)] rounded-2xl shadow-2xl overflow-hidden">
        {/* Search Input Bar */}
        <div className="flex items-center px-4 py-3 border-b border-[var(--border)] bg-[var(--surface)] gap-3">
          <Search size={16} className="text-[var(--accent)] flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search guide sections, features, errors..."
            className="w-full bg-transparent text-sm text-[var(--text)] placeholder-[var(--text-muted)] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setIsOpen(false)}
            className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text)]"
          >
            <X size={16} />
          </button>
        </div>

        {/* Results List */}
        <div className="max-h-80 overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-8 text-center text-xs font-mono text-[var(--text-muted)]">
              No matching guide topics found for "{query}"
            </div>
          ) : (
            results.map((res, i) => (
              <button
                key={i}
                type="button"
                onClick={() => handleSelect(res.targetId)}
                className="w-full p-3 rounded-xl text-left flex items-center justify-between gap-3 hover:bg-[var(--surface-2)] transition-colors group"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[var(--surface-2)] group-hover:bg-[var(--surface)] text-[var(--accent)] font-semibold border border-[var(--border)]">
                      {res.category}
                    </span>
                    <span className="text-xs font-semibold text-[var(--text)]">
                      {res.title}
                    </span>
                  </div>
                  <p className="text-xs text-[var(--text-muted)] mt-1 line-clamp-1">
                    {res.description}
                  </p>
                </div>

                <ArrowRight size={13} className="text-[var(--text-muted)] group-hover:text-[var(--accent)] flex-shrink-0" />
              </button>
            ))
          )}
        </div>

        {/* Footer info */}
        <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--surface-2)] flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
          <span>Navigate with mouse or click</span>
          <span>ESC to close</span>
        </div>
      </div>
    </div>
  );
};
