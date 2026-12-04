import type { DestinationGuide } from '../data/destinationGuides';
import { formatDaysCount, formatWesternNumber, resolveLocalizedText } from './format';
import type { ImageRecord, Locale, LocalizedText } from './types';

/**
 * Shared SEO builders used by both the React pages and the server-rendered
 * HTML shell. Keeping one implementation means the tags a crawler sees before
 * hydration match the tags React updates afterwards.
 */

const META_MIN = 140;
const META_MAX = 160;

export interface TripSeoSource {
  slug: string;
  title: LocalizedText;
  tagline: LocalizedText;
  description?: LocalizedText;
  durationDays: number | null;
  priceAmount: number | null;
  destination: { name: LocalizedText } | null;
  features?: LocalizedText[];
  images?: Array<{ image?: ImageRecord | null }>;
  itinerary?: Array<{ title: LocalizedText; description: LocalizedText }>;
}

export interface DestinationSeoSource extends DestinationGuide {
  bestTime: LocalizedText;
}

export interface SeoText {
  title: string;
  description: string;
}

export function absoluteUrl(origin: string, url: string): string {
  if (/^https?:\/\//i.test(url)) return url;
  return `${origin}${url.startsWith('/') ? '' : '/'}${url}`;
}

function clean(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

/** Keep joined copy readable by ending each fragment as a sentence. */
function asSentence(value: string): string {
  const cleaned = clean(value);
  return clearedIfSentence(cleaned);
}

function clearedIfSentence(value: string): string {
  if (!value) return value;
  return /[.!?؟]$/u.test(value) ? value : `${value}.`;
}

/** Truncate on a word boundary without leaving dangling punctuation. */
export function truncateMeta(value: string, max = META_MAX): string {
  if (value.length <= max) return value;
  const slice = value.slice(0, max + 1);
  const lastSpace = Math.max(slice.lastIndexOf(' '), slice.lastIndexOf('،'), slice.lastIndexOf(','));
  const cut = lastSpace > 80 ? slice.slice(0, lastSpace) : slice.slice(0, max);
  return cut.replace(/[\s،,.;:!?\-–—]+$/u, '').trim();
}

/**
 * Combines complete sentences until the description lands inside 140–160
 * characters. Short filler sentences are only added when they fit whole, so a
 * meta description never ends mid-phrase. Arabic and English have their own
 * neutral filler copy.
 */
export function buildMetaDescription(parts: string[], locale: Locale): string {
  const sentences = parts.map((part) => asSentence(part)).filter(Boolean);
  if (sentences.length === 0) return '';

  const fillers =
    locale === 'ar'
      ? [
          'برنامج منظم بعناية.',
          'دعم مباشر قبل السفر.',
          'تفاصيل واضحة وحجز سهل.',
          'إقامة وانتقالات مختارة.',
          'برنامج يوم بيوم.',
          'تواصل مباشر مع الفريق.',
        ]
      : [
          'Well-planned itineraries.',
          'Direct support before you travel.',
          'Clear details and easy booking.',
          'Handpicked stays and transfers.',
          'A clear day-by-day plan.',
          'Direct contact with the team.',
        ];

  let output = sentences[0];
  if (output.length > META_MAX) output = truncateMeta(output);

  for (const sentence of sentences.slice(1)) {
    if (output.length >= META_MAX) break;
    const next = clean(`${output} ${sentence}`);
    if (next.length <= META_MAX) output = next;
  }

  for (const filler of fillers) {
    if (output.length >= META_MIN) break;
    const next = clean(`${output} ${filler}`);
    if (next.length <= META_MAX) output = next;
  }

  // Extremely long first sentences can leave a short result. Fill the remaining
  // gap one short clause at a time, still without cutting a word.
  if (output.length < META_MIN) {
    const tail =
      locale === 'ar'
        ? 'خطط واضحة وتواصل مباشر مع فريق everyDay.'
        : 'Clear plans and direct contact with the everyDay team.';
    for (const word of tail.split(' ')) {
      if (output.length >= META_MIN) break;
      const next = clean(`${output} ${word}`);
      if (next.length <= META_MAX) output = next;
    }
  }

  return truncateMeta(output);
}

function brandText(locale: Locale, brand?: string): string {
  if (brand && brand.trim()) return brand.trim();
  return locale === 'ar' ? 'everyDay للسياحة' : 'everyDay Travel';
}

export function buildTripSeo(
  trip: TripSeoSource,
  options: { locale: Locale; brand?: string; origin: string; path: string }
): SeoText & { canonicalUrl: string; imageUrl: string | null } {
  const { locale, origin, path } = options;
  const brand = brandText(locale, options.brand);
  const title = resolveLocalizedText(trip.title, locale).text;
  const tagline = resolveLocalizedText(trip.tagline, locale).text;
  const destination = trip.destination
    ? resolveLocalizedText(trip.destination.name, locale).text
    : locale === 'ar'
      ? 'مصر'
      : 'Egypt';
  const cover = trip.images?.[0]?.image?.url ?? null;
  const canonicalUrl = absoluteUrl(origin, path);

  const durationPart = trip.durationDays
    ? locale === 'ar'
      ? `رحلة ${formatDaysCount(trip.durationDays, locale)} في مصر`
      : `${trip.durationDays}-Day Egypt Trip`
    : locale === 'ar'
      ? 'رحلة منظمة في مصر'
      : 'Egypt Trip';

  const seoTitle = clean([title, durationPart, brand].filter(Boolean).join(' | '));

  const featureCopy = (trip.features ?? [])
    .map((feature) => resolveLocalizedText(feature, locale).text)
    .filter(Boolean)
    .slice(0, 2)
    .join(locale === 'ar' ? ' · ' : ' · ');

  const description = buildMetaDescription(
    locale === 'ar'
      ? [
          `${title} — رحلة ${trip.durationDays ? formatDaysCount(trip.durationDays, locale) : 'منظمة'} إلى ${destination} في مصر.`,
          tagline,
          featureCopy,
          `برنامج يوم بيوم وتفاصيل واضحة وحجز مباشر مع ${brand}.`,
        ]
      : [
          `${title} — a ${trip.durationDays ? `${trip.durationDays}-day` : 'curated'} trip to ${destination}, Egypt.`,
          tagline,
          featureCopy,
          `A day-by-day itinerary, clear inclusions and direct booking support with ${brand}.`,
        ],
    locale
  );

  return { title: seoTitle, description, canonicalUrl, imageUrl: cover };
}

export function buildTripJsonLd(
  trip: TripSeoSource,
  options: { locale: Locale; brand?: string; origin: string; path: string }
): Record<string, unknown> {
  const { locale, origin, path } = options;
  const brand = brandText(locale, options.brand);
  const name = resolveLocalizedText(trip.title, locale).text;
  const destination = trip.destination
    ? resolveLocalizedText(trip.destination.name, locale).text
    : null;
  const url = absoluteUrl(origin, path);
  const images = (trip.images ?? [])
    .map((item) => item.image?.url)
    .filter((value): value is string => Boolean(value))
    .slice(0, 6)
    .map((image) => absoluteUrl(origin, image));

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'TouristTrip',
    name,
    description:
      resolveLocalizedText(trip.description ?? trip.tagline, locale).text ||
      resolveLocalizedText(trip.tagline, locale).text,
    url,
    ...(images.length ? { image: images } : {}),
    touristType: locale === 'ar' ? 'مسافرون داخل مصر' : 'Domestic and international travelers',
    ...(trip.durationDays ? { duration: `P${trip.durationDays}D` } : {}),
    ...(destination
      ? {
          touristDestination: {
            '@type': 'Place',
            name: destination,
            address: { '@type': 'PostalAddress', addressCountry: 'EG' },
          },
        }
      : {}),
    provider: { '@type': 'TravelAgency', name: brand, url: origin },
  };

  if (trip.itinerary && trip.itinerary.length > 0) {
    jsonLd.itinerary = {
      '@type': 'ItemList',
      numberOfItems: trip.itinerary.length,
      itemListElement: trip.itinerary.map((day, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: resolveLocalizedText(day.title, locale).text,
      })),
    };
  }

  // Only include an offer when a real price exists. No aggregateRating is
  // emitted: the social-proof reviews are editorial samples, not verified
  // review data.
  if (trip.priceAmount !== null) {
    jsonLd.offers = {
      '@type': 'Offer',
      price: trip.priceAmount,
      priceCurrency: 'EGP',
      url,
    };
  }

  return jsonLd;
}

