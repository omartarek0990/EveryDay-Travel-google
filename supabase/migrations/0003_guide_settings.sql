-- ===========================================================================
-- everyDay Travel Agency — the talking pin guide settings (VOICE GUIDE)
--
-- الغرض:
--   إضافة إعدادات المرشد الناطق إلى جدول site_settings:
--   مفتاح التشغيل، اسم المرشد، ونصوص الجولة السبعة بالعربية الفصحى.
--
-- متى يُنفَّذ:
--   بعد نشر كود النسخة الجديدة على Vercel (أو معه)، مرة واحدة.
--
-- آمن للتشغيل أكثر من مرة؟
--   نعم. كل الأوامر idempotent:
--   add column if not exists + update بقيم coalesce.
--
-- النتيجة المتوقعة:
--   نجاح بدون أخطاء، والاستعلام في آخر الملف يجب أن يرجع صفاً واحداً
--   به guide_enabled و guide_name و guide_scripts غير فارغة.
--
-- ملاحظة:
--   الأعمدة nullable عن قصد حتى يظل replace_site_state يعمل حتى لو أرسل
--   كود أقدم الحقول القديمة فقط. الكود الجديد يملأ القيم دائماً، والـ mapper
--   في server/db.ts يرجع للقيم الافتراضية لو كان العمود NULL.
-- ===========================================================================

alter table public.site_settings
  add column if not exists guide_enabled boolean default true;

alter table public.site_settings
  add column if not exists guide_name jsonb;

alter table public.site_settings
  add column if not exists guide_scripts jsonb;

-- املأ الصف الحالي بالقيم الافتراضية (لا يكتب فوق نص عدّله المالك).
update public.site_settings
set guide_enabled = coalesce(guide_enabled, true),
    guide_name = coalesce(
      guide_name,
      '{"ar":"مرشد everyDay","en":"everyDay Guide","enManual":true}'::jsonb
    ),
    guide_scripts = coalesce(
      guide_scripts,
      '{
        "welcome":    {"ar":"أهلاً بك في everyDay للسياحة. أنا مرشدك. سآخذك في جولة سريعة وأحدّثك عن رحلاتنا داخل مصر. افتح أي رحلة وسأشرح لك تفاصيلها.","en":"Welcome to everyDay Travel Agency. I am your guide. I will take you on a quick tour and tell you about our trips across Egypt. Open any trip and I will walk you through its details.","enManual":true},
        "trips":      {"ar":"هذه رحلاتنا. اختر الوجهة التي تعجبك، وافتح أي رحلة لتعرف برنامجها وسعرها.","en":"These are our trips. Pick a destination you like, and open any trip to see its program and price.","enManual":true},
        "whyUs":      {"ar":"لماذا everyDay؟ برامج واضحة يوماً بيوم، وأنشطة اختيارية يمكنك الاختيار منها، وتواصل مباشر معنا.","en":"Why everyDay? Clear day-by-day programs, optional activities you can choose from, and direct contact with us.","enManual":true},
        "reviews":    {"ar":"هنا قصص مسافرين.","en":"Here are some traveler stories.","enManual":true},
        "gallery":    {"ar":"لحظات من رحلاتنا. اضغط على أي صورة لتكبيرها.","en":"Moments from our trips. Tap any photo to enlarge it.","enManual":true},
        "contact":    {"ar":"هل لديك سؤال؟ تواصل معنا على واتساب وسنساعدك في اختيار الرحلة المناسبة.","en":"Have a question? Message us on WhatsApp and we will help you choose the right trip.","enManual":true},
        "about":      {"ar":"نحن everyDay للسياحة، متخصصون في الرحلات الداخلية داخل مصر.","en":"We are everyDay Travel Agency, specialists in domestic trips across Egypt.","enManual":true}
      }'::jsonb
    )
where id = 'default';

