import React from 'react';
import { Check, Star, Users } from 'lucide-react';
import { useI18n } from '../I18nProvider';
import { formatWesternNumber } from '../../shared/format';

/**
 * Compact trust row under the trip card facts.
 *
 * Everything here comes from real content: `inclusions` are the owner-authored
 * trip features ("hotel + transfers + guide"). Seats and rating only render when
 * the data actually exists — nothing is invented.
 */
export function TripTrustSignals({
  inclusions,
  seatsLeft,
  rating,
  ratingCount,
  className = '',
}: {
  inclusions: string[];
  seatsLeft?: number | null;
  rating?: number | null;
  ratingCount?: number | null;
  className?: string;
}) {
  const { locale, messages } = useI18n();
  const shown = inclusions.filter(Boolean).slice(0, 2);
  const hasExtras = (seatsLeft ?? 0) > 0 || (rating ?? 0) > 0;

  if (shown.length === 0 && !hasExtras) return null;

  return (
    <div className={`space-y-1.5 ${className}`}>
      {shown.length > 0 && (
        <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
          {messages.trip.included}
        </p>
      )}
      <ul className="space-y-1">
        {shown.map((text) => (
          <li key={text} className="flex items-start gap-1.5 text-xs text-ink/75">
            <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" aria-hidden="true" />
            <span className="line-clamp-1">{text}</span>
          </li>
        ))}
      </ul>

      {(seatsLeft || rating) && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs text-muted">
          {seatsLeft ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Users className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {messages.trip.seatsLeft.replace('{count}', formatWesternNumber(seatsLeft, locale))}
            </span>
          ) : null}
          {rating ? (
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Star className="h-3.5 w-3.5 text-brand-600" aria-hidden="true" />
              {formatWesternNumber(rating, locale)}
              {ratingCount
                ? ` · ${messages.trip.travelers.replace(
                    '{count}',
                    formatWesternNumber(ratingCount, locale)
                  )}`
                : ''}
            </span>
          ) : null}
        </div>
      )}
    </div>
  );
}
