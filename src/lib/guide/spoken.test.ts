import { describe, expect, it } from 'vitest';
import {
  hasSpoken,
  markSpoken,
  readSpoken,
  resetSpoken,
  SPOKEN_KEY,
  type StorageLike,
} from './spoken';

class MemoryStorage implements StorageLike {
  private data = new Map<string, string>();

  getItem(key: string): string | null {
    return this.data.get(key) ?? null;
  }

  setItem(key: string, value: string): void {
    this.data.set(key, value);
  }

  removeItem(key: string): void {
    this.data.delete(key);
  }
}

describe('spoken-once session logic', () => {
  it('marks a key once and remembers it', () => {
    const store = new MemoryStorage();
    expect(hasSpoken(store, 'welcome')).toBe(false);

    markSpoken(store, 'welcome');
    expect(hasSpoken(store, 'welcome')).toBe(true);
    expect(hasSpoken(store, 'trips')).toBe(false);
    expect(JSON.parse(store.getItem(SPOKEN_KEY) as string)).toEqual(['welcome']);
  });

  it('does not duplicate the same key', () => {
    const store = new MemoryStorage();
    markSpoken(store, 'gallery');
    markSpoken(store, 'gallery');
    expect(readSpoken(store).size).toBe(1);
  });

  it('resets all spoken keys (language switch)', () => {
    const store = new MemoryStorage();
    markSpoken(store, 'welcome');
    markSpoken(store, 'contact');
    resetSpoken(store);
    expect(readSpoken(store).size).toBe(0);
    expect(store.getItem(SPOKEN_KEY)).toBeNull();
  });

  it('survives corrupted storage without throwing', () => {
    const store = new MemoryStorage();
    store.setItem(SPOKEN_KEY, '{not json');
    expect(readSpoken(store).size).toBe(0);
    markSpoken(store, 'welcome');
    expect(hasSpoken(store, 'welcome')).toBe(true);
  });
});
