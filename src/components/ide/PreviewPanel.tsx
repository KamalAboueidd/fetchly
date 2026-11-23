import React, { useRef, useState } from 'react';
import { useSnapshot } from 'valtio';
import { RefreshCw, Monitor, Tablet, Smartphone, Maximize2, ExternalLink } from 'lucide-react';
import { ideStore, ideActions } from './store/ideStore';

interface PreviewPanelProps {
  srcDoc: string;
  onRefresh: () => void;
}

export const PreviewPanel: React.FC<PreviewPanelProps> = ({ srcDoc, onRefresh }) => {
  const snap = useSnapshot(ideStore);
  const isDark = snap.theme === 'dark';
  const [isFullscreen, setIsFullscreen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleOpenExternal = () => {
    const blob = new Blob([srcDoc], { type: 'text/html' });
    window.open(URL.createObjectURL(blob), '_blank');
  };

  const getDeviceClass = () => {
    if (snap.previewDevice === 'mobile') return 'max-w-[375px] h-[667px] border border-black/10';
    if (snap.previewDevice === 'tablet') return 'max-w-[768px] h-[92%] border border-black/10';
    return 'w-full h-full';
  };

  const headerBg = isDark ? '#0A0A0A' : '#F0F0F0';
  const border = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
  const previewBg = isDark ? '#0A0A0A' : '#F5F5F5';
  const textMuted = isDark ? '#A1A1AA' : '#6B6B6B';

  return (
    <div
      className={`flex flex-col select-none ${isFullscreen ? 'fixed inset-0 z-50' : 'h-full'}`}
      style={{
        width: isFullscreen ? undefined : `${snap.layout.previewWidth}px`,
        background: isDark ? '#080808' : '#FAFAFA',
        borderLeft: `1px solid ${border}`,
      }}
    >
      <div
        className="h-9 px-3 flex items-center justify-between shrink-0"
        style={{ background: headerBg, borderBottom: `1px solid ${border}`, fontFamily: "'Inter Tight', system-ui, sans-serif" }}
      >
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
          <span className="text-[11px] uppercase tracking-wider font-bold" style={{ color: textMuted }}>
            Live Sandbox Viewport
          </span>
        </div>
        <div className="flex items-center gap-1">
          {(['desktop', 'tablet', 'mobile'] as const).map((device) => {
            const Icon = device === 'desktop' ? Monitor : device === 'tablet' ? Tablet : Smartphone;
            return (
              <button key={device} type="button" onClick={() => ideActions.setDevice(device)} title={`${device} view`}
                className="p-1 transition-colors"
                style={{ color: snap.previewDevice === device ? '#F2481B' : textMuted }}
              >
                <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
              </button>
            );
          })}
          <div className="h-3 w-px mx-0.5" style={{ background: border }} />
          <button type="button" onClick={onRefresh} title="Reload" className="p-1 transition-colors" style={{ color: textMuted }}>
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" onClick={handleOpenExternal} title="Open in new tab" className="p-1 transition-colors" style={{ color: textMuted }}>
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
          <button type="button" onClick={() => setIsFullscreen(!isFullscreen)} title="Fullscreen" className="p-1 transition-colors" style={{ color: textMuted }}>
            <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-auto p-2 sm:p-3 flex items-center justify-center ide-scrollbar" style={{ background: previewBg }}>
        {srcDoc ? (
          <div className={`transition-all duration-200 overflow-hidden ${getDeviceClass()}`}>
            <iframe ref={iframeRef} srcDoc={srcDoc} title="Preview" sandbox="allow-scripts allow-modals" className="w-full h-full border-0 bg-white" />
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-4">
            <img src="/fetchly-arrow-logo.png" alt="" className="w-16 h-16 object-contain select-none" style={{ opacity: isDark ? 0.06 : 0.08, filter: isDark ? 'invert(1)' : 'none' }} draggable={false} />
            <span className="text-xs" style={{ color: isDark ? '#3A3A3A' : '#C0C0C0', fontFamily: "'Inter Tight', system-ui, sans-serif" }}>
              Click Run to preview
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
