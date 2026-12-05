import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import {
  resolveGuideName,
  resolveGuideScripts,
} from '../../shared/guide';
import type {
  GuideScriptKey,
  Locale,
  LocalizedText,
  TripWithRelations,
} from '../../shared/types';
import { BrowserSpeechProvider } from './speech';
import { splitIntoChunks } from './chunks';
import { buildTripScript } from './tripScript';
import { TRIP_SCRIPT_TEMPLATES } from './tripMessages';
import { getGuideTrip, subscribeGuideTrip } from './tripBridge';
import { readInjectedLanding, readInjectedTrip } from './injected';
import { markSpoken, readSpoken, resetSpoken } from './spoken';
import {
  isGuideMuted,
  isGuideUnlocked,
  setGuideMuted,
  setGuideUnlocked,
} from './prefs';
import './GuideRoot.css';

const UI = {
  ar: {
    openGuide: 'افتح المرشد',
    listen: 'استمع',
    play: 'تشغيل',
    pause: 'إيقاف مؤقت',
    replay: 'إعادة الاستماع',
    mute: 'كتم صوت المرشد',
    unmute: 'تشغيل صوت المرشد',
    hide: 'إخفاء المرشد',
    noVoice: 'لا يوجد صوت مناسب على هذا الجهاز، النص فقط.',
    noTranslation: 'لا توجد نسخة إنجليزية لهذا النص، النص فقط.',
  },
  en: {
    openGuide: 'Open the guide',
    listen: 'Listen',
    play: 'Play',
    pause: 'Pause',
    replay: 'Replay',
    mute: 'Mute the guide',
    unmute: 'Unmute the guide',
    hide: 'Hide the guide',
    noVoice: 'No suitable voice on this device — text only.',
    noTranslation: 'This text has no English version — text only.',
  },
} as const;

const HOME_SECTIONS: Array<{ key: GuideScriptKey; id: string }> = [
  { key: 'trips', id: 'trips' },
  { key: 'whyUs', id: 'why-us' },
  { key: 'reviews', id: 'stories' },
  { key: 'gallery', id: 'gallery' },
  { key: 'about', id: 'about' },
  { key: 'contact', id: 'contact' },
];

