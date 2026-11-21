import React, { useRef, useEffect, useState } from 'react';
import type { AssistantMessage } from './types.ts';
import { AssistantRecommendationCard } from './AssistantRecommendationCard.tsx';
import { Sparkles, Compass } from 'lucide-react';

interface Props {
  messages: AssistantMessage[];
  isLoading: boolean;
  onFollowUpClick: (text: string) => void;
}

const THINKING_STAGES = [
  'Analyzing your prompt requirements...',
  'Scanning 172 APIs in Fetchly catalog...',
  'Evaluating authentication & CORS compatibility...',
  'Synthesizing vetted recommendation...'
];

export const AssistantMessageList: React.FC<Props> = ({ messages, isLoading, onFollowUpClick }) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [thinkingStageIdx, setThinkingStageIdx] = useState(0);

  // Cycle thinking stages to feel like an active autonomous agent
  useEffect(() => {
    if (!isLoading) {
      setThinkingStageIdx(0);
      return;
    }

    const interval = setInterval(() => {
      setThinkingStageIdx((prev) => (prev < THINKING_STAGES.length - 1 ? prev + 1 : prev));
    }, 700);

    return () => clearInterval(interval);
  }, [isLoading]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, thinkingStageIdx]);

  return (
    <div 
      className="flex-1 overflow-y-auto p-4 space-y-4 assistant-scroll"
      role="log"
      aria-live="polite"
      style={{
        paddingInline: '1rem',
        marginBlock: 0,
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--border) transparent'
      }}
    >
      <style>{`
        .assistant-scroll::-webkit-scrollbar {
          width: 5px;
        }
        .assistant-scroll::-webkit-scrollbar-track {
          background: transparent;
        }
        .assistant-scroll::-webkit-scrollbar-thumb {
          background: var(--border);
          border-radius: 9999px;
        }
        .assistant-scroll::-webkit-scrollbar-thumb:hover {
          background: var(--text-muted);
        }
        .assistant-scroll::-webkit-scrollbar-button {
          display: none;
        }
      `}</style>

      {messages.map((msg) => (
        <div
          key={msg.id}
          dir="auto"
          className={`flex flex-col gap-2 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
        >
          {/* User attached images preview */}
          {msg.images && msg.images.length > 0 && (
            <div className="flex gap-2 flex-wrap">
              {msg.images.map((img, idx) => (
                <img
                  key={idx}
                  src={img}
                  alt="Attached upload"
                  className="w-16 h-16 object-cover rounded border"
                  style={{ borderColor: 'var(--border)' }}
                />
              ))}
            </div>
          )}

          {/* Message bubble */}
          <div
            className="rounded-lg p-3 max-w-[88%] text-xs leading-relaxed transition-colors duration-150"
            style={{
              backgroundColor: msg.role === 'user' ? 'var(--surface-2)' : 'var(--surface)',
              color: 'var(--text)',
              border: '1px solid var(--border)'
            }}
          >
            <div className="whitespace-pre-wrap">{msg.content}</div>

            {msg.error && (
              <div className="mt-2 text-[11px] font-medium" style={{ color: 'var(--accent)' }}>
                {msg.error}
              </div>
            )}
          </div>

          {/* Recommendations rendered safely from catalog */}
          {msg.recommendations && msg.recommendations.length > 0 && (
            <div className="w-full space-y-2.5 mt-1">
              {msg.recommendations.map((rec) => (
                <AssistantRecommendationCard key={rec.id} recommendation={rec} />
              ))}
            </div>
          )}

          {/* Usage / verification note */}
          {msg.usage_note && (
            <div className="text-[11px] italic px-1" style={{ color: 'var(--text-muted)' }}>
              {msg.usage_note}
            </div>
          )}

          {/* Follow up suggestions */}
          {msg.follow_ups && msg.follow_ups.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-1">
              {msg.follow_ups.map((fu, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => onFollowUpClick(fu)}
                  className="text-[11px] px-2.5 py-1 rounded-full border transition-colors duration-150 text-left cursor-pointer"
                  style={{
                    backgroundColor: 'var(--surface)',
                    borderColor: 'var(--border)',
                    color: 'var(--text-muted)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = 'var(--text)';
                    e.currentTarget.style.borderColor = 'var(--text-muted)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'var(--text-muted)';
                    e.currentTarget.style.borderColor = 'var(--border)';
                  }}
                >
                  {fu}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}

      {/* Agent Thinking & Skeleton Card Generation */}
      {isLoading && (
        <div className="w-full space-y-3 pt-1">
          {/* Thinking Status Pill */}
          <div 
            className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border text-[11px] select-none"
            style={{
              backgroundColor: 'var(--surface-2)',
              borderColor: 'var(--border)',
              color: 'var(--text)'
            }}
          >
            <Compass className="w-3.5 h-3.5 animate-spin" style={{ color: 'var(--accent)' }} />
            <span className="font-medium">{THINKING_STAGES[thinkingStageIdx]}</span>
          </div>

          {/* Realistic Skeleton Card */}
          <div 
            className="rounded-lg p-3 text-xs flex flex-col gap-2.5 animate-pulse"
            style={{
              backgroundColor: 'var(--surface-2)',
              border: '1px solid var(--border)'
            }}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="h-4 w-28 rounded" style={{ backgroundColor: 'var(--border)' }} />
                <div className="h-3 w-14 rounded" style={{ backgroundColor: 'var(--border)' }} />
                <div className="h-3 w-16 rounded" style={{ backgroundColor: 'var(--border)' }} />
              </div>
              <div className="h-3 w-20 rounded" style={{ backgroundColor: 'var(--border)' }} />
            </div>

            <div className="space-y-1.5 py-1">
              <div className="h-2.5 w-full rounded" style={{ backgroundColor: 'var(--border)' }} />
              <div className="h-2.5 w-3/4 rounded" style={{ backgroundColor: 'var(--border)' }} />
            </div>

            <div className="space-y-1 pt-1">
              <div className="h-2.5 w-1/3 rounded" style={{ backgroundColor: 'var(--border)' }} />
              <div className="h-2 w-4/5 rounded" style={{ backgroundColor: 'var(--border)' }} />
              <div className="h-2 w-2/3 rounded" style={{ backgroundColor: 'var(--border)' }} />
            </div>
          </div>
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
