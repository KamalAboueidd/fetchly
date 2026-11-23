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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  const handleOpenExternal = () => {
    const blob = new Blob([srcDoc], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  };

  const getDeviceWidthClass = () => {
    if (snap.previewDevice === 'mobile') return 'max-w-[375px] h-[667px] border border-white/10 shadow-2xl';
    if (snap.previewDevice === 'tablet') return 'max-w-[768px] h-[92%] border border-white/10 shadow-xl';
    return 'w-full h-full';
  };

  return (
    <div
      className={`flex flex-col select-none border-l border-white/10 bg-[#080808] ${
        isFullscreen ? 'fixed inset-0 z-50' : 'h-full'
      }`}
      style={!isFullscreen ? { width: `${snap.layout.previewWidth}px` } : undefined}
    >
      {/* Preview Header Toolbar */}
      <div className="h-9 px-3 flex items-center justify-between border-b border-white/10 bg-[#0A0A0A] shrink-0">
        <div className="flex items-center gap-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#22C55E]" />
          <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-[#A1A1AA]">
            Preview
          </span>
          <span className="text-[10px] font-mono text-[#52525B]">
            {snap.previewDevice === 'mobile' ? '375px' : snap.previewDevice === 'tablet' ? '768px' : '100%'}
          </span>
        </div>

        {/* Viewport switchers & Actions — clean outline icons */}
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => ideActions.setDevice('desktop')}
            title="Desktop View"
            className={`p-1 transition-colors ${
              snap.previewDevice === 'desktop' ? 'text-[#F2481B]' : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => ideActions.setDevice('tablet')}
            title="Tablet View"
            className={`p-1 transition-colors ${
              snap.previewDevice === 'tablet' ? 'text-[#F2481B]' : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
            }`}
          >
            <Tablet className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => ideActions.setDevice('mobile')}
            title="Mobile View"
            className={`p-1 transition-colors ${
              snap.previewDevice === 'mobile' ? 'text-[#F2481B]' : 'text-[#A1A1AA] hover:text-[#FFFFFF]'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>

          <div className="h-3 w-px bg-white/10 mx-0.5" />

          <button
            type="button"
            onClick={onRefresh}
            title="Reload Preview"
            className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={handleOpenExternal}
            title="Open in new tab"
            className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>

          <button
            type="button"
            onClick={() => setIsFullscreen(!isFullscreen)}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen Preview'}
            className="p-1 text-[#A1A1AA] hover:text-[#FFFFFF] transition-colors"
          >
            <Maximize2 className="w-3.5 h-3.5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Frame Container */}
      <div className="flex-1 overflow-auto p-2 sm:p-3 flex items-center justify-center bg-[#080808] ide-scrollbar">
        <div className={`transition-all duration-200 overflow-hidden ${getDeviceWidthClass()}`}>
          <iframe
            ref={iframeRef}
            srcDoc={srcDoc}
            title="Sandbox Live Preview"
            sandbox="allow-scripts allow-modals"
            className="w-full h-full border-0 bg-white"
          />
        </div>
      </div>
    </div>
  );
};
