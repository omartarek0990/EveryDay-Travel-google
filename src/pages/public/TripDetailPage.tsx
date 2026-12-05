import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BedDouble, Check, Clock, HelpCircle, Mail, MapPin, X } from 'lucide-react';
import { useI18n } from '../../components/I18nProvider';
import { readInjectedTrip, usePublicData } from '../../components/PublicDataContext';
import { Lightbox, type LightboxItem } from '../../components/public/Lightbox';
import { PublicLayout } from '../../components/public/PublicLayout';
import { SeoHead } from '../../components/public/SeoHead';
import { TripCard } from '../../components/public/TripCard';
import { WhatsAppIcon } from '../../components/public/WhatsAppIcon';
import { ResilientImage } from '../../components/ResilientImage';
import {
  buildWhatsAppUrl,
  formatCurrencyEGP,
  formatDaysCount,
  formatTripPrice,
  formatWesternNumber,
} from '../../shared/format';
import {
  buildTripImageAlt,
  buildTripJsonLd,
  buildTripSeo,
} from '../../shared/seo';
import { getTripEditorial } from '../../data/tripEditorial';
import type { TripWithRelations } from '../../shared/types';
import { useHideAppLoader } from '../../lib/appLoader';
import { publishGuideTrip } from '../../lib/guide/tripBridge';
import { NotFoundPage } from './NotFoundPage';

