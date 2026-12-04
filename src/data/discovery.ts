import type { LocalizedText, TripCardData, TripSeason, TripTheme } from '../shared/types';

/**
 * CENTRAL DISCOVERY CONFIG — edit this file to change the home section order,
 * the seasonal categories, and which trips appear under each category.
 *
 * Trip records may also carry `seasons`, `themes` and `departureCity`
 * directly. When they do not (for example on an older database), the lookup
 * below supplies the values, so the section keeps working without a migration.
 */

const text = (ar: string, en: string): LocalizedText => ({ ar, en, enManual: true });

export type HomeSectionId =
  | 'home'
  | 'escapes'
  | 'trips'
  | 'stories'
  | 'gallery'
  | 'about'
  | 'contact';

/** Change the order (or remove an id) to reorder the home page sections. */
export const homeSectionOrder: HomeSectionId[] = [
  'home',
  'escapes',
  'trips',
  'stories',
  'gallery',
  'about',
  'contact',
];

export interface TripDiscovery {
  seasons: TripSeason[];
  themes: TripTheme[];
  departureCity: string | null;
}

/** Per-trip classification. Keyed by the trip slug. */
export const tripDiscoveryBySlug: Record<string, TripDiscovery> = {
  'dahab-red-sea-escape': {
    seasons: ['spring', 'summer', 'autumn'],
    themes: ['beach', 'weekend', 'adventure'],
    departureCity: 'Cairo',
  },
  'siwa-oasis-desert-retreat': {
    seasons: ['winter', 'autumn'],
    themes: ['desert', 'adventure', 'weekend'],
    departureCity: 'Cairo',
  },
  'alexandria-coastal-heritage': {
    seasons: ['winter', 'spring'],
    themes: ['weekend', 'beach', 'culture', 'family'],
    departureCity: 'Cairo',
  },
};

/** Used for any trip whose slug is not listed above. */
const destinationFallbacks: Record<string, TripDiscovery> = {
  dahab: { seasons: ['summer', 'autumn'], themes: ['beach', 'adventure'], departureCity: 'Cairo' },
  siwa: { seasons: ['winter'], themes: ['desert', 'adventure'], departureCity: 'Cairo' },
  'sharm-el-sheikh': {
    seasons: ['spring', 'summer', 'autumn'],
    themes: ['beach', 'family'],
    departureCity: 'Cairo',
  },
  alexandria: {
    seasons: ['spring', 'autumn'],
    themes: ['weekend', 'culture', 'beach'],
    departureCity: 'Cairo',
  },
  hurghada: {
    seasons: ['spring', 'summer', 'autumn'],
    themes: ['beach', 'family'],
    departureCity: 'Cairo',
  },
  nuweiba: { seasons: ['autumn', 'winter'], themes: ['beach', 'desert'], departureCity: 'Cairo' },
};

const emptyDiscovery: TripDiscovery = {
  seasons: [],
  themes: [],
  departureCity: null,
};

export function getTripDiscovery(
  trip: Pick<TripCardData, 'slug' | 'destination'> &
    Partial<Pick<TripCardData, 'seasons' | 'themes' | 'departureCity'>>
): TripDiscovery {
  const explicit = tripDiscoveryBySlug[trip.slug];
  const fallback = trip.destination ? destinationFallbacks[trip.destination.slug] : undefined;
  const base = explicit ?? fallback ?? emptyDiscovery;

  return {
    seasons: trip.seasons?.length ? trip.seasons : base.seasons,
    themes: trip.themes?.length ? trip.themes : base.themes,
    departureCity:
      trip.departureCity !== undefined && trip.departureCity !== null
        ? trip.departureCity
        : base.departureCity,
  };
}

export interface SeasonalCategoryConfig {
  id: string;
  title: LocalizedText;
  subtitle: LocalizedText;
  enabled: boolean;
  /** A trip matches when any configured criterion matches. */
  match: {
    seasons?: TripSeason[];
    themes?: TripTheme[];
    departureCities?: string[];
  };
  /** Maximum number of trips shown in the category row. */
  limit: number;
}

/** Categories render in this order. Empty categories are never rendered. */
export const seasonalCategories: SeasonalCategoryConfig[] = [
  {
    id: 'winter',
    title: text('هروب الشتاء', 'Winter escapes'),
    subtitle: text(
      'وجهات دافئة وهادئة لأجازات الشتاء القصيرة.',
      'Warm, quiet corners of Egypt for short winter breaks.'
    ),
    enabled: true,
    match: { seasons: ['winter'] },
    limit: 4,
  },
  {
    id: 'weekend',
    title: text('رحلات نهاية الأسبوع من القاهرة', 'Weekend trips from Cairo'),
    subtitle: text(
      'رحلات قصيرة تنطلق من القاهرة وتناسب أيام الإجازة.',
      'Short departures from Cairo that fit into a weekend.'
    ),
    enabled: true,
    match: { themes: ['weekend'], departureCities: ['Cairo'] },
    limit: 4,
  },
  {
    id: 'beach',
    title: text('رحلات البحر', 'Beach escapes'),
    subtitle: text(
      'بحر وجزر وشعاب مرجانية على البحر الأحمر والمتوسط.',
      'Sea, islands and coral reefs on the Red Sea and the Mediterranean.'
    ),
    enabled: true,
    match: { themes: ['beach'] },
    limit: 4,
  },
  {
    id: 'desert',
    title: text('مغامرات الصحراء', 'Desert adventures'),
    subtitle: text(
      'كثبان وغروب وصحرا واسعة بعيد عن الزحمة.',
      'Dunes, sunsets and wide-open desert away from the crowds.'
    ),
    enabled: true,
    match: { themes: ['desert'] },
    limit: 4,
  },
];
