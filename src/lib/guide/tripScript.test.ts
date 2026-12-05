import { describe, expect, it } from 'vitest';
import type { TripWithRelations } from '../../shared/types';
import { buildTripScript, numberToWords } from './tripScript';
import arLabels from '../../messages/guide.ar.json';
import enLabels from '../../messages/guide.en.json';

const lx = (arText: string, enText: string) => ({ ar: arText, en: enText, enManual: true });

function makeTrip(overrides: Partial<TripWithRelations> = {}): TripWithRelations {
  return {
    id: 'trip-1',
    slug: 'siwa-oasis',
    title: lx('واحة سيوة', 'Siwa Oasis'),
    destinationId: 'dest-1',
    tagline: lx('مغامرة', 'An adventure'),
    badge: null,
    features: [
      lx('إقامة فندقية', 'Hotel stay'),
      lx('نقل مكيف', 'Air-conditioned transport'),
      lx('إفطار يومي', 'Daily breakfast'),
      lx('مرشد محلي', 'Local guide'),
      lx('تصوير', 'Photography'),
    ],
    description: lx('وصف', 'Description'),
    durationDays: 3,
    priceAmount: 3500,
    pricePrefix: 'STARTING_FROM',
    priceUnit: 'PER_PERSON',
    status: 'PUBLISHED',
    sortOrder: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
    destination: {
      id: 'dest-1',
      slug: 'siwa',
      name: lx('سيوة', 'Siwa'),
      sortOrder: 0,
      isActive: true,
    },
    images: [],
    itinerary: [
      {
        id: 'd1',
        tripId: 'trip-1',
        sortOrder: 0,
        title: lx('الوصول والاستكشاف', 'Arrival and exploring'),
        description: lx('', ''),
      },
      {
        id: 'd2',
        tripId: 'trip-1',
        sortOrder: 1,
        title: lx('العين الساخنة', 'Hot spring'),
        description: lx('', ''),
      },
      {
        id: 'd3',
        tripId: 'trip-1',
        sortOrder: 2,
        title: lx('الصحراء الكبرى', 'The great desert'),
        description: lx('', ''),
      },
      {
        id: 'd4',
        tripId: 'trip-1',
        sortOrder: 3,
        title: lx('العودة', 'Return'),
        description: lx('', ''),
      },
      {
        id: 'd5',
        tripId: 'trip-1',
        sortOrder: 4,
        title: lx('يوم إضافي', 'Extra day'),
        description: lx('', ''),
      },
    ],
    optionalActivities: [
      {
        id: 'a1',
        tripId: 'trip-1',
        sortOrder: 0,
        title: lx('غروب الصحراء', 'Desert sunset'),
        description: lx('', ''),
        pricing: 'FREE',
        priceAmount: null,
      },
      {
        id: 'a2',
        tripId: 'trip-1',
        sortOrder: 1,
        title: lx('ركوب الجمال', 'Camel ride'),
        description: lx('', ''),
        pricing: 'EXTRA_COST',
        priceAmount: 500,
      },
      {
        id: 'a3',
        tripId: 'trip-1',
        sortOrder: 2,
        title: lx('جلسة تصوير', 'Photo session'),
        description: lx('', ''),
        pricing: 'EXTRA_COST',
        priceAmount: null,
      },
      {
        id: 'a4',
        tripId: 'trip-1',
        sortOrder: 3,
        title: lx('سفاري', 'Safari'),
        description: lx('', ''),
        pricing: 'FREE',
        priceAmount: null,
      },
    ],
    ...overrides,
  };
}

describe('numberToWords', () => {
  it('spells Egyptian prices in Arabic and English', () => {
    expect(numberToWords(3500, 'ar')).toBe('ثلاثة آلاف وخمسمائة');
    expect(numberToWords(3500, 'en')).toBe('three thousand five hundred');
    expect(numberToWords(1, 'ar')).toBe('واحد');
    expect(numberToWords(2, 'en')).toBe('two');
  });
});

