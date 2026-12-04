import React, { useRef } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Star } from 'lucide-react';
import { useI18n } from '../I18nProvider';
import { usePublicData } from '../PublicDataContext';
import { ResilientImage } from '../ResilientImage';
import { formatStatValue } from '../../shared/seo';
import { travelerStories, trustStats } from '../../data/travelerStories';
import type { GalleryImageRecord } from '../../shared/types';

function resolvePhoto(
  galleryItems: GalleryImageRecord[],
  galleryImageId: string | null | undefined
): GalleryImageRecord | null {
  if (!galleryImageId) return null;
  return galleryItems.find((item) => item.id === galleryImageId && item.image) ?? null;
}

function Stars({
  rating,
  label,
}: {
  rating: number;
  label: string;
}) {
  return (
    <span role="img" aria-label={label} className="inline-flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          className={`h-4 w-4 ${star <= Math.round(rating) ? 'fill-brand-600 text-brand-600' : 'text-border'}`}
        />
      ))}
    </span>
  );
}

export function TravelersStories() {
  const { locale, dir, messages, t } = useI18n();
  const { data } = usePublicData();
  const railRef = useRef<HTMLUListElement | null>(null);

  const stats = trustStats.filter((stat) => stat.enabled && stat.value !== null);
  const galleryItems = data?.gallery.items ?? [];

  const scrollRail = (direction: -1 | 1) => {
    const rail = railRef.current;
    if (!rail) return;
    const distance = Math.min(rail.clientWidth * 0.85, 420);
    const amount = (dir === 'rtl' ? -1 : 1) * direction * distance;
    rail.scrollBy({ left: amount, behavior: 'smooth' });
  };

  if (travelerStories.length === 0) return null;

  return (
    <section
      id="stories"
      aria-labelledby="stories-title"
      className="cv-auto scroll-mt-20 md:scroll-mt-24 py-16 sm:py-24 bg-surface-alt border-y border-border"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 id="stories-title" className="text-2xl sm:text-3xl font-extrabold text-ink">
              {messages.stories.title}
            </h2>
            <p className="mt-2 text-muted leading-relaxed">{messages.stories.subtitle}</p>
          </div>

          <div className="flex items-center gap-2 md:hidden">
            <button
              type="button"
              onClick={() => scrollRail(-1)}
              aria-label={messages.actions.previous}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-ink hover:bg-brand-100 hover:text-brand-700 transition-colors"
            >
              {dir === 'rtl' ? <ArrowRight className="h-4 w-4" /> : <ArrowLeft className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => scrollRail(1)}
              aria-label={messages.actions.next}
              className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-ink hover:bg-brand-100 hover:text-brand-700 transition-colors"
            >
              {dir === 'rtl' ? <ArrowLeft className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {stats.length > 0 && (
          <dl className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-3">
            {stats.map((stat) => (
              <div
                key={stat.id}
                className="rounded-2xl border border-border bg-surface px-5 py-4 flex items-baseline gap-2"
              >
                <dt className="sr-only">{t(stat.label).text}</dt>
                <dd className="text-2xl font-extrabold text-ink tabular-nums">
                  {stat.value !== null && formatStatValue(stat.value, locale, stat.suffix ?? '')}
                  <span aria-hidden="true" className="ms-2 text-sm font-medium text-muted">
                    {t(stat.label).text}
                  </span>
                </dd>
              </div>
            ))}
          </dl>
        )}

        <ul
          ref={railRef}
          aria-label={messages.stories.carouselLabel}
          className="mt-8 flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:grid md:grid-cols-2 md:overflow-visible lg:grid-cols-3"
        >
          {travelerStories.map((story) => {
            const name = t(story.name);
            const quote = t(story.quote);
            const destination = story.destinationSlug
              ? data?.destinations.find((item) => item.slug === story.destinationSlug)
              : undefined;
            const destinationName = destination ? t(destination.name) : null;
            const photo = resolvePhoto(galleryItems, story.galleryImageId);
            const tripPath = story.tripSlug ? `/${locale}/trips/${story.tripSlug}` : null;
            const ratingLabel = messages.stories.ratingAria.replace(
              '{rating}',
              formatStatValue(story.rating, locale)
            );

            return (
              <li
                key={story.id}
                className="min-w-[82%] snap-start sm:min-w-[58%] md:min-w-0"
              >
                <article className="flex h-full flex-col rounded-2xl border border-border bg-surface p-5 sm:p-6 shadow-[0_1px_0_rgba(35,26,18,0.02)]">
                  <div className="flex items-center gap-3">
                    {photo ? (
                      <span className="h-11 w-11 shrink-0 overflow-hidden rounded-full border border-border">
                        <ResilientImage
                          image={photo.image}
                          alt={messages.stories.photoAlt.replace(
                            '{destination}',
                            destinationName?.text || (locale === 'ar' ? 'مصر' : 'Egypt')
                          )}
                          sizes="44px"
                          maxWidth={480}
                          className="h-full w-full object-cover"
                        />
                      </span>
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 text-base font-extrabold text-brand-700"
                      >
                        {name.text.trim().charAt(0)}
                      </span>
                    )}

                    <div className="min-w-0">
                      <p
                        lang={name.isFallbackAr ? 'ar' : undefined}
                        dir={name.isFallbackAr ? 'rtl' : undefined}
                        className="text-sm font-bold text-ink"
                      >
                        {name.text}
                      </p>
                      {destinationName?.text && (
                        <p
                          lang={destinationName.isFallbackAr ? 'ar' : undefined}
                          dir={destinationName.isFallbackAr ? 'rtl' : undefined}
                          className="text-xs text-muted"
                        >
                          {destinationName.text}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <Stars rating={story.rating} label={ratingLabel} />
                    <span className="text-xs font-semibold text-muted tabular-nums">
                      {formatStatValue(story.rating, locale)}/5
                    </span>
                  </div>

                  <blockquote className="mt-3 flex-1 text-sm leading-relaxed text-ink/90">
                    <p
                      lang={quote.isFallbackAr ? 'ar' : undefined}
                      dir={quote.isFallbackAr ? 'rtl' : undefined}
                    >
                      “{quote.text}”
                    </p>
                  </blockquote>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                    {story.date ? (
                      <time>{t(story.date).text}</time>
                    ) : (
                      <span aria-hidden="true" />
                    )}
                    {tripPath && (
                      <Link
                        to={tripPath}
                        className="font-semibold text-brand-700 hover:text-brand-600 underline underline-offset-4"
                      >
                        {messages.stories.viewTrip}
                      </Link>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
        </ul>

        <p className="mt-4 text-xs text-muted">{messages.stories.disclaimer}</p>
      </div>
    </section>
  );
}
