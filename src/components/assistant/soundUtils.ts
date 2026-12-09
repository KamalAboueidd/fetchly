// Soft, pleasant Web Audio notification chime for Fetchly AI chat replies (zero external files)

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

/**
 * Call during a user gesture (e.g. sending a chat message) so the browser unlocks audio playback.
 */
export function unlockAssistantAudio(): void {
  try {
    const ctx = getAudioContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // ignore audio unlock errors
  }
}

/**
 * Plays a gentle, modern two-note sine chime when an AI reply arrives.
 */
export function playAssistantReplySound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const trigger = () => {
      const now = ctx.currentTime;

      // Soft warm two-note chime: D5 (587.33 Hz) -> A5 (880 Hz)
      const notes = [
        { freq: 587.33, start: now, duration: 0.16, peak: 0.055 },
        { freq: 880.0, start: now + 0.075, duration: 0.22, peak: 0.065 },
      ];

      for (const note of notes) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(note.freq, note.start);

        gain.gain.setValueAtTime(0.0001, note.start);
        gain.gain.linearRampToValueAtTime(note.peak, note.start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.0001, note.start + note.duration);

        osc.connect(gain);
        gain.connect(ctx.destination);

        osc.start(note.start);
        osc.stop(note.start + note.duration + 0.02);
      }
    };

    if (ctx.state === 'suspended') {
      ctx.resume().then(trigger).catch(() => {});
    } else {
      trigger();
    }
  } catch {
    // fail silently if audio is unavailable
  }
}
