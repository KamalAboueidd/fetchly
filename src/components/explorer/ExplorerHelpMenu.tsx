import React, { useState, useEffect, useRef } from 'react';
import {
  HelpCircle,
  X,
  ArrowLeftRight,
  Play,
  BookOpen,
  Share2,
  ShieldCheck,
  PlusCircle,
  Bug,
  ExternalLink,
  Compass,
  MessageSquarePlus,
  Code2,
  FileJson,
  Braces,
  Activity,
} from 'lucide-react';

interface ExplorerHelpMenuProps {
  isOpen: boolean;
  onClose: () => void;
  activeApiName?: string;
  activeApiId?: string;
}

export const ExplorerHelpMenu: React.FC<ExplorerHelpMenuProps> = ({
  isOpen,
  onClose,
  activeApiName,
  activeApiId,
}) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const [activeTab, setActiveTab] = useState<'features' | 'contribute'>('features');

  // Close on Escape or click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        const target = e.target as HTMLElement;
        if (target.closest('[data-help-trigger]')) return;
        onClose();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handleClickOutside);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const suggestUrl = `https://github.com/KamalAboueidd/fetchly/issues/new?title=%5BAPI+Suggestion%5D+&labels=api-request&body=%23%23+Suggested+API+Name%0A%0A%23%23+Website+%2F+Documentation+URL%0A%0A%23%23+Category+%2F+Archetype%0A%0A%23%23+Why+is+it+useful%3F%0A`;
  const reportUrl = `https://github.com/KamalAboueidd/fetchly/issues/new?title=%5BBug%5D+Broken+Endpoint%3A+${encodeURIComponent(
    activeApiName || 'API'
  )}&labels=bug&body=%23%23+Affected+API%0A${encodeURIComponent(
    activeApiName || ''
  )}+(${encodeURIComponent(activeApiId || '')})%0A%0A%23%23+Issue+Description%0AEndpoint+returned+an+error+or+is+unreachable.%0A%0A%23%23+Observed+HTTP+Status%0A`;

  return (
    <div
      ref={menuRef}
      role="dialog"
      aria-labelledby="help-menu-title"
      className="fixed top-12 sm:top-13 right-3 sm:right-6 z-50 w-[290px] sm:w-[390px] max-w-[calc(100vw-24px)] max-h-[min(360px,calc(100vh-120px))] sm:max-h-[min(500px,calc(100vh-70px))] flex flex-col rounded-2xl border border-[var(--exp-border)] bg-[var(--exp-surface)] text-[var(--exp-text)] shadow-2xl overflow-hidden animate-in fade-in slide-in-from-top-3 duration-200"
    >
      {/* Header */}
      <div className="px-3 sm:px-4 py-2 sm:py-3 border-b border-[var(--exp-border)] flex items-center justify-between flex-shrink-0">
        <div className="flex items-center gap-2">
          <HelpCircle size={17} className="text-[var(--exp-accent)] flex-shrink-0" />
          <h2 id="help-menu-title" className="text-xs font-semibold tracking-tight text-[var(--exp-text)]">
            Explorer Guide & Help
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="p-1 rounded-md text-[var(--exp-muted)] hover:text-[var(--exp-accent)] transition-colors cursor-pointer bg-transparent border-0"
          aria-label="Close help menu"
          title="Close (Esc)"
        >
          <X size={15} />
        </button>
      </div>

      {/* Clean Flat Tabs (2 tabs only, spaced comfortably apart) */}
      <div className="flex items-center border-b border-[var(--exp-border)] px-3 sm:px-4 pt-1 gap-5 sm:gap-7 flex-shrink-0">
        <button
          type="button"
          onClick={() => setActiveTab('features')}
          className={`flex items-center gap-1.5 py-2 text-xs font-medium border-b-2 transition-all cursor-pointer bg-transparent ${
            activeTab === 'features'
              ? 'border-[var(--exp-accent)] text-[var(--exp-accent)]'
              : 'border-transparent text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
          }`}
        >
          <Compass size={13} className="text-[var(--exp-accent)]" />
          <span>Features</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('contribute')}
          className={`flex items-center gap-1.5 py-2 text-xs font-medium border-b-2 transition-all cursor-pointer bg-transparent ${
            activeTab === 'contribute'
              ? 'border-[var(--exp-accent)] text-[var(--exp-accent)]'
              : 'border-transparent text-[var(--exp-muted)] hover:text-[var(--exp-text)]'
          }`}
        >
          <MessageSquarePlus size={13} className="text-[var(--exp-accent)]" />
          <span>Suggest & Report</span>
        </button>
      </div>

      {/* Content Area (Clean, flat rows, zero background boxes on icons, all icons brand-colored) */}
      <div className="flex-1 overflow-y-auto dark-scroll p-3 sm:p-4 space-y-2.5 sm:space-y-3.5">
        {activeTab === 'features' && (
          <div className="space-y-2.5 sm:space-y-3.5">
            {/* Compare */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ArrowLeftRight size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                <span className="text-xs font-semibold text-[var(--exp-text)]">
                  Compare (⇄ Compare)
                </span>
              </div>
              <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                Compare this API with alternatives in the same category across limits, authentication type, latency, and features.
              </p>
            </div>

            {/* Copy Link & Copy URL */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Share2 size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                <span className="text-xs font-semibold text-[var(--exp-text)]">
                  Copy Link & Copy URL
                </span>
              </div>
              <div className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5 space-y-1">
                <p>
                  <strong className="text-[var(--exp-text)] font-medium">Copy Link</strong>: Direct Fetchly URL to share with teammates.
                </p>
                <p>
                  <strong className="text-[var(--exp-text)] font-medium">Copy URL</strong>: Raw production endpoint URL for cURL or code.
                </p>
              </div>
            </div>

            {/* Playground & Live Run */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <Play size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                <span className="text-xs font-semibold text-[var(--exp-text)]">
                  Playground & Live Run
                </span>
              </div>
              <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                Send live requests directly in your browser. Configure parameters, headers, and inspect real-time JSON responses and HTTP status codes.
              </p>
            </div>

            {/* Documentation & Reference */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <BookOpen size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                <span className="text-xs font-semibold text-[var(--exp-text)]">
                  Documentation & Reference
                </span>
              </div>
              <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                Complete endpoint reference, parameter requirements, data formats, and real-world project ideas.
              </p>
            </div>

            {/* Playground Tabs & Output Difference */}
            <div className="space-y-2.5 pt-2.5 border-t border-[var(--exp-border)]">
              <p className="text-[10px] font-mono font-bold uppercase tracking-wider text-[var(--exp-muted)]">
                Playground Tabs & Live Output
              </p>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Code2 size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                  <span className="text-xs font-semibold text-[var(--exp-text)]">
                    Code Snippets (JS · cURL · Python · Flutter)
                  </span>
                </div>
                <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                  Ready-to-paste client code synced live with your edited URL and Query Parameters. Copy it into your project to make requests from your own app.
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <FileJson size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                  <span className="text-xs font-semibold text-[var(--exp-text)]">
                    Sample
                  </span>
                </div>
                <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                  A saved preview of what this API typically returns, shown instantly without sending a live request.
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Braces size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                  <span className="text-xs font-semibold text-[var(--exp-text)]">
                    Models (TS · Dart · Zod)
                  </span>
                </div>
                <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                  Auto-generated TypeScript interfaces, Dart classes, and Zod schemas built from the live response (or saved sample).
                </p>
              </div>

              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <Activity size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                  <span className="text-xs font-semibold text-[var(--exp-text)]">
                    Response (Live Run Output)
                  </span>
                </div>
                <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                  Real-time HTTP output returned directly from the API server when you click <strong className="text-[var(--exp-text)] font-medium">Send Live Request</strong> — showing live status, latency, size, headers, and actual payload.
                </p>
              </div>
            </div>

            {/* CORS Edge Proxy */}
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck size={14} className="text-[var(--exp-accent)] flex-shrink-0" />
                <span className="text-xs font-semibold text-[var(--exp-text)]">
                  Edge CORS Proxy
                </span>
              </div>
              <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                When an API blocks browser CORS, Fetchly safely routes requests through our Cloudflare edge allowlist.
              </p>
            </div>
          </div>
        )}

        {activeTab === 'contribute' && (
          <div className="space-y-4">
            {/* Suggest API Item */}
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <PlusCircle size={15} className="text-[var(--exp-accent)] flex-shrink-0" />
                <span className="text-xs font-semibold text-[var(--exp-text)]">
                  Suggest a New Public API
                </span>
              </div>
              <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                Know a great free or public API? Open an issue on GitHub to add it to Fetchly's 690+ library.
              </p>
              <div className="pl-5.5 pt-1">
                <a
                  href={suggestUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--exp-accent)] hover:underline"
                >
                  <span>Suggest on GitHub</span>
                  <ExternalLink size={11} />
                </a>
              </div>
            </div>

            {/* Report Broken Endpoint Item */}
            <div className="space-y-1.5 pt-2 border-t border-[var(--exp-border)]">
              <div className="flex items-center gap-2">
                <Bug size={15} className="text-[var(--exp-accent)] flex-shrink-0" />
                <span className="text-xs font-semibold text-[var(--exp-text)]">
                  Report Broken Endpoint or Error
                </span>
              </div>
              <p className="text-[11px] text-[var(--exp-muted)] leading-relaxed pl-5.5">
                {activeApiName ? (
                  <>Prefills an issue report for <strong className="text-[var(--exp-text)]">{activeApiName}</strong> so we can fix it.</>
                ) : (
                  <>Notice a 404 or dead endpoint? Let us know so we can update its status.</>
                )}
              </p>
              <div className="pl-5.5 pt-1">
                <a
                  href={reportUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--exp-accent)] hover:underline"
                >
                  <span>Report on GitHub</span>
                  <ExternalLink size={11} />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Clean Footer */}
      <div className="px-4 py-2 border-t border-[var(--exp-border)] text-[10.5px] text-[var(--exp-muted)] flex items-center justify-between flex-shrink-0">
        <span>Need more help? Check <a href="/docs" className="text-[var(--exp-accent)] hover:underline">Docs</a></span>
        <span className="font-mono opacity-50">Esc</span>
      </div>
    </div>
  );
};

export default ExplorerHelpMenu;
