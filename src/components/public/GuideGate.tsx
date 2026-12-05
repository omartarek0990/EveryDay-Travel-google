import React, { useEffect, useState } from 'react';
import { isAppLoaderHidden } from '../../lib/appLoader';

type GuideComponent = React.ComponentType<{ onClose: () => void }>;

/**
 * The lazy chunk must not even be requested when the dashboard disabled the
 * guide or the visitor closed it. `settings` must be loaded first (null = wait).
 */
export function shouldLoadGuide(
  settings: { guideEnabled?: boolean } | null | undefined,
  closed: boolean
): boolean {
  return Boolean(settings) && settings!.guideEnabled !== false && !closed;
}

/**
 * The only guide code in the public initial bundle: wait for idle + a hidden
 * loader, then `import('../../lib/guide/GuideRoot')`.
 */
export function GuideGate({ onClose }: { onClose: () => void }) {
  const [Guide, setGuide] = useState<GuideComponent | null>(null);

  useEffect(() => {
    let cancelled = false;
    let timer = 0;

    const load = () => {
      import('../../lib/guide/GuideRoot')
        .then((module) => {
          if (!cancelled) setGuide(() => module.default);
        })
        .catch(() => {
          /* the guide is best-effort; never break the page */
        });
    };

    const show = () => {
      if (cancelled) return;
      if (!isAppLoaderHidden()) {
        timer = window.setTimeout(show, 200);
        return;
      }
      load();
    };

    const idleWindow = window as unknown as {
      requestIdleCallback?: (cb: () => void, options: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (idleWindow.requestIdleCallback) {
      const handle = idleWindow.requestIdleCallback(show, { timeout: 3000 });
      return () => {
        cancelled = true;
        idleWindow.cancelIdleCallback?.(handle);
        window.clearTimeout(timer);
      };
    }

    timer = window.setTimeout(show, 500);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, []);

  return Guide ? <Guide onClose={onClose} /> : null;
}
