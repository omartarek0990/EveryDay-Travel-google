/** Local persistence keys for the talking pin guide. */
export const GUIDE_CLOSED_KEY = 'everyday.guide.closed';
export const GUIDE_MUTED_KEY = 'everyday.guide.muted';
export const GUIDE_UNLOCKED_KEY = 'everyday.guide.unlocked';

function readLocal(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeLocal(key: string, value: string | null): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage can be blocked; the guide still works for this page view */
  }
}

function readSession(key: string): string | null {
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key: string, value: string | null): void {
  try {
    if (value === null) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, value);
  } catch {
    /* ignore */
  }
}

export function isGuideClosed(): boolean {
  return readLocal(GUIDE_CLOSED_KEY) === '1';
}

export function setGuideClosed(closed: boolean): void {
  writeLocal(GUIDE_CLOSED_KEY, closed ? '1' : null);
}

export function isGuideMuted(): boolean {
  return readLocal(GUIDE_MUTED_KEY) === '1';
}

export function setGuideMuted(muted: boolean): void {
  writeLocal(GUIDE_MUTED_KEY, muted ? '1' : null);
}

export function isGuideUnlocked(): boolean {
  return readSession(GUIDE_UNLOCKED_KEY) === '1';
}

export function setGuideUnlocked(): void {
  writeSession(GUIDE_UNLOCKED_KEY, '1');
}