export function buildDestinationSeo(
  guide: DestinationGuide,
  options: {
    locale: Locale;
    brand?: string;
    origin: string;
    path: string;
    imageUrl?: string | null;
    tripCount?: number;
  }
): SeoText & { canonicalUrl: string; imageUrl: string | null } {
  const { locale, origin, path } = options;
  const brand = brandText(locale, options.brand);
  const name = resolveLocalizedText(guide.name, locale).text;
  const summary = resolveLocalizedText(guide.summary, locale).text;
  const bestTime = resolveLocalizedText(guide.bestTime, locale).text;
  const canonicalUrl = absoluteUrl(origin, path);
  const tripCount = options.tripCount ?? 0;

  const title =
    locale === 'ar'
      ? clean([`${name} — دليل السفر والرحلات`, brand].join(' | '))
      : clean([`${name} Travel Guide — Trips & Best Time to Visit`, brand].join(' | '));

  const description = buildMetaDescription(
    locale === 'ar'
      ? [
          `${name}: ${summary}`,
          `أفضل وقت للزيارة: ${bestTime}`,
          tripCount > 0
            ? `${tripCount} ${tripCount === 1 ? 'رحلة متاحة' : 'رحلات متاحة'} مع برامج يوم بيوم.`
            : 'رحلات منظمة وبرامج واضحة مع everyDay.',
        ]
      : [
          `${name}: ${summary}`,
          `Best time to visit: ${bestTime}`,
          tripCount > 0
            ? `${tripCount} available ${tripCount === 1 ? 'trip' : 'trips'} with day-by-day programmes.`
            : 'Organised trips and clear programmes with everyDay.',
        ],
    locale
  );

  return {
    title,
    description,
    canonicalUrl,
    imageUrl: options.imageUrl ?? null,
  };
}

