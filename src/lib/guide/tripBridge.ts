import type { TripWithRelations } from '../../shared/types';

/**
 * Tiny bridge between TripDetailPage (which already has the full trip) and the
 * lazy guide chunk, so the guide never issues a network request of its own.
 */
type Listener = (trip: TripWithRelations | null) => void;

let current: TripWithRelations | null = null;
const listeners = new Set<Listener>();

export function publishGuideTrip(trip: TripWithRelations | null): void {
  current = trip;
  for (const listener of listeners) listener(trip);
}

export function getGuideTrip(): TripWithRelations | null {
  return current;
}

export function subscribeGuideTrip(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
