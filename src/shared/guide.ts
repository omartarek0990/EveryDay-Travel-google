import type { GuideScriptKey, GuideScripts, LocalizedText } from './types';

/** The order also drives the dashboard tab. */
export const GUIDE_SCRIPT_KEYS: GuideScriptKey[] = [
  'welcome',
  'trips',
  'whyUs',
  'reviews',
  'gallery',
  'contact',
  'about',
];

export const GUIDE_SCRIPT_LABELS: Record<GuideScriptKey, { ar: string; en: string }> = {
  welcome: { ar: 'الترحيب', en: 'Welcome' },
  trips: { ar: 'الرحلات', en: 'Trips' },
  whyUs: { ar: 'لماذا everyDay', en: 'Why everyDay' },
  reviews: { ar: 'آراء المسافرين', en: 'Traveler stories' },
  gallery: { ar: 'معرض الصور', en: 'Gallery' },
  contact: { ar: 'التواصل', en: 'Contact' },
  about: { ar: 'من نحن', en: 'About' },
};

export const DEFAULT_GUIDE_NAME: LocalizedText = {
  ar: 'مرشد everyDay',
  en: 'everyDay Guide',
  enManual: true,
};

const script = (ar: string, en: string): LocalizedText => ({ ar, en, enManual: true });

export const DEFAULT_GUIDE_SCRIPTS: GuideScripts = {
  welcome: script(
    'أهلاً بيك في everyDay للسياحة. أنا مرشدك. هاخدك في جولة سريعة وأحكيلك عن رحلاتنا داخل مصر. افتح أي رحلة وأنا أقولك تفاصيلها.',
    'Welcome to everyDay Travel Agency. I am your guide. I will take you on a quick tour and tell you about our trips across Egypt. Open any trip and I will walk you through its details.'
  ),
  trips: script(
    'دي رحلاتنا. اختار الوجهة اللي تعجبك، وافتح أي رحلة عشان تعرف برنامجها وسعرها.',
    'These are our trips. Pick a destination you like, and open any trip to see its program and price.'
  ),
  whyUs: script(
    'ليه everyDay؟ برامج واضحة يوم بيوم، وأنشطة اختيارية تقدر تختار منها، وتواصل مباشر معانا.',
    'Why everyDay? Clear day-by-day programs, optional activities you can choose from, and direct contact with us.'
  ),
  reviews: script(
    'هنا قصص مسافرين.',
    'Here are some traveler stories.'
  ),
  gallery: script(
    'لحظات من رحلاتنا. اضغط على أي صورة عشان تكبّرها.',
    'Moments from our trips. Tap any photo to enlarge it.'
  ),
  contact: script(
    'عندك سؤال؟ كلمنا على واتساب وهنساعدك تختار الرحلة المناسبة.',
    'Have a question? Message us on WhatsApp and we will help you choose the right trip.'
  ),
  about: script(
    'إحنا everyDay للسياحة، متخصصين في الرحلات الداخلية داخل مصر.',
    'We are everyDay Travel Agency, specialists in domestic trips across Egypt.'
  ),
};

function normalizeLocalized(value: unknown, fallback: LocalizedText): LocalizedText {
  if (!value || typeof value !== 'object') return fallback;
  const raw = value as Partial<LocalizedText>;
  return {
    ar: typeof raw.ar === 'string' ? raw.ar : fallback.ar,
    en: typeof raw.en === 'string' ? raw.en : fallback.en,
    enManual: typeof raw.enManual === 'boolean' ? raw.enManual : fallback.enManual,
  };
}

/** Missing fields fall back to the defaults; explicit empty strings are kept. */
export function resolveGuideName(value: unknown): LocalizedText {
  return normalizeLocalized(value, DEFAULT_GUIDE_NAME);
}

export function resolveGuideScripts(value: unknown): GuideScripts {
  const source = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
  const resolved = {} as GuideScripts;
  for (const key of GUIDE_SCRIPT_KEYS) {
    resolved[key] =
      key in source
        ? normalizeLocalized(source[key], DEFAULT_GUIDE_SCRIPTS[key])
        : DEFAULT_GUIDE_SCRIPTS[key];
  }
  return resolved;
}
