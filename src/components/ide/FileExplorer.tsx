import React, { useState } from 'react';
import { useSnapshot } from 'valtio';
import { Plus, Trash2, Edit2, FileCode2 } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

export const FileExplorer: React.FC = () => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const [isCreatingFile, setIsCreatingFile] = useState(false);
  const [newFileName, setNewFileName] = useState('');
  const [editingFileId, setEditingFileId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState('');

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (newFileName.trim()) {
      ideActions.createFile(newFileName.trim());
      setNewFileName('');
      setIsCreatingFile(false);
    }
  };

  const handleRenameSubmit = (e: React.FormEvent, id: string) => {
    e.preventDefault();
    if (renameValue.trim()) {
      ideActions.renameFile(id, renameValue.trim());
      setEditingFileId(null);
    }
  };

  const getFileIcon = (fileName: string) => {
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
          className="w-3.5 h-3.5 mr-1.5 object-contain select-none inline-block shrink-0"
          style={{
            filter: ext === 'rs' && isDark ? 'brightness(0) invert(1)' : 'none',
          }}
          draggable={false}
        />
      );
    }
    return <FileCode2 className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} style={{ color: isDark ? '#A1A1AA' : '#999' }} />;
  };

  const bg = isDark ? '#080808' : '#FAFAFA';
  const headerBg = isDark ? '#0A0A0A' : '#F0F0F0';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const text = isDark ? '#FFFFFF' : '#1A1A1A';
  const textMuted = isDark ? '#A1A1AA' : '#6B6B6B';
  const activeBg = isDark ? '#141414' : '#E8E8E8';
  const hoverBg = isDark ? '#0E0E0E' : '#F0F0F0';

  return (
    <aside
      className="h-full flex flex-col select-none"
      style={{
        width: `${snap.layout.explorerWidth}px`,
        background: bg,
        borderRight: `1px solid ${border}`,
        color: text,
        fontFamily: "'Inter Tight', system-ui, sans-serif",
      }}
    >
      <div className="h-9 px-3 flex items-center justify-between shrink-0" style={{ background: headerBg, borderBottom: `1px solid ${border}` }}>
        <span className="text-[11px] uppercase tracking-wider font-bold" style={{ color: textMuted }}>Files</span>
        <button
          type="button"
          onClick={() => setIsCreatingFile(true)}
          title="New File"
          aria-label="New File"
          className="p-1 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
          style={{ color: textMuted }}
        >
          <Plus className="w-3.5 h-3.5" strokeWidth={2} />
        </button>
      </div>

      {isCreatingFile && (
        <form onSubmit={handleCreateSubmit} className="p-2" style={{ borderBottom: `1px solid ${border}`, background: isDark ? '#111111' : '#EEEEEE' }}>
          <input
            autoFocus type="text" value={newFileName}
            onChange={(e) => setNewFileName(e.target.value)}
            onBlur={() => setIsCreatingFile(false)}
            placeholder="filename.ext"
            className="w-full text-xs px-2 py-1 outline-none"
            style={{ background: bg, border: '1px solid #F2481B', color: text, fontFamily: "'Fira Code', monospace" }}
          />
        </form>
      )}

      <div className="flex-1 overflow-y-auto py-1 ide-scrollbar">
        {snap.files.map((file) => {
          const isActive = snap.activeFileId === file.id;
          const isEditing = editingFileId === file.id;

          if (isEditing) {
            return (
              <form key={file.id} onSubmit={(e) => handleRenameSubmit(e, file.id)} className="px-2 py-1" style={{ background: isDark ? '#111111' : '#EEEEEE' }}>
                <input
                  autoFocus type="text" value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  onBlur={() => setEditingFileId(null)}
                  className="w-full text-xs px-1.5 py-0.5 outline-none"
                  style={{ background: bg, border: '1px solid #F2481B', color: text, fontFamily: "'Fira Code', monospace" }}
                />
              </form>
            );
          }

          return (
            <div
              key={file.id}
              onClick={() => {
                ideActions.setActiveFile(file.id);
                if (typeof window !== 'undefined' && window.innerWidth < 768) {
                  ideStore.layout.explorerVisible = false;
                }
              }}
              className="group flex items-center justify-between px-3 py-1.5 cursor-pointer text-xs transition-colors"
              style={{
                background: isActive ? activeBg : 'transparent',
                color: isActive ? text : textMuted,
                fontWeight: isActive ? 700 : 400,
                borderLeft: isActive ? '2px solid #F2481B' : '2px solid transparent',
              }}
              onMouseEnter={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = hoverBg; }}
              onMouseLeave={(e) => { if (!isActive) (e.currentTarget as HTMLElement).style.background = 'transparent'; }}
            >
              <div className="flex items-center min-w-0">
                {getFileIcon(file.name)}
                <span className="truncate">{file.name}</span>
                {['go', 'java', 'csharp', 'php', 'ruby', 'dart'].includes(file.language) && (
                  <span className="ml-1.5 text-[9px] px-1 py-0.2 rounded bg-zinc-500/10 text-zinc-400 border border-zinc-500/20 font-mono shrink-0">
                    Syntax check only
                  </span>
                )}
              </div>
              <div className="hidden group-hover:flex items-center gap-1 shrink-0 ml-1">
                <button
                  type="button"
                  onClick={(e) => { e.stopPropagation(); setEditingFileId(file.id); setRenameValue(file.name); }}
                  title="Rename File"
                  aria-label="Rename File"
                  className="p-0.5 bg-transparent hover:bg-transparent transition-colors hover:text-[#F2481B] cursor-pointer"
                  style={{ color: textMuted }}
                >
                  <Edit2 className="w-3 h-3" strokeWidth={1.75} />
                </button>
                {snap.files.length > 1 && (
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); ideActions.deleteFile(file.id); }}
                    title="Delete File"
                    aria-label="Delete File"
                    className="p-0.5 bg-transparent hover:bg-transparent transition-colors hover:text-[#EF4444] cursor-pointer"
                    style={{ color: '#E06C75' }}
                  >
                    <Trash2 className="w-3 h-3" strokeWidth={1.75} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </aside>
  );
};
