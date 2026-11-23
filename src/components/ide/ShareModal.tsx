import React, { useState } from 'react';
import { useSnapshot } from 'valtio';
import { X, Share2, Link, FileJson, Copy, Check, Download } from 'lucide-react';
import { ideStore } from './store/ideStore';

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
}

function encodeProjectState(data: any): string {
  try {
    const json = JSON.stringify(data);
    const bytes = new TextEncoder().encode(json);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return encodeURIComponent(btoa(binary));
  } catch {
    return '';
  }
}

export const ShareModal: React.FC<ShareModalProps> = ({ isOpen, onClose }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const [copiedLink, setCopiedLink] = useState(false);
  const [copiedJson, setCopiedJson] = useState(false);

  if (!isOpen) return null;

  // Generate shareable link containing full workspace state
  const payload = {
    templateId: snap.currentTemplateId,
    projectName: snap.projectName,
    activeFileId: snap.activeFileId,
    files: snap.files.map((f) => ({
      id: f.id,
      name: f.name,
      path: f.path,
      language: f.language,
      content: f.content,
    })),
  };

  const encoded = typeof window !== 'undefined' ? encodeProjectState(payload) : '';
  const shareUrl = typeof window !== 'undefined'
    ? `${window.location.origin}${window.location.pathname}#share=${encoded}`
    : '';

  const handleCopyLink = async () => {
    try {
      if (typeof window !== 'undefined') {
        window.history.replaceState(null, '', `#share=${encoded}`);
        await navigator.clipboard.writeText(shareUrl);
        setCopiedLink(true);
        setTimeout(() => setCopiedLink(false), 2500);
      }
    } catch {
      // Fallback
    }
  };

  const handleCopyJson = async () => {
    try {
      const bundle: Record<string, string> = {};
      snap.files.forEach((f) => {
        bundle[f.name] = f.content;
      });
      await navigator.clipboard.writeText(JSON.stringify(bundle, null, 2));
      setCopiedJson(true);
      setTimeout(() => setCopiedJson(false), 2500);
    } catch {
      // Fallback
    }
  };

  const handleDownloadJson = () => {
    const bundle: Record<string, string> = {};
    snap.files.forEach((f) => {
      bundle[f.name] = f.content;
    });
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${snap.projectName.toLowerCase().replace(/\s+/g, '-')}-project.json`;
    a.click();
  };

  const bg = isDark ? '#111111' : '#FFFFFF';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const headerBg = isDark ? '#161616' : '#F6F6F6';
  const cardBg = isDark ? '#181818' : '#FBFBFB';
  const text = isDark ? '#FFFFFF' : '#1A1A1A';
  const textMuted = isDark ? '#A1A1AA' : '#6B6B6B';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fadeIn select-none"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl shadow-2xl flex flex-col overflow-hidden transition-all"
        style={{
          background: bg,
          border: `1px solid ${border}`,
          color: text,
          fontFamily: "'Inter Tight', system-ui, sans-serif",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          className="h-12 px-5 flex items-center justify-between"
          style={{ background: headerBg, borderBottom: `1px solid ${border}` }}
        >
          <div className="flex items-center gap-2.5">
            <Share2 className="w-4 h-4 text-[#F2481B]" />
            <span className="text-sm font-semibold tracking-tight">Share Project</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-white/5 transition-colors"
            style={{ color: textMuted }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="p-5 space-y-4 text-xs">
          <p className="text-[12px] leading-relaxed" style={{ color: textMuted }}>
            Choose how you want to share your project: create an instant shareable URL containing your entire workspace, or export as a JSON bundle.
          </p>

          {/* Option 1: Shareable URL */}
          <div
            className="p-4 space-y-3 rounded-xl transition-all"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Link className="w-4 h-4 text-[#F2481B]" />
                <span className="font-semibold text-xs text-white">Shareable URL</span>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full font-medium tracking-wide text-[#22C55E] bg-[#22C55E]/10 border border-[#22C55E]/20">
                Saves Full Workspace
              </span>
            </div>

            <p className="text-[11px] leading-normal" style={{ color: textMuted }}>
              Encodes all workspace files into a self-contained URL. Anyone with this link restores your exact code state.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <input
                type="text"
                readOnly
                value={shareUrl}
                className="flex-1 text-[11px] px-3 py-2 rounded-lg font-mono outline-none truncate transition-colors"
                style={{
                  background: isDark ? '#0D0D0D' : '#FFFFFF',
                  border: `1px solid ${border}`,
                  color: isDark ? '#E4E4E7' : '#27272A',
                }}
              />
              <button
                type="button"
                onClick={handleCopyLink}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-white transition-all bg-[#F2481B] hover:bg-[#d83a12] shrink-0 active:scale-95 shadow-sm"
              >
                {copiedLink ? <Check className="w-3.5 h-3.5 text-white" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedLink ? 'Copied!' : 'Copy Link'}</span>
              </button>
            </div>
          </div>

          {/* Option 2: Export as JSON */}
          <div
            className="p-4 space-y-3 rounded-xl transition-all"
            style={{ background: cardBg, border: `1px solid ${border}` }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileJson className="w-4 h-4 text-[#38BDF8]" />
                <span className="font-semibold text-xs text-white">JSON Bundle</span>
              </div>
            </div>

            <p className="text-[11px] leading-normal" style={{ color: textMuted }}>
              Export project files and source contents as a structured JSON object to backup locally or integrate elsewhere.
            </p>

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={handleDownloadJson}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 active:scale-95"
                style={{
                  background: isDark ? '#242424' : '#EAEAEA',
                  color: text,
                  border: `1px solid ${border}`,
                }}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Download JSON</span>
              </button>

              <button
                type="button"
                onClick={handleCopyJson}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all shrink-0 active:scale-95"
                style={{
                  background: isDark ? '#242424' : '#EAEAEA',
                  color: text,
                  border: `1px solid ${border}`,
                }}
              >
                {copiedJson ? <Check className="w-3.5 h-3.5 text-[#22C55E]" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedJson ? 'JSON Copied!' : 'Copy JSON'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

