export const CURRENCIES = Object.freeze({
  AED: { label: 'درهم إماراتي', symbol: 'د.إ', rate: 1 },
  SAR: { label: 'ريال سعودي', symbol: 'ر.س', rate: 1.02 },
  USD: { label: 'دولار أمريكي', symbol: '$', rate: 0.27 },
});

export const PRODUCTS = Object.freeze([
  {
    id:'teacher-prompts',number:'01',availability:'ready',categoryId:'ai',
    title:'حزمة 120 برومبتًا عمليًا للمعلمين',titleAr:'حزمة 120 برومبتًا عمليًا للمعلمين',titleEn:'120 Practical AI Prompts for Teachers',
    shortTitle:'120 برومبتًا للمعلمين',shortTitleAr:'120 برومبتًا للمعلمين',shortTitleEn:'120 Teacher Prompts',
    category:'ذكاء اصطناعي',categoryAr:'ذكاء اصطناعي',categoryEn:'Artificial Intelligence',label:'توفير وقت التحضير',labelEn:'Save planning time',priceAED:79,
    cover:'previews/product-01-cover.png',previewPdf:'previews/product-01-preview.pdf',
    description:'مكتبة عربية من 120 برومبتًا أصليًا موزعة على 12 قسمًا، مع هدف ومثال وحقول جاهزة للتخصيص وتنبيهات للخصوصية والتحقق.',descriptionEn:'An Arabic-first library of 120 original prompts across 12 sections, with goals, examples, editable fields, privacy notes, and verification guidance.',
    audience:'للمعلمين وقادة المواد الراغبين في استخدام أدوات الذكاء الاصطناعي بوعي داخل سير العمل اليومي.',audienceEn:'For teachers and subject leaders using AI responsibly in daily workflows.',
    includes:['PDF كامل من 38 صفحة ونسخة DOCX قابلة للتحرير','نسختا Markdown وTXT للنسخ السريع','120 برومبتًا: 10 برومبتات في كل قسم'],includesEn:['38-page PDF and editable DOCX','Markdown and TXT quick-copy versions','120 prompts across 12 sections'],
    previewHook:'شاهد بنية البرومبت الجيد، وطريقة تحويل هدف درس واحد إلى نشاط متمايز وثلاثة أسئلة تقويمية دون مشاركة بيانات طلاب.',previewHookEn:'See how a well-structured prompt turns one lesson goal into differentiated activity and assessment questions without sharing student data.',accent:'violet',
  },
  {
    id:'lesson-5e',number:'02',availability:'ready',categoryId:'planning',
    title:'حزمة تخطيط الدروس التفاعلية بنموذج 5E',titleAr:'حزمة تخطيط الدروس التفاعلية بنموذج 5E',titleEn:'Interactive 5E Lesson Planning Kit',
    shortTitle:'تخطيط الدروس بنموذج 5E',shortTitleAr:'تخطيط الدروس بنموذج 5E',shortTitleEn:'5E Lesson Planning',
    category:'تخطيط الدروس',categoryAr:'تخطيط الدروس',categoryEn:'Lesson Planning',label:'من الفكرة إلى التقويم',labelEn:'From idea to assessment',priceAED:99,
    cover:'previews/product-02-cover.png',previewPdf:'previews/product-02-preview.pdf',
    description:'حزمة تخطيط قابلة للتعديل تشمل دليل 5E وقوالب يومية وأسبوعية ووحدة دراسية، مع ست خطط دروس أصلية مكتملة.',descriptionEn:'An editable planning kit with a 5E guide, daily, weekly, and unit templates, plus six complete original lesson plans.',
    audience:'للمعلمين والمشرفين الذين يريدون تخطيطًا تفاعليًا واضح الخطوات بدل البدء من صفحة فارغة.',audienceEn:'For teachers and supervisors who want clear interactive planning instead of a blank page.',
    includes:['PDF نهائي ودليل DOCX كامل قابل للتعديل','6 قوالب DOCX منفصلة للاستخدام المباشر','6 خطط مكتملة في العلوم والرياضيات والعربية والإنجليزية'],includesEn:['Final PDF and editable DOCX guide','Six standalone DOCX templates','Six completed plans across four subjects'],
    previewHook:'اطّلع على نموذج مصغر يربط سؤال الجذب بمهمة الاستكشاف، ثم يحول ملاحظات الطلاب إلى دليل تقويم قابل للملاحظة.',previewHookEn:'Preview a model connecting an engage question to exploration and observable assessment evidence.',accent:'cyan',
  },
  {
    id:'student-tracker',number:'03',availability:'ready',categoryId:'assessment',
    title:'متابع أداء الطلاب الذكي',titleAr:'متابع أداء الطلاب الذكي',titleEn:'Smart Student Performance Tracker',
    shortTitle:'متابع أداء الطلاب',shortTitleAr:'متابع أداء الطلاب',shortTitleEn:'Student Performance Tracker',
    category:'متابعة وتقويم',categoryAr:'متابعة وتقويم',categoryEn:'Tracking & Assessment',label:'قرارات مبنية على الملاحظة',labelEn:'Observation-based decisions',priceAED:89,
    cover:'previews/product-03-cover.png',previewPdf:'previews/product-03-preview.pdf',
    description:'مصنف Excel بدون ماكرو لمتابعة الدرجات والحضور والمهارات، مع لوحة مؤشرات ورسوم وتقارير فردية قابلة للطباعة.',descriptionEn:'A macro-free Excel workbook for grades, attendance, and skills with a dashboard, charts, and printable individual reports.',
    audience:'للمعلمين الذين يحتاجون إلى متابعة صفية منتظمة دون أن تتحول عملية الرصد إلى عبء إداري.',audienceEn:'For teachers who need consistent classroom tracking without administrative burden.',
    includes:['8 أوراق عمل مترابطة و565 صيغة محمية','لوحة مؤشرات بثلاثة رسوم وإشارات خطر','دليل PDF وDOCX وقالب CSV للاستيراد'],includesEn:['Eight linked sheets and 565 protected formulas','Dashboard with three charts and risk flags','PDF/DOCX guide and CSV import template'],
    previewHook:'استكشف طريقة الانتقال من ملاحظة صفية قصيرة إلى إجراء دعم محدد، مع مثال على قراءة الاتجاهات دون تصنيف الطالب أو اختزال أدائه.',previewHookEn:'See how a short classroom observation becomes a specific support action without reducing a student to a label.',accent:'rose',
  },
]);
