/**
 * Some speech engines cut long utterances. Split on sentence punctuation and on
 * length, keeping punctuation and never splitting inside a number.
 */
const HARD_TERMINATORS = new Set(['.', '!', '?', '؟', '؛']);
const SOFT_TERMINATORS = new Set(['،']);
const CLOSERS = new Set(['"', "'", '”', '»', ')', ']', '}', '’']);

function isDigit(char: string | undefined): boolean {
  return Boolean(char) && /\d/.test(char as string);
}

function splitSentences(text: string): string[] {
  const sentences: string[] = [];
  let start = 0;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    const isTerminator = HARD_TERMINATORS.has(char) || SOFT_TERMINATORS.has(char);
    if (!isTerminator) continue;

    // 12.5 / 3,500 — the punctuation belongs to the number, not the sentence.
    if (isDigit(text[i - 1]) && isDigit(text[i + 1])) continue;

    let end = i + 1;
    while (end < text.length && CLOSERS.has(text[end])) end += 1;

    // No boundary yet (e.g. "e.g." or "Dr."): keep going.
    if (end < text.length && !/\s/.test(text[end])) continue;

    const sentence = text.slice(start, end).trim();
    if (sentence) sentences.push(sentence);
    start = end;
    i = end - 1;
  }

  const rest = text.slice(start).trim();
  if (rest) sentences.push(rest);
  return sentences;
}

function packWords(text: string, maxLen: number): string[] {
  const words = text.split(' ').filter(Boolean);
  const parts: string[] = [];
  let buffer = '';

  for (const word of words) {
    if (!buffer) {
      buffer = word;
      continue;
    }
    if (buffer.length + 1 + word.length <= maxLen) {
      buffer += ` ${word}`;
    } else {
      parts.push(buffer);
      buffer = word;
    }
  }
  if (buffer) parts.push(buffer);

  // A single token longer than the cap stays whole: splitting it could cut a number.
  return parts;
}

export function splitIntoChunks(text: string, maxLen = 180): string[] {
  const clean = (text || '').replace(/\s+/g, ' ').trim();
  if (!clean) return [];

  const chunks: string[] = [];
  let buffer = '';

  for (const sentence of splitSentences(clean)) {
    if (sentence.length > maxLen) {
      if (buffer) {
        chunks.push(buffer);
        buffer = '';
      }
      chunks.push(...packWords(sentence, maxLen));
      continue;
    }
    if (!buffer) {
      buffer = sentence;
    } else if (buffer.length + 1 + sentence.length <= maxLen) {
      buffer += ` ${sentence}`;
    } else {
      chunks.push(buffer);
      buffer = sentence;
    }
  }
  if (buffer) chunks.push(buffer);

  return chunks;
}
