import { describe, expect, it } from 'vitest';
import { pickVoice, type VoiceLike } from './voices';

const voice = (name: string, lang: string): VoiceLike => ({ name, lang });

describe('pickVoice', () => {
  it('returns null when there are no voices at all', () => {
    expect(pickVoice([], 'ar')).toBeNull();
    expect(pickVoice(null, 'en')).toBeNull();
  });

  it('prefers ar-EG over any other Arabic voice', () => {
    const picked = pickVoice(
      [voice('Arabic Saudi', 'ar-SA'), voice('Arabic Egypt', 'ar-EG')],
      'ar'
    );
    expect(picked?.lang).toBe('ar-EG');
  });

  it('accepts any ar-* voice when there is no Egyptian one', () => {
    const picked = pickVoice([voice('Arabic Saudi', 'ar-SA')], 'ar');
    expect(picked?.lang).toBe('ar-SA');
  });

  it('gives Natural/Neural/Online voices a bonus', () => {
    const picked = pickVoice(
      [voice('Egyptian Arabic', 'ar-EG'), voice('Microsoft Hamed Online (Natural)', 'ar-EG')],
      'ar'
    );
    expect(picked?.name).toContain('Natural');
  });

  it('gives Google voices a smaller bonus', () => {
    const picked = pickVoice(
      [voice('Plain English', 'en-US'), voice('Google US English', 'en-US')],
      'en'
    );
    expect(picked?.name).toBe('Google US English');
  });

  it('prefers en-US, then en-GB, for English', () => {
    expect(pickVoice([voice('British', 'en-GB'), voice('American', 'en-US')], 'en')?.lang).toBe(
      'en-US'
    );
    expect(pickVoice([voice('British', 'en-GB')], 'en')?.lang).toBe('en-GB');
  });

  it('returns null when no voice matches the locale', () => {
    expect(pickVoice([voice('Arabic Egypt', 'ar-EG')], 'en')).toBeNull();
    expect(pickVoice([voice('English US', 'en-US')], 'ar')).toBeNull();
  });

  it('never gives English an Arabic voice (even a natural one)', () => {
    const picked = pickVoice(
      [voice('Microsoft Hamed Online (Natural)', 'ar-EG'), voice('English', 'en-GB')],
      'en'
    );
    expect(picked?.lang).toBe('en-GB');
  });
});
