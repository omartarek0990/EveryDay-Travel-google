import React, { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Clock, MapPin } from 'lucide-react';
import { useI18n } from '../I18nProvider';
import { ResilientImage } from '../ResilientImage';
import { prefetchTripDetail } from '../../lib/prefetch';
import { formatCurrencyEGP, formatDaysCount } from '../../shared/format';
import { buildTripImageAlt } from '../../shared/seo';
import { getTripDiscovery, seasonalCategories, type SeasonalCategoryConfig } from '../../data/discovery';
import type { TripCardData } from '../../shared/types';

function matchesCategory(trip: TripCardData, category: SeasonalCategoryConfig): boolean {
  const discovery = getTripDiscovery(trip);
  const seasonHit = category.match.seasons?.some((season) => discovery.seasons.includes(season));
  const themeHit = category.match.themes?.some((theme) => discovery.themes.includes(theme));
  const cityHit = category.match.departureCities?.some(
    (city) => city.toLowerCase() === discovery.departureCity?.toLowerCase()
  );
  return Boolean(seasonHit || themeHit || cityHit);
}

function EscapeCard({ trip }: { trip: TripCardData }) {
  const { locale, dir, messages, t } = useI18n();
  const title = t(trip.title);
  const destination = trip.destination ? t(trip.destination.name) : null;
  const tripPath = `/${locale}/trips/${trip.slug}`;
  const price =
    trip.priceAmount === null
      ? messages.trip.contactForPrice
      : formatCurrencyEGP(trip.priceAmount, locale);

  return (
    <article className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface transition-[border-color,box-shadow] hover:border-brand-600/40 hover:shadow-md">
      <Link
        to={tripPath}
        onMouseEnter={prefetchTripDetail}
        onFocus={prefetchTripDetail}
        aria-label={title.text}
        className="relative block aspect-[4/3] overflow-hidden bg-surface-alt focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-3px] focus-visible:outline-white"
      >
        <ResilientImage
          image={trip.images[0]?.image}
          alt={buildTripImageAlt(trip, locale)}
          loading="lazy"
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 45vw, 82vw"
          maxWidth={1200}
          className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.02]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent"
        />
        {trip.durationDays ? (
          <span className="absolute top-3 start-3 inline-flex items-center gap-1 rounded-md bg-black/55 px-2.5 py-1 text-xs font-semibold text-white tabular-nums">
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
            {formatDaysCount(trip.durationDays, locale)}
          </span>
        ) : null}
        {destination?.text && (
          <span className="absolute bottom-3 start-3 inline-flex items-center gap-1 text-xs font-semibold text-white/90">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            <span
              lang={destination.isFallbackAr ? 'ar' : undefined}
              dir={destination.isFallbackAr ? 'rtl' : undefined}
            >
              {destination.text}
            </span>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <h4
          lang={title.isFallbackAr ? 'ar' : undefined}
          dir={title.isFallbackAr ? 'rtl' : undefined}
          className="text-base font-bold leading-snug text-ink line-clamp-2"
        >
          <Link to={tripPath} className="hover:text-brand-700 transition-colors">
            {title.text}
          </Link>
        </h4>

        <div className="mt-auto flex items-end justify-between gap-3 pt-4">
          <div className="min-w-0">
            <p className="text-[11px] font-medium text-muted">{messages.trip.startingFrom}</p>
            <p className="text-sm font-extrabold text-ink tabular-nums">{price}</p>
            {trip.priceAmount !== null && trip.priceUnit === 'PER_PERSON' && (
              <p className="text-[11px] text-muted">{messages.trip.perPerson}</p>
            )}
          </div>

          <Link
            to={tripPath}
            onMouseEnter={prefetchTripDetail}
            onFocus={prefetchTripDetail}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-sm font-semibold text-brand-700 hover:text-brand-600 hover:underline underline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            <span>{messages.actions.viewTrip}</span>
            {dir === 'rtl' ? (
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
          </Link>
        </div>
      </div>
    </article>
  );
}

export function SeasonalDiscovery({ trips }: { trips: TripCardData[] }) {
  const { locale, messages, t } = useI18n();

  const categories = useMemo(() => {
    return seasonalCategories
      .filter((category) => category.enabled)
      .map((category) => ({
        category,
        trips: trips.filter((trip) => matchesCategory(trip, category)).slice(0, category.limit),
      }))
      .filter((entry) => entry.trips.length > 0);
  }, [trips]);

  if (categories.length === 0) return null;

  return (
    <section
      id="escapes"
      aria-labelledby="escapes-title"
      className="scroll-mt-20 md:scroll-mt-24 py-16 sm:py-20 bg-surface-alt border-b border-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 id="escapes-title" className="text-2xl sm:text-3xl font-extrabold text-ink">
              {messages.escapes.title}
            </h2>
            <p className="mt-2 text-muted leading-relaxed">{messages.escapes.subtitle}</p>
          </div>
          <Link
            to={`/${locale}#trips`}
            className="inline-flex min-h-[44px] items-center gap-1.5 self-start rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-ink hover:border-brand-600 transition-colors sm:self-auto"
          >
            <span>{messages.actions.viewAllTrips}</span>
          </Link>
        </div>

        <div className="mt-10 space-y-10">
          {categories.map(({ category, trips: categoryTrips }) => {
            const title = t(category.title);
            const subtitle = t(category.subtitle);
            return (
              <div key={category.id}>
                <div className="mb-4">
                  <h3
                    lang={title.isFallbackAr ? 'ar' : undefined}
                    dir={title.isFallbackAr ? 'rtl' : undefined}
                    className="text-xl font-extrabold text-ink"
                  >
                    {title.text}
                  </h3>
                  {subtitle.text && (
                    <p
                      lang={subtitle.isFallbackAr ? 'ar' : undefined}
                      dir={subtitle.isFallbackAr ? 'rtl' : undefined}
                      className="mt-1 text-sm text-muted"
                    >
                      {subtitle.text}
                    </p>
                  )}
                </div>

                <ul
                  aria-label={messages.escapes.categoryAria.replace('{category}', title.text)}
                  className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-4"
                >
                  {categoryTrips.map((trip) => (
                    <li
                      key={trip.id}
                      className="min-w-[82%] snap-start sm:min-w-[46%] md:min-w-0"
                    >
                      <EscapeCard trip={trip} />
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
