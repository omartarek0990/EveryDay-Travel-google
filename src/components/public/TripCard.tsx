import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ChevronLeft, ChevronRight, Clock } from 'lucide-react';
import { useI18n } from '../I18nProvider';
import { buildWhatsAppUrl, formatCurrencyEGP, formatDaysCount } from '../../shared/format';
import { buildTripImageAlt } from '../../shared/seo';
import type { SiteSettings, TripCardData } from '../../shared/types';
import { ResilientImage } from '../ResilientImage';
import { prefetchTripDetail } from '../../lib/prefetch';
import { TripTrustSignals } from './TripTrustSignals';
import { WhatsAppIcon } from './WhatsAppIcon';

/**
 * Trip card, in visual order:
 *   1. photo + title
 *   2. the facts that decide a booking (duration, price)
 *   3. trust signals (what the price includes)
 *   4. primary CTA + a quiet secondary WhatsApp link
 *
 * The long feature list moved out of the card: it lives on the trip page.
 */
function TripCardBase({
  trip,
  settings,
}: {
  trip: TripCardData;
  settings: SiteSettings;
}) {
  const { locale, dir, messages, t } = useI18n();
  const [slideIdx, setSlideIdx] = useState(0);
  const [loadedSet, setLoadedSet] = useState<Set<number>>(() => new Set([0]));
  const touchStartX = useRef<number | null>(null);
  const didSwipe = useRef(false);

  const images = trip.images;
  const total = images.length;
  const title = t(trip.title);
  const badge = trip.badge ? t(trip.badge) : null;
  const destName = trip.destination ? t(trip.destination.name) : null;

  const tripPath = `/${locale}/trips/${trip.slug}`;
  const tripUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${tripPath}` : tripPath;

  const whatsappUrl = settings.whatsapp
    ? buildWhatsAppUrl(
        settings.whatsapp,
        t(settings.whatsappMessage).text,
        title.text,
        tripUrl
      )
    : null;

  const priceValue =
    trip.priceAmount === null || trip.priceAmount === undefined
      ? messages.trip.contactForPrice
      : formatCurrencyEGP(trip.priceAmount, locale);
  const priceLabel =
    trip.pricePrefix === 'STARTING_FROM' ? messages.trip.startingFrom : messages.trip.price;
  const unitLabel =
    trip.priceUnit === 'PER_PERSON'
      ? messages.trip.perPerson
      : trip.priceUnit === 'PER_TRIP'
        ? messages.trip.perTrip
        : '';

  const inclusions = trip.features
    .map((feature) => t(feature).text)
    .filter((text) => text.length > 0);

  const goTo = (nextIdx: number) => {
    if (total <= 1) return;
    const bounded = (nextIdx + total) % total;
    setSlideIdx(bounded);
    setLoadedSet((prev) => new Set(prev).add(bounded));
  };

  const handlePrev = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    goTo(slideIdx - 1);
  };

  const handleNext = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    goTo(slideIdx + 1);
  };

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-[box-shadow,border-color] duration-200 focus-within:border-brand-600/40 hover:border-brand-600/30 hover:shadow-md">
      {/* 1. Photo + title (one clear link target) */}
      <Link
        to={tripPath}
        onMouseEnter={prefetchTripDetail}
        onFocus={prefetchTripDetail}
        onClick={(e) => {
          if (didSwipe.current) {
            e.preventDefault();
            didSwipe.current = false;
          }
        }}
        aria-label={title.text}
        className="relative block aspect-[4/3] w-full overflow-hidden bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white"
        onTouchStart={(e) => {
          touchStartX.current = e.touches[0].clientX;
          didSwipe.current = false;
        }}
        onTouchEnd={(e) => {
          if (touchStartX.current === null || total <= 1) return;
          const dx = e.changedTouches[0].clientX - touchStartX.current;
          touchStartX.current = null;
          if (Math.abs(dx) > 36) {
            didSwipe.current = true;
            const forward = dir === 'rtl' ? dx > 0 : dx < 0;
            goTo(forward ? slideIdx + 1 : slideIdx - 1);
          }
        }}
      >
        {total > 0 ? (
          images.map((item, idx) => {
            const isActive = idx === slideIdx;
            const shouldLoad = idx === 0 || loadedSet.has(idx);
            return (
              <div
                key={item.id}
                className={`absolute inset-0 transition-opacity duration-200 ${
                  isActive ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                {shouldLoad && (
                  <ResilientImage
                    image={item.image}
                    alt={buildTripImageAlt(trip, locale, idx)}
                    loading={idx === 0 ? 'eager' : 'lazy'}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    maxWidth={1200}
                    className="w-full h-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
                  />
                )}
              </div>
            );
          })
        ) : (
          <ResilientImage
            src={null}
            alt={buildTripImageAlt(trip, locale)}
            className="w-full h-full"
            aspectClass="aspect-[4/3]"
          />
        )}

        {/* Gradient scrim: enough contrast for white text, image still visible */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 bg-gradient-to-t from-black/80 via-black/25 to-transparent"
        />

        {badge && badge.text && (
          <span
            lang={badge.isFallbackAr ? 'ar' : undefined}
            dir={badge.isFallbackAr ? 'rtl' : undefined}
            className="absolute top-3 start-3 z-30 px-2.5 py-1 rounded-md bg-brand-600 text-white text-xs font-semibold shadow-sm"
          >
            {badge.text}
          </span>
        )}

        {total > 1 && (
          <>
            <span className="absolute top-3 end-3 z-30 px-2 py-0.5 rounded-md bg-black/60 text-white text-xs font-medium tabular-nums">
              {slideIdx + 1}/{total}
            </span>

            <button
              type="button"
              onClick={handlePrev}
              aria-label={messages.actions.previous}
              className="absolute top-1/2 start-2 -translate-y-1/2 z-30 h-11 w-11 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 sm:h-9 sm:w-9 transition-opacity duration-150"
            >
              {dir === 'rtl' ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label={messages.actions.next}
              className="absolute top-1/2 end-2 -translate-y-1/2 z-30 h-11 w-11 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 sm:h-9 sm:w-9 transition-opacity duration-150"
            >
              {dir === 'rtl' ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </button>

            <div
              className="absolute bottom-1.5 end-2 z-30 flex items-center"
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            >
              {images.map((_, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    goTo(idx);
                  }}
                  aria-label={`${idx + 1}`}
                  // 44px tall hit area; the visual dot stays small
                  className="flex h-11 w-6 items-center justify-center focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-white"
                >
                  <span
                    aria-hidden="true"
                    className={`h-1.5 rounded-full transition-all duration-150 ${
                      idx === slideIdx ? 'w-4 bg-white' : 'w-1.5 bg-white/60'
                    }`}
                  />
                </button>
              ))}
            </div>
          </>
        )}

        <div className="absolute bottom-3 start-3 end-14 z-30 pointer-events-none">
          {destName?.text && (
            <div className="mb-1 flex items-center gap-1.5 text-xs font-medium text-white/85">
              <span>{destName.text}</span>
            </div>
          )}
          <h3
            lang={title.isFallbackAr ? 'ar' : undefined}
            dir={title.isFallbackAr ? 'rtl' : undefined}
            className="text-lg font-bold leading-snug text-white line-clamp-2"
          >
            {title.text}
          </h3>
        </div>
      </Link>

      {/* 2–4. Facts, trust, CTA */}
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1">
          <div className="flex items-start gap-2 min-w-0">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted">{messages.trip.duration}</dt>
              <dd className="truncate text-sm font-bold tabular-nums text-ink">
                {trip.durationDays ? formatDaysCount(trip.durationDays, locale) : '—'}
              </dd>
            </div>
          </div>

          <div className="flex items-start gap-2 min-w-0">
            <span
              className="mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center text-brand-600"
              aria-hidden="true"
            >
              <svg viewBox="0 0 16 16" fill="none" className="h-4 w-4">
                <path
                  d="M8 1.5 14 5v6l-6 3.5L2 11V5l6-3.5Z"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinejoin="round"
                />
                <path d="M8 8v6.5M8 8 2.2 5.2M8 8l5.8-2.8" stroke="currentColor" strokeWidth="1.2" />
              </svg>
            </span>
            <div className="min-w-0">
              <dt className="text-[11px] font-medium text-muted">{priceLabel}</dt>
              <dd className="truncate text-sm font-bold tabular-nums text-ink">
                {priceValue}
                {unitLabel && trip.priceAmount !== null && trip.priceAmount !== undefined && (
                  <span className="ms-1 text-[11px] font-medium text-muted">/ {unitLabel}</span>
                )}
              </dd>
            </div>
          </div>
        </dl>

        <TripTrustSignals inclusions={inclusions} className="mt-3.5" />

        <div className="mt-auto flex items-center gap-3 pt-4">
          <Link
            to={tripPath}
            onMouseEnter={prefetchTripDetail}
            onFocus={prefetchTripDetail}
            className="inline-flex h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <span>{messages.actions.viewItinerary}</span>
            {dir === 'rtl' ? (
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
          </Link>

          {whatsappUrl ? (
            <a
              href={whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-1 text-xs font-semibold text-brand-700 transition-colors duration-150 hover:text-brand-600 hover:underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <WhatsAppIcon className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">{messages.actions.askQuestion}</span>
              <span className="sr-only sm:hidden">{messages.actions.askQuestion}</span>
            </a>
          ) : (
            // No WhatsApp number configured yet: keep a quiet secondary path to the contact section.
            <Link
              to={`/${locale}#contact`}
              className="inline-flex h-11 min-w-[44px] items-center justify-center gap-1.5 rounded-lg px-1 text-xs font-semibold text-brand-700 transition-colors duration-150 hover:text-brand-600 hover:underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
            >
              <span className="hidden sm:inline">{messages.actions.askQuestion}</span>
              <span className="sr-only sm:hidden">{messages.actions.askQuestion}</span>
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

/** Cards are rendered once per trip; memo keeps list re-renders cheap. */
export const TripCard = React.memo(TripCardBase);
