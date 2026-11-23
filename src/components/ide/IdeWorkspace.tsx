import React, { useState, useEffect, useRef } from 'react';
import { useSnapshot } from 'valtio';
import { ideStore, ideActions } from './store/ideStore';
import { IdeNavbar } from './IdeNavbar';
import { ActivityBar } from './ActivityBar';
import { FileExplorer } from './FileExplorer';
import { MonacoEditor } from './MonacoEditor';
import { PreviewPanel } from './PreviewPanel';
import { TerminalPanel } from './TerminalPanel';
import { CommandPalette } from './CommandPalette';
import { ShortcutsModal } from './ShortcutsModal';
import { SettingsModal } from './SettingsModal';
import { getRuntimeForLanguage } from './runtimes';
import { X } from 'lucide-react';

export const IdeWorkspace: React.FC = () => {
  const snap = useSnapshot(ideStore);
  const [srcDoc, setSrcDoc] = useState('');
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [commandPaletteMode, setCommandPaletteMode] = useState<'commands' | 'files'>('commands');
  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const hasRunOnce = useRef(false);

  // Active file resolution
  const activeFile = snap.files.find((f) => f.id === snap.activeFileId) || snap.files[0];

  // Drag resizing state
  const isResizingExplorer = useRef(false);
  const isResizingPreview = useRef(false);
  const isResizingTerminal = useRef(false);

  // Run execution handler
  const handleExecute = async () => {
    if (!activeFile) return;

    ideStore.isRunning = true;
    const runtime = getRuntimeForLanguage(activeFile.language);

    const result = await runtime.execute({
      files: JSON.parse(JSON.stringify(snap.files)),
      entryFile: JSON.parse(JSON.stringify(activeFile)),
      onLog: (level, msg, timeMs) => {
        ideActions.addLog(level, msg, timeMs);
      },
      onStatusChange: (status, msg) => {
        ideStore.runtimeStatus = status;
        ideStore.runtimeMessage = msg;
      },
    });

    if (result.previewSrcDoc) {
      setSrcDoc(result.previewSrcDoc);
    }
    ideStore.isRunning = false;
  };

  // Trigger run on runTrigger change (skip initial mount)
  useEffect(() => {
    if (!hasRunOnce.current) {
      hasRunOnce.current = true;
      return;
    }
    handleExecute();
  }, [snap.runTrigger]);

  // Listen for iframe logs
  useEffect(() => {
    const handleMessage = (e: MessageEvent) => {
      if (e.data && e.data.type === 'FETCHLY_IDE_LOG') {
        ideActions.addLog(e.data.level || 'log', e.data.message);
      }
    };
    window.addEventListener('message', handleMessage);
    return () => window.removeEventListener('message', handleMessage);
  }, []);

  // Global Keyboard Shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isCtrlOrCmd = e.ctrlKey || e.metaKey;

      if (isCtrlOrCmd && e.key === 'Enter') {
        e.preventDefault();
        ideActions.triggerRun();
        return;
      }
      if (isCtrlOrCmd && e.key === 's') {
        e.preventDefault();
        ideActions.addLog('system', `Saved all files. Workspace in sync.`);
        return;
      }
      if (isCtrlOrCmd && e.shiftKey && (e.key === 'P' || e.key === 'p')) {
        e.preventDefault();
        setCommandPaletteMode('commands');
        setIsCommandPaletteOpen(true);
        return;
      }
      if (isCtrlOrCmd && !e.shiftKey && (e.key === 'p' || e.key === 'P')) {
        e.preventDefault();
        setCommandPaletteMode('files');
        setIsCommandPaletteOpen(true);
        return;
      }
      if (isCtrlOrCmd && (e.key === 'b' || e.key === 'B')) {
        e.preventDefault();
        ideActions.togglePanel('explorer');
        return;
      }
      if (isCtrlOrCmd && (e.key === 'j' || e.key === 'J')) {
        e.preventDefault();
        ideActions.togglePanel('terminal');
        return;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  // Mouse drag listeners for panel resize
  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (isResizingExplorer.current) {
        const activityBarWidth = 48;
        ideActions.setPanelSize('explorer', e.clientX - activityBarWidth);
      }
      if (isResizingPreview.current) {
        ideActions.setPanelSize('preview', window.innerWidth - e.clientX);
      }
      if (isResizingTerminal.current) {
        ideActions.setPanelSize('terminal', window.innerHeight - e.clientY);
      }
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
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  return (
    <div className="h-screen w-screen flex flex-col overflow-hidden select-none bg-[#080808] text-[#FFFFFF]">
      {/* 1. Top Navbar */}
      <IdeNavbar
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenShortcuts={() => setIsShortcutsOpen(true)}
        onOpenCommands={() => {
          setCommandPaletteMode('commands');
          setIsCommandPaletteOpen(true);
        }}
        onRun={ideActions.triggerRun}
      />

      {/* 2. Main Center Split (ActivityBar | Explorer | Editor | Preview) */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Activity Bar (Language Selector + Panel Toggles) */}
        <ActivityBar />

        {/* Left: File Explorer Sidebar */}
        {snap.layout.explorerVisible && <FileExplorer />}

        {/* Resizer: Explorer */}
        {snap.layout.explorerVisible && (
          <div
            onMouseDown={() => {
              isResizingExplorer.current = true;
              document.body.style.cursor = 'col-resize';
              document.body.style.userSelect = 'none';
            }}
            className="w-1 hover:w-1.5 bg-transparent hover:bg-[#F2481B] cursor-col-resize z-30 transition-all select-none"
            title="Drag to resize Explorer"
          />
        )}

        {/* Center: Main Code Editor Panel with Explorer Tabs */}
        <div className="flex-1 flex flex-col overflow-hidden bg-[#080808] min-w-[280px]">
          {/* Tabs Bar */}
          <div className="h-9 border-b border-white/10 bg-[#060606] flex items-stretch overflow-x-auto no-scrollbar shrink-0">
            {snap.openTabs.map((tabId) => {
              const file = snap.files.find((f) => f.id === tabId);
              if (!file) return null;
              const isActive = snap.activeFileId === tabId;

              return (
                <div
                  key={tabId}
                  onClick={() => ideActions.setActiveFile(tabId)}
                  className={`group relative flex items-center px-3.5 h-full border-r border-white/10 transition-colors duration-150 text-xs tracking-tight cursor-pointer rounded-none ${
                    isActive
                      ? 'bg-[#080808] text-[#F2481B] border-b-2 border-b-[#F2481B] font-bold'
                      : 'text-[#A1A1AA] hover:text-[#FFFFFF] bg-transparent font-medium'
                  }`}
                  style={{ fontFamily: "'Inter Tight', system-ui, sans-serif" }}
                >
                  <span>{file.name}</span>

                  {snap.openTabs.length > 1 && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        ideActions.closeTab(tabId);
                      }}
                      className="ml-2 p-0.5 opacity-0 group-hover:opacity-100 text-[#A1A1AA] hover:text-[#FFFFFF] transition-opacity"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}
          </div>

          {/* Monaco Editor Container */}
          <div className="flex-1 overflow-hidden relative">
            {activeFile ? (
              <MonacoEditor
                file={activeFile}
                onChange={(val) => ideActions.updateContent(activeFile.id, val)}
                onRun={ideActions.triggerRun}
                settings={snap.settings}
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-[#52525B]" style={{ fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
                No file open. Select a file from the explorer.
              </div>
            )}
          </div>
        </div>

        {/* Resizer: Preview */}
        {snap.layout.previewVisible && (
          <div
            onMouseDown={() => {
              isResizingPreview.current = true;
              document.body.style.cursor = 'col-resize';
              document.body.style.userSelect = 'none';
            }}
            className="w-1 hover:w-1.5 bg-transparent hover:bg-[#F2481B] cursor-col-resize z-30 transition-all select-none"
            title="Drag to resize Preview"
          />
        )}

        {/* Right: Live Preview Panel */}
        {snap.layout.previewVisible && (
          <PreviewPanel srcDoc={srcDoc} onRefresh={ideActions.triggerRun} />
        )}
      </div>

      {/* Resizer: Terminal */}
      {snap.layout.terminalVisible && (
        <div
          onMouseDown={() => {
            isResizingTerminal.current = true;
            document.body.style.cursor = 'row-resize';
            document.body.style.userSelect = 'none';
          }}
          className="h-1 hover:h-1.5 bg-transparent hover:bg-[#F2481B] cursor-row-resize z-30 transition-all select-none"
          title="Drag to resize Terminal"
        />
      )}

      {/* 3. Bottom Terminal & Console Panel */}
      <TerminalPanel />

      {/* Modals & Dialogs */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        mode={commandPaletteMode}
      />
      <ShortcutsModal isOpen={isShortcutsOpen} onClose={() => setIsShortcutsOpen(false)} />
      <SettingsModal isOpen={isSettingsOpen} onClose={() => setIsSettingsOpen(false)} />
    </div>
  );
};
