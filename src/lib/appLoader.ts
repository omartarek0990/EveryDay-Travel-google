import { useEffect } from 'react';
declare global { interface Window { __hideAppLoader?: () => void } }
export function hideAppLoader(): void { window.__hideAppLoader?.(); }
/** True once the branded loader is hidden/removed (or was never rendered). */
export function isAppLoaderHidden(): boolean {
  const el = typeof document !== 'undefined' ? document.getElementById('app-loader') : null;
  return (
    !el ||
    el.classList.contains('is-hidden') ||
    Boolean(el.getAttribute('data-hiding'))
  );
}
export function useHideAppLoader(enabled: boolean = true): void {
  useEffect(() => { if (enabled) hideAppLoader(); }, [enabled]);
}
