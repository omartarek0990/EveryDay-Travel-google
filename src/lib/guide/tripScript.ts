import { formatDaysCount, formatWesternNumber } from '../../shared/format';
import type { Locale, LocalizedText, TripWithRelations } from '../../shared/types';

/**
 * Sentence templates live in src/messages/{ar,en}.json under "guideTrip";
 * this file only assembles them from real trip data.
 */
export interface TripScriptLabels {
  intro: string;
  introNoDestination: string;
  duration: string;
  priceStarting: string;
  price: string;
  priceMissing: string;
  features: string;
  itinerary: string;
  moreDays: string;
  activities: string;
  free: string;
  extra: string;
  closing: string;
  perPerson: string;
  perTrip: string;
}

const EN_ONES = [
  'zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine',
  'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen',
  'seventeen', 'eighteen', 'nineteen',
];
const EN_TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];

function enBelowThousand(value: number): string {
  if (value < 20) return EN_ONES[value];
  if (value < 100) {
    const rest = value % 10;
    return EN_TENS[Math.floor(value / 10)] + (rest ? `-${EN_ONES[rest]}` : '');
  }
  const rest = value % 100;
  return `${EN_ONES[Math.floor(value / 100)]} hundred${rest ? ` ${enBelowThousand(rest)}` : ''}`;
}

function enWords(value: number): string {
  const parts: string[] = [];
  let rest = Math.round(Math.abs(value));
  const millions = Math.floor(rest / 1_000_000);
  rest %= 1_000_000;
  if (millions) parts.push(`${enBelowThousand(millions)} million`);
  const thousands = Math.floor(rest / 1000);
  rest %= 1000;
  if (thousands) parts.push(`${enBelowThousand(thousands)} thousand`);
  if (rest) parts.push(enBelowThousand(rest));
  return parts.length ? parts.join(' ') : 'zero';
}

const AR_ONES = [
  'صفر', 'واحد', 'اثنان', 'ثلاثة', 'أربعة', 'خمسة', 'ستة', 'سبعة', 'ثمانية', 'تسعة',
  'عشرة', 'أحد عشر', 'اثنا عشر', 'ثلاثة عشر', 'أربعة عشر', 'خمسة عشر', 'ستة عشر',
  'سبعة عشر', 'ثمانية عشر', 'تسعة عشر',
];
const AR_TENS = ['', '', 'عشرون', 'ثلاثون', 'أربعون', 'خمسون', 'ستون', 'سبعون', 'ثمانون', 'تسعون'];
const AR_HUNDREDS = [
  '', 'مائة', 'مائتان', 'ثلاثمائة', 'أربعمائة', 'خمسمائة', 'ستمائة', 'سبعمائة',
  'ثمانمائة', 'تسعمائة',
];

function arBelowHundred(value: number): string {
  if (value < 20) return AR_ONES[value];
  const rest = value % 10;
  const tens = AR_TENS[Math.floor(value / 10)];
  return rest ? `${AR_ONES[rest]} و${tens}` : tens;
}

function arBelowThousand(value: number): string {
  const rest = value % 100;
  const hundreds = AR_HUNDREDS[Math.floor(value / 100)];
  if (!rest) return hundreds;
  return hundreds ? `${hundreds} و${arBelowHundred(rest)}` : arBelowHundred(rest);
}

function arWords(value: number): string {
  const parts: string[] = [];
  let rest = Math.round(Math.abs(value));
  const millions = Math.floor(rest / 1_000_000);
  rest %= 1_000_000;
  if (millions) {
    parts.push(
      millions === 1 ? 'مليون' : millions === 2 ? 'مليونان' : `${arBelowThousand(millions)} ملايين`
    );
  }
  const thousands = Math.floor(rest / 1000);
  rest %= 1000;
  if (thousands) {
    parts.push(
      thousands === 1 ? 'ألف' : thousands === 2 ? 'ألفان' : `${arBelowThousand(thousands)} آلاف`
    );
  }
  if (rest) parts.push(arBelowThousand(rest));
  return parts.length ? parts.join(' و') : 'صفر';
}

