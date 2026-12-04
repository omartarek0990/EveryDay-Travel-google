import React from 'react';
import { Globe } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useI18n } from '../I18nProvider';

/**
 * Language switcher: a small globe + segmented pill.
 * The pill is forced LTR so "AR | EN" keeps the same order in both locales,
 * and every target is at least 44px tall on touch screens.
 */
export function LanguageSwitch({ className = '' }: { className?: string }) {
  const { locale, messages, switchLocalePath } = useI18n();

  const options = [
    { code: 'ar' as const, label: 'العربية', short: 'AR' },
    { code: 'en' as const, label: 'English', short: 'EN' },
  ];

  return (
    <div
      role="group"
      aria-label={messages.actions.language}
      dir="ltr"
      className={`inline-flex items-center gap-0.5 rounded-full border border-white/20 bg-black/30 p-0.5 backdrop-blur-sm ${className}`}
    >
      <Globe className="mx-1.5 h-4 w-4 shrink-0 text-white/70" aria-hidden="true" />
      {options.map((option) => {
        const active = locale === option.code;
        return (
          <Link
            key={option.code}
            to={switchLocalePath(option.code)}
            aria-current={active ? 'true' : undefined}
            aria-label={option.label}
            className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full px-2.5 sm:min-h-[34px] text-xs font-bold tracking-wide transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              active
                ? 'bg-white text-ink shadow-sm'
                : 'text-white/80 hover:bg-white/10 hover:text-white'
            }`}
          >
            {option.short}
          </Link>
        );
      })}
    </div>
  );
}
