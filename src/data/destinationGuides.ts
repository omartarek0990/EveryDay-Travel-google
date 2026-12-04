import type { LocalizedText } from '../shared/types';

/**
 * CENTRAL DESTINATION EDITORIAL CONTENT.
 *
 * One entry per standalone destination page. Keep each destination unique:
 * a short summary, a longer description, the best time to visit, highlights,
 * and the Gallery item ids used on the page. The trips shown on the page come
 * from the live trip data, not from this file.
 */

const text = (ar: string, en: string): LocalizedText => ({ ar, en, enManual: true });

export interface DestinationGuide {
  slug: string;
  name: LocalizedText;
  /** One sentence used in listings, cards and metadata. */
  summary: LocalizedText;
  /** Two short paragraphs with destination-specific advice. */
  description: LocalizedText;
  bestTime: LocalizedText;
  highlights: LocalizedText[];
  /** Gallery image ids (from the dashboard Gallery) shown on this page. */
  galleryImageIds: string[];
  /** Optional explicit trip order; other trips for the destination are appended. */
  relatedTripSlugs?: string[];
}

export const destinationGuides: DestinationGuide[] = [
  {
    slug: 'dahab',
    name: text('دهب', 'Dahab'),
    summary: text(
      'مدينة ساحلية هادئة على البحر الأحمر تجمع بين الشعاب المرجانية وجبال سيناء.',
      'A laid-back Red Sea town where coral reefs meet the Sinai mountains.'
    ),
    description: text(
      'دهب وجهة مختلفة عن باقي مدن البحر الأحمر؛ هنا البحر قريب من الممشى، والجبال خلف الفندق، والإيقاع أبطأ. تناسب من يريد غطساً بسيطاً، وقتاً حراً على البحر، ومشاوير قصيرة إلى البلو هول أو اللاجونا.\nاختر رحلة دهب إذا كنت تبحث عن مزيج من الاسترخاء والمغامرة الخفيفة، مع برنامج واضح ووقت كافٍ للاكتشاف بنفسك.',
      'Dahab feels different from Egypt’s bigger resort towns: the reef is close to the promenade, the mountains sit behind the hotel, and the pace is slower. It suits travelers who want easy snorkeling, unhurried beach time, and short trips to the Blue Hole or the Lagoon.\nChoose a Dahab trip if you want a mix of relaxation and light adventure, with a clear plan and enough free time to explore on your own.'
    ),
    bestTime: text(
      'من أكتوبر إلى أبريل الطقس مناسب للغطس والمشي. الصيف حار لكنه مناسب للغوص في الصباح الباكر.',
      'October to April brings comfortable weather for snorkeling and walking. Summer is hot but works well for early-morning dives.'
    ),
    highlights: [
      text('الغطس في البلو هول والشعاب المرجانية', 'Snorkeling at the Blue Hole and coral reefs'),
      text('الممشى البحري والمقاهي المطلة على البحر', 'The seafront promenade and beach cafés'),
      text('رحلات قصيرة إلى جبال سيناء والواحات الصحراوية', 'Short trips into the Sinai mountains and desert oases'),
    ],
    galleryImageIds: ['gal-1', 'gal-3'],
    relatedTripSlugs: ['dahab-red-sea-escape'],
  },
  {
    slug: 'siwa',
    name: text('سيوة', 'Siwa'),
    summary: text(
      'واحة صحراوية بين بحيرات الملح والنخيل، لها تراث سيوي مستقل وطابع هادئ.',
      'A desert oasis of salt lakes and palm groves with a distinct Siwan heritage.'
    ),
    description: text(
      'سيوة ليست مجرد محطة في الصحراء؛ هي واحة كاملة لها لغتها وعمارتها وموسيقاها. يمكنك السباحة في بحيرات الملح، زيارة قلعة شالي ومعبد آمون، ثم مشاهدة الغروب من كثبان بحر الرمال الأعظم.\nالرحلة تناسب من يريد تجربة صحراوية أصيلة مع إقامة بيئية وبرنامج منظم، بعيداً عن رحلات المدن السريعة.',
      'Siwa is not just a stop in the desert; it is a complete oasis with its own language, architecture and music. Float in salt lakes, visit Shali Fortress and the Temple of Amun, then watch the sun set over the Great Sand Sea.\nIt suits travelers who want an authentic desert experience with an eco-lodge stay and a well-paced programme, away from fast city itineraries.'
    ),
    bestTime: text(
      'من أكتوبر إلى مارس أفضل وقت للزيارة؛ الأيام معتدلة والليالي باردة. تجنب يوليو وأغسطس في منتصف النهار.',
      'October to March is the best window, with mild days and cool nights. Avoid midday heat in July and August.'
    ),
    highlights: [
      text('سفاري 4x4 وغروب في بحر الرمال الأعظم', 'A 4x4 safari and sunset in the Great Sand Sea'),
      text('السباحة في بحيرات الملح والعيون الكبريتية', 'Swimming in salt lakes and warm springs'),
      text('قلعة شالي ومعبد آمون وجبل الموتى', 'Shali Fortress, the Temple of Amun and the Mountain of the Dead'),
    ],
    galleryImageIds: ['gal-2', 'gal-4'],
    relatedTripSlugs: ['siwa-oasis-desert-retreat'],
  },
  {
    slug: 'alexandria',
    name: text('الإسكندرية', 'Alexandria'),
    summary: text(
      'عروس البحر المتوسط بمزيج من التاريخ والكورنيش والمقاهي القديمة.',
      'Egypt’s Mediterranean gateway, mixing history with the Corniche and old cafés.'
    ),
    description: text(
      'الإسكندرية مناسبة لعطلة قصيرة مختلفة: قلعة قايتباي على البحر، مكتبة الإسكندرية، وشوارع وسط البلد ذات الطابع المتوسطي. المدينة سهلة التنقل نسبياً، ويمكن قضاء يومين أو ثلاثة بين المعالم والكورنيش.\nاختر الإسكندرية إذا كنت تريد رحلة ثقافية خفيفة مع بحر وإقامة مريحة، دون الحاجة إلى طيران أو برنامج مزدحم.',
      'Alexandria works well for a short, different break: Qaitbay Citadel on the water, the Bibliotheca Alexandrina, and the unmistakably Mediterranean streets of downtown. The city is relatively easy to navigate, and two or three days are enough to mix landmarks with the Corniche.\nChoose Alexandria for a light cultural trip with sea views and a comfortable stay, without flights or an overloaded schedule.'
    ),
    bestTime: text(
      'من مارس إلى مايو ومن سبتمبر إلى نوفمبر أفضل درجات حرارة. الصيف مزدحم لكنه مناسب للبحر.',
      'March to May and September to November bring the most comfortable temperatures. Summer is busier but good for the sea.'
    ),
    highlights: [
      text('قلعة قايتباي ومكتبة الإسكندرية', 'Qaitbay Citadel and the Bibliotheca Alexandrina'),
      text('غروب على كورنيش الإسكندرية', 'Sunset along the Alexandria Corniche'),
      text('مقاهي وسط البلد والمطبخ السكندري', 'Downtown cafés and Alexandrian food'),
    ],
    galleryImageIds: ['gal-5'],
    relatedTripSlugs: ['alexandria-coastal-heritage'],
  },
  {
    slug: 'nuweiba',
    name: text('نويبع', 'Nuweiba'),
    summary: text(
      'ساحل هادئ على خليج العقبة بمخيمات بسيطة وشعاب مرجانية قريبة من الشاطئ.',
      'A quiet Gulf of Aqaba coast with simple camps and reefs close to the shore.'
    ),
    description: text(
      'نويبع هي الوجهة لمن يريد البحر بدون صخب. الشاطئ طويل والجبال تقترب من الماء، والمخيمات البسيطة هي جزء من التجربة. الشعاب المرجانية قريبة جداً من الساحل، ما يجعل السباحة والغطس من الشاطئ ممتعين.\nالرحلة مناسبة لمن يفضل الهدوء والطبيعة على الفنادق الكبيرة، مع إمكانية زيارة مواقع قريبة في جنوب سيناء.',
      'Nuweiba is for travelers who want the sea without the crowds. The beach is long, the mountains come close to the water, and simple camps are part of the experience. Reefs sit close to the shore, making swimming and snorkeling from the beach easy.\nIt suits travelers who prefer calm and nature over large resorts, with nearby South Sinai sites within reach.'
    ),
    bestTime: text(
      'من أكتوبر إلى أبريل الطقس لطيف والليالي مناسبة للمخيمات. الصيف حار لكن البحر هادئ.',
      'October to April is mild and good for camp evenings. Summer is hot, though the sea stays calm.'
    ),
    highlights: [
      text('غطس من الشاطئ على الشعاب القريبة', 'Shore snorkeling on nearby reefs'),
      text('ليالي المخيمات والهدوء بعيداً عن المدن', 'Camp nights and quiet away from the cities'),
      text('إطلالات جبال سيناء على المياه', 'Sinai mountain views over the water'),
    ],
    galleryImageIds: ['gal-6'],
  },
  {
    slug: 'hurghada',
    name: text('الغردقة', 'Hurghada'),
    summary: text(
      'مدينة منتجعات على البحر الأحمر مع رحلات بحرية وجزر وشعاب مرجانية.',
      'A Red Sea resort city with boat trips, islands and coral reefs.'
    ),
    description: text(
      'الغردقة وجهة سهلة للبحر: فنادق كثيرة، رحلات يومية بالقارب، وجزر قريبة مثل جفتون وأورانج باي. تناسب العائلات والمجموعات التي تريد برنامجاً مريحاً مع أنشطة بحرية اختيارية.\nيمكن الجمع بين الاسترخاء في المنتجع ورحلة غطس أو سفاري، واختيار مستوى الفندق حسب الميزانية.',
      'Hurghada is an easy Red Sea choice: plenty of hotels, daily boat trips, and nearby islands such as Giftun and Orange Bay. It suits families and groups who want a comfortable base with optional water activities.\nCombine resort downtime with a snorkeling or safari day, and choose the hotel level that fits your budget.'
    ),
    bestTime: text(
      'البحر جيد طوال العام تقريباً. مارس إلى مايو وسبتمبر إلى نوفمبر أفضل للغطس والرحلات البحرية.',
      'The sea is good most of the year. March to May and September to November are best for diving and boat trips.'
    ),
    highlights: [
      text('رحلات القوارب إلى جفتون وأورانج باي', 'Boat trips to Giftun and Orange Bay'),
      text('غطس وسنوركلينج على الشعاب المرجانية', 'Diving and snorkeling on coral reefs'),
      text('منتجعات مناسبة للعائلات', 'Family-friendly resorts'),
    ],
    galleryImageIds: [],
  },
  {
    slug: 'sharm-el-sheikh',
    name: text('شرم الشيخ', 'Sharm El Sheikh'),
    summary: text(
      'وجهة غوص عالمية على خليج العقبة، قريبة من رأس محمد ومحمياته البحرية.',
      'A world-class diving destination on the Gulf of Aqaba, close to Ras Mohammed.'
    ),
    description: text(
      'شرم الشيخ معروفة بشعابها المرجانية ومحمية رأس محمد. تناسب الغواصين والمهتمين بالبحر، وكذلك العائلات التي تريد منتجعاً مريحاً مع أنشطة متنوعة.\nالبرنامج المعتاد يجمع بين يوم بحري، وقت حر على الشاطئ، وزيارة لأسواق أو محمية حسب الموسم. اختر الرحلة حسب مستوى الغوص الذي تريده.',
      'Sharm El Sheikh is known for its reefs and the Ras Mohammed marine park. It suits divers and sea lovers, as well as families who want a comfortable resort with varied activities.\nA typical trip mixes a boat day, free beach time, and a market or nature visit depending on the season. Choose the trip that matches the level of diving you want.'
    ),
    bestTime: text(
      'من مارس إلى مايو ومن سبتمبر إلى نوفمبر أفضل للغطس. الشتاء أكثر هدوءاً وأقل ازدحاماً.',
      'March to May and September to November are best for diving. Winter is quieter and less crowded.'
    ),
    highlights: [
      text('الغطس في رأس محمد والشعاب المرجانية', 'Diving at Ras Mohammed and the coral reefs'),
      text('رحلات بحرية إلى جزر خليج العقبة', 'Boat trips around the Gulf of Aqaba'),
      text('منتجعات وشواطئ مناسبة للعائلات', 'Family-friendly resorts and beaches'),
    ],
    galleryImageIds: [],
  },
];

export function getDestinationGuide(slug: string): DestinationGuide | null {
  return destinationGuides.find((guide) => guide.slug === slug) ?? null;
}

export const destinationGuideSlugs = destinationGuides.map((guide) => guide.slug);
