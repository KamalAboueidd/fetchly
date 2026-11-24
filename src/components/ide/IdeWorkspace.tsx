import React, { useState, useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { ideStore, ideActions, initWorkspacePersistence } from './store/ideStore';
import { IdeNavbar } from './IdeNavbar';
import { ActivityBar } from './ActivityBar';
import { FileExplorer } from './FileExplorer';
import { MonacoEditor, setMonacoModelMarkers, clearMonacoModelMarkers, getActiveEditorValue, formatActiveEditor } from './MonacoEditor';
import { PreviewPanel } from './PreviewPanel';
import { TerminalPanel } from './TerminalPanel';
import { CommandPalette } from './CommandPalette';
import { ShortcutsModal } from './ShortcutsModal';
import { HelpModal } from './HelpModal';
import { SettingsModal } from './SettingsModal';
import { ShareModal } from './ShareModal';
import { ApiLibraryModal } from './ApiLibraryModal';
import { IdeFooter } from './IdeFooter';
import { getRuntimeForLanguage } from './runtimes';
import { X, Columns2, FileCode2, ChevronDown, Globe, FolderOpen, Monitor, Wand2, Check } from 'lucide-react';

const renderFileTabIcon = (fileName: string, isDark: boolean) => {
  const ext = fileName.split('.').pop()?.toLowerCase();
  const map: Record<string, string> = {
    html: '/icons/languages/html.svg',
    htm: '/icons/languages/html.svg',
    css: '/icons/languages/css.svg',
    js: '/icons/languages/javascript.svg',
    mjs: '/icons/languages/javascript.svg',
    cjs: '/icons/languages/javascript.svg',
    ts: '/icons/languages/typescript.svg',
    tsx: '/icons/languages/typescript.svg',
    py: '/icons/languages/python.svg',
    pyw: '/icons/languages/python.svg',
    dart: '/icons/languages/dart.svg',
    rs: '/icons/languages/rust.svg',
    go: '/icons/languages/go.svg',
    cpp: '/icons/languages/cpp.svg',
    cc: '/icons/languages/cpp.svg',
    cxx: '/icons/languages/cpp.svg',
    hpp: '/icons/languages/cpp.svg',
    h: '/icons/languages/c.svg',
    c: '/icons/languages/c.svg',
    java: '/icons/languages/java.svg',
    cs: '/icons/languages/csharp.svg',
    php: '/icons/languages/php.svg',
    rb: '/icons/languages/ruby.svg',
    json: '/icons/languages/json.svg',
  };

  const iconSrc = ext ? map[ext] : null;
  if (iconSrc) {
    return (
      <img
        src={iconSrc}
        alt=""
        className="w-3.5 h-3.5 object-contain select-none inline-block shrink-0"
        style={{
          filter: ext === 'rs' && isDark ? 'brightness(0) invert(1)' : 'none',
        }}
        draggable={false}
      />
    );
  }
  return <FileCode2 className="w-3.5 h-3.5 shrink-0" strokeWidth={1.75} style={{ color: isDark ? '#A1A1AA' : '#999' }} />;
};

const IdeEmptyState: React.FC<{
  isDark: boolean;
  onOpenExplorer: () => void;
  onOpenApiLibrary?: () => void;
}> = ({ isDark, onOpenExplorer, onOpenApiLibrary }) => {
  const snap = useSnapshot(ideStore);

  const starterLanguages = [
    {
      id: 'javascript',
      name: 'JavaScript',
      ext: 'js',
      defaultFile: 'index.js',
      icon: '/icons/languages/javascript.svg',
      desc: 'Browser sandbox & Fetch',
      template: `// Fetchly Sandbox - JavaScript\nconsole.log("Welcome to Fetchly IDE!");\n\n// Example: Test a public API\nasync function testApi() {\n  console.log("Fetching live data from Open-Meteo...");\n  const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current_weather=true");\n  const data = await res.json();\n  console.log("Current Weather:", data.current_weather);\n}\n\ntestApi();\n`,
    },
    {
      id: 'typescript',
      name: 'TypeScript',
      ext: 'ts',
      defaultFile: 'main.ts',
      icon: '/icons/languages/typescript.svg',
      desc: 'Type-checked API models',
      template: `// Fetchly Sandbox - TypeScript\ninterface WeatherResponse {\n  current_weather: {\n    temperature: number;\n    windspeed: number;\n  };\n}\n\nasync function fetchWeather(): Promise<void> {\n  console.log("Fetching weather data (TypeScript)...");\n  const res = await fetch("https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current_weather=true");\n  const data: WeatherResponse = await res.json();\n  console.log(\`Temp: \${data.current_weather.temperature}°C, Wind: \${data.current_weather.windspeed} km/h\`);\n}\n\nfetchWeather();\n`,
    },
    {
      id: 'python',
      name: 'Python',
      ext: 'py',
      defaultFile: 'main.py',
      icon: '/icons/languages/python.svg',
      desc: 'Pyodide WASM runtime',
      template: `# Fetchly Sandbox - Python (Pyodide)\nimport urllib.request\nimport json\n\nprint("Connecting to public API...")\nurl = "https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current_weather=true"\nwith urllib.request.urlopen(url) as response:\n    data = json.loads(response.read().decode('utf-8'))\n    print("Weather Data:", json.dumps(data.get('current_weather', {}), indent=2))\n`,
    },
    {
      id: 'dart',
      name: 'Dart / Flutter',
      ext: 'dart',
      defaultFile: 'main.dart',
      icon: '/icons/languages/dart.svg',
      desc: 'Flutter HTTP client models',
      template: `// Fetchly Sandbox - Flutter / Dart\nimport 'package:http/http.dart' as http;\nimport 'dart:convert';\n\nFuture<void> main() async {\n  print('Fetching API data from Dart...');\n  final res = await http.get(Uri.parse('https://api.open-meteo.com/v1/forecast?latitude=52.52&longitude=13.41&current_weather=true'));\n  if (res.statusCode == 200) {\n    final data = jsonDecode(res.body);\n    print('Current Weather: \${data["current_weather"]}');\n  }\n}\n`,
    },
    {
      id: 'html',
      name: 'HTML / Web',
      ext: 'html',
      defaultFile: 'index.html',
      icon: '/icons/languages/html.svg',
      desc: 'Interactive UI preview',
      template: `<!DOCTYPE html>\n<html lang="en">\n<head>\n  <meta charset="UTF-8">\n  <title>Fetchly Preview</title>\n  <style>\n    body { font-family: sans-serif; background: #0c0c0e; color: #fff; display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; margin: 0; }\n    h1 { color: #f2481b; }\n  </style>\n</head>\n<body>\n  <h1>Hello from Fetchly!</h1>\n  <p>Edit HTML, CSS, and JS to see live updates in Preview.</p>\n</body>\n</html>\n`,
    },
    {
      id: 'cpp',
      name: 'C / C++',
      ext: 'cpp',
      defaultFile: 'main.cpp',
      icon: '/icons/languages/cpp.svg',
      desc: 'GCC 13.2 remote compiler',
      template: `// Fetchly Sandbox - C++ Remote Compiler\n#include <iostream>\n\nint main() {\n    std::cout << "Hello from C++ in Fetchly IDE!" << std::endl;\n    return 0;\n}\n`,
    },
    {
      id: 'java',
      name: 'Java',
      ext: 'java',
      defaultFile: 'Main.java',
      icon: '/icons/languages/java.svg',
      desc: 'JDK 21 LTS remote compiler',
      template: `// Fetchly Sandbox - Java JDK 21\npublic class Main {\n    public static void main(String[] args) {\n        System.out.println("Hello from Java in Fetchly IDE!");\n    }\n}\n`,
    },
  ];

  const handlePickLanguage = (lang: typeof starterLanguages[0]) => {
    ideActions.clearLogs();
    const existing = snap.files.find((f) => f.name.endsWith(`.${lang.ext}`));
    if (existing) {
      ideActions.setActiveFile(existing.id);
    } else {
      ideActions.createFile(lang.defaultFile, lang.template);
    }
  };

  return (
    <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center select-none overflow-y-auto ide-scrollbar">
      {/* Official Fetchly Logo - Clean, no container box, no border, no background */}
      <img
        src="/favicon.svg"
        alt="Fetchly"
        className="w-14 sm:w-16 h-14 sm:h-16 object-contain mb-4 shrink-0 transition-transform hover:scale-105 select-none"
        draggable={false}
      />

      {/* Main Bold Heading & Subtitle */}
      <h2
        className={`text-lg sm:text-2xl font-bold tracking-tight mb-2 ${isDark ? 'text-white' : 'text-zinc-900'}`}
        style={{ fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
      >
        Choose a Language &amp; Start Coding
      </h2>
      <p
        className="text-xs sm:text-sm max-w-md leading-relaxed mb-5 sm:mb-6 font-medium px-2"
        style={{ color: isDark ? '#A1A1AA' : '#6B6B6B', fontFamily: "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif" }}
      >
        Select a runtime to create a starter file, test live public APIs, or inspect real-time responses in the sandbox.
      </p>

      {/* Language Quick Selection Cards - No border, no background */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 w-full max-w-xl mb-5 sm:mb-6">
        {starterLanguages.map((lang) => (
          <button
            key={lang.id}
            type="button"
            onClick={() => handlePickLanguage(lang)}
            className={`flex items-center gap-2.5 sm:gap-3 p-2.5 rounded-xl transition-all text-left group cursor-pointer bg-transparent border border-transparent ${isDark ? 'hover:bg-white/[0.04]' : 'hover:bg-black/[0.04]'}`}
          >
            <img
              src={lang.icon}
              alt={lang.name}
              className="w-5 h-5 object-contain shrink-0 group-hover:scale-110 transition-transform"
              draggable={false}
            />
            <div className="min-w-0">
              <div className={`text-xs font-bold group-hover:text-[#F2481B] transition-colors truncate ${isDark ? 'text-white' : 'text-zinc-900'}`}>
                {lang.name}
              </div>
              <div className="text-[10px] text-zinc-500 truncate font-mono">
                .{lang.ext} • {lang.desc}
              </div>
            </div>
          </button>
        ))}
      </div>

      {/* Secondary Quick Action Links - No border, no background */}
      <div className="flex flex-wrap items-center justify-center gap-4 text-xs">
        <a
          href="/explorer"
          target="_blank"
          rel="noopener noreferrer"
          title="Browse 230+ free public APIs in Explorer"
          className={`flex items-center gap-1.5 px-3 py-1.5 font-semibold transition-colors cursor-pointer bg-transparent border-0 no-underline ${isDark ? 'text-zinc-400 hover:text-[#F2481B]' : 'text-zinc-600 hover:text-[#F2481B]'}`}
        >
          <Globe className="w-3.5 h-3.5 text-[#F2481B]" />
          <span>Browse 230+ APIs</span>
        </a>

        <button
          type="button"
          onClick={onOpenExplorer}
          className={`flex items-center gap-1.5 px-3 py-1.5 font-semibold transition-colors cursor-pointer bg-transparent border-0 ${isDark ? 'text-zinc-400 hover:text-white' : 'text-zinc-600 hover:text-zinc-900'}`}
        >
          <FolderOpen className={`w-3.5 h-3.5 ${isDark ? 'text-zinc-400' : 'text-zinc-500'}`} />
          <span>Open File Explorer</span>
        </button>
      </div>
    </div>
  );
};

export const IdeWorkspace: React.FC = () => {
  const snap = useSnapshot(ideStore);
  const [srcDoc, setSrcDoc] = useState('');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [commandPaletteMode, setCommandPaletteMode] = useState<'commands' | 'files'>('commands');
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [splitFileId, setSplitFileId] = useState<string | null>(null);
  const [splitDropdownOpen, setSplitDropdownOpen] = useState(false);
  const splitDropdownRef = useRef<HTMLDivElement>(null);
  const [showMobileNotice, setShowMobileNotice] = useState(false);
  const [isFormatted, setIsFormatted] = useState(false);

  const handleFormatCode = () => {
    const ok = formatActiveEditor();
    if (ok) {
      setIsFormatted(true);
      setTimeout(() => setIsFormatted(false), 800);
    }
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (splitDropdownRef.current && !splitDropdownRef.current.contains(event.target as Node)) {
        setSplitDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);
  const hasRunOnce = useRef(false);

  const toggleSplitEditor = () => {
    if (typeof window !== 'undefined' && window.innerWidth < 768) return;
    if (splitFileId) {
      setSplitFileId(null);
    } else {
      const secondary = snap.files.find((f) => f.id !== snap.activeFileId) || activeFile;
      if (secondary) {
        setSplitFileId(secondary.id);
      }
    }
  };

  useEffect(() => {
    initWorkspacePersistence();
    const handleResize = () => {
      if (window.innerWidth < 768) {
        setSplitFileId(null);
      }
    };
    handleResize();
    if (typeof window !== 'undefined' && window.innerWidth < 768) {
      const dismissed = sessionStorage.getItem('fetchly_ide_desktop_hint_dismissed');
      if (!dismissed) {
        setShowMobileNotice(true);
      }
    }
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const isDark = snap.theme === 'dark';

  const isResizingExplorer = useRef(false);
  const isResizingPreview = useRef(false);
  const isResizingTerminal = useRef(false);
  const remoteRunConfirmedRef = useRef(
    typeof window !== 'undefined' && sessionStorage.getItem('fetchly_remote_confirmed') === 'true'
  );

  const handleConfirmRemoteRun = () => {
    remoteRunConfirmedRef.current = true;
    try {
      sessionStorage.setItem('fetchly_remote_confirmed', 'true');
    } catch {}
    ideActions.setRemoteRunConfirmOpen(false);
    handleExecute();
  };

  const handleCancelRemoteRun = () => {
    ideActions.setRemoteRunConfirmOpen(false);
    ideStore.isRunning = false;
    ideStore.runtimeStatus = 'idle';
    ideStore.runtimeMessage = '';
  };

  const handleExecute = async () => {
    // Automatically reveal terminal on execution (especially on mobile)
    ideStore.layout.terminalVisible = true;

    // ALWAYS read from ideStore directly to avoid stale React closure!
    const activeId = ideStore.activeFileId;
    const currentActiveFile = ideStore.openTabs.includes(activeId)
      ? ideStore.files.find((f) => f.id === activeId)
      : (ideStore.openTabs.length > 0 ? ideStore.files.find((f) => f.id === ideStore.openTabs[0]) : null);
    if (!currentActiveFile) {
      ideActions.addLog('warn', 'Please select or create a file to run.');
      return;
    }

    // Synchronize live editor content immediately
    const liveVal = getActiveEditorValue();
    if (liveVal !== null && liveVal !== currentActiveFile.content) {
      currentActiveFile.content = liveVal;
      ideActions.updateContent(currentActiveFile.id, liveVal);
    }

    // For remote compiled languages (C, C++, Java), ask for confirmation once per tab session
    if (['c', 'cpp', 'java'].includes(currentActiveFile.language)) {
      if (!remoteRunConfirmedRef.current) {
        ideActions.setRemoteRunConfirmOpen(true);
        return;
      }
    }

    // Clear previous logs on new execution if configured
    if (ideStore.settings.clearOutputBeforeRun) {
      ideActions.clearLogs();
    }
    clearMonacoModelMarkers();

    // Validate file extension and language
    const parts = currentActiveFile.name.split('.');
    const ext = parts.length > 1 ? parts.pop()?.toLowerCase() : '';
    const hasHtml = ideStore.files.some((f) => f.name.endsWith('.html'));

    if (currentActiveFile.language === 'plaintext' || !ext) {
      ideStore.isRunning = false;
      ideStore.runtimeStatus = 'error';
      ideStore.runtimeMessage = `Cannot execute file with extension '.${ext || 'none'}'`;
      ideActions.addLog(
        'error',
        `Error: Cannot execute '${currentActiveFile.name}'. Unsupported or unrecognized file extension (.${ext || 'none'}). Please use a valid programming language extension (e.g., .js, .ts, .py, .cpp, .c, .rs, .go, .java, .cs, .php, .rb, .html).`
      );
      return;
    }

    if ((currentActiveFile.language === 'json' || currentActiveFile.language === 'css') && !hasHtml) {
      ideStore.isRunning = false;
      ideStore.runtimeStatus = 'error';
      ideStore.runtimeMessage = `Cannot execute ${currentActiveFile.language.toUpperCase()} directly`;
      ideActions.addLog(
        'error',
        `Error: Cannot execute '${currentActiveFile.name}' directly. Data and styling files (.${ext}) require an HTML entry point or application script to run.`
      );
      return;
    }

    ideStore.isRunning = true;
    ideStore.runtimeStatus = 'running';
    ideStore.runtimeMessage = `Compiling & running ${currentActiveFile.name}...`;

    const runtime = getRuntimeForLanguage(currentActiveFile.language, hasHtml);

    const result = await runtime.execute({
      files: JSON.parse(JSON.stringify(ideStore.files)),
      entryFile: JSON.parse(JSON.stringify(currentActiveFile)),
      onLog: (level, msg, timeMs) => {
        ideActions.addLog(level, msg, timeMs);
      },
      onStatusChange: (status, msg) => {
        ideStore.runtimeStatus = status;
        ideStore.runtimeMessage = msg;
      },
    });

    if (result.success) {
      clearMonacoModelMarkers(currentActiveFile.name);
      if (result.previewSrcDoc && hasHtml) {
        setSrcDoc(result.previewSrcDoc);
        ideStore.layout.previewVisible = true;
      } else {
        setSrcDoc('');
        if (!hasHtml) ideStore.layout.previewVisible = false;
      }
    } else {
      ideStore.runtimeStatus = 'error';
      ideStore.runtimeMessage = result.error || 'Execution failed';
      if (result.errorLocation) {
        setMonacoModelMarkers(result.errorLocation.file, [
          {
            line: result.errorLocation.line,
            column: result.errorLocation.column,
            message: result.error || 'Error',
            severity: 'error',
          },
        ]);
      }
    }

    ideStore.isRunning = false;
  };

  // Run on trigger (skip initial mount)
  useEffect(() => {
    if (!hasRunOnce.current) {
      hasRunOnce.current = true;
      return;
    }
    handleExecute();
  }, [snap.runTrigger]);

  // Listen for iframe postMessage logs & runtime errors
  useEffect(() => {
    const handler = (e: MessageEvent) => {
      // Security check: ignore untrusted origins or unknown messages
      if (e.origin !== 'null' && e.origin !== window.location.origin) {
        return;
      }
      if (e.data && e.data.type === 'FETCHLY_IDE_LOG') {
        const cleanMsg = String(e.data.message ?? '');
        ideActions.addLog(e.data.level || 'log', cleanMsg);
        if (e.data.level === 'error') {
          ideStore.runtimeStatus = 'error';
          ideStore.runtimeMessage = cleanMsg;

          // Extract line number if present
          const lineMatch = cleanMsg.match(/line\s+(\d+)(?::(\d+))?/i);
          if (lineMatch) {
            const activeId = ideStore.activeFileId;
            const currentActiveFile = ideStore.files.find((f) => f.id === activeId);
            if (currentActiveFile) {
              setMonacoModelMarkers(currentActiveFile.name, [
                {
                  line: parseInt(lineMatch[1], 10),
                  column: lineMatch[2] ? parseInt(lineMatch[2], 10) : 1,
                  message: cleanMsg,
                  severity: 'error',
                },
              ]);
            }
          }
        }
      }
    };
    window.addEventListener('message', handler);
    return () => window.removeEventListener('message', handler);
  }, []);

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === 'Enter') { e.preventDefault(); ideActions.triggerRun(); return; }
      if (mod && e.key === 's') { e.preventDefault(); return; }
      if (mod && e.shiftKey && (e.key === 'P' || e.key === 'p')) { e.preventDefault(); setCommandPaletteMode('commands'); setIsCommandPaletteOpen(true); return; }
      if (mod && !e.shiftKey && (e.key === 'p' || e.key === 'P')) { e.preventDefault(); setCommandPaletteMode('files'); setIsCommandPaletteOpen(true); return; }
      if (mod && (e.key === 'b' || e.key === 'B')) { e.preventDefault(); ideActions.togglePanel('explorer'); return; }
      if (mod && (e.key === 'j' || e.key === 'J')) { e.preventDefault(); ideActions.togglePanel('terminal'); return; }
      if (mod && (e.key === '\\' || e.code === 'Backslash')) { e.preventDefault(); toggleSplitEditor(); return; }
      if (e.shiftKey && e.altKey && (e.key === 'F' || e.key === 'f')) { e.preventDefault(); handleFormatCode(); return; }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Panel resize drag
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingExplorer.current) ideActions.setPanelSize('explorer', e.clientX - 48);
      if (isResizingPreview.current) ideActions.setPanelSize('preview', window.innerWidth - e.clientX);
      if (isResizingTerminal.current) ideActions.setPanelSize('terminal', window.innerHeight - e.clientY);
    };
    const handleMouseUp = () => {
      isResizingExplorer.current = false;
      isResizingPreview.current = false;
      isResizingTerminal.current = false;
      document.body.style.cursor = 'default';
      document.body.style.userSelect = 'auto';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => { window.removeEventListener('mousemove', handleMouseMove); window.removeEventListener('mouseup', handleMouseUp); };
  }, []);

  const activeFile = snap.openTabs.includes(snap.activeFileId)
    ? snap.files.find((f) => f.id === snap.activeFileId)
    : (snap.openTabs.length > 0 ? snap.files.find((f) => f.id === snap.openTabs[0]) : null);

  // Theme colors
  const bg = isDark ? '#080808' : '#FFFFFF';
  const panelBg = isDark ? '#060606' : '#F5F5F5';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#1A1A1A';
  const textMuted = isDark ? '#A1A1AA' : '#6B6B6B';
  const textFaint = isDark ? '#52525B' : '#999999';
  const tabActiveBg = isDark ? '#080808' : '#FFFFFF';

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden select-none" style={{ background: bg, color: text }}>
      <IdeNavbar
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenCommands={() => { setCommandPaletteMode('commands'); setIsCommandPaletteOpen(true); }}
        onOpenShare={() => setIsShareOpen(true)}
        onRun={ideActions.triggerRun}
      />

      <div className="flex-1 flex overflow-hidden relative">
        <ActivityBar />

        {snap.layout.explorerVisible && (
          <>
            {/* Mobile Explorer Backdrop (Click outside to close) */}
            <div
              className="md:hidden fixed inset-0 z-20 bg-black/50 backdrop-blur-xs"
              onClick={() => ideActions.togglePanel('explorer')}
              aria-hidden="true"
            />
            <div
              className="fixed md:static inset-y-0 left-12 md:left-auto md:top-auto md:bottom-auto z-30 shadow-2xl md:shadow-none flex shrink-0"
              style={{ background: bg }}
            >
              <FileExplorer />
              <div
                onMouseDown={() => { isResizingExplorer.current = true; document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none'; }}
                className="hidden md:block w-1 hover:w-1.5 hover:bg-[#F2481B] cursor-col-resize z-30 transition-all select-none"
                style={{ background: 'transparent' }}
              />
            </div>
          </>
        )}

        <div className="flex-1 flex flex-col overflow-hidden min-w-0" style={{ background: bg }}>
          {/* Shared Link Notice Banner */}
          {snap.isSharedProjectNoticeVisible && (
            <div
              className={`px-3 sm:px-4 py-1.5 sm:py-2 border-b text-[11px] sm:text-xs flex items-center justify-between font-mono shrink-0 ${
                snap.sharedNoticeType === 'error'
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
              }`}
            >
              <div className="flex items-center gap-1.5 min-w-0 flex-1 mr-2">
                <span
                  className={`font-bold shrink-0 whitespace-nowrap lowercase ${
                    snap.sharedNoticeType === 'error'
                      ? 'text-rose-400'
                      : 'text-amber-400'
                  }`}
                >
                  {snap.sharedNoticeType === 'error' ? 'warning:' : 'notice:'}
                </span>
                <span className="truncate">
                  {snap.sharedNoticeMessage || 'This project came from a link. Read the code before running it.'}
                </span>
              </div>
              <button
                type="button"
                onClick={ideActions.dismissSharedNotice}
                className={`transition-colors cursor-pointer text-xs p-1 shrink-0 ${
                  snap.sharedNoticeType === 'error'
                    ? 'text-rose-400 hover:text-white'
                    : 'text-amber-400 hover:text-white'
                }`}
                title="Dismiss notice"
                aria-label="Dismiss notice"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Tabs */}
          <div
            className="h-9 flex items-stretch justify-between overflow-x-auto no-scrollbar shrink-0"
            style={{ background: panelBg, borderBottom: `1px solid ${border}` }}
          >
            <div className="flex items-stretch overflow-x-auto no-scrollbar">
              {snap.openTabs.map((tabId) => {
                const file = snap.files.find((f) => f.id === tabId);
                if (!file) return null;
                const isActive = snap.activeFileId === tabId;
                return (
                  <div
                    key={tabId}
                    onClick={() => ideActions.setActiveFile(tabId)}
                    className="group relative flex items-center px-3 h-full transition-colors duration-150 text-xs tracking-tight cursor-pointer rounded-none gap-2"
                    style={{
                      background: isActive ? tabActiveBg : 'transparent',
                      color: isActive ? '#F2481B' : textMuted,
                      fontWeight: isActive ? 700 : 500,
                      borderRight: `1px solid ${border}`,
                      borderBottom: isActive ? '2px solid #F2481B' : '2px solid transparent',
                      fontFamily: "'Inter Tight', system-ui, sans-serif",
                    }}
                  >
                    {renderFileTabIcon(file.name, isDark)}
                    <span>{file.name}</span>
                    {['go', 'java', 'csharp', 'php', 'ruby', 'dart'].includes(file.language) && (
                      <span className="text-[9px] px-1 py-0.2 rounded bg-zinc-500/10 text-zinc-400 border border-zinc-500/20 font-mono">
                        Syntax check only
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={(e) => { e.stopPropagation(); ideActions.closeTab(tabId); }}
                      aria-label="Close tab"
                      title="Close tab"
                      className="ml-1 p-0.5 opacity-60 md:opacity-0 md:group-hover:opacity-100 hover:opacity-100 bg-transparent hover:bg-transparent transition-opacity hover:text-[#F2481B] cursor-pointer"
                      style={{ color: textMuted }}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Tab Bar Action Buttons: Format Document & Split Window */}
            <div className="flex items-center px-2 shrink-0 gap-1">
              <button
                type="button"
                onClick={handleFormatCode}
                title={isFormatted ? "Formatted!" : "Format Code (Shift+Alt+F)"}
                aria-label="Format Code"
                className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
                style={{ color: isFormatted ? '#22C55E' : textMuted }}
              >
                {isFormatted ? <Check className="w-3.5 h-3.5 text-[#22C55E]" strokeWidth={2} /> : <Wand2 className="w-3.5 h-3.5" strokeWidth={1.75} />}
              </button>

              {/* Split Editor Toggle Button (Desktop & Tablet only) */}
              <button
                type="button"
                onClick={toggleSplitEditor}
                title={splitFileId ? "Close Split Editor (Ctrl+\\)" : "Split Editor Right (Ctrl+\\)"}
                aria-label={splitFileId ? "Close Split Editor (Ctrl+\\)" : "Split Editor Right (Ctrl+\\)"}
                className="hidden md:flex p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
                style={{ color: splitFileId ? '#F2481B' : textMuted }}
              >
                <Columns2 className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            </div>
          </div>

          {/* Editors Container (Single or Split side-by-side) */}
          <div className="flex-1 flex overflow-hidden relative">
            {/* Primary Left Editor Pane */}
            <div className={`h-full overflow-hidden relative flex flex-col ${splitFileId ? 'flex-1 border-r' : 'w-full'}`} style={{ borderColor: border }}>
              {activeFile ? (
                <MonacoEditor
                  file={activeFile}
                  onChange={(val) => ideActions.updateContent(activeFile.id, val)}
                  onRun={ideActions.triggerRun}
                  settings={snap.settings}
                />
              ) : (
                <IdeEmptyState
                  isDark={isDark}
                  onOpenExplorer={() => {
                    ideStore.layout.explorerVisible = true;
                  }}
                  onOpenApiLibrary={() => {
                    ideActions.toggleApiLibrary(true);
                  }}
                />
              )}
            </div>

            {/* Secondary Right Editor Pane (Split Window) */}
            {splitFileId && (() => {
              const splitFile = snap.files.find((f) => f.id === splitFileId) || snap.files[0];
              if (!splitFile) return null;
              return (
                <div className="flex-1 h-full overflow-hidden relative flex flex-col" style={{ background: bg }}>
                  {/* Split Pane Tab Header */}
                  <div
                    className="h-9 flex items-center justify-between px-3 shrink-0"
                    style={{ background: panelBg, borderBottom: `1px solid ${border}` }}
                  >
                    <div className="relative" ref={splitDropdownRef}>
                      <button
                        type="button"
                        onClick={() => setSplitDropdownOpen(!splitDropdownOpen)}
                        className="flex items-center gap-1.5 px-2 py-1 rounded text-xs font-semibold cursor-pointer transition-colors"
                        style={{
                          color: text,
                          background: splitDropdownOpen ? (isDark ? '#1F1F1F' : '#E5E5E5') : 'transparent',
                          fontFamily: "'Inter Tight', system-ui, sans-serif",
                        }}
                      >
                        {renderFileTabIcon(splitFile.name, isDark)}
                        <span>{splitFile.name}</span>
                        <ChevronDown className={`w-3 h-3 transition-transform ${splitDropdownOpen ? 'rotate-180 text-[#F2481B]' : 'opacity-60'}`} />
                      </button>

                      {splitDropdownOpen && (
                        <div
                          className="absolute left-0 top-full mt-1 w-44 rounded-xl shadow-2xl p-1 z-50 animate-fadeIn"
                          style={{
                            background: isDark ? '#111111' : '#FFFFFF',
                            border: `1px solid ${border}`,
                            boxShadow: isDark ? '0 10px 30px rgba(0,0,0,0.8)' : '0 10px 30px rgba(0,0,0,0.12)',
                          }}
                        >
                          {snap.files.map((f) => {
                            const isSelected = f.id === splitFile.id;
                            return (
                              <div
                                key={f.id}
                                onClick={() => {
                                  setSplitFileId(f.id);
                                  setSplitDropdownOpen(false);
                                }}
                                className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg cursor-pointer text-xs transition-colors"
                                style={{
                                  background: isSelected ? (isDark ? 'rgba(242,72,27,0.12)' : 'rgba(242,72,27,0.08)') : 'transparent',
                                  color: isSelected ? '#F2481B' : text,
                                  fontWeight: isSelected ? 700 : 500,
                                }}
                                onMouseEnter={(e) => {
                                  if (!isSelected) e.currentTarget.style.background = isDark ? '#1C1C1C' : '#F4F4F5';
                                }}
                                onMouseLeave={(e) => {
                                  if (!isSelected) e.currentTarget.style.background = 'transparent';
                                }}
                              >
                                {renderFileTabIcon(f.name, isDark)}
                                <span className="truncate">{f.name}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => setSplitFileId(null)}
                      title="Close Split (Ctrl+\\)"
                      aria-label="Close Split Editor"
                      className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
                      style={{ color: textMuted }}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>

                  <div className="flex-1 overflow-hidden relative">
                    <MonacoEditor
                      file={splitFile}
                      onChange={(val) => ideActions.updateContent(splitFile.id, val)}
                      onRun={ideActions.triggerRun}
                      settings={snap.settings}
                    />
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {snap.layout.previewVisible && (
          <div
            onMouseDown={() => { isResizingPreview.current = true; document.body.style.cursor = 'col-resize'; document.body.style.userSelect = 'none'; }}
            className="w-1 hover:w-1.5 hover:bg-[#F2481B] cursor-col-resize z-30 transition-all select-none"
            style={{ background: 'transparent' }}
          />
        )}

        {snap.layout.previewVisible && (
          <PreviewPanel srcDoc={srcDoc} onRefresh={ideActions.triggerRun} />
        )}
      </div>

      {snap.layout.terminalVisible && (
        <div
          onMouseDown={() => { isResizingTerminal.current = true; document.body.style.cursor = 'row-resize'; document.body.style.userSelect = 'none'; }}
          className="h-1 hover:h-1.5 hover:bg-[#F2481B] cursor-row-resize z-30 transition-all select-none"
          style={{ background: 'transparent' }}
        />
      )}

      <TerminalPanel />

      {/* Dedicated IDE Footer / Status Bar */}
      <IdeFooter onOpenApiLibrary={() => ideActions.toggleApiLibrary(true)} />

      <CommandPalette isOpen={isCommandPaletteOpen} onClose={() => setIsCommandPaletteOpen(false)} mode={commandPaletteMode} />
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
      <ShareModal isOpen={isShareOpen} onClose={() => setIsShareOpen(false)} />
      <ApiLibraryModal isOpen={snap.isApiLibraryOpen} onClose={() => ideActions.toggleApiLibrary(false)} />
      <HelpModal
        isOpen={snap.isHelpModalOpen}
        onClose={() => ideActions.toggleHelp(false)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
      />

      {/* Remote Compiler Explorer Confirmation Dialog (Session-scoped in memory) */}
      {snap.isRemoteRunConfirmOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#0E0E0E] p-6 shadow-2xl text-white font-sans">
            <div className="flex items-center gap-2 mb-3">
              <div className="w-2 h-2 rounded-full bg-[#F2481B]" />
              <h3 className="font-bold text-sm tracking-tight">Remote Compilation Notice</h3>
            </div>
            <p className="text-xs text-zinc-300 leading-relaxed font-mono mb-6">
              Running C, C++ and Rust sends your code to Compiler Explorer (godbolt.org). Other languages stay in your browser.
            </p>
            <div className="flex items-center justify-end gap-3 font-mono text-xs">
              <button
                type="button"
                onClick={handleCancelRemoteRun}
                className="px-4 py-2 rounded-xl border border-white/10 bg-[#161616] hover:bg-[#202020] text-zinc-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemoteRun}
                className="px-4 py-2 rounded-xl bg-[#F2481B] hover:bg-[#d83a12] text-white font-bold transition-all cursor-pointer"
              >
                Run
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ─── MOBILE DESKTOP RECOMMENDATION DIALOG (Identical to Compare & Explorer, Full-Screen Blur) ─── */}
      {showMobileNotice && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-md transition-opacity duration-200"
          role="dialog"
          aria-modal="true"
          aria-labelledby="ide-desktop-rec-title"
        >
          <div
            className="fixed inset-0"
            onClick={() => {
              sessionStorage.setItem('fetchly_ide_desktop_hint_dismissed', '1');
              setShowMobileNotice(false);
            }}
            aria-hidden="true"
          />
          <div className="relative w-full max-w-sm rounded-2xl border border-white/10 bg-[#0E0E0E] p-6 shadow-2xl flex flex-col items-center text-center z-10 animate-in fade-in zoom-in-95 duration-200">
            {/* Monitor icon without any background box */}
            <div className="text-[#F2481B] mb-3 flex items-center justify-center">
              <Monitor size={30} />
            </div>
            <h3
              id="ide-desktop-rec-title"
              className="text-base font-bold text-white mb-2 font-sans tracking-tight"
            >
              Best Experienced on Desktop
            </h3>
            <p className="text-xs text-zinc-400 leading-relaxed mb-5 font-sans">
              Writing code, debugging APIs, and running multi-file scripts side-by-side are best experienced on desktop screens.
            </p>
            <button
              type="button"
              onClick={() => {
                sessionStorage.setItem('fetchly_ide_desktop_hint_dismissed', '1');
                setShowMobileNotice(false);
              }}
              className="w-full py-2.5 px-4 rounded-xl bg-[#F2481B] text-white text-xs font-semibold hover:opacity-95 active:scale-95 transition-all shadow-md cursor-pointer outline-none"
            >
              Got it, continue on mobile
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
