import type { Locale } from '../../shared/types';
import { pickVoice, loadVoices, type VoiceEngine, type VoiceLike } from './voices';

export interface SpeechHandlers {
  /** Called for every chunk as it starts, so the caption can follow along. */
  onChunkStart?: (chunk: string, index: number) => void;
  onEnd?: () => void;
  onError?: () => void;
}

/**
 * The guide talks through this seam so a pre-generated audio provider can be
 * added later without touching the widget.
 */
export interface SpeechProvider {
  isAvailable(locale: Locale): boolean;
  speak(chunks: string[], locale: Locale, handlers: SpeechHandlers): void;
  pause(): void;
  resume(): void;
  cancel(): void;
}

const RATE = 0.95;

function getEngine(): VoiceEngine | null {
  if (typeof window === 'undefined') return null;
  return (window.speechSynthesis as unknown as VoiceEngine | null) ?? null;
}

export class BrowserSpeechProvider implements SpeechProvider {
  private voices: VoiceLike[] = [];
  private token = 0;

  constructor(private readonly engine: VoiceEngine | null = getEngine()) {}

  async load(): Promise<void> {
    this.voices = await loadVoices(this.engine);
  }

  isAvailable(locale: Locale): boolean {
    if (!this.engine || typeof window === 'undefined' || !window.SpeechSynthesisUtterance) {
      return false;
    }
    return pickVoice(this.voices, locale) !== null;
  }

  /** Silent utterance that unlocks speech on the first user gesture (mobile). */
  unlock(locale: Locale): void {
    const engine = this.engine;
    if (!engine || typeof window === 'undefined' || !window.SpeechSynthesisUtterance) return;
    try {
      const utterance = new SpeechSynthesisUtterance(' ');
      utterance.volume = 0;
      utterance.rate = RATE;
      const voice = pickVoice(this.voices, locale);
      if (voice) {
        utterance.voice = voice as unknown as SpeechSynthesisVoice;
        utterance.lang = voice.lang;
      }
      engine.speak(utterance);
    } catch {
      /* best effort */
    }
  }

  speak(chunks: string[], locale: Locale, handlers: SpeechHandlers): void {
    const engine = this.engine;
    if (!engine || typeof window === 'undefined' || !window.SpeechSynthesisUtterance) {
      handlers.onError?.();
      return;
    }

    const voice = pickVoice(this.voices.length > 0 ? this.voices : engine.getVoices(), locale);
    if (!voice) {
      handlers.onError?.();
      return;
    }

    this.token += 1;
    const token = this.token;
    try {
      engine.cancel();
    } catch {
      /* ignore */
    }

    const speakAt = (index: number) => {
      if (token !== this.token) return;
      if (index >= chunks.length) {
        handlers.onEnd?.();
        return;
      }

      const chunk = chunks[index];
      const utterance = new SpeechSynthesisUtterance(chunk);
      utterance.voice = voice as unknown as SpeechSynthesisVoice;
      utterance.lang = voice.lang;
      utterance.rate = RATE;
      utterance.onstart = () => {
        if (token === this.token) handlers.onChunkStart?.(chunk, index);
      };
      utterance.onend = () => {
        if (token === this.token) speakAt(index + 1);
      };
      utterance.onerror = (event) => {
        if (token !== this.token) return;
        const reason = (event as SpeechSynthesisErrorEvent).error;
        if (reason === 'interrupted' || reason === 'canceled') return;
        handlers.onError?.();
      };
      engine.speak(utterance);
    };

    speakAt(0);
  }

  pause(): void {
    try {
      this.engine?.pause();
    } catch {
      /* ignore */
    }
  }

  resume(): void {
    try {
      this.engine?.resume();
    } catch {
      /* ignore */
    }
  }

  cancel(): void {
    this.token += 1;
    try {
      this.engine?.cancel();
    } catch {
      /* ignore */
    }
  }
}
