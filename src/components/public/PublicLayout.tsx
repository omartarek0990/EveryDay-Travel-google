import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Mail, MapPin, Phone } from 'lucide-react';
import { BrandLogo } from '../BrandLogo';
import { useI18n } from '../I18nProvider';
import { usePublicData } from '../PublicDataContext';
import { buildWhatsAppUrl, isSafeExternalHttpsUrl } from '../../shared/format';
import { WhatsAppIcon } from './WhatsAppIcon';
import { LanguageSwitch } from './LanguageSwitch';
import { GuideGate, shouldLoadGuide } from './GuideGate';
import { destinationGuides } from '../../data/destinationGuides';

type SectionId = 'home' | 'trips' | 'stories' | 'gallery' | 'about' | 'contact';
const SECTION_ORDER: SectionId[] = ['home', 'trips', 'stories', 'gallery', 'about', 'contact'];

export function PublicLayout({
  children,
  transparentHeaderOnTop = false,
  hideFloatingWhatsApp = false,
}: {
  children: React.ReactNode;
  transparentHeaderOnTop?: boolean;
  hideFloatingWhatsApp?: boolean;
}) {
  const { locale, messages, t } = useI18n();
  const { data } = usePublicData();
  const location = useLocation();
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [activeSection, setActiveSection] = useState<SectionId>('home');
  const [guideClosed, setGuideClosed] = useState(() => {
    try {
      return window.localStorage.getItem('everyday.guide.closed') === '1';
    } catch {
      return false;
    }
  });

  const isHomePage =
    location.pathname === `/${locale}` || location.pathname === `/${locale}/`;

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      if (!isHomePage) return;

      if (window.scrollY < 100) {
        setActiveSection('home');
        return;
      }

      const nearBottom =
        window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 80;
      if (nearBottom) {
        setActiveSection('contact');
        return;
      }

      let current: SectionId = 'home';
      for (const id of SECTION_ORDER) {
        const el = document.getElementById(id);
        if (!el) continue;
        if (el.getBoundingClientRect().top <= 160) {
          current = id;
        }
      }
      setActiveSection(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isHomePage]);

  useEffect(() => {
    if (!isHomePage && location.pathname.includes('/trips/')) {
      setActiveSection('trips');
    } else if (isHomePage && location.hash) {
      const hashId = location.hash.replace(/^#/, '') as SectionId;
      if (SECTION_ORDER.includes(hashId)) {
        setActiveSection(hashId);
      }
    }
    setDrawerOpen(false);
  }, [isHomePage, location.pathname, location.hash]);

  const settings = data?.settings;
  const companyName = settings ? t(settings.companyName) : { text: 'everyDay', isFallbackAr: false };
  const footerTagline = settings ? t(settings.footerTagline) : { text: '', isFallbackAr: false };
  const address = settings ? t(settings.address) : { text: '', isFallbackAr: false };

  const pageUrl = typeof window !== 'undefined' ? window.location.href : '';
  const whatsappUrl = settings?.whatsapp
    ? buildWhatsAppUrl(
        settings.whatsapp,
        t(settings.whatsappMessage).text,
        companyName.text,
        pageUrl
      )
    : null;

  const isTransparent = transparentHeaderOnTop && !scrolled;

  const startNavItems: Array<{ id: SectionId; label: string; stagger: string }> = [
    { id: 'home', label: messages.nav.home, stagger: '-translate-y-2.5' },
    { id: 'trips', label: messages.nav.trips, stagger: 'translate-y-2.5' },
    { id: 'stories', label: messages.nav.stories, stagger: '-translate-y-2.5' },
  ];

  const endNavItems: Array<{ id: SectionId; label: string; stagger: string }> = [
    { id: 'gallery', label: messages.nav.gallery, stagger: '-translate-y-2.5' },
    { id: 'about', label: messages.nav.about, stagger: 'translate-y-2.5' },
    { id: 'contact', label: messages.nav.contact, stagger: '-translate-y-2.5' },
  ];

  const allNavItems = [...startNavItems, ...endNavItems];

  const getSectionHref = (id: SectionId) =>
    id === 'home' ? `/${locale}` : `/${locale}#${id}`;

  const handleSectionClick = (e: React.MouseEvent, id: SectionId) => {
    setDrawerOpen(false);
    if (!isHomePage) return;

    e.preventDefault();
    setActiveSection(id);
    if (id === 'home') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      navigate(`/${locale}`, { replace: true });
      return;
    }

    const target = document.getElementById(id);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    navigate(`/${locale}#${id}`, { replace: true });
  };

  const navLinkClass = (isActive: boolean, stagger: string) =>
    `inline-flex items-center text-sm md:text-[15px] lg:text-base font-semibold whitespace-nowrap shrink-0 transition-transform duration-150 py-2.5 border-b-2 rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white ${stagger} ${
      isActive
        ? 'text-white border-white'
        : 'text-white/85 border-transparent hover:text-white hover:border-white/50'
    }`;

  return (
    <div className="min-h-screen flex flex-col bg-surface text-ink">
      {/* Header: centered logo, staggered links. Transparent over the hero, dark
          glassmorphism once the page scrolls (never the old solid orange bar). */}
      <header
        className={`fixed top-0 inset-x-0 z-40 transition-[background-color,border-color,box-shadow] duration-200 ${
          isTransparent
            ? 'bg-[rgba(20,14,10,0.9)] sm:bg-transparent sm:bg-gradient-to-b sm:from-black/60 sm:via-black/25 sm:to-transparent sm:border-b sm:border-transparent'
            : 'border-b border-white/10 bg-[rgba(28,20,14,0.72)] shadow-[0_1px_2px_rgba(0,0,0,0.10)] backdrop-blur-[12px] supports-[backdrop-filter]:bg-[rgba(28,20,14,0.68)]'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-20 md:h-24 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] md:gap-7 lg:gap-11 xl:gap-14">
          {/* Start side (hugs the centered logo on md+) */}
          <div className="flex items-center justify-start md:justify-end min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={messages.actions.menu}
              className="md:hidden p-2 rounded-xl text-white hover:bg-white/15 transition-colors min-w-[44px] min-h-[44px] flex items-center justify-center"
            >
              <Menu className="w-6 h-6" />
            </button>

            <nav className="hidden md:flex items-center gap-5 lg:gap-7 xl:gap-9">
              {startNavItems.map((item) => (
                <Link
                  key={item.id}
                  to={getSectionHref(item.id)}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  className={navLinkClass(activeSection === item.id, item.stagger)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>

          {/* Center: Brand Logo */}
          <Link
            to={`/${locale}`}
            onClick={(e) => handleSectionClick(e, 'home')}
            className="justify-self-center shrink-0 flex items-center justify-center focus-visible:outline-white"
          >
            <BrandLogo logoImage={settings?.logoImage} size="md" />
          </Link>

          {/* End side (end nav links hugging the logo + AR/EN & CTA at far end) */}
          <div className="flex items-center justify-end md:justify-between gap-3 lg:gap-5 min-w-0">
            <nav className="hidden md:flex items-center gap-5 lg:gap-7 xl:gap-9">
              {endNavItems.map((item) => (
                <Link
                  key={item.id}
                  to={getSectionHref(item.id)}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  className={navLinkClass(activeSection === item.id, item.stagger)}
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <LanguageSwitch />

              {whatsappUrl ? (
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden lg:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 bg-white text-brand-700 hover:bg-brand-100 transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <WhatsAppIcon className="w-4 h-4" />
                  <span>{messages.actions.contactUs}</span>
                </a>
              ) : (
                <Link
                  to={getSectionHref('contact')}
                  onClick={(e) => handleSectionClick(e, 'contact')}
                  className="hidden lg:inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap shrink-0 bg-white text-brand-700 hover:bg-brand-100 transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <span>{messages.actions.contactUs}</span>
                </Link>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Mobile Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="fixed inset-y-0 start-0 w-72 max-w-[85vw] bg-[#7A2E09] text-white p-6 flex flex-col shadow-xl">
            <div className="flex items-center justify-between pb-6 border-b border-white/15">
              <BrandLogo logoImage={settings?.logoImage} size="sm" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label={messages.actions.close}
                className="p-2 rounded-lg text-white hover:bg-white/15 min-w-[44px] min-h-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="mt-6 flex flex-col gap-2">
              {allNavItems.map((item) => (
                <Link
                  key={item.id}
                  to={getSectionHref(item.id)}
                  onClick={(e) => handleSectionClick(e, item.id)}
                  className={`px-4 py-3 rounded-xl text-base font-semibold transition-colors ${
                    activeSection === item.id
                      ? 'bg-white/20 text-white'
                      : 'text-white/90 hover:bg-white/10'
                  }`}
                >
                  {item.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className={`flex-1 ${transparentHeaderOnTop ? '' : 'pt-20 md:pt-24'}`}>
        {children}
      </main>

      {/* Footer */}
      <footer className="bg-ink text-white mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 sm:py-16">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            <div className="space-y-4">
              <BrandLogo logoImage={settings?.logoImage} size="md" />
              {footerTagline.text && (
                <p
                  lang={footerTagline.isFallbackAr ? 'ar' : undefined}
                  dir={footerTagline.isFallbackAr ? 'rtl' : undefined}
                  className="text-sm text-white/75 leading-relaxed max-w-xs"
                >
                  {footerTagline.text}
                </p>
              )}
              <div className="flex items-center gap-3 pt-1">
                {settings?.facebookUrl && isSafeExternalHttpsUrl(settings.facebookUrl) && (
                  <a
                    href={settings.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Facebook"
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-600 flex items-center justify-center transition-colors text-xs font-bold"
                  >
                    FB
                  </a>
                )}
                {settings?.instagramUrl && isSafeExternalHttpsUrl(settings.instagramUrl) && (
                  <a
                    href={settings.instagramUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Instagram"
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-600 flex items-center justify-center transition-colors text-xs font-bold"
                  >
                    IG
                  </a>
                )}
                {settings?.tiktokUrl && isSafeExternalHttpsUrl(settings.tiktokUrl) && (
                  <a
                    href={settings.tiktokUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="TikTok"
                    className="w-9 h-9 rounded-xl bg-white/10 hover:bg-brand-600 flex items-center justify-center transition-colors text-xs font-bold"
                  >
                    TT
                  </a>
                )}
              </div>
            </div>

            <div>
              <h2 className="text-sm font-bold text-white mb-4">{messages.footer.quickLinks}</h2>
              <ul className="space-y-2.5 text-sm text-white/75">
                {allNavItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={getSectionHref(item.id)}
                      onClick={(e) => handleSectionClick(e, item.id)}
                      className="inline-flex min-h-[34px] items-center hover:text-white transition-colors"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>

              <h2 className="mt-8 text-sm font-bold text-white mb-3">
                {messages.nav.destinations}
              </h2>
              <ul className="space-y-1.5 text-sm text-white/75">
                {destinationGuides.map((guide) => {
                  const guideName = t(guide.name);
                  return (
                    <li key={guide.slug}>
                      <Link
                        to={`/${locale}/destinations/${guide.slug}`}
                        lang={guideName.isFallbackAr ? 'ar' : undefined}
                        dir={guideName.isFallbackAr ? 'rtl' : undefined}
                        className="inline-flex min-h-[32px] items-center hover:text-white transition-colors"
                      >
                        {guideName.text}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div>
              <h2 className="text-sm font-bold text-white mb-4">{messages.footer.contactInfo}</h2>
              <div className="space-y-3 text-sm text-white/75">
                {settings?.phone && (
                  <a
                    href={`tel:${settings.phone}`}
                    className="inline-flex min-h-[34px] items-center gap-2.5 hover:text-white transition-colors tabular-nums"
                    dir="ltr"
                  >
                    <Phone className="w-4 h-4 text-brand-500 shrink-0" />
                    <span>{settings.phone}</span>
                  </a>
                )}
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[34px] items-center gap-2.5 hover:text-white transition-colors"
                  >
                    <WhatsAppIcon className="w-4 h-4 text-brand-500 shrink-0" />
                    <span>{messages.actions.whatsappUs}</span>
                  </a>
                )}
                {settings?.email && (
                  <a
                    href={`mailto:${settings.email}`}
                    className="inline-flex min-h-[34px] items-center gap-2.5 hover:text-white transition-colors"
                  >
                    <Mail className="w-4 h-4 text-brand-500 shrink-0" />
                    <span>{settings.email}</span>
                  </a>
                )}
                {address.text && (
                  <p
                    lang={address.isFallbackAr ? 'ar' : undefined}
                    dir={address.isFallbackAr ? 'rtl' : undefined}
                    className="flex items-start gap-2.5"
                  >
                    <MapPin className="w-4 h-4 text-brand-500 shrink-0 mt-0.5" />
                    <span>{address.text}</span>
                  </p>
                )}
                {!settings?.phone && !whatsappUrl && !settings?.email && !address.text && (
                  <Link
                    to={getSectionHref('contact')}
                    onClick={(e) => handleSectionClick(e, 'contact')}
                    className="inline-flex min-h-[34px] items-center text-white/75 hover:text-white underline underline-offset-4"
                  >
                    {messages.actions.contactUs}
                  </Link>
                )}
              </div>
            </div>
          </div>

          <div className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/60">
            <p
              lang={companyName.isFallbackAr ? 'ar' : undefined}
              dir={companyName.isFallbackAr ? 'rtl' : undefined}
            >
              © {new Date().getFullYear()} {companyName.text}. {messages.footer.rights}.
            </p>
            <Link to="/admin" className="inline-flex min-h-[24px] items-center text-white/45 hover:text-white/80 transition-colors">
              {locale === 'ar' ? 'لوحة المالك' : 'Owner Portal'}
            </Link>
            {guideClosed && (
              <button
                type="button"
                onClick={() => {
                  try {
                    window.localStorage.removeItem('everyday.guide.closed');
                  } catch {
                    /* ignore */
                  }
                  setGuideClosed(false);
                }}
                className="inline-flex min-h-[24px] items-center text-white/45 hover:text-white/80 transition-colors underline underline-offset-4"
              >
                {locale === 'ar' ? 'شغّل المرشد' : 'Turn on the guide'}
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Talking pin guide: lazy chunk, only after idle and never when disabled/closed. */}
      {shouldLoadGuide(settings, guideClosed) && (
        <GuideGate onClose={() => setGuideClosed(true)} />
      )}

      {/* Floating WhatsApp Button */}
      {!hideFloatingWhatsApp && whatsappUrl && (
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={messages.actions.whatsappUs}
          className="fixed bottom-5 end-5 z-30 w-13 h-13 rounded-full bg-brand-600 hover:bg-brand-700 text-white shadow-lg flex items-center justify-center transition-transform duration-150 hover:scale-105"
        >
          <WhatsAppIcon className="w-6 h-6" />
        </a>
      )}
    </div>
  );
}
