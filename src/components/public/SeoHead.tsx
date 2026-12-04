import { useEffect } from 'react';
import { useI18n } from '../I18nProvider';
import { usePublicData } from '../PublicDataContext';

/**
 * Client-side head manager. The server also injects these tags in the HTML
 * shell, so crawlers and social previews get correct metadata before React
 * hydrates; this keeps them in sync during client-side navigation.
 */
export function SeoHead({
  title,
  description,
  imageUrl,
  imageAlt,
  jsonLd,
  canonicalPath,
  titleIsComplete = false,
  ogType = 'website',
  noIndex = false,
}: {
  title?: string;
  description?: string;
  imageUrl?: string | null;
  imageAlt?: string;
  jsonLd?: Record<string, unknown> | null;
  /** Locale-prefixed path, e.g. `/en/trips/dahab-red-sea-escape`. */
  canonicalPath?: string;
  /** When true, `title` is used exactly as supplied instead of appending the site title. */
  titleIsComplete?: boolean;
  ogType?: 'website' | 'article';
  /** Ask crawlers not to index this page (not-found and error screens). */
  noIndex?: boolean;
}) {
  const { locale, t } = useI18n();
  const { data } = usePublicData();

  useEffect(() => {
    const defaultTitle = data ? t(data.settings.seoTitle).text : 'everyDay';
    const defaultDesc = data ? t(data.settings.seoDescription).text : '';
    const finalTitle = title ? (titleIsComplete ? title : `${title} | ${defaultTitle}`) : defaultTitle;
    const finalDesc = description || defaultDesc;
    const finalImg = imageUrl || data?.settings.ogImage?.url || '';
    const origin = window.location.origin;
    const path = canonicalPath || window.location.pathname;
    const canonical = `${origin}${path}`;
    const absoluteImage = finalImg
      ? finalImg.startsWith('http')
        ? finalImg
        : `${origin}${finalImg}`
      : '';

    document.title = finalTitle;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, value: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.content = value;
    };

    const setLink = (rel: string, href: string) => {
      let el = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
      if (!el) {
        el = document.createElement('link');
        el.rel = rel;
        document.head.appendChild(el);
      }
      el.href = href;
    };

    setMeta('meta[name="description"]', 'name', 'description', finalDesc);
    setMeta('meta[property="og:title"]', 'property', 'og:title', finalTitle);
    setMeta('meta[property="og:description"]', 'property', 'og:description', finalDesc);
    setMeta('meta[property="og:type"]', 'property', 'og:type', ogType);
    setMeta('meta[property="og:site_name"]', 'property', 'og:site_name', 'everyDay Travel Agency');
    setMeta('meta[property="og:url"]', 'property', 'og:url', canonical);
    setMeta('meta[property="og:locale"]', 'property', 'og:locale', locale === 'ar' ? 'ar_EG' : 'en_US');
    setMeta('meta[name="twitter:card"]', 'name', 'twitter:card', 'summary_large_image');
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', finalTitle);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', finalDesc);
    setLink('canonical', canonical);

    const robots = document.head.querySelector<HTMLMetaElement>('meta[name="robots"]');
    if (noIndex) {
      setMeta('meta[name="robots"]', 'name', 'robots', 'noindex, nofollow');
    } else if (robots) {
      robots.remove();
    }

    if (absoluteImage) {
      setMeta('meta[property="og:image"]', 'property', 'og:image', absoluteImage);
      setMeta('meta[name="twitter:image"]', 'name', 'twitter:image', absoluteImage);
      if (imageAlt) {
        setMeta('meta[property="og:image:alt"]', 'property', 'og:image:alt', imageAlt);
        setMeta('meta[name="twitter:image:alt"]', 'name', 'twitter:image:alt', imageAlt);
      }
    }
  }, [
    title,
    description,
    imageUrl,
    imageAlt,
    canonicalPath,
    titleIsComplete,
    ogType,
    noIndex,
    data,
    locale,
    t,
  ]);

  useEffect(() => {
    const existing = document.getElementById('everyday-jsonld');
    if (existing) existing.remove();
    if (!jsonLd) return;

    const script = document.createElement('script');
    script.id = 'everyday-jsonld';
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(jsonLd);
    document.head.appendChild(script);

    return () => {
      script.remove();
    };
  }, [jsonLd]);

  return null;
}
