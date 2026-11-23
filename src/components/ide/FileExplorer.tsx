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
    const base = 'text-[10px] font-bold mr-1.5 leading-none';
    switch (ext) {
      case 'html': return <span className={`${base} text-[#E34F26]`}>&lt;/&gt;</span>;
      case 'css': return <span className={`${base} text-[#1572B6]`}>#</span>;
      case 'js': case 'mjs': return <span className={`${base} text-[#F7DF1E]`}>JS</span>;
      case 'ts': case 'tsx': return <span className={`${base} text-[#3178C6]`}>TS</span>;
      case 'py': return <span className={`${base} text-[#3776AB]`}>PY</span>;
      case 'dart': return <span className={`${base} text-[#0175C2]`}>DT</span>;
      case 'rs': return <span className={`${base} text-[#DEA584]`}>RS</span>;
      case 'go': return <span className={`${base} text-[#00ADD8]`}>GO</span>;
      case 'cpp': case 'cc': case 'cxx': case 'hpp': case 'h': return <span className={`${base} text-[#00599C]`}>C++</span>;
      case 'c': return <span className={`${base} text-[#A8B9CC]`}>C</span>;
      case 'java': return <span className={`${base} text-[#EA2D2E]`}>JV</span>;
      case 'cs': return <span className={`${base} text-[#239120]`}>C#</span>;
      case 'php': return <span className={`${base} text-[#777BB4]`}>PHP</span>;
      case 'rb': return <span className={`${base} text-[#CC342D]`}>RB</span>;
      case 'json': return <span className={`${base}`} style={{ color: isDark ? '#98C379' : '#22863A' }}>{'{}'}</span>;
      default: return <FileCode2 className="w-3.5 h-3.5 mr-1.5" strokeWidth={1.75} style={{ color: isDark ? '#A1A1AA' : '#999' }} />;
    }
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
        <button type="button" onClick={() => setIsCreatingFile(true)} title="New File" className="p-1 transition-colors" style={{ color: textMuted }}>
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
              onClick={() => ideActions.setActiveFile(file.id)}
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
              </div>
              <div className="hidden group-hover:flex items-center gap-1 shrink-0 ml-1">
                <button type="button" onClick={(e) => { e.stopPropagation(); setEditingFileId(file.id); setRenameValue(file.name); }} title="Rename" className="p-0.5 transition-colors" style={{ color: textMuted }}>
                  <Edit2 className="w-3 h-3" strokeWidth={1.75} />
                </button>
                {snap.files.length > 1 && (
                  <button type="button" onClick={(e) => { e.stopPropagation(); ideActions.deleteFile(file.id); }} title="Delete" className="p-0.5 transition-colors" style={{ color: '#E06C75' }}>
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
