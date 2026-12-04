import type { LocalizedText } from '../shared/types';

/**
 * CENTRAL TRIP PAGE CONTENT.
 *
 * `getTripEditorial(slug)` merges a per-trip override with the shared defaults
 * below. Add an entry for any new trip to replace the generic not-included,
 * accommodation and FAQ copy. `seatsLeft` is optional and only rendered when
 * a number is present.
 */

const text = (ar: string, en: string): LocalizedText => ({ ar, en, enManual: true });

export interface TripFaqItem {
  question: LocalizedText;
  answer: LocalizedText;
}

export interface TripEditorial {
  overviewExtra?: LocalizedText;
  notIncluded: LocalizedText[];
  accommodation: LocalizedText;
  faq: TripFaqItem[];
  seatsLeft?: number | null;
}

const commonFaq: TripFaqItem[] = [
  {
    question: text('كيف أحجز مكاني؟', 'How do I reserve my spot?'),
    answer: text(
      'اضغط على زر الحجز أو راسلنا على واتساب. سنؤكد لك توفر المكان، ونشرح لك خطوات الدفع والبيانات المطلوبة قبل تثبيت الحجز.',
      'Use the reserve button or message us on WhatsApp. We confirm availability and explain the payment steps and details needed before your seat is held.'
    ),
  },
  {
    question: text('هل يمكن تعديل أو إلغاء الحجز؟', 'Can I change or cancel my booking?'),
    answer: text(
      'تختلف شروط التعديل والإلغاء حسب الرحلة وتاريخ السفر. نوضح لك الشروط قبل الدفع، ونحاول دائماً إيجاد حل مناسب.',
      'Change and cancellation terms depend on the trip and travel date. We explain the conditions before payment and always try to find a workable solution.'
    ),
  },
  {
    question: text('هل الرحلة مناسبة للأطفال؟', 'Is the trip suitable for children?'),
    answer: text(
      'معظم رحلاتنا تستقبل العائلات، لكن بعض الأنشطة مثل السفاري أو الغوص لها حد أدنى للعمر. اسألنا عن الرحلة المحددة وسنوضح الأنسب لعمر أطفالك.',
      'Most trips welcome families, but some activities such as safaris or diving have minimum ages. Ask about the specific trip and we will advise what works best for your children.'
    ),
  },
  {
    question: text('ماذا يحدث إذا لم يكتمل العدد؟', 'What happens if the group does not fill up?'),
    answer: text(
      'نبلغك بأي تغيير في موعد الرحلة قبل السفر، ونقدم لك بديلاً أو استرداداً حسب الشروط المتفق عليها. لن نطلب منك السفر ببرنامج مختلف دون موافقتك.',
      'We tell you about any schedule change before departure and offer an alternative or refund under the agreed terms. We will never move you to a different programme without your approval.'
    ),
  },
];

const defaultEditorial: TripEditorial = {
  notIncluded: [
    text(
      'تذاكر الطيران الدولي أو أي انتقالات غير مذكورة في البرنامج.',
      'International flights and any transfers not listed in the itinerary.'
    ),
    text(
      'المصروفات الشخصية والمشروبات الإضافية والإكراميات.',
      'Personal expenses, extra drinks and gratuities.'
    ),
    text(
      'الأنشطة الاختيارية غير المذكورة ضمن البرنامج.',
      'Optional activities that are not listed in the programme.'
    ),
  ],
  accommodation: text(
    'يتم اختيار الإقامة حسب فئة الرحلة، ويتم تأكيد اسم الفندق ومستواه قبل السفر. غرفنا مزدوجة أو حسب عدد المسافرين، ويمكن ترتيب غرفة فردية مقابل تكلفة إضافية عند التوفر.',
    'Accommodation is selected to match the trip category, and the hotel name and level are confirmed before departure. Rooms are usually twin or double depending on the group; a single room can be arranged for an extra cost when available.'
  ),
  faq: commonFaq,
};

