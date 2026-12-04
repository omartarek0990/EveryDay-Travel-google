import React, { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, CalendarDays, MapPin } from 'lucide-react';
import { useI18n } from '../../components/I18nProvider';
import { usePublicData } from '../../components/PublicDataContext';
import { PublicLayout } from '../../components/public/PublicLayout';
import { SeoHead } from '../../components/public/SeoHead';
import { TripCard } from '../../components/public/TripCard';
import { ResilientImage } from '../../components/ResilientImage';
import { destinationGuides, getDestinationGuide } from '../../data/destinationGuides';
import {
  buildDestinationJsonLd,
  buildDestinationSeo,
  buildGalleryAlt,
} from '../../shared/seo';
import type { ImageRecord, TripCardData } from '../../shared/types';
import { NotFoundPage } from './NotFoundPage';

interface GalleryTile {
  id: string;
  image: ImageRecord;
  alt: string;
  caption?: string;
}

export function DestinationPage() {
  const { slug } = useParams<{ slug: string }>();
  const { locale, dir, messages, t } = useI18n();
  const { data, loading } = usePublicData();

  const guide = slug ? getDestinationGuide(slug) : null;

  const destinationTrips = useMemo<TripCardData[]>(() => {
    if (!data || !guide) return [];
    const related = new Set(guide.relatedTripSlugs ?? []);
    return data.trips
      .filter((trip) => trip.destination?.slug === guide.slug)
      .sort((a, b) => {
        const aRelated = related.has(a.slug) ? 0 : 1;
        const bRelated = related.has(b.slug) ? 0 : 1;
        return aRelated - bRelated;
      });
  }, [data, guide]);

  if (!guide) {
    return <NotFoundPage />;
  }

  if (loading || !data) {
    return (
      <PublicLayout>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-6">
          <div className="h-5 w-56 rounded bg-surface-alt" />
          <div className="h-10 w-2/3 rounded bg-surface-alt" />
          <div className="h-72 rounded-2xl bg-surface-alt" />
        </div>
      </PublicLayout>
    );
  }

  const name = t(guide.name);
  const summary = t(guide.summary);
  const description = t(guide.description);
  const bestTime = t(guide.bestTime);

  const galleryItems = data.gallery.items;
  const guideGallery = guide.galleryImageIds
    .map((id) => galleryItems.find((item) => item.id === id && item.image))
    .filter((item): item is NonNullable<typeof item> => Boolean(item?.image));

  const tripGallery = destinationTrips.flatMap((trip) => trip.images).filter((item) => item.image);

  const gallery: GalleryTile[] = [];
  const seenUrls = new Set<string>();

  for (const item of guideGallery) {
    const url = item.image?.url;
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    gallery.push({
      id: item.id,
      image: item.image as ImageRecord,
      alt: buildGalleryAlt(item.caption ? t(item.caption).text : null, locale, name.text),
      caption: item.caption ? t(item.caption).text : undefined,
    });
  }

  for (const item of tripGallery) {
    const url = item.image?.url;
    if (!url || seenUrls.has(url)) continue;
    seenUrls.add(url);
    gallery.push({
      id: item.id,
      image: item.image as ImageRecord,
      alt: buildGalleryAlt(null, locale, name.text),
    });
  }

  const pagePath = `/${locale}/destinations/${guide.slug}`;
  const coverImage = gallery[0]?.image ?? null;
  const coverAlt = gallery[0]?.alt ?? buildGalleryAlt(null, locale, name.text);
  const otherGuides = destinationGuides.filter((item) => item.slug !== guide.slug);

  const seo = buildDestinationSeo(guide, {
    locale,
    brand: t(data.settings.companyName).text,
    origin: typeof window !== 'undefined' ? window.location.origin : '',
    path: pagePath,
    imageUrl: coverImage?.url ?? null,
    tripCount: destinationTrips.length,
  });

  const jsonLd = buildDestinationJsonLd(guide, {
    locale,
    brand: t(data.settings.companyName).text,
    origin: typeof window !== 'undefined' ? window.location.origin : '',
    path: pagePath,
    imageUrl: coverImage?.url ?? null,
    trips: destinationTrips.map((trip) => ({
      name: t(trip.title).text,
      url: `${typeof window !== 'undefined' ? window.location.origin : ''}/${locale}/trips/${trip.slug}`,
      priceAmount: trip.priceAmount,
    })),
  });

  return (
    <PublicLayout>
      <SeoHead
        title={seo.title}
        titleIsComplete
        description={seo.description}
        imageUrl={coverImage?.url ?? null}
        imageAlt={coverImage ? coverAlt : undefined}
        canonicalPath={pagePath}
        jsonLd={jsonLd}
      />

      <article className="py-8 sm:py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <nav
            aria-label={messages.destinations.title}
            className="flex flex-wrap items-center gap-2 text-sm text-muted mb-6"
          >
            <Link to={`/${locale}`} className="hover:text-brand-600 transition-colors">
              {messages.nav.home}
            </Link>
            <span aria-hidden="true">/</span>
            <Link to={`/${locale}#trips`} className="hover:text-brand-600 transition-colors">
              {messages.nav.trips}
            </Link>
            <span aria-hidden="true">/</span>
            <span className="font-medium text-ink">{name.text}</span>
          </nav>

          <header className="max-w-3xl">
            <p className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
              <MapPin className="h-4 w-4" aria-hidden="true" />
              <span>{messages.destinations.travelGuide}</span>
            </p>
            <h1
              lang={name.isFallbackAr ? 'ar' : undefined}
              dir={name.isFallbackAr ? 'rtl' : undefined}
              className="mt-3 text-3xl sm:text-4xl font-extrabold text-ink leading-tight [text-wrap:balance]"
            >
              {name.text}
            </h1>
            <p
              lang={summary.isFallbackAr ? 'ar' : undefined}
              dir={summary.isFallbackAr ? 'rtl' : undefined}
              className="mt-4 text-base sm:text-lg text-ink/90 leading-relaxed"
            >
              {summary.text}
            </p>
          </header>

          {coverImage && (
            <div className="mt-8 overflow-hidden rounded-2xl border border-border bg-surface-alt">
              <ResilientImage
                image={coverImage}
                alt={coverAlt}
                loading="eager"
                sizes="(min-width: 1024px) 1100px, 100vw"
                maxWidth={1600}
                className="h-auto w-full object-cover"
              />
            </div>
          )}

          <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-12">
            <div className="space-y-8 lg:col-span-8">
              <section>
                <h2 className="text-xl sm:text-2xl font-extrabold text-ink">
                  {messages.destinations.bestTime}
                </h2>
                <p
                  lang={bestTime.isFallbackAr ? 'ar' : undefined}
                  dir={bestTime.isFallbackAr ? 'rtl' : undefined}
                  className="mt-3 flex items-start gap-2 text-base text-ink/90 leading-relaxed"
                >
                  <CalendarDays className="mt-1 h-4 w-4 shrink-0 text-brand-600" aria-hidden="true" />
                  <span>{bestTime.text}</span>
                </p>
              </section>

              <section>
                <h2 className="text-xl sm:text-2xl font-extrabold text-ink">
                  {messages.destinations.travelGuide}
                </h2>
                <div
                  lang={description.isFallbackAr ? 'ar' : undefined}
                  dir={description.isFallbackAr ? 'rtl' : undefined}
                  className="mt-3 space-y-4 text-base text-ink/90 leading-relaxed"
                >
                  {description.text.split('\n').map((paragraph, index) =>
                    paragraph.trim() ? <p key={index}>{paragraph}</p> : null
                  )}
                </div>
              </section>

              {guide.highlights.length > 0 && (
                <section>
                  <h2 className="text-xl sm:text-2xl font-extrabold text-ink">
                    {messages.trip.featuresTitle}
                  </h2>
                  <ul className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                    {guide.highlights.map((highlight, index) => {
                      const item = t(highlight);
                      return (
                        <li
                          key={index}
                          lang={item.isFallbackAr ? 'ar' : undefined}
                          dir={item.isFallbackAr ? 'rtl' : undefined}
                          className="rounded-xl border border-border bg-surface-alt px-4 py-3 text-sm font-medium text-ink"
                        >
                          {item.text}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              )}
            </div>

            <aside className="lg:col-span-4">
              <div className="rounded-2xl border border-border bg-surface-alt p-6 lg:sticky lg:top-28">
                <h2 className="text-lg font-extrabold text-ink">
                  {messages.destinations.exploreOther}
                </h2>
                <ul className="mt-4 space-y-2">
                  {otherGuides.map((other) => {
                    const otherName = t(other.name);
                    return (
                      <li key={other.slug}>
                        <Link
                          to={`/${locale}/destinations/${other.slug}`}
                          className="inline-flex min-h-[44px] items-center gap-1.5 text-sm font-semibold text-brand-700 hover:text-brand-600 hover:underline underline-offset-4"
                        >
                          <span>{otherName.text}</span>
                          {dir === 'rtl' ? (
                            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ArrowRight className="h-4 w-4" aria-hidden="true" />
                          )}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
                <Link
                  to={`/${locale}#trips`}
                  className="mt-5 inline-flex min-h-[44px] w-full items-center justify-center rounded-xl bg-brand-600 px-4 text-sm font-semibold text-white hover:bg-brand-700 transition-colors"
                >
                  {messages.destinations.backToTrips}
                </Link>
              </div>
            </aside>
          </div>

          <section className="mt-14" aria-labelledby="destination-trips">
            <h2 id="destination-trips" className="text-2xl font-extrabold text-ink">
              {messages.destinations.availableTrips}
            </h2>
            {destinationTrips.length === 0 ? (
              <p className="mt-4 rounded-2xl border border-border bg-surface-alt p-6 text-muted">
                {messages.destinations.noTrips}{' '}
                <Link
                  to={`/${locale}#contact`}
                  className="font-semibold text-brand-700 underline underline-offset-4"
                >
                  {messages.actions.contactUs}
                </Link>
              </p>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                {destinationTrips.map((trip) => (
                  <TripCard key={trip.id} trip={trip} settings={data.settings} />
                ))}
              </div>
            )}
          </section>

          {gallery.length > 0 && (
            <section className="mt-14" aria-labelledby="destination-gallery">
              <h2 id="destination-gallery" className="text-2xl font-extrabold text-ink">
                {messages.destinations.relatedGallery}
              </h2>
              <ul className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                {gallery.slice(0, 8).map((tile) => (
                  <li
                    key={tile.id}
                    className="overflow-hidden rounded-xl border border-border bg-surface-alt"
                  >
                    <ResilientImage
                      image={tile.image}
                      alt={tile.alt}
                      loading="lazy"
                      sizes="(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw"
                      maxWidth={1200}
                      className="aspect-[4/3] w-full object-cover"
                    />
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </article>
    </PublicLayout>
  );
}