export function buildDestinationJsonLd(
  guide: DestinationGuide,
  options: {
    locale: Locale;
    brand?: string;
    origin: string;
    path: string;
    imageUrl?: string | null;
    trips?: Array<{ name: string; url: string; priceAmount?: number | null }>;
  }
): Record<string, unknown> {
  const { locale, origin, path } = options;
  const brand = brandText(locale, options.brand);
  const name = resolveLocalizedText(guide.name, locale).text;
  const url = absoluteUrl(origin, path);
  const image = options.imageUrl ? absoluteUrl(origin, options.imageUrl) : null;

  const jsonLd: Record<string, unknown> = {
    '@context': 'https://schema.org',
    '@type': 'TouristDestination',
    name,
    description: resolveLocalizedText(guide.description, locale).text,
    url,
    ...(image ? { image: [image] } : {}),
    touristType: locale === 'ar' ? 'مسافرون داخل مصر' : 'Domestic and international travelers',
    ...(guide.highlights.length
      ? {
          includesAttraction: guide.highlights.map((highlight) => ({
            '@type': 'TouristAttraction',
            name: resolveLocalizedText(highlight, locale).text,
          })),
        }
      : {}),
  };

  if (options.trips && options.trips.length > 0) {
    jsonLd.hasPart = options.trips.map((trip) => ({
      '@type': 'TouristTrip',
      name: trip.name,
      url: trip.url,
      ...(trip.priceAmount !== null && trip.priceAmount !== undefined
        ? {
            offers: {
              '@type': 'Offer',
              price: trip.priceAmount,
              priceCurrency: 'EGP',
              url: trip.url,
            },
          }
        : {}),
    }));
  }

  jsonLd.provider = { '@type': 'TravelAgency', name: brand, url: origin };
  return jsonLd;
}

/** Descriptive, localized alt text for trip photography. */
export function buildTripImageAlt(
  trip: Pick<TripSeoSource, 'title' | 'destination'>,
  locale: Locale,
  index = 0
): string {
  const title = resolveLocalizedText(trip.title, locale).text;
  const destination = trip.destination
    ? resolveLocalizedText(trip.destination.name, locale).text
    : locale === 'ar'
      ? 'مصر'
      : 'Egypt';
  if (index === 0) {
    return locale === 'ar'
      ? `${title} — منظر من ${destination}، مصر`
      : `${title} — a view of ${destination}, Egypt`;
  }
  return locale === 'ar'
    ? `صورة إضافية من ${title} في ${destination}، مصر`
    : `Another view from ${title} in ${destination}, Egypt`;
}

/** Localized fallback when a gallery image has no caption. */
export function buildGalleryAlt(
  caption: string | null | undefined,
  locale: Locale,
  destination?: string | null
): string {
  if (caption && caption.trim()) return caption.trim();
  if (destination) {
    return locale === 'ar'
      ? `صورة من رحلات everyDay في ${destination}، مصر`
      : `A photo from an everyDay trip in ${destination}, Egypt`;
  }
  return locale === 'ar'
    ? 'صورة من رحلات everyDay داخل مصر'
    : 'A photo from an everyDay trip in Egypt';
}

export function formatTripRating(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale === 'ar' ? 'ar-EG-u-nu-latn' : 'en-US', {
    numberingSystem: 'latn',
    maximumFractionDigits: 1,
  }).format(value);
}

export function formatStatValue(value: number, locale: Locale, suffix = ''): string {
  const formatted = Number.isInteger(value)
    ? formatWesternNumber(value, locale)
    : formatTripRating(value, locale);
  return `${formatted}${suffix}`;
}
