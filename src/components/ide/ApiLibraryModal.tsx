import React, { useState, useMemo } from 'react';
import { useSnapshot } from 'valtio';
import { X, Search, Plus, Play, ExternalLink, Code2, Check, ArrowRight, ArrowLeft, Compass } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';
import apisRaw from '../../data/fetchly-apis.json';
import { EmptyPlugFigure } from '../common/EmptyPlugFigure';

interface ApiLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ApiLibraryModal: React.FC<ApiLibraryModalProps> = ({ isOpen, onClose }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';

  const [query, setQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedApiId, setSelectedApiId] = useState<string>(apisRaw[0]?.id || '');
  const [targetLang, setTargetLang] = useState<'javascript' | 'typescript' | 'dart' | 'python' | 'curl'>('javascript');
  const [copied, setCopied] = useState(false);
  const [mobileView, setMobileView] = useState<'list' | 'detail'>('list');

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    apisRaw.forEach((a: any) => {
      if (a.category) set.add(a.category);
    });
    return ['all', ...Array.from(set)];
  }, []);

  // Filtered APIs
  const filteredApis = useMemo(() => {
    return apisRaw.filter((api: any) => {
      const matchCat = selectedCategory === 'all' || api.category === selectedCategory;
      const matchQuery =
        !query ||
        api.name.toLowerCase().includes(query.toLowerCase()) ||
        (api.description && api.description.toLowerCase().includes(query.toLowerCase())) ||
        api.id.toLowerCase().includes(query.toLowerCase());
      return matchCat && matchQuery;
    });
  }, [query, selectedCategory]);

  const selectedApi = useMemo(() => {
    return apisRaw.find((a: any) => a.id === selectedApiId) || filteredApis[0] || apisRaw[0];
  }, [selectedApiId, filteredApis]);

  if (!isOpen) return null;

  const bg = isDark ? '#080808' : '#FFFFFF';
  const sidebarBg = isDark ? '#0D0D0D' : '#F9F9FB';
  const headerBg = isDark ? '#0D0D0D' : '#F8F8F8';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#18181B';
  const textMuted = isDark ? '#A1A1AA' : '#71717A';
  const cardBg = isDark ? '#141414' : '#F4F4F5';
  const codeBg = isDark ? '#050505' : '#F8F8F8';

  // Generate Snippets
  const generateSnippet = (api: any, lang: string): string => {
    const url = api.test_url || `https://${api.host || 'api.example.com'}/v1`;
    const cleanFn = api.name.replace(/[^a-zA-Z0-9]/g, '');

    switch (lang) {
      case 'javascript':
        return `// Fetchly API Request: ${api.name}\n// Docs: ${api.docs || url}\nasync function fetch${cleanFn}() {\n  try {\n    console.log("Fetching ${api.name}...");\n    const response = await fetch("${url}");\n    if (!response.ok) throw new Error(\`HTTP error \${response.status}\`);\n    const data = await response.json();\n    console.log("API Response:", data);\n  } catch (err) {\n    console.error("Fetch failed:", err.message);\n  }\n}\n\nfetch${cleanFn}();\n`;

      case 'typescript':
        return `// Fetchly API Request: ${api.name} (TypeScript)\n// Docs: ${api.docs || url}\ninterface ApiResponse {\n  [key: string]: any;\n}\n\nasync function fetch${cleanFn}(): Promise<void> {\n  try {\n    console.log("Fetching ${api.name}...");\n    const response = await fetch("${url}");\n    if (!response.ok) throw new Error(\`HTTP error \${response.status}\`);\n    const data: ApiResponse = await response.json();\n    console.log("API Response:", data);\n  } catch (err: any) {\n    console.error("Fetch failed:", err?.message || err);\n  }\n}\n\nfetch${cleanFn}();\n`;

      case 'dart':
        return `// Fetchly API Request: ${api.name}\n// Flutter / Dart (package:http)\nimport 'package:http/http.dart' as http;\nimport 'dart:convert';\n\nFuture<void> main() async {\n  final url = Uri.parse('${url}');\n  print('Fetching ${api.name}...');\n  try {\n    final res = await http.get(url, headers: {'Accept': 'application/json'});\n    if (res.statusCode == 200) {\n      final data = jsonDecode(res.body);\n      print('API Response: \${data}');\n    } else {\n      print('HTTP error: \${res.statusCode}');\n    }\n  } catch (e) {\n    print('Fetch failed: \$e');\n  }\n}\n`;

      case 'python':
        return `# Fetchly API Request: ${api.name}\nimport urllib.request\nimport json\n\nurl = "${url}"\nprint(f"Connecting to {url}...")\ntry:\n    req = urllib.request.Request(url, headers={'User-Agent': 'Fetchly-IDE', 'Accept': 'application/json'})\n    with urllib.request.urlopen(req) as res:\n        data = json.loads(res.read().decode('utf-8'))\n        print(json.dumps(data, indent=2))\nexcept Exception as e:\n    print(f"Error fetching data: {e}")\n`;

      case 'curl':
        return `curl -X GET "${url}" \\\n  -H "Accept: application/json" \\\n  -H "User-Agent: Fetchly-IDE"`;

      default:
        return `fetch("${url}")\n  .then(res => res.json())\n  .then(console.log);\n`;
    }
  };

  const snippet = generateSnippet(selectedApi, targetLang);

  const handleInsertIntoEditor = () => {
    const activeFile = snap.files.find((f) => f.id === snap.activeFileId);
    if (activeFile) {
      const updated = activeFile.content ? `${activeFile.content}\n\n${snippet}` : snippet;
      ideActions.updateContent(activeFile.id, updated);
      onClose();
    }
  };

  const handleCreateAndRun = () => {
    const extMap: Record<string, string> = {
      javascript: 'js',
      typescript: 'ts',
      dart: 'dart',
      python: 'py',
      curl: 'sh',
    };
    const ext = extMap[targetLang] || 'js';
    const cleanId = selectedApi.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 15);
    const newFileName = `fetch-${cleanId}.${ext}`;

    ideActions.createFile(newFileName, snippet);
    onClose();
    setTimeout(() => {
      ideActions.triggerRun();
    }, 250);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/80 backdrop-blur-md animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-4xl h-[92vh] sm:h-[600px] rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all"
        style={{
          background: bg,
          border: `1px solid ${border}`,
          color: text,
          fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div
          className="h-12 px-4 sm:px-5 flex items-center justify-between shrink-0"
          style={{ background: headerBg, borderBottom: `1px solid ${border}` }}
        >
          <div className="flex items-center gap-2.5">
            <img src="/favicon.svg" alt="Fetchly" className="w-4 h-4 object-contain shrink-0" />
            <div>
              <span className="text-sm font-bold tracking-tight">Fetchly API Library</span>
              <span className="text-[11px] ml-2 text-zinc-500 font-mono hidden sm:inline">{apisRaw.length} Free Public APIs</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href="/explorer"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-[#F2481B] bg-transparent hover:bg-transparent transition-colors no-underline cursor-pointer border-0"
              title="Open full interactive Explorer"
            >
              <Compass className="w-3.5 h-3.5 transition-colors" />
              <span>Open in Explorer</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
              style={{ color: textMuted }}
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Modal Main Area: Left API list & search, Right snippet inspector */}
        <div className="flex-1 flex overflow-hidden">
          {/* Left: API Search & List */}
          <div
            className={`${mobileView === 'detail' ? 'hidden md:flex' : 'flex'} w-full md:w-80 flex-col shrink-0 md:border-r overflow-hidden`}
            style={{ background: sidebarBg, borderColor: border }}
          >
            {/* Search Input */}
            <div className="p-3 border-b" style={{ borderColor: border }}>
              <div
                className="flex items-center gap-2 px-3 py-1.5 rounded-lg border text-xs"
                style={{ background: cardBg, borderColor: border }}
              >
                <Search className="w-3.5 h-3.5 shrink-0" style={{ color: textMuted }} />
                <input
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search 1000+ APIs (weather, crypto, mock)..."
                  className="w-full bg-transparent outline-none text-xs"
                  style={{ color: text }}
                />
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pt-2.5">
                {categories.slice(0, 10).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className="px-2.5 py-1 rounded-md text-[11px] font-medium capitalize shrink-0 transition-colors cursor-pointer"
                    style={{
                      background: selectedCategory === cat ? '#F2481B' : (isDark ? '#1C1C1C' : '#E4E4E7'),
                      color: selectedCategory === cat ? '#FFFFFF' : textMuted,
                      fontWeight: selectedCategory === cat ? 600 : 500,
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* APIs Scroll list */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1 ide-scrollbar">
              {filteredApis.length === 0 ? (
                <div className="p-6 flex flex-col items-center text-center text-xs gap-2" style={{ color: textMuted }}>
                  <EmptyPlugFigure size="md" />
                  <span>No matching APIs found.</span>
                </div>
              ) : (
                filteredApis.map((api: any) => {
                  const isSelected = selectedApi?.id === api.id;
                  return (
                    <div
                      key={api.id}
                      onClick={() => {
                        setSelectedApiId(api.id);
                        setMobileView('detail');
                      }}
                      className="p-2.5 rounded-xl cursor-pointer transition-all"
                      style={{
                        background: isSelected ? (isDark ? '#1C1C1C' : '#FFFFFF') : 'transparent',
                        border: isSelected ? `1px solid ${border}` : '1px solid transparent',
                        boxShadow: isSelected ? '0 2px 8px rgba(0,0,0,0.15)' : 'none',
                      }}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-bold text-xs truncate" style={{ color: isSelected ? '#F2481B' : text }}>
                          {api.name}
                        </span>
                        <span className="text-[10px] font-mono uppercase text-emerald-400 shrink-0">
                          {api.auth === 'none' ? 'Free / No Key' : 'Free API'}
                        </span>
                      </div>
                      <p className="text-[11px] line-clamp-1 mt-0.5" style={{ color: textMuted }}>
                        {api.description || api.note || 'Ready to fetch in sandbox'}
                      </p>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Right: Code Generator & Action Panel */}
          <div
            className={`${mobileView === 'list' ? 'hidden md:flex' : 'flex'} flex-1 flex-col overflow-hidden p-2.5 sm:p-5`}
            style={{ background: bg }}
          >
            {/* Mobile Back Button */}
            <div className="md:hidden pb-2 mb-2 border-b flex items-center justify-between" style={{ borderColor: border }}>
              <button
                type="button"
                onClick={() => setMobileView('list')}
                className="flex items-center gap-1.5 text-xs font-bold text-[#F2481B] hover:underline cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>&larr; Back to API List</span>
              </button>
              <span className="text-[10px] font-mono text-zinc-500 uppercase">{selectedApi?.id}</span>
            </div>

            {selectedApi ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                {/* API Details Banner */}
                <div className="pb-2.5 sm:pb-3 border-b mb-2.5 sm:mb-3" style={{ borderColor: border }}>
                  <div className="flex items-start justify-between gap-2 sm:gap-3">
                    <div className="min-w-0">
                      <h2 className="text-sm sm:text-base font-bold tracking-tight truncate" style={{ color: text }}>
                        {selectedApi.name}
                      </h2>
                      <p className="text-[11px] sm:text-xs mt-0.5 leading-normal line-clamp-2" style={{ color: textMuted }}>
                        {selectedApi.description || selectedApi.note}
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <a
                        href={`/explorer/${selectedApi.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-1.5 text-xs font-medium transition-all text-zinc-400 hover:text-[#F2481B] bg-transparent hover:bg-transparent border-0 no-underline cursor-pointer"
                        title="Open interactive API Explorer & documentation"
                      >
                        <Compass className="w-3.5 h-3.5 transition-colors" />
                        <span>Open in Explorer</span>
                        <ExternalLink className="w-3 h-3 opacity-60" />
                      </a>

                      {selectedApi.docs && (
                        <a
                          href={selectedApi.docs}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center gap-1 text-xs font-medium text-zinc-400 hover:text-white transition-all no-underline shrink-0"
                        >
                          <span>Docs</span>
                          <ExternalLink className="w-3 h-3 opacity-60" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* URL badge */}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-[9px] sm:text-[10px] font-mono px-1.5 sm:px-2 py-0.5 rounded font-bold uppercase bg-[#F2481B]/10 text-[#F2481B]">
                      {selectedApi.method || 'GET'}
                    </span>
                    <span className="text-[10px] sm:text-xs font-mono truncate px-2 py-0.5 rounded border" style={{ borderColor: border, color: textMuted }}>
                      {selectedApi.test_url || selectedApi.host}
                    </span>
                  </div>
                </div>

                {/* Language Snippet Switcher */}
                <div className="flex items-center justify-between pb-2 gap-1.5 overflow-x-auto no-scrollbar">
                  <div className="flex items-center gap-1 shrink-0">
                    {(['javascript', 'typescript', 'dart', 'python', 'curl'] as const).map((lang) => {
                      const labels: Record<string, string> = {
                        javascript: 'JavaScript',
                        typescript: 'TypeScript',
                        dart: 'Dart / Flutter',
                        python: 'Python',
                        curl: 'cURL',
                      };
                      const isSelected = targetLang === lang;
                      return (
                        <button
                          key={lang}
                          type="button"
                          onClick={() => setTargetLang(lang)}
                          className="px-2 py-1 sm:px-3 sm:py-1.5 rounded-lg text-[10px] sm:text-xs font-medium whitespace-nowrap transition-all cursor-pointer"
                          style={{
                            background: isSelected ? '#F2481B' : (isDark ? '#141414' : '#F4F4F5'),
                            color: isSelected ? '#FFFFFF' : textMuted,
                            fontWeight: isSelected ? 600 : 500,
                          }}
                        >
                          {labels[lang]}
                        </button>
                      );
                    })}
                  </div>

                  <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-mono shrink-0 whitespace-nowrap" style={{ color: textMuted }}>
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span>Ready to execute</span>
                  </div>
                </div>

                {/* Code Block */}
                <div
                  className="flex-1 rounded-xl p-2.5 sm:p-3.5 font-mono text-[11px] sm:text-xs overflow-auto ide-scrollbar border relative group"
                  style={{ background: codeBg, borderColor: border, color: isDark ? '#E4E4E7' : '#18181B' }}
                >
                  <pre className="whitespace-pre leading-relaxed">{snippet}</pre>
                </div>

                {/* Action Buttons - Compact on Mobile */}
                <div className="flex items-center justify-end gap-2 sm:gap-3 pt-2.5 sm:pt-4 shrink-0">
                  <button
                    type="button"
                    onClick={handleInsertIntoEditor}
                    className="flex items-center gap-1 sm:gap-1.5 px-2.5 py-1.5 sm:px-4 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-all border cursor-pointer hover:border-[#F2481B]"
                    style={{ background: cardBg, borderColor: border, color: text }}
                  >
                    <Plus className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#F2481B]" />
                    <span>Insert into File</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleCreateAndRun}
                    className="flex items-center gap-1 sm:gap-1.5 px-3 py-1.5 sm:px-5 sm:py-2 rounded-lg sm:rounded-xl text-[11px] sm:text-xs font-bold text-white whitespace-nowrap transition-all bg-[#F2481B] hover:bg-[#d83a12] shadow-sm cursor-pointer active:scale-95"
                  >
                    <Play className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-current" />
                    <span>Create &amp; Run</span>
                  </button>
                </div>
              </div>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
};
