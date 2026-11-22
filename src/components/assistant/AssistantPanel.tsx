import React, { useState, useEffect, useRef } from 'react';
import { X, Maximize2, Minimize2, RotateCcw } from 'lucide-react';
import logo from '../../assets/logo.webp';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onNewChat: () => void;
  children: React.ReactNode;
}

export const AssistantPanel: React.FC<Props> = ({ isOpen, onClose, onNewChat, children }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  const logoSrc =
    typeof logo === 'object' && logo !== null && 'src' in logo
      ? (logo as { src: string }).src
      : (logo as unknown as string);

  // Focus trap & Escape listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (e.key === 'Tab' && panelRef.current) {
        const focusable = panelRef.current.querySelectorAll<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        if (focusable.length === 0) return;

        const first = focusable[0];
        const last = focusable[focusable.length - 1];

        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Lock background page scroll completely while panel is open on mobile
  useEffect(() => {
    if (!isOpen) return;

    const scrollY = window.scrollY;
    const originalPosition = document.body.style.position;
    const originalTop = document.body.style.top;
    const originalWidth = document.body.style.width;
    const originalOverflow = document.body.style.overflow;

    if (window.innerWidth < 640) {
      document.body.style.position = 'fixed';
      document.body.style.top = `-${scrollY}px`;
      document.body.style.width = '100%';
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.body.style.position = originalPosition;
      document.body.style.top = originalTop;
      document.body.style.width = originalWidth;
      document.body.style.overflow = originalOverflow;
      if (window.innerWidth < 640) {
        window.scrollTo(0, scrollY);
      }
    };
  }, [isOpen]);

  // Mobile visualViewport handling for virtual keyboard (pins panel height and top so homepage is NEVER exposed)
  useEffect(() => {
    if (!isOpen) return;
    const vv = window.visualViewport;
    if (!vv) return;

    const handleViewport = () => {
      if (!panelRef.current) return;
      if (window.innerWidth < 640) {
        panelRef.current.style.height = `${vv.height}px`;
        panelRef.current.style.top = `${vv.offsetTop}px`;
      }
    };

    handleViewport();
    vv.addEventListener('resize', handleViewport);
    vv.addEventListener('scroll', handleViewport);
    window.addEventListener('resize', handleViewport);

    return () => {
      vv.removeEventListener('resize', handleViewport);
      vv.removeEventListener('scroll', handleViewport);
      window.removeEventListener('resize', handleViewport);
      if (panelRef.current) {
        panelRef.current.style.height = '';
        panelRef.current.style.top = '';
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none flex flex-col sm:flex-row items-stretch sm:items-end sm:justify-end p-0 sm:p-4 bg-[#050505] sm:bg-transparent"
      role="dialog"
      aria-modal="true"
      aria-label="Fetchly Assistant"
    >
      {/* Mobile solid opaque background backdrop (prevents any home page glimpses during keyboard animations) */}
      <div
        className="fixed inset-0 bg-[#050505] sm:hidden pointer-events-none"
        aria-hidden="true"
      />

      {/* Main Panel Box with Apple-style smooth spring-like entrance animation */}
      <div
        ref={panelRef}
        style={{ animationTimingFunction: 'cubic-bezier(0.16, 1, 0.3, 1)' }}
        className={`pointer-events-auto flex flex-col w-full h-[100dvh] sm:h-[640px] border-0 sm:border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-[width,transform] duration-300 ease-out sm:rounded-2xl overflow-hidden relative shadow-2xl animate-in fade-in duration-300 slide-in-from-bottom-8 sm:slide-in-from-bottom-5 sm:zoom-in-[0.97] ${
          isExpanded
            ? 'sm:fixed sm:inset-y-6 sm:left-1/2 sm:-translate-x-1/2 sm:w-[720px] sm:h-[calc(100vh-48px)]'
            : 'sm:w-[420px]'
        }`}
      >
        {/* Header */}
        <div className="h-12 px-4 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between shrink-0 select-none">
          <div className="flex items-center gap-2">
            <img
              src={logoSrc}
              width={20}
              height={20}
              alt=""
              className="w-5 h-5 flex-shrink-0 object-contain rounded-md"
            />
            <h2 className="text-xs font-semibold text-[var(--text)] tracking-tight">
              Fetchly
            </h2>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onNewChat}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] transition-colors duration-150 p-0 bg-transparent border-0 cursor-pointer"
              aria-label="New chat"
              title="New chat"
            >
              <RotateCcw size={15} />
            </button>

            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="hidden sm:inline-flex p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] transition-colors duration-150 p-0 bg-transparent border-0 cursor-pointer"
              aria-label={isExpanded ? 'Collapse' : 'Expand'}
              title={isExpanded ? 'Collapse' : 'Expand'}
            >
              {isExpanded ? <Minimize2 size={15} /> : <Maximize2 size={15} />}
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] transition-colors duration-150 p-0 bg-transparent border-0 cursor-pointer"
              aria-label="Close"
              title="Close"
            >
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Panel Content */}
        <div className="flex-1 min-h-0 flex flex-col bg-[var(--surface)] overflow-hidden">
          {children}
        </div>
      </div>
    </div>
  );
};

export default AssistantPanel;
