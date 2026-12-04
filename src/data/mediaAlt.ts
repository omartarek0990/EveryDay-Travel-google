import type { ImageRecord, Locale } from '../shared/types';

/**
 * CENTRAL HERO IMAGE ALT TEXT.
 *
 * Hero images are managed in the dashboard without a caption, so the alt text
 * for the known seed photos is kept here. Add one entry per hero photo using
 * its ImageRecord `publicId` (or a unique part of its URL). Unknown images get
 * a descriptive, non-generic fallback that still describes the context of the
 * photo rather than repeating the page heading.
 */

const heroAlts: Record<string, { ar: string; en: string }> = {
  'hero_catherine': {
    ar: 'دير سانت كاترين وسط جبال سيناء، مصر',
    en: 'St. Catherine’s Monastery surrounded by the Sinai mountains, Egypt',
  },
  'hero_saint_catherine_snow': {
    ar: 'دير سانت كاترين وسط جبال سيناء المغطاة بالثلج، مصر',
    en: 'St. Catherine’s Monastery in the snow-covered Sinai mountains, Egypt',
  },
  'hero_siwa_4x4': {
    ar: 'سيارة دفع رباعي تعبر كثبان واحة سيوة، مصر',
    en: 'A 4x4 crossing the desert dunes around Siwa Oasis, Egypt',
  },
  'hero_farsha': {
    ar: 'مقهى فرشا المطل على البحر الأحمر في شرم الشيخ، مصر',
    en: 'Farsha Café overlooking the Red Sea in Sharm El Sheikh, Egypt',
  },
  'hero_dahab_redsea': {
    ar: 'مياه البحر الأحمر الصافية وشعاب دهب المرجانية، مصر',
    en: 'Clear Red Sea water and coral reefs around Dahab, Egypt',
  },
  'hero_siwa_oasis': {
    ar: 'بستان نخيل وبحيرة ملح في واحة سيوة، مصر',
    en: 'Palm groves and a salt lake in Siwa Oasis, Egypt',
  },
};

function lookup(image: ImageRecord | null | undefined): { ar: string; en: string } | null {
  if (!image) return null;
  const haystack = `${image.publicId ?? ''} ${image.url ?? ''}`.toLowerCase();
  for (const [key, value] of Object.entries(heroAlts)) {
    if (haystack.includes(key)) return value;
  }
  return null;
}

/** Descriptive, localized alt text for a hero photo. */
export function buildHeroImageAlt(
  image: ImageRecord | null | undefined,
  locale: Locale
): string {
  const known = lookup(image);
  if (known) return known[locale];
  return locale === 'ar'
    ? 'منظر طبيعي من إحدى رحلات everyDay داخل مصر'
    : 'A scenic view from an everyDay trip in Egypt';
}
