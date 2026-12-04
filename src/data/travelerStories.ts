import type { LocalizedText } from '../shared/types';

/**
 * CENTRAL SOCIAL-PROOF DATA — edit everything here.
 *
 * These are sample/editorial figures and traveler stories, not live numbers.
 * Replace the values with real, permission-checked content before launch.
 * Set `enabled: false` (stats) or remove an entry (stories) to hide it.
 *
 * Traveler photos: add the photo to the Gallery first, then put the Gallery
 * item id (for example `gal-7`) in `galleryImageId` below. When the id is not
 * present in the landing gallery payload the card falls back to initials, so
 * the section never shows a random stock portrait.
 */

const text = (ar: string, en: string): LocalizedText => ({ ar, en, enManual: true });

export interface TravelerStory {
  id: string;
  /** First name or initials only — never a full legal name. */
  name: LocalizedText;
  /** Destination slug used for the label and the destination guide link. */
  destinationSlug: string;
  /** Optional trip slug; when set, the story links to the trip page. */
  tripSlug?: string;
  /** Whole number from 1 to 5. */
  rating: number;
  quote: LocalizedText;
  /** Month + year, already localized. */
  date?: LocalizedText;
  /** Optional id of a Gallery image that shows this traveler. */
  galleryImageId?: string | null;
}

export interface TrustStat {
  id: string;
  /** Null hides the stat; never invent an unavailable number. */
  value: number | null;
  /** Rendered immediately after the value, e.g. "+". */
  suffix?: string;
  label: LocalizedText;
  enabled: boolean;
}

export const trustStats: TrustStat[] = [
  {
    id: 'travelers',
    value: 1200,
    suffix: '+',
    label: text('مسافر سعيد', 'happy travelers'),
    enabled: true,
  },
  {
    id: 'trips',
    value: 48,
    suffix: '',
    label: text('رحلة منظمة', 'curated trips'),
    enabled: true,
  },
  {
    id: 'rating',
    value: 4.8,
    suffix: '/5',
    label: text('متوسط تقييم المسافرين', 'average traveler rating'),
    enabled: true,
  },
];

export const travelerStories: TravelerStory[] = [
  {
    id: 'story-dahab-nour',
    name: text('نور', 'Nour'),
    destinationSlug: 'dahab',
    tripSlug: 'dahab-red-sea-escape',
    rating: 5,
    quote: text(
      'أول مرة أسافر دهب مع فريق منظم. البرنامج كان واضح، والفندق قريب من البحر، وأحلى حاجة إن اليوم كان فيه وقت حر كفاية.',
      'My first organised trip to Dahab. The plan was clear, the hotel was steps from the sea, and there was enough free time to actually relax.'
    ),
    date: text('نوفمبر 2025', 'November 2025'),
    galleryImageId: null,
  },
  {
    id: 'story-siwa-omar',
    name: text('عمر', 'Omar'),
    destinationSlug: 'siwa',
    tripSlug: 'siwa-oasis-desert-retreat',
    rating: 5,
    quote: text(
      'سيوة كانت مفاجأة جميلة. سفاري الرمال والغروب في الصحرا تجربة مش هتتكرر، والتنظيم كان مريح جداً من أول يوم.',
      'Siwa was a wonderful surprise. The sand safari and desert sunset were unforgettable, and everything was well organised from day one.'
    ),
    date: text('أكتوبر 2025', 'October 2025'),
    galleryImageId: null,
  },
  {
    id: 'story-alex-mariam',
    name: text('مريم', 'Mariam'),
    destinationSlug: 'alexandria',
    tripSlug: 'alexandria-coastal-heritage',
    rating: 5,
    quote: text(
      'رحلة نهاية أسبوع خفيفة ومناسبة للعيلة. قلعة قايتباي والمكتبة كانوا أحلى محطتين، والكورنيش بالليل حاجة تانية.',
      'An easy weekend escape that worked well for our family. Qaitbay Citadel and the library were highlights, and the Corniche at night was lovely.'
    ),
    date: text('سبتمبر 2025', 'September 2025'),
    galleryImageId: null,
  },
  {
    id: 'story-dahab-salma',
    name: text('سلمى', 'Salma'),
    destinationSlug: 'dahab',
    tripSlug: 'dahab-red-sea-escape',
    rating: 5,
    quote: text(
      'الغطس في البلو هول كان أجمل حاجة عملتها السنة دي. الفريق اهتم بكل التفاصيل، وحسيت إن الرحلة منظمة وأمان.',
      'Snorkeling at the Blue Hole was the highlight of my year. The team handled every detail and I always felt safe and looked after.'
    ),
    date: text('أغسطس 2025', 'August 2025'),
    galleryImageId: null,
  },
  {
    id: 'story-siwa-ahmed',
    name: text('أحمد', 'Ahmed'),
    destinationSlug: 'siwa',
    tripSlug: 'siwa-oasis-desert-retreat',
    rating: 4,
    quote: text(
      'التجربة الصحراوية ممتازة والإقامة مختلفة عن أي حاجة جربتها. كنت أتمنى يوم إضافي، بس البرنامج نفسه كان متكامل.',
      'The desert experience was excellent and the eco-lodge was unlike anywhere I have stayed. I would have loved one extra day, but the programme itself was complete.'
    ),
    date: text('فبراير 2025', 'February 2025'),
    galleryImageId: null,
  },
  {
    id: 'story-alex-yasmine',
    name: text('ياسمين', 'Yasmine'),
    destinationSlug: 'alexandria',
    tripSlug: 'alexandria-coastal-heritage',
    rating: 5,
    quote: text(
      'حجزت مع صاحبتي وكانت تجربة سهلة من أول رسالة واتساب. كل حاجة كانت واضحة، ومفيش مفاجآت في السعر.',
      'I booked with a friend and it was easy from the first WhatsApp message. Everything was clear and there were no price surprises.'
    ),
    date: text('ديسمبر 2024', 'December 2024'),
    galleryImageId: null,
  },
];
