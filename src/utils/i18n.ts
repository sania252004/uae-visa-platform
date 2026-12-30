import { Language } from '../types';

export const LANGUAGES: { code: Language; label: string; native: string; dir: 'ltr' | 'rtl' }[] = [
  { code: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { code: 'ar', label: 'Arabic', native: 'العربية', dir: 'rtl' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी', dir: 'ltr' },
  { code: 'ur', label: 'Urdu', native: 'اردو', dir: 'rtl' },
  { code: 'ru', label: 'Russian', native: 'Русский', dir: 'ltr' },
  { code: 'zh', label: 'Chinese', native: '中文', dir: 'ltr' },
];

type Dict = Record<string, string>;

const EN: Dict = {
  nav_home: 'Home',
  nav_apply: 'Apply Visa',
  nav_flights: 'Flights',
  nav_track: 'Track Status',
  nav_staff: 'Staff Portal',
  nav_admin: 'Admin',
  hero_badge: 'Licensed Submission Workflow • Secure Encrypted Portal',
  hero_title: 'UAE Visit Visas & Flights, Without the Back-and-Forth.',
  hero_subtitle:
    'Apply online in minutes with instant passport reading, real-time photo quality checks, genuine flight booking, and 24/7 multilingual guidance.',
  cta_start: 'Start Visa Application',
  cta_track: 'Track Application',
  cta_flights: 'Search Flights',
  finder_title: 'Instant Visa & Document Finder',
  finder_subtitle: 'Tell us who is travelling to get the exact visa match and checklist.',
  finder_nationality: 'Nationality',
  finder_who: 'Who is travelling?',
  finder_days: 'Trip duration',
  finder_go: 'See Recommended Visa',
  section_visas: 'Choose Your UAE Visit Visa',
  section_visas_sub: 'Transparent government + service fees updated live from our Admin Panel.',
  section_journey: 'How Your Application Works',
  section_journey_sub: 'Eight clear steps from document upload to secure e-Visa delivery.',
  section_security: 'Security Built In From Day One',
  footer_disclaimer:
    'Important: SafarUAE is the application, document, and workflow platform. Visit visas are approved solely by UAE immigration authorities and submitted through our licensed official channels.',
};

const AR: Dict = {
  nav_home: 'الرئيسية',
  nav_apply: 'تقديم تأشيرة',
  nav_flights: 'رحلات الطيران',
  nav_track: 'تتبع الطلب',
  nav_staff: 'لوحة الموظفين',
  nav_admin: 'الإدارة',
  hero_badge: 'مسار تقديم مرخص • بوابة مشفرة وآمنة',
  hero_title: 'تأشيرات زيارة الإمارات وتذاكر الطيران بكل سهولة ووضوح.',
  hero_subtitle:
    'قدّم طلبك عبر الإنترنت خلال دقائق مع قراءة ذكية لجواز السفر، وفحص فوري لجودة الصور، وحجز رحلات حقيقية، ودعم متعدد اللغات على مدار الساعة.',
  cta_start: 'ابدأ طلب التأشيرة',
  cta_track: 'تتبع طلبك',
  cta_flights: 'ابحث عن رحلة',
  finder_title: 'محدد التأشيرة والمستندات الفوري',
  finder_subtitle: 'أخبرنا من يسافر لنعرض لك التأشيرة الأنسب وقائمة المستندات المطلوبة.',
  finder_nationality: 'الجنسية',
  finder_who: 'من المسافر؟',
  finder_days: 'مدة الرحلة',
  finder_go: 'عرض التأشيرة المقترحة',
  section_visas: 'اختر تأشيرة زيارة الإمارات المناسبة',
  section_visas_sub: 'رسوم حكومية ورسوم خدمة شفافة ومحدّثة مباشرة من لوحة الإدارة.',
  section_journey: 'كيف يعمل طلب التأشيرة؟',
  section_journey_sub: 'ثماني خطوات واضحة من رفع المستندات حتى استلام التأشيرة برابط آمن.',
  section_security: 'الأمان مدمج منذ اليوم الأول',
  footer_disclaimer:
    'تنبيه مهم: هذه المنصة مخصصة لإدارة الطلبات والمستندات وسير العمل. تصدر قرارات الموافقة على التأشيرات حصرياً من الجهات الرسمية في دولة الإمارات.',
};

const HI: Dict = {
  nav_home: 'होम',
  nav_apply: 'वीज़ा आवेदन',
  nav_flights: 'फ्लाइट्स',
  nav_track: 'स्टेटस ट्रैक करें',
  nav_staff: 'स्टाफ पोर्टल',
  nav_admin: 'एडमिन',
  hero_badge: 'लाइसेंस प्राप्त सबमिशन • सुरक्षित एन्क्रिप्टेड पोर्टल',
  hero_title: 'UAE विज़िट वीज़ा और फ्लाइट्स, बिना किसी झंझट के।',
  hero_subtitle:
    'तुरंत पासपोर्ट रीडिंग, लाइव फोटो क्वालिटी चेक, असली फ्लाइट बुकिंग और 24/7 बहुभाषी सहायता के साथ मिनटों में ऑनलाइन आवेदन करें।',
  cta_start: 'वीज़ा आवेदन शुरू करें',
  cta_track: 'आवेदन ट्रैक करें',
  cta_flights: 'फ्लाइट खोजें',
  finder_title: 'त्वरित वीज़ा और दस्तावेज़ फ़ाइंडर',
  finder_go: 'सुझाया गया वीज़ा देखें',
  section_visas: 'अपना UAE विज़िट वीज़ा चुनें',
};

const UR: Dict = {
  nav_home: 'ہوم',
  nav_apply: 'ویزا اپلائی کریں',
  nav_flights: 'پروازیں',
  nav_track: 'درخواست ٹریک کریں',
  nav_staff: 'اسٹاف پورٹل',
  nav_admin: 'ایڈمن',
  hero_badge: 'لائسنس یافتہ سبمیشن • محفوظ انکرپٹڈ پورٹل',
  hero_title: 'یو اے ای وزٹ ویزا اور فلائٹ ٹکٹس، آسان اور شفاف۔',
  hero_subtitle:
    'پاسپورٹ کی فوری ریڈنگ، لائیو فوٹو کوالٹی چیک، حقیقی فلائٹ بکنگ اور 24/7 رہنمائی کے ساتھ منٹوں میں آن لائن اپلائی کریں۔',
  cta_start: 'ویزا درخواست شروع کریں',
  cta_track: 'اسٹیٹس چیک کریں',
  cta_flights: 'فلائٹ تلاش کریں',
  finder_title: 'فوری ویزا اور دستاویزات فائنڈر',
  finder_go: 'تجویز کردہ ویزا دیکھیں',
  section_visas: 'اپنا یو اے ای وزٹ ویزا منتخب کریں',
};

const RU: Dict = {
  nav_home: 'Главная',
  nav_apply: 'Подать на визу',
  nav_flights: 'Авиабилеты',
  nav_track: 'Статус заявки',
  nav_staff: 'Портал команды',
  nav_admin: 'Админ',
  hero_badge: 'Лицензированная подача • Зашифрованный портал',
  hero_title: 'Визы в ОАЭ и авиабилеты — быстро и без лишней переписки.',
  hero_subtitle:
    'Оформите заявку онлайн за минуты: считывание паспорта, мгновенная проверка качества фото, настоящие авиабилеты и поддержка 24/7.',
  cta_start: 'Начать заявку',
  cta_track: 'Отследить статус',
  cta_flights: 'Найти рейсы',
  finder_title: 'Быстрый подбор визы и документов',
  finder_go: 'Показать визу',
  section_visas: 'Выберите тип визы в ОАЭ',
};

const ZH: Dict = {
  nav_home: '首页',
  nav_apply: '申请签证',
  nav_flights: '机票预订',
  nav_track: '进度查询',
  nav_staff: '员工后台',
  nav_admin: '管理中心',
  hero_badge: '持牌提交渠道 • 加密安全门户',
  hero_title: '阿联酋访问签证与机票，省心透明一站办理。',
  hero_subtitle: '智能护照识别、实时照片清晰度检测、真实机票预订及全天候多语言助手。',
  cta_start: '开始申请签证',
  cta_track: '查询申请进度',
  cta_flights: '搜索航班',
  finder_title: '快速签证与材料匹配',
  finder_go: '查看推荐签证',
  section_visas: '选择阿联酋访问签证',
};

const DICTS: Record<Language, Dict> = { en: EN, ar: AR, hi: HI, ur: UR, ru: RU, zh: ZH };

export function t(lang: Language, key: string): string {
  return DICTS[lang]?.[key] || EN[key] || key;
}

export function getDir(lang: Language): 'ltr' | 'rtl' {
  return lang === 'ar' || lang === 'ur' ? 'rtl' : 'ltr';
}
