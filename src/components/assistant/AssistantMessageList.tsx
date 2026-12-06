import React, { useRef, useEffect, useState, useCallback } from 'react';
import type { AssistantMessage } from './types.ts';
import { AssistantRecommendationCard } from './AssistantRecommendationCard.tsx';
import { MarkdownRenderer } from './markdown.tsx';
import { ArrowDown, Brain } from 'lucide-react';

interface Props {
  messages: AssistantMessage[];
  isLoading: boolean;
  recsPending: boolean;
}

export const AssistantMessageList: React.FC<Props> = ({ messages, isLoading, recsPending }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const [userScrolledUp, setUserScrolledUp] = useState(false);

  const handleScroll = useCallback(() => {
    const el = containerRef.current;
    if (!el) return;
    const isAtBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 40;
    setUserScrolledUp(!isAtBottom);
  }, []);

  const scrollToBottom = useCallback((smooth = true) => {
    if (containerRef.current) {
      containerRef.current.scrollTo({
        top: containerRef.current.scrollHeight,
        behavior: smooth ? 'smooth' : 'auto',
      });
      setUserScrolledUp(false);
    } else if (bottomRef.current) {
      bottomRef.current.scrollIntoView({ behavior: smooth ? 'smooth' : 'auto' });
      setUserScrolledUp(false);
    }
  }, []);

  useEffect(() => {
    if (!userScrolledUp) {
      scrollToBottom(false);
    }
  }, [messages, isLoading, recsPending, userScrolledUp, scrollToBottom]);

  return (
    <div className="relative flex-1 min-h-0 flex flex-col">
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="assistant-scroll flex-1 overflow-y-auto p-4 space-y-4 scroll-smooth"
        role="log"
        aria-live="polite"
      >
        <style>{`
          .assistant-scroll {
            scrollbar-width: thin;
            scrollbar-color: rgba(20, 20, 19, 0.16) transparent;
          }
          .assistant-scroll::-webkit-scrollbar {
            width: 5px;
          }
          .assistant-scroll::-webkit-scrollbar-track {
            background: transparent;
          }
          .assistant-scroll::-webkit-scrollbar-thumb {
            background: rgba(20, 20, 19, 0.16);
            border-radius: 9999px;
          }
          .assistant-scroll::-webkit-scrollbar-thumb:hover {
            background: rgba(20, 20, 19, 0.28);
          }
          @keyframes pulseOpacity {
            0%, 100% { opacity: 0.35; }
            50% { opacity: 0.85; }
          }
          @keyframes dotPulse {
            0%, 100% { opacity: 0.2; }
            50% { opacity: 1; }
          }
          @media (prefers-reduced-motion: reduce) {
            .skeleton-pulse { animation: none !important; opacity: 0.6 !important; }
            .three-dots span { animation: none !important; opacity: 0.6 !important; }
          }
        `}</style>

        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`w-full flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
          >
            {msg.role === 'user' ? (
              <div
                dir="auto"
                style={{
                  fontFamily: 'var(--font-sans, "Noto Sans Arabic", "Segoe UI", Tahoma, system-ui, sans-serif)',
                  unicodeBidi: 'plaintext'
                }}
                className="max-w-[85%] rounded-lg px-3.5 py-2.5 text-xs text-[var(--text)] bg-[var(--surface-2)] leading-relaxed select-text"
              >
                {msg.images && msg.images.length > 0 && (
                  <div className={`flex flex-wrap gap-1.5 ${msg.content ? 'mb-2' : ''}`}>
                    {msg.images.map((src, idx) => (
                      <img
                        key={idx}
                        src={src}
                        alt={`Attached screenshot ${idx + 1}`}
                        className="w-24 h-24 object-cover rounded-md border border-[var(--border)]"
                      />
                    ))}
                  </div>
                )}
                {msg.content ? <span>{msg.content}</span> : null}
              </div>
            ) : (
              <div className="w-full text-xs text-[var(--text)]">
                {/* Thought / Reasoning Block - visible only while thinking before reply appears */}
                {msg.thought && msg.isStreaming && !msg.content && (
                  <div className="mb-2 text-xs select-none">
                    <div className="inline-flex items-center gap-1.5 py-0.5 px-0 font-mono text-[11px] text-[var(--text-muted)] bg-transparent">
                      <Brain size={13} className="text-[var(--accent)] shrink-0 animate-pulse" />
                      <span>Thinking...</span>
                    </div>
                    <div
                      dir="ltr"
                      className="mt-1 px-0 py-0.5 text-[11px] font-mono leading-relaxed text-[var(--text-muted)] whitespace-pre-wrap select-text max-h-36 overflow-y-auto overflow-x-hidden break-words opacity-75"
                    >
                      {msg.thought}
                    </div>
                  </div>
                )}

                {msg.content ? (
                  <MarkdownRenderer content={msg.content} />
                ) : null}

                {/* Recommendations */}
                {msg.recommendations && msg.recommendations.length > 0 && (
                  <div className="w-full space-y-3 mt-3">
                    {msg.recommendations.map((rec) => (
                      <AssistantRecommendationCard key={rec.id} recommendation={rec} />
                    ))}
                  </div>
                )}

                {msg.error && (
                  <div className="mt-2 text-xs text-[var(--text-muted)] italic">
                    {msg.error}
                  </div>
                )}
              </div>
            )}
          </div>
        ))}

        {/* Three dots waiting state before first token */}
        {isLoading && messages.length > 0 && messages[messages.length - 1].role === 'user' && (
          <div className="three-dots flex items-center gap-1.5 py-2 px-1 text-[var(--text-muted)] select-none">
            <span
              className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] inline-block"
              style={{ animation: 'dotPulse 1.2s infinite ease-in-out' }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] inline-block"
              style={{ animation: 'dotPulse 1.2s infinite ease-in-out 0.2s' }}
            />
            <span
              className="w-1.5 h-1.5 rounded-full bg-[var(--text-muted)] inline-block"
              style={{ animation: 'dotPulse 1.2s infinite ease-in-out 0.4s' }}
            />
          </div>
        )}

        {/* Skeleton cards: rendered ONLY after recs_pending arrives */}
        {isLoading && recsPending && (
          <div className="w-full space-y-3 pt-2">
            {[1, 2].map((idx) => (
              <div
                key={idx}
                dir="ltr"
                className="skeleton-pulse w-full p-4 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex flex-col gap-2.5 select-none"
                style={{ animation: 'pulseOpacity 1.2s infinite ease-in-out' }}
              >
                {/* Title line */}
                <div className="flex items-center justify-between">
                  <div className="h-4 w-32 rounded bg-[var(--border)]" />
                  <div className="h-3 w-16 rounded bg-[var(--border)]" />
                </div>
                {/* Meta line */}
                <div className="flex items-center gap-2">
                  <div className="h-3 w-12 rounded bg-[var(--border)]" />
                  <div className="h-3 w-20 rounded bg-[var(--border)]" />
                  <div className="h-3 w-14 rounded bg-[var(--border)]" />
                </div>
                {/* Two text lines */}
                <div className="space-y-1.5 pt-1">
                  <div className="h-2.5 w-full rounded bg-[var(--border)]" />
                  <div className="h-2.5 w-4/5 rounded bg-[var(--border)]" />
                </div>
                {/* Link stubs */}
                <div className="flex items-center gap-3 pt-2 border-t border-[var(--border)]">
                  <div className="h-3 w-24 rounded bg-[var(--border)]" />
                  <div className="h-3 w-12 rounded bg-[var(--border)]" />
                </div>
              </div>
            ))}
          </div>
        )}

        <div ref={bottomRef} />
      </div>

      {/* Jump to latest button when user scrolled up */}
      {userScrolledUp && (
        <button
          type="button"
          onClick={() => scrollToBottom(true)}
          className="absolute bottom-3 left-1/2 -translate-x-1/2 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--text)] text-xs shadow-md hover:border-[var(--text-muted)] hover:scale-105 active:scale-95 transition-all duration-150 cursor-pointer select-none animate-in fade-in slide-in-from-bottom-2 duration-200"
          aria-label="Jump to latest messages"
        >
          <ArrowDown size={12} className="text-[var(--accent)]" />
          <span>Jump to latest</span>
        </button>
      )}
    </div>
  );
};

export default AssistantMessageList;
