import { describe, expect, it } from 'vitest';
import { shouldLoadGuide } from '../../components/public/GuideGate';

describe('guide gate', () => {
  it('does not load the chunk while settings are still unknown', () => {
    expect(shouldLoadGuide(null, false)).toBe(false);
    expect(shouldLoadGuide(undefined, false)).toBe(false);
  });

  it('does not load the chunk when the dashboard disabled the guide', () => {
    expect(shouldLoadGuide({ guideEnabled: false }, false)).toBe(false);
  });

  it('does not load the chunk when the visitor closed the guide', () => {
    expect(shouldLoadGuide({ guideEnabled: true }, true)).toBe(false);
  });

  it('loads only when enabled and not closed (missing field defaults to on)', () => {
    expect(shouldLoadGuide({ guideEnabled: true }, false)).toBe(true);
    expect(shouldLoadGuide({}, false)).toBe(true);
  });
});
