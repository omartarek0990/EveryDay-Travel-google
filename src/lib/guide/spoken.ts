/** Remembers which scripts were already narrated in this browser session. */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const SPOKEN_KEY = 'everyday.guide.spoken';

function sessionStore(): StorageLike | null {
  try {
    return typeof window !== 'undefined' ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

export function readSpoken(store: StorageLike | null = sessionStore()): Set<string> {
  if (!store) return new Set();
  try {
    const raw = store.getItem(SPOKEN_KEY);
    if (!raw) return new Set();
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((value): value is string => typeof value === 'string'));
  } catch {
    return new Set();
  }
}

export function writeSpoken(store: StorageLike | null, keys: Set<string>): void {
  if (!store) return;
  try {
    store.setItem(SPOKEN_KEY, JSON.stringify(Array.from(keys)));
  } catch {
    /* ignore */
  }
}

export function hasSpoken(store: StorageLike | null, key: string): boolean {
  return readSpoken(store).has(key);
}

export function markSpoken(store: StorageLike | null, key: string): void {
  if (!store) return;
  const keys = readSpoken(store);
  if (keys.has(key)) return;
  keys.add(key);
  writeSpoken(store, keys);
}

export function resetSpoken(store: StorageLike | null = sessionStore()): void {
  if (!store) return;
  try {
    store.removeItem(SPOKEN_KEY);
  } catch {
    /* ignore */
  }
}
