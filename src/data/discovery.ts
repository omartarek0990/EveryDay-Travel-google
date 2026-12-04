import type { TripCardData, TripSeason, TripTheme } from '../shared/types';

/**
 * Kept as data normalisation for the API, even though the seasonal discovery
 * section is no longer rendered on the home page.
 */
export interface TripDiscovery {
  seasons: TripSeason[];
  themes: TripTheme[];
  departureCity: string | null;
}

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

const emptyDiscovery: TripDiscovery = { seasons: [], themes: [], departureCity: null };

export function getTripDiscovery(
  trip: Pick<TripCardData, 'slug' | 'destination'> &
    Partial<Pick<TripCardData, 'seasons' | 'themes' | 'departureCity'>>
): TripDiscovery {
  const fallback = trip.destination ? destinationFallbacks[trip.destination.slug] : undefined;
  const base = fallback ?? emptyDiscovery;
  return {
    seasons: trip.seasons?.length ? trip.seasons : base.seasons,
    themes: trip.themes?.length ? trip.themes : base.themes,
    departureCity: trip.departureCity ?? base.departureCity,
  };
}

export type HomeSectionId =
  | 'home'
  | 'trips'
  | 'stories'
  | 'gallery'
  | 'about'
  | 'contact';

/** Change this list to reorder the public home page sections. */
export const homeSectionOrder: HomeSectionId[] = [
  'home',
  'trips',
  'stories',
  'gallery',
  'about',
  'contact',
];
