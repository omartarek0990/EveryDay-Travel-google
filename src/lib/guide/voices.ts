import type { Locale } from '../../shared/types';

export interface VoiceLike {
  name: string;
  lang: string;
  default?: boolean;
  localService?: boolean;
}

export interface VoiceEngine {
  getVoices(): VoiceLike[];
  speak(utterance: unknown): void;
  cancel(): void;
  pause(): void;
  resume(): void;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
  onvoiceschanged?: (() => void) | null;
}

function normalizeLang(lang: string): string {
  return (lang || '').toLowerCase().replace(/_/g, '-');
}

function matchesLocale(lang: string, locale: Locale): boolean {
  return lang === locale || lang.startsWith(`${locale}-`);
}

/**
 * Picks the best installed voice for a locale.
 * Language match is mandatory: an English script never gets an Arabic voice.
 */
export function pickVoice<T extends VoiceLike>(
  voices: readonly T[] | null | undefined,
  locale: Locale
): T | null {
  if (!voices || voices.length === 0) return null;

  let best: T | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const lang = normalizeLang(voice.lang);
    if (!matchesLocale(lang, locale)) continue;

    let score = 100;
    if (locale === 'ar') {
      // ar-EG first, then any other Arabic.
      if (lang === 'ar-eg') score += 20;
    } else {
      if (lang === 'en-us') score += 15;
      else if (lang === 'en-gb') score += 12;
    }

    const name = voice.name || '';
    if (/natural|neural|online/i.test(name)) score += 30;
    else if (/google/i.test(name)) score += 10;

    // A slightly higher score wins; on a tie the first voice wins.
    if (score > bestScore) {
      best = voice;
      bestScore = score;
    }
  }

  return best;
}

/** Voices are loaded asynchronously on most browsers. Resolves within 2 s. */
export function loadVoices(
  engine?: VoiceEngine | null,
  timeoutMs = 2000
): Promise<VoiceLike[]> {
  const source =
    engine ??
    (typeof window !== 'undefined'
      ? (window.speechSynthesis as unknown as VoiceEngine | null)
      : null);

  if (!source || typeof source.getVoices !== 'function') return Promise.resolve([]);

  const initial = source.getVoices() ?? [];
  if (initial.length > 0) return Promise.resolve(initial);

  return new Promise<VoiceLike[]>((resolve) => {
    let settled = false;

    const finish = () => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      source.removeEventListener?.('voiceschanged', finish);
      if (!source.addEventListener) source.onvoiceschanged = null;
      resolve(source.getVoices() ?? []);
    };

    const timer = setTimeout(finish, timeoutMs) as unknown as ReturnType<typeof setTimeout>;
    if (source.addEventListener) {
      source.addEventListener('voiceschanged', finish);
    } else {
      source.onvoiceschanged = finish;
    }
  });
}
