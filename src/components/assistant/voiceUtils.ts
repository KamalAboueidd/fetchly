/**
 * Audio recording utility using standard Web MediaRecorder API
 */

export interface VoiceRecorderState {
  isRecording: boolean;
  durationSec: number;
}

export class VoiceRecorder {
  private mediaRecorder: MediaRecorder | null = null;
  private audioChunks: Blob[] = [];
  private timer: number | null = null;
  private maxDurationSec = 60;

  async start(onTick?: (sec: number) => void): Promise<void> {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('MediaDevices API is not supported in this browser');
    }

    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    this.audioChunks = [];

    const mimeType = MediaRecorder.isTypeSupported('audio/webm;codecs=opus')
      ? 'audio/webm;codecs=opus'
      : (MediaRecorder.isTypeSupported('audio/mp4') ? 'audio/mp4' : '');

    this.mediaRecorder = mimeType 
      ? new MediaRecorder(stream, { mimeType }) 
      : new MediaRecorder(stream);

    this.mediaRecorder.ondataavailable = (event) => {
      if (event.data.size > 0) {
        this.audioChunks.push(event.data);
      }
    };

    let elapsed = 0;
    this.timer = window.setInterval(() => {
      elapsed++;
      if (onTick) onTick(elapsed);
      if (elapsed >= this.maxDurationSec) {
        this.stop();
      }
    }, 1000);

    this.mediaRecorder.start(250);
  }

  stop(): Promise<Blob> {
    return new Promise((resolve, reject) => {
      if (this.timer) {
        clearInterval(this.timer);
        this.timer = null;
      }

      if (!this.mediaRecorder || this.mediaRecorder.state === 'inactive') {
        return reject(new Error('No active recorder to stop'));
      }

      this.mediaRecorder.onstop = () => {
        const tracks = this.mediaRecorder?.stream?.getTracks();
        if (tracks) {
          for (const track of tracks) track.stop();
        }
        const mimeType = this.mediaRecorder?.mimeType || 'audio/webm';
        const audioBlob = new Blob(this.audioChunks, { type: mimeType });
        resolve(audioBlob);
      };

      this.mediaRecorder.stop();
    });
  }
}