-- إن كنت شغّلت نسخة سابقة من هذا الملف وظهرت النصوص بالمصري:
-- هذا التحديث يستبدلها بالفصحى فقط إذا لم يعدّلها المالك (مطابقة تامة للقيم الافتراضية القديمة).
update public.site_settings
set guide_scripts = '{
        "welcome":    {"ar":"أهلاً بك في everyDay للسياحة. أنا مرشدك. سآخذك في جولة سريعة وأحدّثك عن رحلاتنا داخل مصر. افتح أي رحلة وسأشرح لك تفاصيلها.","en":"Welcome to everyDay Travel Agency. I am your guide. I will take you on a quick tour and tell you about our trips across Egypt. Open any trip and I will walk you through its details.","enManual":true},
        "trips":      {"ar":"هذه رحلاتنا. اختر الوجهة التي تعجبك، وافتح أي رحلة لتعرف برنامجها وسعرها.","en":"These are our trips. Pick a destination you like, and open any trip to see its program and price.","enManual":true},
        "whyUs":      {"ar":"لماذا everyDay؟ برامج واضحة يوماً بيوم، وأنشطة اختيارية يمكنك الاختيار منها، وتواصل مباشر معنا.","en":"Why everyDay? Clear day-by-day programs, optional activities you can choose from, and direct contact with us.","enManual":true},
        "reviews":    {"ar":"هنا قصص مسافرين.","en":"Here are some traveler stories.","enManual":true},
        "gallery":    {"ar":"لحظات من رحلاتنا. اضغط على أي صورة لتكبيرها.","en":"Moments from our trips. Tap any photo to enlarge it.","enManual":true},
        "contact":    {"ar":"هل لديك سؤال؟ تواصل معنا على واتساب وسنساعدك في اختيار الرحلة المناسبة.","en":"Have a question? Message us on WhatsApp and we will help you choose the right trip.","enManual":true},
        "about":      {"ar":"نحن everyDay للسياحة، متخصصون في الرحلات الداخلية داخل مصر.","en":"We are everyDay Travel Agency, specialists in domestic trips across Egypt.","enManual":true}
      }'::jsonb
where id = 'default'
  and guide_scripts = '{
        "welcome":    {"ar":"أهلاً بيك في everyDay للسياحة. أنا مرشدك. هاخدك في جولة سريعة وأحكيلك عن رحلاتنا داخل مصر. افتح أي رحلة وأنا أقولك تفاصيلها.","en":"Welcome to everyDay Travel Agency. I am your guide. I will take you on a quick tour and tell you about our trips across Egypt. Open any trip and I will walk you through its details.","enManual":true},
        "trips":      {"ar":"دي رحلاتنا. اختار الوجهة اللي تعجبك، وافتح أي رحلة عشان تعرف برنامجها وسعرها.","en":"These are our trips. Pick a destination you like, and open any trip to see its program and price.","enManual":true},
        "whyUs":      {"ar":"ليه everyDay؟ برامج واضحة يوم بيوم، وأنشطة اختيارية تقدر تختار منها، وتواصل مباشر معانا.","en":"Why everyDay? Clear day-by-day programs, optional activities you can choose from, and direct contact with us.","enManual":true},
        "reviews":    {"ar":"هنا قصص مسافرين.","en":"Here are some traveler stories.","enManual":true},
        "gallery":    {"ar":"لحظات من رحلاتنا. اضغط على أي صورة عشان تكبّرها.","en":"Moments from our trips. Tap any photo to enlarge it.","enManual":true},
        "contact":    {"ar":"عندك سؤال؟ كلمنا على واتساب وهنساعدك تختار الرحلة المناسبة.","en":"Have a question? Message us on WhatsApp and we will help you choose the right trip.","enManual":true},
        "about":      {"ar":"إحنا everyDay للسياحة، متخصصين في الرحلات الداخلية داخل مصر.","en":"We are everyDay Travel Agency, specialists in domestic trips across Egypt.","enManual":true}
      }'::jsonb;

-- لا حاجة لتعديل get_site_state أو replace_site_state:
-- الأول يستخدم to_jsonb(s) فيشمل أي عمود جديد تلقائياً،
-- والثاني يستخدم jsonb_populate_record فتظهر له الأعمدة الجديدة تلقائياً.

-- التحقق بعد التنفيذ (يجب أن يرجع صفاً واحداً):
select id,
       guide_enabled,
       guide_name ->> 'ar' as guide_name_ar,
       guide_scripts ->> 'welcome' as welcome_script
from public.site_settings
where id = 'default';
