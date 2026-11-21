import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import { Button } from '../ui/Button';
import { ASSISTANT_IMAGES_READY, ASSISTANT_VOICE_READY } from '../../config';

interface Props {
  onSendMessage: (text: string) => void;
  isLoading: boolean;
  onStop: () => void;
}

export const AssistantComposer: React.FC<Props> = ({ onSendMessage, isLoading, onStop }) => {
  const [text, setText] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-resize textarea (1 to 8 lines)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = 8 * 18; // ~144px
    const newHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(newHeight, 32)}px`;
  }, [text]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    onSendMessage(trimmed);
    setText('');
    if (textareaRef.current) {
      textareaRef.current.style.height = '32px';
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const privacyText =
    ASSISTANT_IMAGES_READY || ASSISTANT_VOICE_READY
      ? 'This chat is not saved by Fetchly. If you close or refresh the page it is gone. Your messages are sent to Groq to write replies. Images and audio are processed the same way.'
      : 'This chat is not saved by Fetchly. If you close or refresh the page it is gone. Your messages are sent to Groq to write replies.';

  return (
    <div className="px-3 py-2 border-t border-[var(--border)] bg-[var(--surface)] shrink-0">
      <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
        {/* Input container */}
        <div className="flex items-end gap-1.5 p-1 rounded-xl border border-[var(--border)] bg-[var(--bg)] focus-within:border-[var(--accent)] transition-colors duration-150">
          <textarea
            ref={textareaRef}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask about free APIs or anything else…"
            rows={1}
            className="flex-1 bg-transparent border-0 outline-none resize-none px-2 py-1 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] leading-relaxed min-h-[32px] max-h-[144px]"
            aria-label="Ask about free APIs or anything else"
          />

          <div className="flex items-center gap-1 shrink-0 pb-0.5">
            {isLoading ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--surface)] text-[var(--text)] border border-[var(--border)] hover:border-[var(--accent)] transition-colors cursor-pointer"
                aria-label="Stop generation"
              >
                <Square size={12} />
              </button>
            ) : (
              <Button
                type="submit"
                variant="black"
                size="sm"
                disabled={!text.trim()}
                className="!h-7 !w-7 !p-0 !min-w-0 !rounded-lg disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
                aria-label="Send"
              >
                <ArrowUp size={13} />
              </Button>
            )}
          </div>
        </div>

        {/* Privacy note under composer */}
        <p className="text-[10px] text-[var(--text-muted)] leading-tight px-1 select-none">
          {privacyText}
        </p>
      </form>
    </div>
  );
};

export default AssistantComposer;