const tripEditorialBySlug: Record<string, Partial<TripEditorial>> = {
  'dahab-red-sea-escape': {
    overviewExtra: text(
      'الرحلة مناسبة لمن يريد بحراً هادئاً بدون برنامج مزدحم: صباح للغطس، وقت حر بعد الظهر، ومساء في الممشى أو جلسة هادئة أمام البحر.',
      'This trip is for travelers who want a calm sea break without a packed schedule: mornings for snorkeling, free afternoons, and evenings on the promenade or by the water.'
    ),
    notIncluded: [
      text('تذاكر الطيران أو الانتقالات من خارج القاهرة.', 'Flights or transfers from outside Cairo.'),
      text('أنشطة الغوص المتقدمة والدورات التدريبية.', 'Advanced diving activities and courses.'),
      text('المصروفات الشخصية والإكراميات.', 'Personal expenses and gratuities.'),
    ],
    accommodation: text(
      'ثلاث ليالٍ في فندق بوتيك شامل الإفطار قريب من الممشى. الغرفة مزدوجة، ويمكن ترتيب غرفة فردية أو ترقية حسب التوفر.',
      'Three nights in a boutique hotel with breakfast near the promenade. Rooms are double; a single room or upgrade can be arranged subject to availability.'
    ),
    seatsLeft: 8,
  },
  'siwa-oasis-desert-retreat': {
    overviewExtra: text(
      'برنامج مناسب لمن يريد تجربة الصحراء بشكل مريح: أيام مليئة بالاكتشاف، وليالٍ هادئة في النزل، مع مرشد محلي يعرف الواحة جيداً.',
      'A comfortable way to experience the desert: full days of discovery, quiet nights at the lodge, and a local guide who knows the oasis well.'
    ),
    notIncluded: [
      text('الانتقالات من خارج القاهرة.', 'Transfers from outside Cairo.'),
      text('المشروبات مع الوجبات والإكراميات.', 'Drinks with meals and gratuities.'),
      text('أي أنشطة إضافية خارج برنامج السفاري.', 'Any extra activities outside the safari programme.'),
    ],
    accommodation: text(
      'ليلتان في نزل بيئي على الطراز السيوي. الإقامة بسيطة ومريحة ومبنية من مواد محلية، مع bathrooms خاصة وإفطار سيوي.',
      'Two nights in a traditional Siwan eco-lodge. The stay is simple and comfortable, built with local materials, with private bathrooms and a Siwan breakfast.'
    ),
    seatsLeft: 5,
  },
  'alexandria-coastal-heritage': {
    overviewExtra: text(
      'رحلة خفيفة لعطلة نهاية الأسبوع: معالم تاريخية في الصباح، غداء سكندري، ووقت حر على الكورنيش مساءً.',
      'A light weekend break: historic landmarks in the morning, an Alexandrian lunch, and free time on the Corniche in the evening.'
    ),
    notIncluded: [
      text('تذاكر دخول المتاحف غير المذكورة في البرنامج.', 'Museum entry fees not listed in the programme.'),
      text('الوجبات غير المذكورة والمشروبات.', 'Meals not listed and drinks.'),
      text('الانتقالات الشخصية داخل المدينة.', 'Personal transport within the city.'),
    ],
    accommodation: text(
      'ليلة واحدة في فندق مطلة على البحر شاملة الإفطار. الغرفة مزدوجة، والإطلالة على البحر حسب التوفر وقت الحجز.',
      'One night in a sea-view hotel including breakfast. Rooms are double, with sea views subject to availability at the time of booking.'
    ),
    seatsLeft: 10,
  },
};

export function getTripEditorial(slug: string): TripEditorial {
  const override = tripEditorialBySlug[slug];
  if (!override) return defaultEditorial;
  return {
    ...defaultEditorial,
    ...override,
    notIncluded: override.notIncluded ?? defaultEditorial.notIncluded,
    faq: override.faq ?? commonFaq,
  };
}