export function TripDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale, dir, messages, t } = useI18n();
  const { data, loading } = usePublicData();
  const [activePhotoIdx, setActivePhotoIdx] = useState(0);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);
  const [showStickyCta, setShowStickyCta] = useState(false);
  const stickySentinelRef = useRef<HTMLDivElement | null>(null);

  // The trip is injected into the HTML for direct visits; client-side navigation
  // falls back to GET /api/public/trips/:slug.
  const [trip, setTrip] = useState<TripWithRelations | null>(() => readInjectedTrip(slug));
  const [tripStatus, setTripStatus] = useState<'ready' | 'loading' | 'missing'>(() =>
    readInjectedTrip(slug) ? 'ready' : 'loading'
  );

  useEffect(() => {
    const injected = readInjectedTrip(slug);
    if (injected) {
      setTrip(injected);
      setTripStatus('ready');
      return;
    }
    if (!slug) {
      setTrip(null);
      setTripStatus('missing');
      return;
    }
    let cancelled = false;
    setTripStatus('loading');
    fetch(`/api/public/trips/${encodeURIComponent(slug)}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((json: { trip: TripWithRelations }) => {
        if (cancelled) return;
        setTrip(json.trip);
        setTripStatus('ready');
      })
      .catch(() => {
        if (cancelled) return;
        setTrip(null);
        setTripStatus('missing');
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  // The mobile bottom CTA only appears once the visitor has scrolled past the
  // hero/gallery and the price card, never on first paint. A scroll listener is
  // used instead of an IntersectionObserver because the sentinel starts below
  // the viewport: its intersection state never changes unless it is visible.
  useEffect(() => {
    const update = () => {
      const sentinel = stickySentinelRef.current;
      if (!sentinel) {
        setShowStickyCta(false);
        return;
      }
      setShowStickyCta(sentinel.getBoundingClientRect().top < 0);
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [tripStatus, loading, data]);

  const similarTrips = useMemo(() => {
    if (!data || !trip) return [];
    const destinationSlug = trip.destination?.slug;
    if (!destinationSlug) return [];
    return data.trips
      .filter((tr) => tr.id !== trip.id && tr.destination?.slug === destinationSlug)
      .slice(0, 3);
  }, [data, trip]);

  // Loader: released once the trip content is ready (or definitively missing).
  useHideAppLoader(!loading && Boolean(data) && tripStatus !== 'loading');

  // Hand the trip to the lazy guide without any extra network request.
  useEffect(() => {
    publishGuideTrip(trip);
    return () => publishGuideTrip(null);
  }, [trip]);

  if (loading || !data || tripStatus === 'loading') {
    return (
      <PublicLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
          <div className="h-[420px] rounded-2xl bg-surface-alt animate-pulse" />
          <div className="h-10 w-2/3 bg-surface-alt rounded-lg animate-pulse" />
        </div>
      </PublicLayout>
    );
  }

  if (!trip) {
    return <NotFoundPage />;
  }

  const title = t(trip.title);
  const tagline = t(trip.tagline);
  const description = t(trip.description);
  const destName = trip.destination ? t(trip.destination.name) : null;
  const badge = trip.badge ? t(trip.badge) : null;
  const editorial = getTripEditorial(trip.slug);
  const overviewExtra = editorial.overviewExtra ? t(editorial.overviewExtra) : null;

  const pagePath = `/${locale}/trips/${trip.slug}`;
  const pageUrl = typeof window !== 'undefined' ? window.location.href : pagePath;
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const destinationPath = trip.destination
    ? `/${locale}/destinations/${trip.destination.slug}`
    : null;

  const whatsappUrl = data.settings.whatsapp
    ? buildWhatsAppUrl(
        data.settings.whatsapp,
        t(data.settings.whatsappMessage).text,
        title.text,
        pageUrl
      )
    : null;

  const priceText = formatTripPrice(
    {
      priceAmount: trip.priceAmount,
      pricePrefix: trip.pricePrefix,
      priceUnit: trip.priceUnit,
    },
    locale,
    {
      startingFrom: messages.trip.startingFrom,
      perPerson: messages.trip.perPerson,
      perTrip: messages.trip.perTrip,
      contactForPrice: messages.trip.contactForPrice,
    }
  );

  const priceValue =
    trip.priceAmount === null
      ? messages.trip.contactForPrice
      : formatCurrencyEGP(trip.priceAmount, locale);
  const pricePrefixLabel =
    trip.pricePrefix === 'STARTING_FROM' ? messages.trip.startingFrom : messages.trip.price;
  const seatsLeft = trip.seatsLeft ?? editorial.seatsLeft ?? null;

  const lightboxItems: LightboxItem[] = trip.images.map((ti, index) => ({
    url: ti.image?.url || '',
    alt: buildTripImageAlt(trip, locale, index),
    image: ti.image,
  }));

  const currentImg = trip.images[activePhotoIdx]?.image || trip.images[0]?.image;

  const seo = buildTripSeo(trip, {
    locale,
    brand: t(data.settings.companyName).text,
    origin,
    path: pagePath,
  });

  const tripJsonLd = buildTripJsonLd(trip, {
    locale,
    brand: t(data.settings.companyName).text,
    origin,
    path: pagePath,
  });

  const inquiryEmail = data.settings.email?.trim();
  const inquirySubject =
    locale === 'ar' ? `استفسار عن حجز: ${title.text}` : `Booking inquiry: ${title.text}`;
  const inquiryBody =
    locale === 'ar'
      ? `مرحباً، أرغب في الاستفسار عن حجز رحلة ${title.text}.\n${pageUrl}`
      : `Hello, I would like to ask about booking ${title.text}.\n${pageUrl}`;
  const mailtoHref = inquiryEmail
    ? `mailto:${inquiryEmail}?subject=${encodeURIComponent(inquirySubject)}&body=${encodeURIComponent(
        inquiryBody
      )}`
    : null;

  const bookingHref = whatsappUrl ?? mailtoHref ?? `/${locale}#contact`;
  const bookingIsWhatsApp = Boolean(whatsappUrl);
  const bookingIsExternal = Boolean(whatsappUrl || mailtoHref);

  const bookingIcon = (className: string) =>
    bookingIsWhatsApp ? (
      <WhatsAppIcon className={className} aria-hidden="true" />
    ) : mailtoHref ? (
      <Mail className={className} aria-hidden="true" />
    ) : null;

  const bookingButton = (className: string) =>
    bookingIsExternal ? (
      <a
        href={bookingHref}
        target={bookingIsWhatsApp ? '_blank' : undefined}
        rel={bookingIsWhatsApp ? 'noopener noreferrer' : undefined}
        className={className}
      >
        {bookingIcon('h-5 w-5 shrink-0')}
        <span>{messages.trip.reserveSpot}</span>
      </a>
    ) : (
      <Link to={bookingHref} className={className}>
        <span>{messages.trip.reserveSpot}</span>
      </Link>
    );

  return (
    <PublicLayout hideFloatingWhatsApp>
      <SeoHead
        title={seo.title}
        titleIsComplete
        description={seo.description}
        imageUrl={trip.images[0]?.image?.url}
        imageAlt={buildTripImageAlt(trip, locale)}
        canonicalPath={pagePath}
        ogType="article"
        jsonLd={tripJsonLd}
      />

      <article className="pt-8 pb-28 sm:pt-12 lg:pb-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          {/* Breadcrumb */}
          <div className="flex flex-wrap items-center gap-2 text-sm text-muted mb-6">
            <Link to={`/${locale}`} className="hover:text-brand-600 transition-colors">
              {messages.nav.home}
            </Link>
            <span aria-hidden="true">/</span>
            <Link to={`/${locale}#trips`} className="hover:text-brand-600 transition-colors">
              {messages.nav.trips}
            </Link>
            {destName?.text && (
              <>
                <span aria-hidden="true">/</span>
                <Link
                  to={destinationPath ?? `/${locale}#trips`}
                  className="hover:text-brand-600 transition-colors"
                >
                  {destName.text}
                </Link>
              </>
            )}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10">
            {/* Gallery Column */}
            <div className="lg:col-span-7 space-y-3">
              <button
                type="button"
                onClick={() => setLightboxIdx(activePhotoIdx)}
                aria-label={
                  locale === 'ar'
                    ? `عرض صورة ${title.text} بالحجم الكامل`
                    : `View a full-size photo of ${title.text}`
                }
                className="relative w-full aspect-[4/3] rounded-2xl overflow-hidden bg-surface-alt border border-border block group text-start"
              >
                <ResilientImage
                  image={currentImg}
                  alt={buildTripImageAlt(trip, locale, activePhotoIdx)}
                  loading="eager"
                  sizes="(min-width: 1024px) 58vw, 100vw"
                  maxWidth={1600}
                  className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.01]"
                />
                {badge?.text && (
                  <span
                    lang={badge.isFallbackAr ? 'ar' : undefined}
                    dir={badge.isFallbackAr ? 'rtl' : undefined}
                    className="absolute top-4 start-4 px-3 py-1 rounded-md bg-brand-600 text-white text-xs font-semibold"
                  >
                    {badge.text}
                  </span>
                )}
              </button>

              {trip.images.length > 1 && (
                <div className="grid grid-cols-4 sm:grid-cols-5 gap-2.5">
                  {trip.images.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setActivePhotoIdx(idx)}
                      className={`aspect-[4/3] rounded-xl overflow-hidden border-2 transition-all ${
                        idx === activePhotoIdx
                          ? 'border-brand-600'
                          : 'border-transparent opacity-75 hover:opacity-100'
                      }`}
                    >
                      <ResilientImage
                        image={item.image}
                        alt={buildTripImageAlt(trip, locale, idx)}
                        sizes="20vw"
                        maxWidth={480}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Summary Column */}
            <div className="lg:col-span-5">
              <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 lg:sticky lg:top-24 space-y-6">
                <div>
                  <div className="flex flex-wrap items-center gap-3 text-sm text-muted mb-2">
                    {destName?.text && (
                      <Link
                        to={destinationPath ?? `/${locale}#trips`}
                        className="inline-flex items-center gap-1.5 font-medium text-brand-700 hover:text-brand-600"
                      >
                        <MapPin className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{destName.text}</span>
                      </Link>
                    )}
                    {destName?.text && trip.durationDays && <span aria-hidden="true">·</span>}
                    {trip.durationDays && (
                      <span className="inline-flex items-center gap-1.5 tabular-nums">
                        <Clock className="w-4 h-4 shrink-0" aria-hidden="true" />
                        <span>{formatDaysCount(trip.durationDays, locale)}</span>
                      </span>
                    )}
                  </div>

                  <h1
                    lang={title.isFallbackAr ? 'ar' : undefined}
                    dir={title.isFallbackAr ? 'rtl' : undefined}
                    className="text-2xl sm:text-3xl font-extrabold text-ink leading-tight [text-wrap:balance]"
                  >
                    {title.text}
                  </h1>

                  {tagline.text && (
                    <p
                      lang={tagline.isFallbackAr ? 'ar' : undefined}
                      dir={tagline.isFallbackAr ? 'rtl' : undefined}
                      className="mt-3 text-base italic text-muted leading-relaxed"
                    >
                      {tagline.text}
                    </p>
                  )}
                </div>

                {/* Price Block */}
                <div className="rounded-xl bg-surface-alt border border-border p-4">
                  <span className="text-xl sm:text-2xl font-extrabold text-ink tabular-nums">
                    {priceText}
                  </span>
                  {seatsLeft !== null && seatsLeft > 0 && (
                    <p className="mt-2 inline-flex items-center gap-1.5 rounded-md bg-brand-100 px-2.5 py-1 text-xs font-bold text-brand-700">
                      <span>
                        {messages.trip.seatsLeftLabel.replace(
                          '{count}',
                          formatWesternNumber(seatsLeft, locale)
                        )}
                      </span>
                    </p>
                  )}
                </div>

                {/* Included */}
                {trip.features.length > 0 && (
                  <div>
                    <h2 className="text-sm font-bold text-ink mb-3">{messages.trip.included}</h2>
                    <ul className="space-y-2.5">
                      {trip.features.map((feat, idx) => {
                        const f = t(feat);
                        if (!f.text) return null;
                        return (
                          <li
                            key={idx}
                            lang={f.isFallbackAr ? 'ar' : undefined}
                            dir={f.isFallbackAr ? 'rtl' : undefined}
                            className="flex items-start gap-2.5 text-sm text-ink"
                          >
                            <Check className="w-4 h-4 text-brand-600 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{f.text}</span>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                )}

                {/* Desktop booking CTA */}
                <div className="hidden pt-2 lg:block">
                  {bookingButton(
                    'w-full inline-flex min-h-[44px] items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-brand-600 hover:bg-brand-700 text-white font-semibold transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600'
                  )}
                </div>
              </div>
            </div>
          </div>

          <div ref={stickySentinelRef} aria-hidden="true" className="h-px" />

          {/* Main content */}
          <div className="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-7 space-y-12">
              {description.text && (
                <section aria-labelledby="trip-overview">
                  <h2
                    id="trip-overview"
                    className="text-xl sm:text-2xl font-extrabold text-ink mb-4"
                  >
                    {messages.trip.overview}
                  </h2>
                  <div
                    lang={description.isFallbackAr ? 'ar' : undefined}
                    dir={description.isFallbackAr ? 'rtl' : undefined}
                    className="space-y-3 text-base text-ink/90 leading-relaxed whitespace-pre-line"
                  >
                    <p>{description.text}</p>
                    {overviewExtra?.text && (
                      <p
                        lang={overviewExtra.isFallbackAr ? 'ar' : undefined}
                        dir={overviewExtra.isFallbackAr ? 'rtl' : undefined}
                      >
                        {overviewExtra.text}
                      </p>
                    )}
                  </div>
                </section>
              )}

              {trip.itinerary.length > 0 && (
                <section aria-labelledby="trip-itinerary">
                  <h2
                    id="trip-itinerary"
                    className="text-xl sm:text-2xl font-extrabold text-ink mb-6"
                  >
                    {messages.trip.itinerary}
                  </h2>
                  <ol className="space-y-4">
                    {trip.itinerary.map((day, idx) => {
                      const dTitle = t(day.title);
                      const dDesc = t(day.description);
                      return (
                        <li
                          key={day.id}
                          className="rounded-2xl border border-border bg-surface p-5 sm:p-6"
                        >
                          <div className="flex items-center gap-3 mb-2">
                            <span className="px-2.5 py-1 rounded-md bg-brand-100 text-brand-700 text-xs font-bold tabular-nums">
                              {messages.trip.dayLabel} {formatWesternNumber(idx + 1, locale)}
                            </span>
                            <h3
                              lang={dTitle.isFallbackAr ? 'ar' : undefined}
                              dir={dTitle.isFallbackAr ? 'rtl' : undefined}
                              className="text-base sm:text-lg font-bold text-ink"
                            >
                              {dTitle.text}
                            </h3>
                          </div>
                          {dDesc.text && (
                            <p
                              lang={dDesc.isFallbackAr ? 'ar' : undefined}
                              dir={dDesc.isFallbackAr ? 'rtl' : undefined}
                              className="text-sm sm:text-base text-muted leading-relaxed whitespace-pre-line"
                            >
                              {dDesc.text}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              )}

              {trip.optionalActivities.length > 0 && (
                <section aria-labelledby="trip-optional">
                  <h2
                    id="trip-optional"
                    className="text-xl sm:text-2xl font-extrabold text-ink mb-6"
                  >
                    {messages.trip.optionalActivities}
                  </h2>
                  <div className="space-y-4">
                    {trip.optionalActivities.map((act) => {
                      const aTitle = t(act.title);
                      const aDesc = t(act.description);
                      const isFree = act.pricing === 'FREE';
                      const priceLabel = isFree
                        ? messages.trip.free
                        : act.priceAmount
                          ? `${messages.trip.extraCost} · ${formatCurrencyEGP(act.priceAmount, locale)}`
                          : messages.trip.extraCost;

                      return (
                        <div
                          key={act.id}
                          className="rounded-2xl border border-border bg-surface-alt p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div>
                            <h3
                              lang={aTitle.isFallbackAr ? 'ar' : undefined}
                              dir={aTitle.isFallbackAr ? 'rtl' : undefined}
                              className="text-base font-bold text-ink"
                            >
                              {aTitle.text}
                            </h3>
                            {aDesc.text && (
                              <p
                                lang={aDesc.isFallbackAr ? 'ar' : undefined}
                                dir={aDesc.isFallbackAr ? 'rtl' : undefined}
                                className="mt-1 text-sm text-muted whitespace-pre-line"
                              >
                                {aDesc.text}
                              </p>
                            )}
                          </div>

                          <span
                            className={`px-3 py-1 rounded-md text-xs font-bold whitespace-nowrap shrink-0 self-start sm:self-center tabular-nums ${
                              isFree
                                ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                : 'bg-brand-100 text-brand-700'
                            }`}
                          >
                            {priceLabel}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}

              <section aria-labelledby="trip-not-included">
                <h2
                  id="trip-not-included"
                  className="text-xl sm:text-2xl font-extrabold text-ink mb-4"
                >
                  {messages.trip.notIncluded}
                </h2>
                <ul className="space-y-2.5">
                  {editorial.notIncluded.map((item, index) => {
                    const text = t(item);
                    return (
                      <li
                        key={index}
                        lang={text.isFallbackAr ? 'ar' : undefined}
                        dir={text.isFallbackAr ? 'rtl' : undefined}
                        className="flex items-start gap-2.5 text-sm sm:text-base text-ink/90"
                      >
                        <X className="mt-0.5 h-4 w-4 shrink-0 text-muted" aria-hidden="true" />
                        <span>{text.text}</span>
                      </li>
                    );
                  })}
                </ul>
              </section>

              <section aria-labelledby="trip-accommodation">
                <h2
                  id="trip-accommodation"
                  className="text-xl sm:text-2xl font-extrabold text-ink mb-4"
                >
                  {messages.trip.accommodation}
                </h2>
                <p className="flex items-start gap-2.5 text-base text-ink/90 leading-relaxed">
                  <BedDouble className="mt-1 h-5 w-5 shrink-0 text-brand-600" aria-hidden="true" />
                  <span>{t(editorial.accommodation).text}</span>
                </p>
              </section>

              <section aria-labelledby="trip-faq">
                <h2 id="trip-faq" className="text-xl sm:text-2xl font-extrabold text-ink mb-4">
                  {messages.trip.faq}
                </h2>
                <div className="space-y-3">
                  {editorial.faq.map((item, index) => {
                    const question = t(item.question);
                    const answer = t(item.answer);
                    return (
                      <details
                        key={index}
                        className="group rounded-2xl border border-border bg-surface p-5"
                      >
                        <summary className="flex min-h-[44px] cursor-pointer list-none items-center justify-between gap-4 text-base font-bold text-ink">
                          <span
                            lang={question.isFallbackAr ? 'ar' : undefined}
                            dir={question.isFallbackAr ? 'rtl' : undefined}
                          >
                            {question.text}
                          </span>
                          <HelpCircle
                            className="h-5 w-5 shrink-0 text-brand-600"
                            aria-hidden="true"
                          />
                        </summary>
                        <p
                          lang={answer.isFallbackAr ? 'ar' : undefined}
                          dir={answer.isFallbackAr ? 'rtl' : undefined}
                          className="mt-3 text-sm sm:text-base text-muted leading-relaxed"
                        >
                          {answer.text}
                        </p>
                      </details>
                    );
                  })}
                </div>
              </section>

              <section
                aria-labelledby="trip-booking"
                className="rounded-2xl border border-border bg-surface-alt p-6 sm:p-8"
              >
                <h2 id="trip-booking" className="text-xl sm:text-2xl font-extrabold text-ink">
                  {messages.trip.booking}
                </h2>
                <p className="mt-2 text-sm sm:text-base text-muted leading-relaxed">
                  {messages.trip.bookingNote}
                </p>
                <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-center">
                  {bookingButton(
                    'inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-brand-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600'
                  )}
                  {destinationPath && destName?.text && (
                    <Link
                      to={destinationPath}
                      className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-border bg-surface px-5 py-3 text-sm font-semibold text-ink transition-colors hover:border-brand-600"
                    >
                      <span>
                        {messages.trip.visitDestinationGuide.replace(
                          '{destination}',
                          destName.text
                        )}
                      </span>
                    </Link>
                  )}
                </div>
              </section>
            </div>

            <aside className="lg:col-span-5">
              <div className="rounded-2xl border border-border bg-surface p-6 lg:sticky lg:top-28">
                <h2 className="text-lg font-extrabold text-ink">
                  {messages.escapes.title}
                </h2>
                <p className="mt-2 text-sm text-muted leading-relaxed">
                  {messages.escapes.subtitle}
                </p>
                <div className="mt-5 flex flex-wrap gap-2">
                  <Link
                    to={`/${locale}#trips`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-surface-alt px-4 text-sm font-semibold text-ink transition-colors hover:border-brand-600"
                  >
                    <span>{messages.actions.viewAllTrips}</span>
                    {dir === 'rtl' ? (
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    )}
                  </Link>
                  <Link
                    to={`/${locale}#trips`}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-border bg-surface-alt px-4 text-sm font-semibold text-ink transition-colors hover:border-brand-600"
                  >
                    <span>{messages.actions.viewAllTrips}</span>
                  </Link>
                </div>
              </div>
            </aside>
          </div>

          {/* Similar Trips */}
          {similarTrips.length > 0 && (
            <section className="mt-16 pt-12 border-t border-border">
              <h2 className="text-2xl font-extrabold text-ink mb-8">
                {messages.trip.similarTrips}
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {similarTrips.map((sim) => (
                  <TripCard key={sim.id} trip={sim} settings={data.settings} />
                ))}
              </div>
            </section>
          )}
        </div>
      </article>

      {/* Mobile sticky booking bar: hidden until the hero/price has scrolled by. */}
      {showStickyCta && (
        <div
          role="region"
          aria-label={messages.trip.booking}
          className="fixed inset-x-0 bottom-0 z-30 border-t border-border bg-surface/95 backdrop-blur-sm lg:hidden"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-muted">{pricePrefixLabel}</p>
              <p className="truncate text-sm font-extrabold text-ink tabular-nums">{priceValue}</p>
              <p className="text-[11px] text-muted">
                {trip.priceUnit === 'PER_PERSON'
                  ? messages.trip.perPerson
                  : trip.priceUnit === 'PER_TRIP'
                    ? messages.trip.perTrip
                    : ''}
                {seatsLeft !== null && seatsLeft > 0
                  ? ` · ${messages.trip.seatsLeftLabel.replace(
                      '{count}',
                      formatWesternNumber(seatsLeft, locale)
                    )}`
                  : ''}
              </p>
            </div>
            {bookingIsExternal ? (
              <a
                href={bookingHref}
                target={bookingIsWhatsApp ? '_blank' : undefined}
                rel={bookingIsWhatsApp ? 'noopener noreferrer' : undefined}
                className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                {bookingIcon('h-4 w-4 shrink-0')}
                <span>{messages.trip.reserveSpot}</span>
              </a>
            ) : (
              <Link
                to={bookingHref}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
              >
                {messages.trip.reserveSpot}
              </Link>
            )}
          </div>
        </div>
      )}

      <Lightbox
        items={lightboxItems}
        activeIndex={lightboxIdx}
        onClose={() => setLightboxIdx(null)}
        onChangeIndex={(i) => setLightboxIdx(i)}
      />
    </PublicLayout>
  );
}
