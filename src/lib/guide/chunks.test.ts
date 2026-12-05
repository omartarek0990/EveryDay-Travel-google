import { describe, expect, it } from 'vitest';
import { splitIntoChunks } from './chunks';

describe('splitIntoChunks', () => {
  it('returns no chunks for empty text', () => {
    expect(splitIntoChunks('')).toEqual([]);
    expect(splitIntoChunks('   ')).toEqual([]);
  });

  it('splits English sentences and keeps the punctuation', () => {
    const chunks = splitIntoChunks('Welcome. These are our trips! Open one?');
    expect(chunks.join(' ')).toContain('Welcome.');
    expect(chunks.join(' ')).toContain('trips!');
    expect(chunks.join(' ')).toContain('one?');
  });

  it('splits on Arabic punctuation (؟ ، ؛)', () => {
    const chunks = splitIntoChunks(
      'أهلاً بيك؟ دي رحلاتنا، اختار الوجهة؛ وافتح أي رحلة.',
      20
    );
    expect(chunks.length).toBeGreaterThan(1);
    const joined = chunks.join(' ');
    expect(joined).toContain('أهلاً بيك؟');
    expect(joined).toContain('رحلاتنا،');
  });

  it('caps every chunk at the requested length', () => {
    const sentence = 'This is a long sentence that should be packed into several chunks. ';
    const chunks = splitIntoChunks(sentence.repeat(12), 120);
    expect(chunks.length).toBeGreaterThan(1);
    for (const chunk of chunks) expect(chunk.length).toBeLessThanOrEqual(120);
  });

  it('never splits inside a number', () => {
    const chunks = splitIntoChunks(
      'The price is 3,500 Egyptian pounds. The trip lasts 12.5 days. Ask us about 1,250 extras.',
      60
    );
    const joined = chunks.join(' ');
    expect(joined).toContain('3,500');
    expect(joined).toContain('12.5');
    expect(joined).toContain('1,250');
    for (const chunk of chunks) {
      expect(chunk.endsWith('3,')).toBe(false);
      expect(chunk.startsWith('500 ')).toBe(false);
      expect(chunk.endsWith('12.')).toBe(false);
    }
  });

  it('keeps a very long single token whole instead of cutting a number', () => {
    const number = '123456789012345678901234567890';
    const chunks = splitIntoChunks(`${number} and more`, 10);
    expect(chunks.some((chunk) => chunk.includes(number))).toBe(true);
  });
});
