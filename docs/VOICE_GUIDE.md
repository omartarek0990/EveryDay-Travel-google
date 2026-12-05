# Talking pin guide (VOICE GUIDE)

A free, browser-voice tour guide for the public site. It uses
`window.speechSynthesis` only: no paid API, no audio files, no new dependency,
no third-party script.

## Performance model

- `src/components/public/GuideGate.tsx` is the only guide code in the public
  initial bundle. After `requestIdleCallback` (or a `setTimeout` fallback) and
  once the branded app loader is hidden, it dynamically imports
  `src/lib/guide/GuideRoot.tsx`.
- The chunk is **not requested at all** when `settings.guideEnabled` is `false`
  or when the visitor closed the guide (see `shouldLoadGuide`).
- All widget CSS lives in `src/lib/guide/GuideRoot.css`, imported by the lazy
  chunk, so it is not part of the main stylesheet.
- The widget is `position: fixed` (no layout shift), animates only `transform`
  and `opacity`, and uses inline SVG icons.

## Behaviour

1. The pin appears at the bottom **start** corner after the loader hides. It is
   a little map-pin character with eyes and a mouth, gently wanders along the
   bottom of the page, blinks, and moves its mouth while speaking (the walk
   pauses while the bubble is open, on hover, and with reduced motion).
2. A bubble opens with the welcome **text only** — nothing is spoken yet.
3. The first tap on the pin or **Listen** unlocks the engine (browser autoplay
   rules) and speaks the welcome. The unlock flag is kept for the session.
4. After that, scripts may play automatically **once per session**:
   - Home: an `IntersectionObserver` (threshold 0.5, 600 ms debounce) watches
     the `trips`, `why-us`, `stories`, `gallery`, `about` and `contact`
     headings. A new trigger cancels the previous pending script and the
     current speech.
   - Trip page: entering a trip builds the script from the data the trip page
     already has (via `tripBridge`, no extra request).
5. Controls: Listen / play / pause, mute, and hide the bubble (X or Esc).
   Hiding is **not** permanent: the pin stays on the page and a refresh brings
   the welcome bubble back. Mute does persist.
6. Language follows the site locale. Switching locale cancels speech, resets
   the session's spoken keys and restarts in the new language.
7. Speech pauses when the tab is hidden and is cancelled on route change and
   unmount. `prefers-reduced-motion` removes the walk, bob, blink, mouth
   movement, ripple and bubble pop.
8. If `speechSynthesis` is missing or there is no voice for the locale, the
   bubble shows text only and hides Listen. An English script never uses an
   Arabic voice; parts with an empty English text are skipped.

## Script keys

| key | Where it plays |
| --- | --- |
| `welcome` | Home hero / first tap; any page without a specific script |
| `trips` | Home `#trips` section (the `/trips` route redirects here) |
| `whyUs` | Home `#why-us` block inside the About section |
| `reviews` | Home `#stories` (traveler stories) |
| `gallery` | Home `#gallery` |
| `contact` | Home `#contact` |
| `about` | Home `#about` heading (the `/about` route redirects here) |

Trip scripts are generated, not stored: `buildTripScript()` in
`src/lib/guide/tripScript.ts` builds title + destination, duration (ICU
plurals), price in words (EGP), up to 4 features, up to 3 itinerary days plus
the remaining count, up to 3 optional activities, and a WhatsApp closing. The
whole script stays under about 700 characters.

Sentence templates live in `src/messages/guide.ar.json` / `guide.en.json` and
are imported only by the lazy guide chunk. They are deliberately **not** in the
app-wide `ar.json`/`en.json`: those are part of the entry bundle, and adding the
templates there would push the public initial JS over its 1 KB gzip budget.

## Storage keys

| key | storage | meaning |
| --- | --- | --- |
| `everyday.guide.muted` | localStorage | `1` = automatic narration is muted |
| `everyday.guide.unlocked` | sessionStorage | `1` = the first tap unlocked audio |
| `everyday.guide.spoken` | sessionStorage | JSON array of script keys already narrated |

Keys in code: `GUIDE_MUTED_KEY` and `GUIDE_UNLOCKED_KEY`
(`src/lib/guide/prefs.ts`) and `SPOKEN_KEY` (`src/lib/guide/spoken.ts`).
There is intentionally no "closed" key: X only hides the bubble for this view.
The default Arabic scripts and trip templates are Modern Standard Arabic, not
Egyptian dialect.

## Browser limits

- **Autoplay:** most browsers refuse `speechSynthesis.speak()` before a user
  gesture. The first tap calls `speak()` inside the gesture handler and also
  sends a silent utterance to unlock the engine (`BrowserSpeechProvider.unlock`).
- **Voice lists are asynchronous.** `loadVoices()` resolves immediately when
  `getVoices()` is populated, otherwise it waits for `voiceschanged` with a 2 s
  timeout. A device with no matching voice is text-only.
- **Long utterances can be cut off** by some engines, so text is split with
  `splitIntoChunks(text, 180)` and spoken chunk by chunk.
- **iOS/Safari** may pause synthesis when the tab is backgrounded; the widget
  pauses explicitly on `visibilitychange`.
- Rate is about `0.95`.

## Replacing the engine later

`SpeechProvider` (`src/lib/guide/speech.ts`) is the seam:

```ts
interface SpeechProvider {
  isAvailable(locale: Locale): boolean;
  speak(chunks: string[], locale: Locale, handlers: SpeechHandlers): void;
  pause(): void;
  resume(): void;
  cancel(): void;
}
```

`BrowserSpeechProvider` is the only implementation. A pre-generated audio
provider can implement the same interface (e.g. `AudioSpeechProvider` playing
`<audio>` files per chunk), be selected by locale/config, and the widget keeps
working unchanged. `GuideRoot` only talks to the interface.
