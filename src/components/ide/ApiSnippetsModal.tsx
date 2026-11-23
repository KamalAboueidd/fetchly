import React, { useState } from 'react';
import { X, Search, Check, Copy, Code } from 'lucide-react';
import apisRaw from '../../data/fetchly-apis.json';

interface ApiSnippetsModalProps {
  isOpen: boolean;
  onClose: () => void;
  onInsertCode: (snippet: string) => void;
}

export const ApiSnippetsModal: React.FC<ApiSnippetsModalProps> = ({
  isOpen,
  onClose,
  onInsertCode,
}) => {
  if (!isOpen) return null;

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const categories = ['All', 'Weather', 'Finance', 'Dev Tools', 'Mock Data', 'Maps & Geo', 'Crypto'];

  const filtered = apisRaw.filter((api) => {
    const matchesCat = selectedCategory === 'All' || api.category === selectedCategory;
    const matchesQ =
      api.name.toLowerCase().includes(query.toLowerCase()) ||
      api.category.toLowerCase().includes(query.toLowerCase()) ||
      api.host.toLowerCase().includes(query.toLowerCase());
    return matchesCat && matchesQ;
  }).slice(0, 15);

  const handleInsert = (api: typeof apisRaw[0]) => {
    const snippet = `// Fetch ${api.name} (${api.category})
async function fetch${api.name.replace(/[^a-zA-Z0-9]/g, '')}() {
  try {
    console.log('[Fetchly IDE] Calling ${api.host}...');
    const response = await fetch('${api.test_url}'${
      api.headers && Object.keys(api.headers).length > 0
        ? `, {
      headers: ${JSON.stringify(api.headers, null, 2)}
    }`
        : ''
    });
    const data = await response.json();
    console.log('[Fetchly IDE] ${api.name} result:', data);
    return data;
  } catch (err) {
    console.error('[Fetchly IDE] Fetch error:', err.message);
  }
}

fetch${api.name.replace(/[^a-zA-Z0-9]/g, '')}();\n`;

    onInsertCode(snippet);
    setCopiedId(api.id);
    setTimeout(() => {
      setCopiedId(null);
      onClose();
    }, 400);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
      <div className="w-full max-w-xl bg-[var(--ide-panel)] border border-[var(--ide-border)] rounded-xl shadow-2xl flex flex-col overflow-hidden text-[var(--ide-text)] max-h-[80vh]">
        {/* Header */}
        <div className="h-12 border-b border-[var(--ide-border)] px-4 flex items-center justify-between shrink-0 bg-[var(--ide-surface)]">
          <div className="flex items-center gap-2">
            <Code className="w-4 h-4 text-[#fc4628]" />
            <span className="font-bold text-sm">Fetchly Catalog Snippets</span>
            <span className="text-xs text-[var(--ide-text-muted)] font-mono">({apisRaw.length} verified APIs)</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 text-[var(--ide-text-muted)] hover:text-[var(--ide-text)] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="p-3 border-b border-[var(--ide-border)] flex flex-col gap-2 bg-[var(--ide-bg)]">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ide-text-muted)]" />
            <input
              type="text"
              placeholder="Search by API name, host, or category..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="w-full bg-[var(--ide-surface)] border border-[var(--ide-border)] rounded-md pl-8 pr-3 py-1.5 text-xs text-[var(--ide-text)] focus:outline-none focus:border-[#fc4628]"
            />
          </div>

          <div className="flex gap-1 overflow-x-auto no-scrollbar py-0.5">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCategory(c)}
                className={`text-[11px] font-semibold px-2 py-0.5 rounded whitespace-nowrap transition-colors ${
                  selectedCategory === c
                    ? 'bg-[#fc4628] text-white'
                    : 'text-[var(--ide-text-muted)] hover:text-[var(--ide-text)] bg-[var(--ide-surface)]'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        {/* API List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 ide-scrollbar">
          {filtered.map((api) => (
            <div
              key={api.id}
              className="p-2.5 rounded-lg border border-[var(--ide-border)] bg-[var(--ide-surface)] hover:border-[#fc4628]/50 flex items-center justify-between gap-3 transition-colors"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-xs text-[var(--ide-text)] truncate">{api.name}</span>
                  <span className="text-[10px] font-mono px-1 rounded bg-[#fc4628]/15 text-[#fc4628]">
                    {api.category}
                  </span>
                  <span className="text-[10px] font-mono text-[var(--ide-text-muted)]">{api.auth}</span>
                </div>
                <p className="text-[11px] font-mono text-[var(--ide-text-muted)] mt-0.5 truncate">
                  {api.test_url}
                </p>
              </div>

              <button
                type="button"
                onClick={() => handleInsert(api)}
                className="shrink-0 flex items-center gap-1 bg-[#fc4628] hover:bg-[#e03a1e] text-white px-2.5 py-1 rounded text-xs font-semibold transition-all"
              >
                {copiedId === api.id ? (
                  <>
                    <Check className="w-3 h-3 stroke-[2.5]" />
                    <span>Inserted</span>
                  </>
                ) : (
                  <>
                    <span>+ Insert</span>
                  </>
                )}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
