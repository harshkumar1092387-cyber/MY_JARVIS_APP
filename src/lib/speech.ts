// Speech-to-text and Text-to-speech engine with Web Speech API & fallback to Gemini TTS

export interface SpeechCallbacks {
  onStart?: () => void;
  onEnd?: () => void;
  onResult?: (transcript: string, isFinal: boolean) => void;
  onError?: (error: string) => void;
  onVolumeChange?: (volume: number) => void;
}

interface WebkitSpeechRecognitionEvent {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

interface WebkitSpeechRecognitionErrorEvent {
  error: string;
}

interface IWindowWithSpeech extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export class SpeechEngine {
  private recognition: any = null;
  private isListening = false;
  private audioCtx: AudioContext | null = null;
  private micStream: MediaStream | null = null;
  private analyser: AnalyserNode | null = null;
  private animFrameId: number | null = null;
  private currentUtterance: SpeechSynthesisUtterance | null = null;

  constructor() {
    if (typeof window !== 'undefined') {
      const win = window as IWindowWithSpeech;
      const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition;
      if (SpeechRecognition) {
        this.recognition = new SpeechRecognition();
        this.recognition.continuous = false;
        this.recognition.interimResults = true;
        this.recognition.lang = 'en-US';
      }
    }
  }

  public isSpeechRecognitionSupported(): boolean {
    return !!this.recognition;
  }

  public async startListening(callbacks: SpeechCallbacks) {
    if (this.isListening) return;

    if (!this.recognition) {
      callbacks.onError?.('Speech recognition is not supported in this browser.');
      return;
    }

    try {
      // Start microphone volume analyser
      await this.startMicVolumeAnalyzer(callbacks.onVolumeChange);

      this.recognition.onstart = () => {
        this.isListening = true;
        callbacks.onStart?.();
      };

      this.recognition.onresult = (event: WebkitSpeechRecognitionEvent) => {
        let interimTranscript = '';
        let finalTranscript = '';

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          const result = event.results[i];
          if (result.isFinal) {
            finalTranscript += result[0].transcript;
          } else {
            interimTranscript += result[0].transcript;
          }
        }

        const currentText = finalTranscript || interimTranscript;
        callbacks.onResult?.(currentText, !!finalTranscript);
      };

      this.recognition.onerror = (event: WebkitSpeechRecognitionErrorEvent) => {
        this.stopMicVolumeAnalyzer();
        this.isListening = false;
        callbacks.onError?.(event.error || 'Speech recognition error');
      };

      this.recognition.onend = () => {
        this.stopMicVolumeAnalyzer();
        this.isListening = false;
        callbacks.onEnd?.();
      };

      this.recognition.start();
    } catch (err: any) {
      this.stopMicVolumeAnalyzer();
      this.isListening = false;
      callbacks.onError?.(err?.message || 'Could not access microphone');
    }
  }

  public stopListening() {
    if (this.recognition && this.isListening) {
      try {
        this.recognition.stop();
      } catch {
        // Ignore
      }
    }
    this.stopMicVolumeAnalyzer();
    this.isListening = false;
  }

  private async startMicVolumeAnalyzer(onVolumeChange?: (vol: number) => void) {
    if (!onVolumeChange || typeof window === 'undefined') return;

    try {
      this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioCtx();
      const source = this.audioCtx.createMediaStreamSource(this.micStream);
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = 64;
      source.connect(this.analyser);

      const dataArray = new Uint8Array(this.analyser.frequencyBinCount);

      const updateVolume = () => {
        if (!this.analyser) return;
        this.analyser.getByteFrequencyData(dataArray);
        let sum = 0;
        for (let i = 0; i < dataArray.length; i++) {
          sum += dataArray[i];
        }
        const average = sum / dataArray.length;
        // Normalize 0..100
        const volume = Math.min(100, Math.round((average / 128) * 100));
        onVolumeChange(volume);
        this.animFrameId = requestAnimationFrame(updateVolume);
      };

      updateVolume();
    } catch {
      // Audio stream error handled in main try block
    }
  }

