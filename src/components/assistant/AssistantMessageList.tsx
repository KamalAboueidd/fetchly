import React, { useRef, useEffect, useState } from 'react';
import type { AssistantMessage } from './types.ts';
import { AssistantRecommendationCard } from './AssistantRecommendationCard.tsx';
import { Compass } from 'lucide-react';

interface Props {
  messages: AssistantMessage[];
  isLoading: boolean;
  onFollowUpClick: (text: string) => void;
}

const API_THINKING_STAGES = [
  'Analyzing your prompt requirements...',
  'Scanning 225+ APIs in Fetchly catalog...',
  'Evaluating authentication & CORS compatibility...',
  'Synthesizing vetted recommendation...'
];

const GENERAL_THINKING_STAGES = [
  'Thinking...',
  'Formulating response...'
];

export const AssistantMessageList: React.FC<Props> = ({ messages, isLoading, onFollowUpClick }) => {
  const bottomRef = useRef<HTMLDivElement>(null);
  const [thinkingStageIdx, setThinkingStageIdx] = useState(0);

  // Determine if the last user query was an API recommendation request or general conversation
  const lastUserMsg = [...messages].reverse().find(m => m.role === 'user')?.content.toLowerCase() || '';
  const isApiQuery = 
    lastUserMsg.includes('api') || 
    lastUserMsg.includes('endpoint') || 
    lastUserMsg.includes('متجر') || 
    lastUserMsg.includes('طقس') || 
    lastUserMsg.includes('flutter') || 
    lastUserMsg.includes('store') || 
    lastUserMsg.includes('weather') || 
    lastUserMsg.includes('crypto') || 
    lastUserMsg.includes('مفتاح') || 
    lastUserMsg.includes('cors');

  const activeStages = isApiQuery ? API_THINKING_STAGES : GENERAL_THINKING_STAGES;

  // Cycle thinking stages to feel like an active autonomous agent
  useEffect(() => {
    if (!isLoading) {
      setThinkingStageIdx(0);
      return;
    }

    const interval = setInterval(() => {
      setThinkingStageIdx((prev) => (prev < activeStages.length - 1 ? prev + 1 : prev));
    }, 700);

    return () => clearInterval(interval);
  }, [isLoading, activeStages.length]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, isLoading, thinkingStageIdx]);

  return (
    <div 
      className="flex-1 overflow-y-auto p-4 space-y-3.5 assistant-scroll"
      role="log"
      aria-live="polite"
      style={{
        paddingInline: '1rem',
        marginBlock: 0,
        scrollbarWidth: 'thin',
        scrollbarColor: 'var(--code-border) transparent'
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
          background: var(--code-border);
          border-radius: 9999px;
        }
        .assistant-scroll::-webkit-scrollbar-thumb:hover {
          background: var(--code-muted);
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
                  style={{ borderColor: 'var(--code-border)' }}
                />
              ))}
            </div>
          )}

          {/* Message bubble: user has subtle dark bubble, assistant has zero background (no box) */}
          <div
            className={`text-xs leading-relaxed transition-colors duration-150 ${
              msg.role === 'user'
                ? 'rounded-lg p-3 max-w-[85%] border'
                : 'bg-transparent border-0 px-0.5 py-1 w-full'
            }`}
            style={{
              backgroundColor: msg.role === 'user' ? '#181A22' : 'transparent',
              color: 'var(--code-text)',
              borderColor: msg.role === 'user' ? 'var(--code-border)' : 'transparent'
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
            <div className="w-full space-y-2.5 mt-1" dir="ltr">
              {msg.recommendations.map((rec) => (
                <AssistantRecommendationCard key={rec.id} recommendation={rec} />
              ))}
            </div>
          )}

          {/* Usage / verification note */}
          {msg.usage_note && (
            <div className="text-[11px] italic px-1" style={{ color: 'var(--code-muted)' }}>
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
                  className="text-[11px] px-2.5 py-1 rounded-full border transition-all duration-150 text-left cursor-pointer"
                  style={{
                    backgroundColor: 'rgba(255, 255, 255, 0.03)',
                    borderColor: 'var(--code-border)',
                    color: 'var(--code-muted)'
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.color = 'var(--code-text)';
                    e.currentTarget.style.borderColor = 'var(--accent)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.color = 'var(--code-muted)';
                    e.currentTarget.style.borderColor = 'var(--code-border)';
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
        <div className="w-full space-y-2.5 pt-1">
          {/* Thinking Status - Clean text without background pill */}
          <div 
            className="flex items-center gap-2 py-1 text-[11px] select-none"
            style={{ color: 'var(--code-muted)' }}
          >
            <Compass className="w-3.5 h-3.5 animate-spin shrink-0" style={{ color: 'var(--accent)' }} />
            <span className="font-normal">{activeStages[thinkingStageIdx]}</span>
          </div>

          {/* Realistic Dark Skeleton Card only when requesting an API */}
          {isApiQuery && (
            <div 
              dir="ltr"
              className="rounded-lg p-3 text-xs flex flex-col gap-2.5 animate-pulse"
              style={{
                backgroundColor: 'var(--code-surface)',
                border: '1px solid var(--code-border)'
              }}
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="h-4 w-28 rounded" style={{ backgroundColor: 'var(--code-border)' }} />
                  <div className="h-3 w-14 rounded" style={{ backgroundColor: 'var(--code-border)' }} />
                  <div className="h-3 w-16 rounded" style={{ backgroundColor: 'var(--code-border)' }} />
                </div>
                <div className="h-3 w-20 rounded" style={{ backgroundColor: 'var(--code-border)' }} />
              </div>

              <div className="space-y-1.5 py-1">
                <div className="h-2.5 w-full rounded" style={{ backgroundColor: 'var(--code-border)' }} />
                <div className="h-2.5 w-3/4 rounded" style={{ backgroundColor: 'var(--code-border)' }} />
              </div>

              <div className="space-y-1 pt-1">
                <div className="h-2.5 w-1/3 rounded" style={{ backgroundColor: 'var(--code-border)' }} />
                <div className="h-2 w-4/5 rounded" style={{ backgroundColor: 'var(--code-border)' }} />
                <div className="h-2 w-2/3 rounded" style={{ backgroundColor: 'var(--code-border)' }} />
              </div>
            </div>
          )}
        </div>
      )}

      <div ref={bottomRef} />
    </div>
  );
};
