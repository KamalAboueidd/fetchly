import React, { useState, useEffect, useRef, useCallback } from 'react';
import type { AssistantMessage, AssistantStreamEvent } from './types.ts';
import { AssistantLauncher } from './AssistantLauncher.tsx';
import { AssistantPanel } from './AssistantPanel.tsx';
import { AssistantEmptyState } from './AssistantEmptyState.tsx';
import { AssistantMessageList } from './AssistantMessageList.tsx';
import { AssistantComposer } from './AssistantComposer.tsx';
import { ASSISTANT_URL } from '../../config.ts';
import { unlockAssistantAudio, playAssistantReplySound } from './soundUtils.ts';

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

  const handleSendMessage = async (text: string, images: string[] = []) => {
    const trimmed = text.trim();
    if ((!trimmed && images.length === 0) || isLoading) return;

    unlockAssistantAudio();

    const apiText = trimmed || (images.length > 1 ? 'Analyze the attached images.' : 'Analyze the attached image.');

    if (!navigator.onLine) {
      const offlineMsg: AssistantMessage = {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: '',
        error: 'You are currently offline.'
      };
      setMessages((prev) => [
        ...prev,
        { id: `user-${Date.now()}`, role: 'user', content: trimmed, images: images.length ? images : undefined },
        offlineMsg
      ]);
      return;
    }

    const userMsg: AssistantMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: trimmed,
      images: images.length > 0 ? images : undefined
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
    let timedOut = false;
    let hasPlayedReplySound = false;
    const triggerReplySoundOnce = () => {
      if (!hasPlayedReplySound) {
        hasPlayedReplySound = true;
        playAssistantReplySound();
      }
    };

    try {
      const isArabic = /[\u0600-\u06FF]/.test(apiText);
      const locale = isArabic ? 'ar' : 'en';

      const payloadMessages = nextMessages
        .slice(-10)
        .map((m, idx, arr) => {
          const isLastUser = idx === arr.length - 1 && m.role === 'user';
          const content = isLastUser ? apiText : (m.content.trim() || (m.images?.length ? 'Analyze the attached image.' : ''));
          return { role: m.role, content };
        })
        .filter((m) => m.content.length > 0);

      const payload: Record<string, unknown> = {
        messages: payloadMessages,
        locale,
        stream: true
      };
      if (images.length > 0) {
        payload.images = images;
      }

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
          const errData = await response.json().catch(() => ({}));
          errDesc = errData.error || 'Invalid request.';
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
      let receivedContent = false;
      let receivedRecs = false;
      let receivedError = false;

      // Inactivity timeout: abort if no chunk arrives for 45s
      let inactivityTimer: ReturnType<typeof setTimeout> | null = null;
      const resetInactivityTimer = () => {
        if (inactivityTimer) clearTimeout(inactivityTimer);
        inactivityTimer = setTimeout(() => {
          timedOut = true;
          controller.abort();
        }, 45000);
      };

      const processLine = (line: string) => {
        const trimmedLine = line.trim();
        if (!trimmedLine || !trimmedLine.startsWith('data: ')) return;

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
            if (event.delta) {
              receivedContent = true;
              triggerReplySoundOnce();
            }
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
            if (event.items && event.items.length > 0) {
              receivedRecs = true;
              triggerReplySoundOnce();
            }
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, recommendations: event.items }
                  : m
              )
            );
          } else if (event.type === 'error') {
            receivedError = true;
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, isStreaming: false, error: 'The assistant is unavailable right now.' }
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
      };

      resetInactivityTimer();

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          resetInactivityTimer();

          sseBuffer += decoder.decode(value, { stream: true });
          const lines = sseBuffer.split('\n');
          sseBuffer = lines.pop() || '';

          for (const line of lines) {
            processLine(line);
          }
        }

        // Flush any remaining buffered line after stream closes
        if (sseBuffer.trim()) {
          processLine(sseBuffer);
        }
      } finally {
        if (inactivityTimer) clearTimeout(inactivityTimer);
      }

      // If stream ended without any content, recs, or error (e.g. hung after thinking), surface a clear message
      if (!receivedContent && !receivedRecs && !receivedError) {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, isStreaming: false, error: 'The assistant could not complete this response. Please try again.' }
              : m
          )
        );
      } else {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId ? { ...m, isStreaming: false } : m
          )
        );
      }
    } catch (err: any) {
      if (err.name === 'AbortError') {
        const wasTimedOut = timedOut;
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantMsgId
              ? {
                  ...m,
                  isStreaming: false,
                  error: wasTimedOut ? 'Response timed out. Please try again.' : 'Stopped by user.'
                }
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
          assistantUrl={targetAssistantUrl}
        />
      </AssistantPanel>
    </>
  );
};

export default AssistantIsland;
