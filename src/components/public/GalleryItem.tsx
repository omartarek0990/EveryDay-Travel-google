import React from 'react';
import { ResilientImage } from '../ResilientImage';
import { useI18n } from '../I18nProvider';
import type { GalleryImageRecord } from '../../shared/types';
import { buildGalleryAlt } from '../../shared/seo';

/**
 * One mosaic tile. The caption stays visible on touch devices and brightens on
 * hover/focus on desktop, so the information never depends on hover alone.
 *
 * Pattern (per 6 tiles): one large tile, one wide tile, two small, two wide.
 */
export function gallerySpanClass(index: number): string {
  const slot = index % 6;
  if (slot === 0) return 'col-span-2 row-span-2';
  if (slot === 1 || slot === 4 || slot === 5) return 'col-span-2';
  return 'col-span-1';
}

export function GalleryItem({
  item,
  index,
  onOpen,
}: {
  item: GalleryImageRecord;
  index: number;
  onOpen: () => void;
}) {
  const { t, locale } = useI18n();
  const caption = item.caption ? t(item.caption) : null;
  // Captions are editorial rather than required in the dashboard. Images still
  // need useful, localized text when one has not been supplied yet.
  const label = buildGalleryAlt(caption?.text, locale);

  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={label || undefined}
      className={`group relative h-full w-full overflow-hidden rounded-2xl border border-border bg-surface-alt text-start transition-shadow duration-200 hover:shadow-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 ${gallerySpanClass(index)}`}
    >
      <ResilientImage
        image={item.image}
        alt={label}
        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
        maxWidth={1200}
        className="h-full w-full object-cover transition-transform duration-200 ease-out group-hover:scale-[1.03]"
      />

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/15 to-transparent opacity-90 transition-opacity duration-200 group-hover:opacity-100"
      />

      {label && (
        <span className="pointer-events-none absolute inset-x-0 bottom-0 p-3 sm:p-4">
          <span
            lang={caption?.isFallbackAr ? 'ar' : undefined}
            dir={caption?.isFallbackAr ? 'rtl' : undefined}
            className="block text-xs font-medium leading-snug text-white/90 line-clamp-2 transition-colors duration-200 group-hover:text-white sm:text-sm"
          >
            {label}
          </span>
        </span>
      )}
    </button>
  );
}
