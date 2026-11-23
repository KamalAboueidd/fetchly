import React, { useState, useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { ideStore, ideActions, initWorkspacePersistence } from './store/ideStore';
import { IdeNavbar } from './IdeNavbar';
import { ActivityBar } from './ActivityBar';
import { FileExplorer } from './FileExplorer';
import { MonacoEditor, setMonacoModelMarkers, clearMonacoModelMarkers, getActiveEditorValue } from './MonacoEditor';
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
import { X, Columns2, FileCode2, ChevronDown } from 'lucide-react';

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
      const dismissed = sessionStorage.getItem('fetchly_ide_mobile_notice_dismissed');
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
  const remoteRunConfirmedRef = useRef(false);

  const handleConfirmRemoteRun = () => {
    remoteRunConfirmedRef.current = true;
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
    // ALWAYS read from ideStore directly to avoid stale React closure!
    const activeId = ideStore.activeFileId;
    const currentActiveFile = ideStore.files.find((f) => f.id === activeId) || ideStore.files[0];
    if (!currentActiveFile) return;

    // Synchronize live editor content immediately
    const liveVal = getActiveEditorValue();
    if (liveVal !== null && liveVal !== currentActiveFile.content) {
      currentActiveFile.content = liveVal;
      ideActions.updateContent(currentActiveFile.id, liveVal);
    }

    // For remote compiled languages (C, C++, Rust), ask for confirmation once per tab session
    if (['c', 'cpp', 'rust'].includes(currentActiveFile.language)) {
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

  const activeFile = snap.files.find((f) => f.id === snap.activeFileId) || snap.files[0];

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
          {/* Mobile Screen Experience Notice (Dismissible) */}
          {showMobileNotice && (
            <div className="md:hidden px-3 py-1.5 bg-[#0A0A0A] border-b border-white/10 text-zinc-300 text-[11px] flex items-center justify-between font-mono shrink-0 select-none">
              <div className="flex items-center gap-2 min-w-0">
                <span className="font-bold text-[#F2481B] shrink-0">Tip:</span>
                <span className="truncate">Best experienced on PC or tablet for full keyboard & screen space.</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowMobileNotice(false);
                  sessionStorage.setItem('fetchly_ide_mobile_notice_dismissed', 'true');
                }}
                className="text-zinc-500 hover:text-white transition-colors cursor-pointer p-0.5 shrink-0 ml-2"
                aria-label="Dismiss desktop recommendation"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Shared Link Notice Banner */}
          {snap.isSharedProjectNoticeVisible && (
            <div
              className={`px-4 py-2 border-b text-xs flex items-center justify-between font-mono shrink-0 ${
                snap.sharedNoticeType === 'error'
                  ? 'bg-rose-500/10 border-rose-500/20 text-rose-300'
                  : 'bg-amber-500/10 border-amber-500/20 text-amber-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className={`font-bold uppercase tracking-wider text-[10px] px-1.5 py-0.5 rounded ${
                    snap.sharedNoticeType === 'error'
                      ? 'bg-rose-500/20 text-rose-200'
                      : 'bg-amber-500/20 text-amber-200'
                  }`}
                >
                  {snap.sharedNoticeType === 'error' ? 'Warning' : 'Notice'}
                </span>
                <span>{snap.sharedNoticeMessage || 'This project came from a link. Read the code before running it.'}</span>
              </div>
              <button
                type="button"
                onClick={ideActions.dismissSharedNotice}
                className={`transition-colors cursor-pointer text-xs p-1 ${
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
                    {snap.openTabs.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); ideActions.closeTab(tabId); }}
                        aria-label="Close tab"
                        className="ml-1 p-0.5 opacity-0 group-hover:opacity-100 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
                        style={{ color: textMuted }}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Split Editor Toggle Button (Desktop & Tablet only) */}
            <div className="hidden md:flex items-center px-2 shrink-0">
              <button
                type="button"
                onClick={toggleSplitEditor}
                title={splitFileId ? "Close Split Editor (Ctrl+\\)" : "Split Editor Right (Ctrl+\\)"}
                aria-label={splitFileId ? "Close Split Editor (Ctrl+\\)" : "Split Editor Right (Ctrl+\\)"}
                className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
                style={{ color: splitFileId ? '#F2481B' : textMuted }}
              >
                <Columns2 className="w-3.5 h-3.5" />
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
                <div className="w-full h-full flex items-center justify-center text-xs" style={{ color: textFaint, fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
                  No file open
                </div>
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
    </div>
  );
};
