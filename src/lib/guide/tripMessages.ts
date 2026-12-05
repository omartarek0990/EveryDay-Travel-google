import type { Locale } from '../../shared/types';
import type { TripScriptLabels } from './tripScript';
import ar from '../../messages/guide.ar.json';
import en from '../../messages/guide.en.json';

/**
 * Trip sentence templates. They live in dedicated locale message files under
 * src/messages/ and are imported only by the lazy guide chunk, so the app-wide
 * ar.json/en.json (which are in the entry bundle) stay small.
 */
export const TRIP_SCRIPT_TEMPLATES: Record<Locale, TripScriptLabels> = { ar, en };