function tripSlugFromPath(pathname: string): string | null {
  const match = pathname.match(/\/(?:ar|en)\/trips\/([^/?#]+)/);
  return match ? decodeURIComponent(match[1]) : null;
}

/** Same fallback rules as the site's resolveLocalizedText, kept local on purpose. */
function resolveLocalized(
  field: LocalizedText | null | undefined,
  locale: Locale
): { text: string; isFallbackAr: boolean } {
  if (!field) return { text: '', isFallbackAr: false };
  if (locale === 'ar') return { text: field.ar || field.en || '', isFallbackAr: false };
  if (field.en && field.en.trim().length > 0) return { text: field.en, isFallbackAr: false };
  return { text: field.ar || '', isFallbackAr: Boolean(field.ar) };
}

export default function GuideRoot() {
  const location = useLocation();
  const locale: Locale = location.pathname.startsWith('/en') ? 'en' : 'ar';
  const t = useMemo(
    () => (field: LocalizedText | null | undefined) => resolveLocalized(field, locale),
    [locale]
  );
  const ui = UI[locale];
  const injected = useMemo(() => readInjectedLanding(), []);
  const providerRef = useRef<BrowserSpeechProvider | null>(null);
  if (!providerRef.current) providerRef.current = new BrowserSpeechProvider();

  const settings = injected?.settings;
  const scripts = useMemo(() => resolveGuideScripts(settings?.guideScripts), [settings?.guideScripts]);
  const guideName = useMemo(() => resolveGuideName(settings?.guideName), [settings?.guideName]);
  const name = t(guideName);

  const tripSlug = tripSlugFromPath(location.pathname);
  const [trip, setTrip] = useState<TripWithRelations | null>(
    () => getGuideTrip() ?? readInjectedTrip(tripSlug)
  );

  const [voicesReady, setVoicesReady] = useState(false);
  const [available, setAvailable] = useState(false);
  const [open, setOpen] = useState(true);
  const [muted, setMuted] = useState(() => isGuideMuted());
  const [unlocked, setUnlocked] = useState(() => isGuideUnlocked());
  const [activeKey, setActiveKey] = useState<string>('welcome');
  const [text, setText] = useState('');
  const [caption, setCaption] = useState('');
  const [speakable, setSpeakable] = useState(true);
  const [playing, setPlaying] = useState(false);
  const [paused, setPaused] = useState(false);

  const localeRef = useRef(locale);
  const mutedRef = useRef(muted);
  const availableRef = useRef(false);
  const unlockedRef = useRef(unlocked);
  const speakableRef = useRef(true);
  const keyRef = useRef('welcome');
  const textRef = useRef('');
  const spokenRef = useRef<Set<string>>(readSpoken());
  const timerRef = useRef<number | null>(null);
  const dismissedRef = useRef(false);

  const setCurrent = useCallback((key: string, nextText: string, nextSpeakable: boolean) => {
    keyRef.current = key;
    textRef.current = nextText;
    speakableRef.current = nextSpeakable;
    setActiveKey(key);
    setText(nextText);
    setCaption(nextText);
    setSpeakable(nextSpeakable);
  }, []);

  const speakNow = useCallback((key: string, nextText: string) => {
    if (!nextText || !availableRef.current) return;
    spokenRef.current.add(key);
    markSpoken(null, key);
    setCaption(nextText);
    setPlaying(true);
    setPaused(false);
    providerRef.current?.speak(splitIntoChunks(nextText), localeRef.current, {
      onChunkStart: (chunk) => {
        setCaption(chunk);
        setPlaying(true);
      },
      onEnd: () => {
        setPlaying(false);
        setPaused(false);
        setCaption(nextText);
      },
      onError: () => {
        setPlaying(false);
        setPaused(false);
        setCaption(nextText);
      },
    });
  }, []);

  const autoSpeak = useCallback(
    (key: string, nextText: string, nextSpeakable: boolean) => {
      if (!nextSpeakable || !nextText) return;
      if (dismissedRef.current) return;
      if (!unlockedRef.current || mutedRef.current || !availableRef.current) return;
      if (spokenRef.current.has(key)) return;
      speakNow(key, nextText);
    },
    [speakNow]
  );

  const speakKey = useCallback(
    (key: GuideScriptKey) => {
      const resolved = t(scripts[key]);
      const nextSpeakable = !(locale === 'en' && resolved.isFallbackAr);
      if (!resolved.text || dismissedRef.current) return;
      // A new trigger always cancels whatever was being said.
      providerRef.current?.cancel();
      setPlaying(false);
      setPaused(false);
      setCurrent(key, resolved.text, nextSpeakable);
      setOpen(true);
      autoSpeak(key, resolved.text, nextSpeakable);
    },
    [autoSpeak, locale, scripts, setCurrent, t]
  );

  // Voices load asynchronously; re-check availability on every locale change.
  useEffect(() => {
    let cancelled = false;
    const provider = providerRef.current!;
    setVoicesReady(false);
    availableRef.current = false;
    provider.load().then(() => {
      if (cancelled) return;
      const isAvailable = provider.isAvailable(locale);
      availableRef.current = isAvailable;
      setAvailable(isAvailable);
      setVoicesReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [locale]);

  useEffect(() => {
    localeRef.current = locale;
  }, [locale]);

  useEffect(() => {
    mutedRef.current = muted;
    unlockedRef.current = unlocked;
  }, [muted, unlocked]);

  // Native constraint: sound needs one user gesture per session.
  const unlockAndPlay = useCallback(() => {
    unlockedRef.current = true;
    setUnlocked(true);
    setGuideUnlocked();
    if (mutedRef.current) {
      mutedRef.current = false;
      setMuted(false);
      setGuideMuted(false);
    }
    providerRef.current?.unlock(localeRef.current);
    if (availableRef.current && speakableRef.current && textRef.current) {
      speakNow(keyRef.current, textRef.current);
    }
  }, [speakNow]);

  const togglePlay = useCallback(() => {
    if (!unlockedRef.current) {
      unlockAndPlay();
      return;
    }
    if (playing) {
      providerRef.current?.pause();
      setPlaying(false);
      setPaused(true);
      return;
    }
    if (paused) {
      providerRef.current?.resume();
      setPlaying(true);
      setPaused(false);
      return;
    }
    if (mutedRef.current) {
      mutedRef.current = false;
      setMuted(false);
      setGuideMuted(false);
    }
    speakNow(keyRef.current, textRef.current);
  }, [paused, playing, speakNow, unlockAndPlay]);

  const toggleMute = useCallback(() => {
    const next = !mutedRef.current;
    mutedRef.current = next;
    setMuted(next);
    setGuideMuted(next);
    if (next) {
      providerRef.current?.cancel();
      setPlaying(false);
      setPaused(false);
      setCaption(textRef.current);
    }
  }, []);

  const handleClose = useCallback(() => {
    dismissedRef.current = true;
    providerRef.current?.cancel();
    setPlaying(false);
    setPaused(false);
    setOpen(false);
  }, []);

  const handlePin = useCallback(() => {
    dismissedRef.current = false;
    setOpen(true);
    if (!unlockedRef.current) {
      unlockAndPlay();
      return;
    }
    if (mutedRef.current) {
      mutedRef.current = false;
      setMuted(false);
      setGuideMuted(false);
    }
    if (availableRef.current && speakableRef.current && textRef.current) {
      speakNow(keyRef.current, textRef.current);
    }
  }, [speakNow, unlockAndPlay]);

  // Cancel on unmount.
  useEffect(() => () => providerRef.current?.cancel(), []);

  // Language switch: stop, forget this session's narration keys, restart in the new tongue.
  const previousLocale = useRef(locale);
  useEffect(() => {
    if (previousLocale.current === locale) return;
    previousLocale.current = locale;
    providerRef.current?.cancel();
    setPlaying(false);
    setPaused(false);
    resetSpoken();
    spokenRef.current = new Set();
    const resolved = t(scripts.welcome);
    setCurrent('welcome', resolved.text, !(locale === 'en' && resolved.isFallbackAr));
  }, [locale, scripts, setCurrent, t]);

  // Route change: stop speaking; the trip effect below takes over on trip pages.
  useEffect(() => {
    providerRef.current?.cancel();
    setPlaying(false);
    setPaused(false);
    if (!tripSlug) {
      const resolved = t(scripts.welcome);
      setCurrent('welcome', resolved.text, !(locale === 'en' && resolved.isFallbackAr));
    }
    dismissedRef.current = false;
    setOpen(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  // Keep the welcome text in sync when settings arrive or the bubble is idle.
  useEffect(() => {
    if (tripSlug || playing || activeKey !== 'welcome') return;
    const resolved = t(scripts.welcome);
    setCurrent('welcome', resolved.text, !(locale === 'en' && resolved.isFallbackAr));
  }, [activeKey, locale, playing, scripts, setCurrent, t, tripSlug]);

  // Trip page: build the script from the data the page already has.
  useEffect(() => subscribeGuideTrip(setTrip), []);

  useEffect(() => {
    setTrip(getGuideTrip() ?? readInjectedTrip(tripSlug));
  }, [tripSlug]);

  useEffect(() => {
    if (!tripSlug || !trip) return;
    const scriptText = buildTripScript(trip, locale, TRIP_SCRIPT_TEMPLATES[locale]);
    if (!scriptText) return;
    const key = `trip:${trip.slug}`;
    if (keyRef.current !== key) setCurrent(key, scriptText, true);
    setOpen(true);
    autoSpeak(key, scriptText, true);
  }, [autoSpeak, locale, setCurrent, trip, tripSlug, voicesReady]);

  // Home page sections: one debounced trigger, one voice at a time.
  useEffect(() => {
    if (tripSlug || typeof IntersectionObserver === 'undefined') return;

    const observed: HTMLElement[] = [];
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const key = (entry.target as HTMLElement).dataset.guideKey as
            | GuideScriptKey
            | undefined;
          if (!key) continue;
          if (timerRef.current) window.clearTimeout(timerRef.current);
          timerRef.current = window.setTimeout(() => {
            const script = t(scripts[key]);
            if (script.text) speakKey(key);
          }, 600);
        }
      },
      { threshold: 0.5 }
    );

    for (const section of HOME_SECTIONS) {
      const root = document.getElementById(section.id);
      if (!root) continue;
      // A short anchor keeps threshold 0.5 reachable on tall sections.
      const anchor = (root.querySelector('h1, h2, h3') as HTMLElement | null) ?? root;
      anchor.dataset.guideKey = section.key;
      observed.push(anchor);
      observer.observe(anchor);
    }

    return () => {
      observer.disconnect();
      for (const element of observed) delete element.dataset.guideKey;
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [locale, scripts, speakKey, t, tripSlug]);

  // Returning visitors (unlocked this session) hear the welcome once.
  useEffect(() => {
    if (tripSlug || !voicesReady) return;
    const resolved = t(scripts.welcome);
    if (!resolved.text) return;
    const nextSpeakable = !(locale === 'en' && resolved.isFallbackAr);
    if (!unlockedRef.current) return;
    autoSpeak('welcome', resolved.text, nextSpeakable);
  }, [autoSpeak, locale, scripts, t, tripSlug, voicesReady]);

  // Pause narration while the tab is hidden.
  useEffect(() => {
    const onVisibility = () => {
      if (!document.hidden) return;
      providerRef.current?.pause();
      setPlaying(false);
      setPaused(true);
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  // Esc only hides the bubble; it never traps focus or disables the guide.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        dismissedRef.current = true;
        setOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const canSpeak = voicesReady && available && speakable;
  const playLabel = !unlocked ? ui.listen : playing ? ui.pause : paused ? ui.play : ui.replay;

  return (
    <div className="ed-guide" data-open={open ? 'true' : 'false'}>
      {open && (
        <aside className="ed-guide__bubble" aria-label={name.text}>
          <div className="ed-guide__head">
            <span
              className="ed-guide__name"
              lang={name.isFallbackAr ? 'ar' : undefined}
              dir={name.isFallbackAr ? 'rtl' : undefined}
            >
              {name.text}
            </span>
            <button
              type="button"
              className="ed-guide__icon ed-guide__icon--quiet"
              aria-label={ui.hide}
              onClick={handleClose}
            >
              <X aria-hidden="true" />
            </button>
          </div>

          <p
            className="ed-guide__caption"
            lang={speakable ? undefined : 'ar'}
            dir={speakable ? undefined : 'rtl'}
          >
            {caption}
          </p>

          <div className="ed-guide__controls">
            {canSpeak ? (
              <>
                <button type="button" className="ed-guide__action" onClick={togglePlay}>
                  {playing ? (
                    <Pause aria-hidden="true" />
                  ) : (
                    <Play aria-hidden="true" />
                  )}
                  <span>{playLabel}</span>
                </button>
                <button
                  type="button"
                  className="ed-guide__icon"
                  aria-pressed={muted}
                  aria-label={muted ? ui.unmute : ui.mute}
                  onClick={toggleMute}
                >
                  {muted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
                </button>
              </>
            ) : (
              <span className="ed-guide__note">
                {voicesReady ? (speakable ? ui.noVoice : ui.noTranslation) : ''}
              </span>
            )}
          </div>
        </aside>
      )}

      {/* A little pin character that wanders along the bottom of the page. */}
      <div
        className="ed-guide__roamer"
        style={{ ['--ed-roam' as string]: locale === 'ar' ? -1 : 1 } as React.CSSProperties}
      >
        <span className="ed-guide__ripple" aria-hidden="true" />
        <button
          type="button"
          className={`ed-guide__pin${playing ? ' ed-guide__pin--talking' : ''}`}
          aria-label={ui.openGuide}
          aria-expanded={open}
          onClick={handlePin}
        >
          <svg viewBox="0 0 48 60" aria-hidden="true">
            <path
              className="ed-guide__pin-body"
              d="M24 3.5C13.7 3.5 5.5 11.7 5.5 22c0 12.7 13.6 23.9 17.7 30.4.4.6 1.2.6 1.6 0C28.9 45.9 42.5 34.7 42.5 22 42.5 11.7 34.3 3.5 24 3.5Z"
              fill="currentColor"
            />
            <g className="ed-guide__eyes">
              <ellipse cx="17.5" cy="21" rx="3.4" ry="3.8" fill="#fff" />
              <ellipse cx="30.5" cy="21" rx="3.4" ry="3.8" fill="#fff" />
              <circle cx="18.2" cy="21.4" r="1.5" fill="#231a12" />
              <circle cx="31.2" cy="21.4" r="1.5" fill="#231a12" />
            </g>
            <g className="ed-guide__mouth">
              <path
                d="M19 29.5Q24 34.5 29 29.5"
                fill="none"
                stroke="#fff"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </button>
      </div>
    </div>
  );
}