describe('buildTripScript', () => {
  it('builds an Arabic script from real trip data with no digits in the price', () => {
    const script = buildTripScript(makeTrip(), 'ar', arLabels);

    expect(script).toContain('رحلة إلى سيوة');
    expect(script).toContain('مدة الرحلة 3 أيام');
    expect(script).toContain('تبدأ من ثلاثة آلاف وخمسمائة جنيه مصري للفرد');
    expect(script).toContain('إقامة فندقية');
    expect(script).toContain('البرنامج: الوصول والاستكشاف');
    expect(script).toContain('الباقي من البرنامج: يومان');
    expect(script).toContain('غروب الصحراء (مجاني)');
    expect(script).toContain('ركوب الجمال (بمصاريف إضافية 500 جنيه مصري)');
    expect(script).toContain('واتساب');
    expect(script).not.toContain('3500');
  });

  it('builds an English script that never contains Arabic text', () => {
    const script = buildTripScript(makeTrip(), 'en', enLabels);

    expect(script).toContain('Siwa Oasis, a trip to Siwa');
    expect(script).toContain('The trip lasts 3 days');
    expect(script).toContain('Starting from three thousand five hundred Egyptian pounds per person');
    expect(script).toContain('Hotel stay');
    expect(script).toContain('Desert sunset (free)');
    expect(script).toContain('Camel ride (extra cost 500 Egyptian pounds)');
    expect(script).toContain('WhatsApp');
    expect(script).not.toMatch(/[\u0600-\u06FF]/);
  });

  it('caps features at 4, days at 3 and activities at 3', () => {
    const script = buildTripScript(makeTrip(), 'en', enLabels);
    expect(script).toContain('Local guide');
    expect(script).not.toContain('Photography');
    expect(script).toContain('Arrival and exploring');
    expect(script).not.toContain('Return');
    expect(script).toContain('Photo session');
    expect(script).not.toContain('Safari');
  });

  it('stays under 700 characters on a maximum trip', () => {
    const long = 'A very long feature description that keeps going and going for a while';
    const script = buildTripScript(
      makeTrip({
        features: [lx(long, long), lx(long, long), lx(long, long), lx(long, long)],
        durationDays: 10,
      }),
      'en',
      enLabels
    );
    expect(script.length).toBeLessThanOrEqual(703);
  });

  it('says the visitor can ask about the price when it is missing', () => {
    const script = buildTripScript(makeTrip({ priceAmount: null }), 'en', enLabels);
    expect(script).toContain('Ask us for the price on WhatsApp');
    expect(script).not.toContain('The trip costs');
    expect(script).not.toContain('Starting from');
  });

  it('skips parts whose English text is empty so no Arabic is spoken', () => {
    const script = buildTripScript(
      makeTrip({
        title: lx('واحة سيوة', ''),
        features: [lx('ميزة بالعربي فقط', ''), lx('Hotel stay', 'Hotel stay')],
        itinerary: [
          {
            id: 'd1',
            tripId: 'trip-1',
            sortOrder: 0,
            title: lx('عنوان عربي', ''),
            description: lx('', ''),
          },
        ],
      }),
      'en',
      enLabels
    );
    const arabic = script.match(/[\u0600-\u06FF]/g) ?? [];
    expect(arabic.length).toBe(0);
    expect(script).not.toContain('ميزة');
    expect(script).toContain('Hotel stay');
  });

  it('uses the ICU plural forms for both languages', () => {
    expect(buildTripScript(makeTrip({ durationDays: 1 }), 'en', enLabels)).toContain(
      'The trip lasts 1 day'
    );
    expect(buildTripScript(makeTrip({ durationDays: 2 }), 'en', enLabels)).toContain(
      'The trip lasts 2 days'
    );
    expect(buildTripScript(makeTrip({ durationDays: 1 }), 'ar', arLabels)).toContain(
      'مدة الرحلة يوم.'
    );
    expect(buildTripScript(makeTrip({ durationDays: 2 }), 'ar', arLabels)).toContain(
      'مدة الرحلة يومان.'
    );
  });
});
