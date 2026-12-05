import type { PublicLandingPayload, TripWithRelations } from '../../shared/types';

interface InjectedSiteData extends PublicLandingPayload {
  trip?: TripWithRelations;
}

/**
 * The guide reads the payload the server injected into <script id="site-data">
 * directly, so the lazy chunk does not pull the app's data context into a
 * shared chunk that the entry would have to preload.
 */
export function readInjectedLanding(): InjectedSiteData | null {
  if (typeof document === 'undefined') return null;
  const raw = document.getElementById('site-data')?.textContent;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as InjectedSiteData;
    return parsed && parsed.settings ? parsed : null;
  } catch {
    return null;
  }
}

export function readInjectedTrip(slug?: string | null): TripWithRelations | null {
  if (!slug) return null;
  const trip = readInjectedLanding()?.trip;
  return trip && trip.slug === slug ? trip : null;
}
