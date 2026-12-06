import React, { useState, useRef, useEffect } from 'react';
import { ArrowUp, Square, ImagePlus, Mic, X, Loader2, Check } from 'lucide-react';
import { ASSISTANT_IMAGES_READY, ASSISTANT_VOICE_READY } from '../../config';
import { processImageFile } from './imageUtils';
import { VoiceRecorder } from './voiceUtils';

interface PendingImage {
  id: string;
  previewUrl: string;
  dataUrl?: string;
  progress: number;
  status: 'uploading' | 'ready';
}

interface Props {
  onSendMessage: (text: string, images?: string[]) => void;
  isLoading: boolean;
  onStop: () => void;
  assistantUrl: string;
}

const MAX_IMAGES = 2;
const ALLOWED_IMAGE_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);

export const AssistantComposer: React.FC<Props> = ({
  onSendMessage,
  isLoading,
  onStop,
  assistantUrl,
}) => {
  const [text, setText] = useState('');
  const [images, setImages] = useState<PendingImage[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSec, setRecordingSec] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [mediaError, setMediaError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recorderRef = useRef<VoiceRecorder | null>(null);
  const recordingCancelledRef = useRef(false);

  // Auto-resize textarea (1 to 8 lines)
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    const maxHeight = 8 * 18; // ~144px
    const newHeight = Math.min(el.scrollHeight, maxHeight);
    el.style.height = `${Math.max(newHeight, 32)}px`;
  }, [text]);

  // Cleanup recorder on unmount
  useEffect(() => {
    return () => {
      if (recorderRef.current) {
        recorderRef.current.stop().catch(() => {});
      }
    };
  }, []);

  const hasUploadingImages = images.some((img) => img.status === 'uploading');
  const readyImages = images.filter((img) => img.status === 'ready' && img.dataUrl).map((img) => img.dataUrl!);
  const canSend = (text.trim().length > 0 || readyImages.length > 0) && !hasUploadingImages && !isRecording && !isTranscribing;

  const handleImageFiles = async (files: FileList | File[]) => {
    if (!ASSISTANT_IMAGES_READY) return;
    setMediaError(null);

    const fileArr = Array.from(files);
    const availableSlots = MAX_IMAGES - images.length;
    if (availableSlots <= 0) {
      setMediaError(`You can attach up to ${MAX_IMAGES} images per message.`);
      return;
    }

    const selected = fileArr.slice(0, availableSlots);
    if (fileArr.length > availableSlots) {
      setMediaError(`Only ${MAX_IMAGES} images are allowed per message.`);
    }

    for (const file of selected) {
      if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
        setMediaError('Only PNG, JPEG, or WebP images are supported.');
        continue;
      }

      const id = `img-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const previewUrl = URL.createObjectURL(file);

      setImages((prev) => [...prev, { id, previewUrl, progress: 15, status: 'uploading' }]);

      let currentProgress = 15;
      const progressTimer = window.setInterval(() => {
        currentProgress = Math.min(88, currentProgress + Math.floor(Math.random() * 18) + 10);
        setImages((prev) =>
          prev.map((item) => (item.id === id && item.status === 'uploading' ? { ...item, progress: currentProgress } : item))
        );
      }, 140);

      try {
        const dataUrl = await processImageFile(file);
        window.clearInterval(progressTimer);
        setImages((prev) =>
          prev.map((item) => (item.id === id ? { ...item, progress: 100 } : item))
        );
        await new Promise((r) => setTimeout(r, 220));
        setImages((prev) =>
          prev.map((item) => (item.id === id ? { ...item, dataUrl, progress: 100, status: 'ready' } : item))
        );
      } catch (err) {
        window.clearInterval(progressTimer);
        URL.revokeObjectURL(previewUrl);
        setImages((prev) => prev.filter((item) => item.id !== id));
        setMediaError(err instanceof Error ? err.message : 'Failed to process image.');
      }
    }
  };

  const removeImage = (id: string) => {
    setImages((prev) => {
      const target = prev.find((i) => i.id === id);
      if (target) URL.revokeObjectURL(target.previewUrl);
      return prev.filter((i) => i.id !== id);
    });
  };

  const startRecording = async () => {
    if (!ASSISTANT_VOICE_READY || isRecording || isTranscribing || isLoading) return;
    setMediaError(null);
    recordingCancelledRef.current = false;

    const recorder = new VoiceRecorder();
    recorderRef.current = recorder;

    try {
      setRecordingSec(0);
      await recorder.start((sec) => setRecordingSec(sec));
      setIsRecording(true);
    } catch (err) {
      recorderRef.current = null;
      setIsRecording(false);
      setMediaError(
        err instanceof Error && err.message.toLowerCase().includes('permission')
          ? 'Microphone permission denied. Please allow mic access.'
          : 'Could not access microphone.'
      );
    }
  };

  const cancelRecording = async () => {
    if (!recorderRef.current) return;
    recordingCancelledRef.current = true;
    try {
      await recorderRef.current.stop();
    } catch {
      // ignore if already inactive
    }
    recorderRef.current = null;
    setIsRecording(false);
    setRecordingSec(0);
  };

  const finishRecordingAndTranscribe = async () => {
    if (!recorderRef.current) return;
    recordingCancelledRef.current = false;
    setIsRecording(false);
    setIsTranscribing(true);
    setMediaError(null);

    try {
      const audioBlob = await recorderRef.current.stop();
      recorderRef.current = null;
      if (recordingCancelledRef.current) {
        setIsTranscribing(false);
        return;
      }

      const ext = audioBlob.type.includes('mp4') ? 'mp4' : 'webm';
      const formData = new FormData();
      formData.append('file', audioBlob, `voice.${ext}`);

      const resp = await fetch(`${assistantUrl}/transcribe`, {
        method: 'POST',
        body: formData,
      });

      const data = await resp.json().catch(() => ({}));
      if (!resp.ok) {
        throw new Error(data.error || 'Voice transcription failed.');
      }

      const transcript = (data.text || '').trim();
      if (!transcript) {
        setMediaError('No speech detected. Please try again.');
      } else {
        setText((prev) => (prev.trim() ? `${prev.trim()} ${transcript}` : transcript));
        setTimeout(() => textareaRef.current?.focus(), 30);
      }
    } catch (err) {
      setMediaError(err instanceof Error ? err.message : 'Failed to transcribe voice.');
    } finally {
      setIsTranscribing(false);
      setRecordingSec(0);
    }
  };

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!canSend || isLoading) return;

    const trimmed = text.trim();
    const attached = [...readyImages];
    images.forEach((img) => URL.revokeObjectURL(img.previewUrl));

    onSendMessage(trimmed, attached);
    setText('');
    setImages([]);
    setMediaError(null);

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

  const handlePaste = (e: React.ClipboardEvent<HTMLTextAreaElement>) => {
    if (!ASSISTANT_IMAGES_READY) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    const pastedFiles: File[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.startsWith('image/')) {
        const file = items[i].getAsFile();
        if (file) pastedFiles.push(file);
      }
    }
    if (pastedFiles.length > 0) {
      e.preventDefault();
      handleImageFiles(pastedFiles);
    }
  };

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const privacyText =
    ASSISTANT_IMAGES_READY || ASSISTANT_VOICE_READY
      ? 'This chat is not saved by Fetchly. If you close or refresh the page it is gone. Your messages are sent to Groq to write replies. Images and audio are processed the same way.'
      : 'This chat is not saved by Fetchly. If you close or refresh the page it is gone. Your messages are sent to Groq to write replies.';

  return (
    <div className="px-3 py-2 border-t border-[var(--border)] bg-[var(--surface)] shrink-0">
      <form onSubmit={handleSubmit} className="flex flex-col gap-1.5">
        {/* Image previews with realistic upload progress */}
        {images.length > 0 && (
          <div className="flex items-center gap-2 px-1 pt-0.5 flex-wrap">
            {images.map((img) => (
              <div
                key={img.id}
                className="relative w-14 h-14 rounded-lg overflow-hidden border border-[var(--border)] bg-[var(--bg)] shrink-0 group"
              >
                <img
                  src={img.previewUrl}
                  alt="Attachment preview"
                  className={`w-full h-full object-cover transition-opacity duration-200 ${
                    img.status === 'uploading' ? 'opacity-40' : 'opacity-100'
                  }`}
                />
                {img.status === 'uploading' ? (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/45 text-white px-1">
                    <Loader2 size={14} className="animate-spin mb-1" />
                    <span className="text-[9px] font-mono leading-none">{img.progress}%</span>
                    <div className="w-10 h-1 bg-white/25 rounded-full overflow-hidden mt-1">
                      <div
                        className="h-full bg-[var(--accent)] transition-all duration-150"
                        style={{ width: `${img.progress}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => removeImage(img.id)}
                    aria-label="Remove image"
                    className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-black/75 text-white flex items-center justify-center hover:bg-black cursor-pointer border-0"
                  >
                    <X size={10} />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Media / Mic error notice */}
        {mediaError && (
          <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-red-500/10 border border-red-500/25 text-[11px] text-red-400">
            <span className="truncate">{mediaError}</span>
            <button
              type="button"
              onClick={() => setMediaError(null)}
              className="text-red-400 hover:text-red-300 bg-transparent border-0 p-0 cursor-pointer shrink-0"
              aria-label="Dismiss error"
            >
              <X size={12} />
            </button>
          </div>
        )}

        {/* Active Voice Recording / Transcribing Bar */}
        {isRecording || isTranscribing ? (
          <div className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
            <div className="flex items-center gap-2 min-w-0">
              {isRecording ? (
                <>
                  <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse shrink-0" />
                  <span className="text-xs font-mono text-[var(--text)]">
                    Recording {formatTimer(recordingSec)}
                  </span>
                </>
              ) : (
                <>
                  <Loader2 size={14} className="animate-spin text-[var(--accent)] shrink-0" />
                  <span className="text-xs text-[var(--text-muted)]">
                    Transcribing voice...
                  </span>
                </>
              )}
            </div>

            {isRecording && (
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={cancelRecording}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)] border border-[var(--border)] cursor-pointer"
                  aria-label="Cancel recording"
                  title="Cancel"
                >
                  <X size={13} />
                </button>
                <button
                  type="button"
                  onClick={finishRecordingAndTranscribe}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg bg-[var(--accent)] text-white hover:opacity-90 border-0 cursor-pointer"
                  aria-label="Stop and transcribe"
                  title="Done"
                >
                  <Check size={13} />
                </button>
              </div>
            )}
          </div>
        ) : (
          /* Input container */
          <div className="flex items-end gap-1.5 p-1 rounded-xl bg-[var(--bg)]">
            {ASSISTANT_IMAGES_READY && (
              <>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files.length > 0) {
                      handleImageFiles(e.target.files);
                    }
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isLoading || images.length >= MAX_IMAGES}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] disabled:opacity-40 disabled:cursor-not-allowed transition-colors cursor-pointer bg-transparent border-0 shrink-0 mb-0.5"
                  aria-label="Upload image"
                  title="Upload image"
                >
                  <ImagePlus size={15} />
                </button>
              </>
            )}

            <textarea
              ref={textareaRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={handleKeyDown}
              onPaste={handlePaste}
              placeholder="Ask about free APIs or anything else…"
              rows={1}
              className="flex-1 bg-transparent border-0 outline-none resize-none px-1.5 py-1 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] leading-relaxed min-h-[32px] max-h-[144px]"
              aria-label="Ask about free APIs or anything else"
            />

            <div className="flex items-center gap-1 shrink-0 pb-0.5">
              {ASSISTANT_VOICE_READY && !isLoading && (
                <button
                  type="button"
                  onClick={startRecording}
                  className="inline-flex items-center justify-center w-7 h-7 rounded-lg text-[var(--text-muted)] hover:text-[var(--text)] hover:bg-[var(--surface)] transition-colors cursor-pointer bg-transparent border-0"
                  aria-label="Record voice message"
                  title="Record voice"
                >
                  <Mic size={14} />
                </button>
              )}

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
                <button
                  type="submit"
                  disabled={!canSend}
                  className="inline-flex items-center justify-center h-7 w-7 rounded-lg bg-[var(--accent)] text-white hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition-opacity cursor-pointer border-0"
                  aria-label="Send"
                >
                  <ArrowUp size={13} />
                </button>
              )}
            </div>
          </div>
        )}

        {/* Privacy note under composer */}
        <p className="text-[10px] text-[var(--text-muted)] leading-tight px-1 select-none">
          {privacyText}
        </p>
      </form>
    </div>
  );
};

export default AssistantComposer;
