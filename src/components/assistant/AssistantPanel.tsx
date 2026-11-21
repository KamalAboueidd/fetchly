import React, { useState, useEffect, useRef } from 'react';
import { X, Maximize2, Minimize2 } from 'lucide-react';
import type { AssistantMessage } from './types.ts';
import { AssistantMessageList } from './AssistantMessageList.tsx';
import { AssistantComposer } from './AssistantComposer.tsx';
import { AssistantEmptyState } from './AssistantEmptyState.tsx';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  messages: AssistantMessage[];
  isLoading: boolean;
  onSendMessage: (text: string, images: string[]) => void;
}

export const AssistantPanel: React.FC<Props> = ({
  isOpen,
  onClose,
  messages,
  isLoading,
  onSendMessage
}) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [viewportHeight, setViewportHeight] = useState<number | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  // Focus trap & Escape key listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    panelRef.current?.focus();

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  // Visual viewport height observer for mobile virtual keyboards
  useEffect(() => {
    if (typeof window === 'undefined' || !window.visualViewport) return;

    const updateHeight = () => {
      if (window.visualViewport) {
        setViewportHeight(window.visualViewport.height);
      }
    };

    window.visualViewport.addEventListener('resize', updateHeight);
    window.visualViewport.addEventListener('scroll', updateHeight);
    updateHeight();

    return () => {
      window.visualViewport?.removeEventListener('resize', updateHeight);
      window.visualViewport?.removeEventListener('scroll', updateHeight);
    };
  }, []);

  if (!isOpen) return null;

  const mobileHeight = viewportHeight ? `${viewportHeight}px` : '100dvh';

  return (
    <div 
      className="fixed inset-0 z-50 flex items-end sm:items-end justify-center sm:justify-end sm:p-4 pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-label="Ask Fetchly Assistant"
    >
      {/* Backdrop for mobile or expanded view */}
      {(isExpanded || window.innerWidth < 640) && (
        <div
          className="fixed inset-0 bg-black/40 pointer-events-auto backdrop-blur-sm transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Main Panel */}
      <div
        ref={panelRef}
        tabIndex={-1}
        className={`pointer-events-auto flex flex-col w-full sm:rounded-xl shadow-2xl border transition-all duration-200 outline-none overflow-hidden ${
          isExpanded
            ? 'sm:w-[720px] sm:h-[80vh] sm:fixed sm:top-1/2 sm:left-1/2 sm:-translate-x-1/2 sm:-translate-y-1/2'
            : 'sm:w-[420px] sm:h-[640px]'
        }`}
        style={{
          backgroundColor: 'var(--surface)',
          borderColor: 'var(--border)',
          color: 'var(--text)',
          height: window.innerWidth < 640 ? mobileHeight : undefined,
          maxHeight: window.innerWidth < 640 ? mobileHeight : undefined
        }}
      >
        {/* Header */}
        <div 
          className="flex items-center justify-between px-4 py-3 border-b select-none"
          style={{ borderColor: 'var(--border)', backgroundColor: 'var(--surface)' }}
        >
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full" style={{ backgroundColor: 'var(--accent)' }} />
            <span className="font-semibold text-xs tracking-tight" style={{ color: 'var(--text)' }}>
              Ask Fetchly
            </span>
          </div>

          <div className="flex items-center gap-1">
            {/* Desktop Expand / Collapse */}
            <button
              type="button"
              onClick={() => setIsExpanded(!isExpanded)}
              className="hidden sm:inline-flex p-1.5 rounded transition-colors duration-150"
              style={{ color: 'var(--text-muted)' }}
              title={isExpanded ? 'Restore size' : 'Expand panel'}
              aria-label={isExpanded ? 'Restore size' : 'Expand panel'}
            >
              {isExpanded ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded transition-colors duration-150"
              style={{ color: 'var(--text-muted)' }}
              title="Close assistant"
              aria-label="Close assistant"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        {messages.length === 0 ? (
          <AssistantEmptyState onSelectSuggestion={(text) => onSendMessage(text, [])} />
        ) : (
          <AssistantMessageList
            messages={messages}
            isLoading={isLoading}
            onFollowUpClick={(text) => onSendMessage(text, [])}
          />
        )}

        {/* Composer */}
        <AssistantComposer onSendMessage={onSendMessage} isLoading={isLoading} />
      </div>
    </div>
  );
};

