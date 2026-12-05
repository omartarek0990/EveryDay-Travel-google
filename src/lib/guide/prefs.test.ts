import { describe, expect, it } from 'vitest';
import { shouldLoadGuide } from '../../components/public/GuideGate';

describe('guide gate', () => {
  it('does not load the chunk while settings are still unknown', () => {
    expect(shouldLoadGuide(null)).toBe(false);
    expect(shouldLoadGuide(undefined)).toBe(false);
  });

  it('does not load the chunk when the dashboard disabled the guide', () => {
    expect(shouldLoadGuide({ guideEnabled: false })).toBe(false);
  });

  it('loads when enabled, and when the field is missing it defaults to on', () => {
    expect(shouldLoadGuide({ guideEnabled: true })).toBe(true);
    expect(shouldLoadGuide({})).toBe(true);
  });
});
