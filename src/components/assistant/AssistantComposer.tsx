import React, { useState, useRef, useEffect } from 'react';
import { Send, Image as ImageIcon, Mic, MicOff, X } from 'lucide-react';
import { processImageFile } from './imageUtils.ts';
import { VoiceRecorder } from './voiceUtils.ts';
import { ASSISTANT_IMAGES_READY, ASSISTANT_VOICE_READY, ASSISTANT_URL } from '../../config.ts';

interface Props {
  onSendMessage: (text: string, images: string[]) => void;
  isLoading: boolean;
}

export const AssistantComposer: React.FC<Props> = ({ onSendMessage, isLoading }) => {
  const [text, setText] = useState('');
  const [images, setImages] = useState<string[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordSec, setRecordSec] = useState(0);
  const [voiceError, setVoiceError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);

  // Auto-resize textarea without ugly scrollbars
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = '22px';
      const scrollH = textareaRef.current.scrollHeight;
      textareaRef.current.style.height = `${Math.min(Math.max(scrollH, 22), 80)}px`;
    }
  }, [text]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.nativeEvent.isComposing) return;

    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleSend = () => {
    const trimmed = text.trim();
    if ((!trimmed && images.length === 0) || isLoading) return;

    onSendMessage(trimmed, images);
    setText('');
    setImages([]);
    if (textareaRef.current) {
      textareaRef.current.style.height = '22px';
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const files = Array.from(e.target.files).slice(0, 2 - images.length);

    for (const file of files) {
      try {
        const dataUrl = await processImageFile(file);
        setImages((prev) => [...prev, dataUrl].slice(0, 2));
      } catch (err: any) {
        alert(err.message || 'Failed to process image');
      }
    }
    e.target.value = '';
  };

  const toggleRecording = async () => {
    if (!ASSISTANT_VOICE_READY) return;
    setVoiceError(null);

    if (isRecording) {
      try {
        if (recorderRef.current) {
          const blob = await recorderRef.current.stop();
          setIsRecording(false);
          setRecordSec(0);

          const formData = new FormData();
          formData.append('file', blob, 'audio.webm');
          const res = await fetch(`${ASSISTANT_URL}/transcribe`, {
            method: 'POST',
            body: formData
          });

          if (res.ok) {
            const data = await res.json();
            if (data.text) {
              setText((prev) => (prev ? `${prev} ${data.text}` : data.text));
            }
          } else {
            setVoiceError('Transcription service unavailable');
          }
        }
      } catch (err) {
        setIsRecording(false);
        setVoiceError('Failed to record audio');
      }
    } else {
      try {
        recorderRef.current = new VoiceRecorder();
        setIsRecording(true);
        setRecordSec(0);
        await recorderRef.current.start((sec) => setRecordSec(sec));
      } catch (err) {
        setIsRecording(false);
        setVoiceError('Microphone permission denied');
      }
    }
  };

  return (
    <div 
      className="p-2 sm:p-2.5 border-t flex flex-col gap-1.5"
      style={{
        backgroundColor: 'var(--code-surface)',
        borderColor: 'var(--code-border)',
        paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))'
      }}
    >
      {/* Attached image previews */}
      {images.length > 0 && (
        <div className="flex gap-2">
          {images.map((img, idx) => (
            <div key={idx} className="relative group">
              <img
                src={img}
                alt="Selected preview"
                className="w-12 h-12 object-cover rounded border"
                style={{ borderColor: 'var(--code-border)' }}
              />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                className="absolute -top-1.5 -right-1.5 rounded-full p-0.5 shadow transition-colors duration-150 cursor-pointer"
                style={{ backgroundColor: 'var(--code-text)', color: 'var(--code-bg)' }}
                aria-label="Remove image"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      {voiceError && (
        <div className="text-[11px] font-medium" style={{ color: 'var(--accent)' }}>
          {voiceError}
        </div>
      )}

      {/* Input container in deep obsidian */}
      <div 
        className="flex items-center gap-1 rounded-lg px-2 py-1 transition-all duration-150 border"
        style={{
          backgroundColor: '#07080A',
          borderColor: 'var(--code-border)'
        }}
      >
        <input
          ref={fileInputRef}
          type="file"
          accept="image/png,image/jpeg,image/webp"
          className="hidden"
          onChange={handleFileChange}
        />

        {/* Clean Image Button */}
        {ASSISTANT_IMAGES_READY && (
          <button
            type="button"
            disabled={images.length >= 2 || isLoading}
            onClick={() => fileInputRef.current?.click()}
            className="p-1 rounded transition-colors duration-150 disabled:opacity-30 bg-transparent cursor-pointer shrink-0"
            style={{ color: 'var(--code-muted)' }}
            onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--code-text)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--code-muted)'; }}
            title="Attach screenshot or schema (max 2)"
            aria-label="Attach screenshot"
          >
            <ImageIcon className="w-4 h-4" />
          </button>
        )}

        {/* Clean Voice Button */}
        {ASSISTANT_VOICE_READY && (
          <button
            type="button"
            onClick={toggleRecording}
            className={`p-1 rounded transition-colors duration-150 bg-transparent cursor-pointer shrink-0 ${isRecording ? 'animate-pulse' : ''}`}
            style={{
              color: isRecording ? 'var(--accent)' : 'var(--code-muted)'
            }}
            onMouseEnter={(e) => { if (!isRecording) e.currentTarget.style.color = 'var(--code-text)'; }}
            onMouseLeave={(e) => { if (!isRecording) e.currentTarget.style.color = 'var(--code-muted)'; }}
            title={isRecording ? `Recording (${recordSec}s) - Click to finish` : 'Dictate question via voice'}
            aria-label="Voice input"
          >
            {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>
        )}

        {/* Vertical divider line */}
        <div 
          className="w-[1px] h-3.5 mx-1 select-none shrink-0" 
          style={{ backgroundColor: 'var(--code-border)' }} 
        />

        {/* Textarea with centered placeholder and compact height */}
        <textarea
          ref={textareaRef}
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Ask for an API, or ask about Fetchly..."
          className="flex-1 resize-none bg-transparent outline-none text-xs font-sans placeholder:text-[var(--code-muted)]"
          style={{
            color: 'var(--code-text)',
            scrollbarWidth: 'none',
            overflowY: 'hidden',
            height: '22px',
            minHeight: '22px',
            maxHeight: '80px',
            lineHeight: '22px',
            paddingTop: '0px',
            paddingBottom: '0px',
            paddingLeft: '4px',
            paddingRight: '4px',
            margin: '0px',
            boxSizing: 'border-box'
          }}
          disabled={isLoading}
        />

        {/* Clean Send Button */}
        <button
          type="button"
          onClick={handleSend}
          disabled={(!text.trim() && images.length === 0) || isLoading}
          className="p-1 rounded transition-all duration-150 disabled:opacity-25 bg-transparent flex items-center justify-center cursor-pointer shrink-0"
          style={{
            color: 'var(--accent)'
          }}
          onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8'; }}
          onMouseLeave={(e) => { e.currentTarget.style.opacity = '1'; }}
          aria-label="Send message"
        >
          <Send className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
