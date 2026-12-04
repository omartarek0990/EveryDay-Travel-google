import React, { Suspense, lazy, useEffect, useState } from 'react';
import { useI18n } from '../I18nProvider';
import { usePublicData } from '../PublicDataContext';
import { GalleryItem } from './GalleryItem';
import type { GalleryImageRecord, GalleryPagePayload } from '../../shared/types';
import type { LightboxItem } from './Lightbox';
import { buildGalleryAlt } from '../../shared/seo';

// Only downloaded when a visitor actually opens a photo.
const Lightbox = lazy(() => import('./Lightbox').then((module) => ({ default: module.Lightbox })));

const GALLERY_PAGE_SIZE = 9;

/**
 * Owns the gallery pagination and the lightbox state, so opening or closing a
 * photo never re-renders the rest of the home page.
 */
export function HomeGallery({
  items,
  total,
}: {
  items: GalleryImageRecord[];
  total: number;
}) {
  const { t, messages, locale } = useI18n();
  const { data } = usePublicData();
  const [all, setAll] = useState<GalleryImageRecord[]>(items);
  const [visibleCount, setVisibleCount] = useState(GALLERY_PAGE_SIZE);
  const [loadingMore, setLoadingMore] = useState(false);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  // Follow the server payload when it is revalidated in the background.
  useEffect(() => {
    setAll(items);
  }, [items]);

  const shown = all.slice(0, visibleCount);
  const hasMore = visibleCount < total;

  const loadMore = async () => {
    const target = Math.min(visibleCount + GALLERY_PAGE_SIZE, total);
    if (all.length < target) {
      setLoadingMore(true);
      try {
        const res = await fetch(`/api/public/gallery?offset=${all.length}&limit=${target - all.length}`);
        if (res.ok) {
          const page = (await res.json()) as GalleryPagePayload;
          setAll((previous) => [...previous, ...page.items]);
        }
      } catch {
        // Keep whatever is already rendered; the button stays available.
      } finally {
        setLoadingMore(false);
      }
    }
    setVisibleCount(target);
  };

  const lightboxItems: LightboxItem[] = all.map((item) => {
    const caption = item.caption ? t(item.caption) : null;
    return {
      url: item.image?.url || '',
      alt: buildGalleryAlt(caption?.text, locale),
      caption: caption?.text,
      captionIsFallbackAr: caption?.isFallbackAr,
      image: item.image ?? null,
    };
  });

  return (
    <>
      {/* Mosaic: fixed row height + per-tile spans. Mobile keeps two simple
          columns; the large tile spans both. */}
      <div className="grid auto-rows-[132px] grid-cols-2 gap-3 sm:auto-rows-[168px] sm:grid-cols-4 lg:auto-rows-[190px] lg:gap-4">
        {shown.map((item, idx) => (
          <GalleryItem
            key={item.id}
            item={item}
            index={idx}
            onOpen={() => setLightboxIdx(idx)}
          />
        ))}
      </div>

      {hasMore && (
        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => void loadMore()}
            disabled={loadingMore}
            className="inline-flex min-h-[44px] items-center px-6 py-3 rounded-xl border border-border bg-surface hover:bg-surface-alt text-ink font-semibold text-sm transition-colors disabled:opacity-60"
          >
            {messages.actions.showMore}
          </button>
        </div>
      )}

      {lightboxIdx !== null && (
        <Suspense fallback={null}>
          <Lightbox
            items={lightboxItems}
            activeIndex={lightboxIdx}
            onClose={() => setLightboxIdx(null)}
            onChangeIndex={(next) => setLightboxIdx(next)}
          />
        </Suspense>
      )}
    </>
  );
}
