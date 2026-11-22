import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { AssistantMessage, AssistantStreamEvent } from './types.ts';
import { AssistantLauncher } from './AssistantLauncher.tsx';
import { AssistantPanel } from './AssistantPanel.tsx';
import { AssistantEmptyState } from './AssistantEmptyState.tsx';
import { AssistantMessageList } from './AssistantMessageList.tsx';
import { AssistantComposer } from './AssistantComposer.tsx';
import { ASSISTANT_URL } from '../../config.ts';

// Always ensure valid endpoint for both desktop & mobile
const LIVE_ASSISTANT_URL = 'https://fetchly-assistant.kamalaboueid.workers.dev';
const targetAssistantUrl = ASSISTANT_URL || LIVE_ASSISTANT_URL;

export const AssistantIsland: React.FC = () => {
  // Safeguard: do not mount on support / donation pages
  if (typeof window !== 'undefined' && /\/(support|donat)/i.test(window.location.pathname)) {
    return null;
  }

  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [recsPending, setRecsPending] = useState(false);

  // Mutual exclusion: Close Help Menu when Assistant opens, and close Assistant when Help opens
  useEffect(() => {
    if (isOpen && typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('fetchly:close-help'));
    }
  }, [isOpen]);

  useEffect(() => {
    const handleCloseAssistant = () => {
      setIsOpen(false);
    };
    window.addEventListener('fetchly:close-assistant', handleCloseAssistant);
    return () => window.removeEventListener('fetchly:close-assistant', handleCloseAssistant);
  }, []);

  const abortControllerRef = useRef<AbortController | null>(null);

  const handleStop = useCallback(() => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsLoading(false);
    setRecsPending(false);
  }, []);

  const handleNewChat = useCallback(() => {
    handleStop();
    setMessages([]);
  }, [handleStop]);

  const handleSendMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;

    if (!navigator.onLine) {
      const offlineMsg: AssistantMessage = {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: '',
        error: 'You are currently offline.'
      };
      setMessages((prev) => [...prev, { id: `user-${Date.now()}`, role: 'user', content: trimmed }, offlineMsg]);
      return;
    }

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed
    };

    const assistantMsgId = `asst-${Date.now()}`;
    const initialAssistantMsg: AssistantMessage = {
      id: assistantMsgId,
      role: 'assistant',
      content: '',
      isStreaming: true
    };

    const nextMessages = [...messages, userMsg];
    setMessages([...nextMessages, initialAssistantMsg]);
    setIsLoading(true);
    setRecsPending(false);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const isArabic = /[\u0600-\u06FF]/.test(trimmed);
      const locale = isArabic ? 'ar' : 'en';

      const payload = {
        messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
        locale,
        stream: true
      };

      const response = await fetch(`${targetAssistantUrl}/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream'
        },
        body: JSON.stringify(payload),
        signal: controller.signal
      });

      if (!response.ok) {
        let errDesc = 'The assistant is unavailable right now.';
        if (response.status === 429) {
          const errData = await response.json().catch(() => ({}));
          errDesc = errData.error || 'Too many messages. Wait a few minutes.';
        } else if (response.status === 400) {
          errDesc = 'Message too long.';
        }
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantMsgId ? { ...m, isStreaming: false, error: errDesc } : m))
        );
        setIsLoading(false);
        setRecsPending(false);
        return;
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let sseBuffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        sseBuffer += decoder.decode(value, { stream: true });
        const lines = sseBuffer.split('\n');
        sseBuffer = lines.pop() || '';

        for (const line of lines) {
          const trimmedLine = line.trim();
          if (!trimmedLine || !trimmedLine.startsWith('data: ')) continue;

          try {
            const event: AssistantStreamEvent = JSON.parse(trimmedLine.slice(6));

            if (event.type === 'thought') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, thought: (m.thought || '') + event.delta }
                    : m
                )
              );
            } else if (event.type === 'text') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, content: m.content + event.delta }
                    : m
                )
              );
            } else if (event.type === 'recs_pending') {
              setRecsPending(true);
            } else if (event.type === 'recs') {
              setRecsPending(false);
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, recommendations: event.items }
                    : m
                )
              );
            } else if (event.type === 'error') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, error: 'The assistant is unavailable right now.' }
                    : m
                )
              );
            } else if (event.type === 'done') {
              setMessages((prev) =>
                prev.map((m) =>
                  m.id === assistantMsgId
                    ? { ...m, isStreaming: false }
                    : m
                )
              );
            }
          } catch {
            // ignore malformed chunk
          }
        }
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, isStreaming: false, error: 'Stopped by user.' }
              : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, isStreaming: false, error: 'The assistant is unavailable right now.' }
              : m
          )
        );
      }
    } finally {
      setIsLoading(false);
      setRecsPending(false);
      abortControllerRef.current = null;
    }
  };

  return (
    <>
      <AssistantLauncher
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
      />

      <AssistantPanel
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
        onNewChat={handleNewChat}
      >
        {messages.length === 0 ? (
          <AssistantEmptyState onSelectSuggestion={handleSendMessage} />
        ) : (
          <AssistantMessageList
            messages={messages}
            isLoading={isLoading}
            recsPending={recsPending}
          />
        )}

        <AssistantComposer
          onSendMessage={handleSendMessage}
          isLoading={isLoading}
          onStop={handleStop}
        />
      </AssistantPanel>
    </>
  );
};

export default AssistantIsland;
