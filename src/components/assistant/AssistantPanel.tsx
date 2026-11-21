import React, { useState, useEffect, useRef } from 'react';
import { X, Maximize2, Minimize2, RotateCcw } from 'lucide-react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onNewChat: () => void;
  children: React.ReactNode;
}

export const AssistantPanel: React.FC<Props> = ({ isOpen, onClose, onNewChat, children }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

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

  // Lock background page scroll while panel is open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    const originalOverscroll = document.body.style.overscrollBehavior;
    const originalTouchAction = document.body.style.touchAction;

    document.body.style.overflow = 'hidden';
    document.body.style.overscrollBehavior = 'none';
    if (window.innerWidth < 640) {
      document.body.style.touchAction = 'none';
    }

    return () => {
      document.body.style.overflow = originalOverflow;
      document.body.style.overscrollBehavior = originalOverscroll;
      document.body.style.touchAction = originalTouchAction;
    };
  }, [isOpen]);

  // Mobile visualViewport handling for virtual keyboard
  useEffect(() => {
    if (!isOpen) return;
    const vv = window.visualViewport;
    if (!vv) return;

    const handleResize = () => {
      if (panelRef.current && window.innerWidth < 640) {
        panelRef.current.style.height = `${vv.height}px`;
      }
    };

    vv.addEventListener('resize', handleResize);
    return () => {
      vv.removeEventListener('resize', handleResize);
      if (panelRef.current) {
        panelRef.current.style.height = '';
      }
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-none flex flex-col sm:flex-row items-stretch sm:items-end sm:justify-end p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Ask Fetchly Assistant"
    >
      {/* Mobile backdrop (visual dimming only, pointer-events-none prevents closing when typing on mobile) */}
      <div
        className="fixed inset-0 bg-[var(--text)]/20 sm:hidden pointer-events-none"
        aria-hidden="true"
      />

      {/* Main Panel Box */}
      <div
        ref={panelRef}
        className={`pointer-events-auto flex flex-col w-full h-[100dvh] sm:h-[640px] border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] transition-[width,height,transform] duration-200 ease-out sm:rounded-2xl overflow-hidden ${
          isExpanded
            ? 'sm:fixed sm:inset-y-6 sm:left-1/2 sm:-translate-x-1/2 sm:w-[720px] sm:h-[calc(100vh-48px)]'
            : 'sm:w-[420px]'
        }`}
      >
        {/* Header */}
        <div className="h-12 px-4 border-b border-[var(--border)] bg-[var(--surface)] flex items-center justify-between shrink-0 select-none">
          <div className="flex items-center gap-2">
            <h2 className="text-xs font-semibold text-[var(--text)] tracking-tight">
              Ask Fetchly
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