export function numberToWords(value: number, locale: Locale): string {
  return locale === 'en' ? enWords(value) : arWords(value);
}

function currencyName(locale: Locale): string {
  return locale === 'ar' ? 'جنيه مصري' : 'Egyptian pounds';
}

/** Strict per-locale resolution: never read Arabic with an English voice. */
function localized(field: LocalizedText | null | undefined, locale: Locale): string {
  if (!field) return '';
  return ((locale === 'en' ? field.en : field.ar) || '').trim();
}

function fill(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (match, key: string) => {
    return key in values ? values[key] : match;
  });
}

function listSeparator(locale: Locale): string {
  return locale === 'ar' ? '، ' : ', ';
}

export function buildTripScript(
  trip: TripWithRelations,
  locale: Locale,
  labels: TripScriptLabels
): string {
  const title = localized(trip.title, locale);
  const destination = localized(trip.destination?.name, locale);
  const parts: string[] = [];
  const extras: string[] = [];

  if (title) {
    parts.push(
      destination
        ? fill(labels.intro, { title, destination })
        : fill(labels.introNoDestination, { title })
    );
  }

  if (trip.durationDays && trip.durationDays > 0) {
    parts.push(fill(labels.duration, { duration: formatDaysCount(trip.durationDays, locale) }));
  }

  if (trip.priceAmount === null || trip.priceAmount === undefined) {
    parts.push(labels.priceMissing);
  } else {
    const price = `${numberToWords(trip.priceAmount, locale)} ${currencyName(locale)}`;
    const unit =
      trip.priceUnit === 'PER_PERSON'
        ? ` ${labels.perPerson}`
        : trip.priceUnit === 'PER_TRIP'
          ? ` ${labels.perTrip}`
          : '';
    parts.push(
      fill(trip.pricePrefix === 'STARTING_FROM' ? labels.priceStarting : labels.price, {
        price,
        unit,
      })
    );
  }

  const features = trip.features
    .map((feature) => localized(feature, locale))
    .filter(Boolean)
    .slice(0, 4);
  if (features.length) {
    extras.push(fill(labels.features, { list: features.join(listSeparator(locale)) }));
  }

  const days = trip.itinerary
    .map((day) => localized(day.title, locale))
    .filter(Boolean);
  const shownDays = days.slice(0, 3);
  const itineraryParts: string[] = [];
  if (shownDays.length) {
    itineraryParts.push(
      fill(labels.itinerary, { list: shownDays.join(listSeparator(locale)) })
    );
  }
  const remainingDays = days.length - shownDays.length;
  if (remainingDays > 0) {
    itineraryParts.push(
      fill(labels.moreDays, { days: formatDaysCount(remainingDays, locale) })
    );
  }
  if (itineraryParts.length) extras.push(itineraryParts.join(' '));

  const activities = trip.optionalActivities
    .slice(0, 3)
    .map((activity) => {
      const activityTitle = localized(activity.title, locale);
      if (!activityTitle) return '';
      if (activity.pricing === 'FREE') return `${activityTitle} (${labels.free})`;
      if (activity.priceAmount) {
        return `${activityTitle} (${labels.extra} ${formatWesternNumber(
          activity.priceAmount,
          locale
        )} ${currencyName(locale)})`;
      }
      return `${activityTitle} (${labels.extra})`;
    })
    .filter(Boolean);
  if (activities.length) {
    extras.push(fill(labels.activities, { list: activities.join(listSeparator(locale)) }));
  }

  let script = [...parts, ...extras, labels.closing].filter(Boolean).join(' ');

  // Stay under ~700 characters: drop optional groups from the end, keep the core.
  while (script.length > 700 && extras.length > 0) {
    extras.pop();
    script = [...parts, ...extras, labels.closing].filter(Boolean).join(' ');
  }

  return script.length > 700 ? `${script.slice(0, 697)}...` : script;
}