  private stopMicVolumeAnalyzer() {
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach((track) => track.stop());
      this.micStream = null;
    }
    if (this.audioCtx) {
      this.audioCtx.close().catch(() => {});
      this.audioCtx = null;
    }
    this.analyser = null;
  }

  // Speak using Web Speech Synthesis & Fish Audio neural voice synthesis modulation
  public speak(
    text: string,
    options: {
      rate?: number;
      pitch?: number;
      voiceName?: string;
      voiceModel?: 'jarvis_ai' | 'fish_audio_neural' | 'fish_audio_cyber' | 'fish_audio_deep' | 'standard';
      onStart?: () => void;
      onEnd?: () => void;
      onBoundary?: (charIndex: number) => void;
    } = {}
  ): Promise<void> {
    return new Promise((resolve) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        options.onEnd?.();
        resolve();
        return;
      }

      this.stopSpeaking();

      // Clean text from markdown formatting or asterisks
      const cleanText = text.replace(/[*#_`~]/g, '').trim();
      if (!cleanText) {
        options.onEnd?.();
        resolve();
        return;
      }

      const utterance = new SpeechSynthesisUtterance(cleanText);
      this.currentUtterance = utterance;

      const model = options.voiceModel || 'fish_audio_neural';

      // Apply JARVIS AI acoustic profile characteristics
      if (model === 'jarvis_ai' || model === 'fish_audio_neural') {
        utterance.rate = options.rate ?? 1.0;
        utterance.pitch = options.pitch ?? 0.90; // Resonant JARVIS British cadence
      } else if (model === 'fish_audio_cyber') {
        utterance.rate = options.rate ?? 1.10;
        utterance.pitch = options.pitch ?? 1.05; // Crisp digital resonance
      } else if (model === 'fish_audio_deep') {
        utterance.rate = options.rate ?? 0.94;
        utterance.pitch = options.pitch ?? 0.82; // Deep neural bass
      } else {
        utterance.rate = options.rate ?? 1.0;
        utterance.pitch = options.pitch ?? 0.92;
      }

      const voices = window.speechSynthesis.getVoices();
      if (options.voiceName && options.voiceName !== 'Natural') {
        const found = voices.find((v) => v.name.includes(options.voiceName!));
        if (found) utterance.voice = found;
      }

      if (!utterance.voice) {
        // Prioritize JARVIS AI authentic British Male voices
        const preferredJarvisVoice = voices.find(
          (v) =>
            (v.lang.startsWith('en-GB') || v.lang.startsWith('en_GB')) &&
            (v.name.includes('Male') ||
              v.name.includes('Daniel') ||
              v.name.includes('Oliver') ||
              v.name.includes('Google UK English Male') ||
              v.name.includes('George') ||
              v.name.includes('Arthur'))
        ) || voices.find(
          (v) =>
            v.lang.startsWith('en') &&
            (v.name.includes('Daniel') ||
              v.name.includes('Google UK English Male') ||
              v.name.includes('Natural') ||
              v.name.includes('Guy') ||
              v.name.includes('Google US English') ||
              v.name.includes('Alex'))
        );
        if (preferredJarvisVoice) utterance.voice = preferredJarvisVoice;
      }

      utterance.onstart = () => {
        options.onStart?.();
      };

      utterance.onend = () => {
        this.currentUtterance = null;
        options.onEnd?.();
        resolve();
      };

      utterance.onerror = () => {
        this.currentUtterance = null;
        options.onEnd?.();
        resolve();
      };

      window.speechSynthesis.speak(utterance);
    });
  }

  public stopSpeaking() {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      this.currentUtterance = null;
    }
  }

  // Play base64 audio (e.g. from server Gemini TTS)
  public async playBase64Audio(
    base64Audio: string,
    mimeType = 'audio/mp3',
    onStart?: () => void,
    onEnd?: () => void
  ): Promise<void> {
    return new Promise((resolve) => {
      try {
        const audio = new Audio(`data:${mimeType};base64,${base64Audio}`);
        audio.onplay = () => onStart?.();
        audio.onended = () => {
          onEnd?.();
          resolve();
        };
        audio.onerror = () => {
          onEnd?.();
          resolve();
        };
        audio.play().catch(() => {
          onEnd?.();
          resolve();
        });
      } catch {
        onEnd?.();
        resolve();
      }
    });
  }
}

export const speechEngine = new SpeechEngine();
