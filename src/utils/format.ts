import type { PublisherRelation } from '../types';

const LEVANTINE_MONTHS = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيار',
  'حزيران',
  'تموز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

export const PUBLISHER_RELATIONS: PublisherRelation[] = [
  'أخ/أخت',
  'قريب',
  'صديق',
  'جار',
  'توثيق عام',
];

export const MARTYRDOM_YEARS: string[] = Array.from({ length: 16 }, (_, idx) =>
  String(2026 - idx)
);

export const PROFESSION_CATEGORIES: { id: string; label: string; keywords: string[] }[] = [
  {
    id: 'cat:education',
    label: 'التعليم والتربية',
    keywords: ['معلّم', 'معلم', 'أستاذ', 'تربو', 'مدرس', 'طالب', 'تعليم'],
  },
  {
    id: 'cat:medical',
    label: 'الطب والإسعاف',
    keywords: ['طبيب', 'دكتور', 'ممرض', 'إسعاف', 'مسعف', 'صحي', 'صيدل', 'جراح'],
  },
  {
    id: 'cat:engineering',
    label: 'الهندسة والإنقاذ',
    keywords: ['مهندس', 'إنقاذ', 'دفاع مدني', 'تقني', 'معمار'],
  },
  {
    id: 'cat:crafts',
    label: 'الحرف والعمل الأهلي',
    keywords: ['خباز', 'خبّاز', 'نجار', 'نجّار', 'حداد', 'حرف', 'مطبخ', 'تطوع', 'سائق'],
  },
  {
    id: 'cat:agriculture',
    label: 'الزراعة والمياه',
    keywords: ['زراع', 'مزارع', 'آبار', 'مياه', 'فلاح'],
  },
];

export function matchesProfessionFilter(profession: string, filterValue: string): boolean {
  if (!filterValue) return true;
  if (filterValue.startsWith('cat:')) {
    const category = PROFESSION_CATEGORIES.find((c) => c.id === filterValue);
    if (!category) return true;
    const lower = profession.toLowerCase();
    return category.keywords.some((kw) => lower.includes(kw));
  }
  return profession === filterValue;
}

export function formatArabicDate(isoDate: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(isoDate);
  if (!match) return isoDate;
  const year = Number(match[1]);
  const monthIdx = Number(match[2]) - 1;
  const day = Number(match[3]);
  const monthName = LEVANTINE_MONTHS[monthIdx] ?? match[2];
  return `${day} ${monthName} ${year}`;
}

export function formatMartyrDateOrYear(martyrdomDate: string, martyrdomYear: string): string {
  if (martyrdomDate && /^\d{4}-\d{2}-\d{2}$/.test(martyrdomDate)) {
    return formatArabicDate(martyrdomDate);
  }
  return martyrdomYear ? `عام ${martyrdomYear}` : 'غير محدد';
}

export function formatRelativeDate(isoTimestamp: string): string {
  const date = new Date(isoTimestamp);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getDate()} ${LEVANTINE_MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

export function extractYear(isoDate: string, fallbackYear = ''): string {
  const match = /^(\d{4})/.exec(isoDate);
  return match ? match[1] : fallbackYear;
}

export function getInitialMonogram(fullName: string): string {
  const cleaned = fullName
    .replace(/^(الدكتور|المهندس|الأستاذ|الشيخ|الشهيد)\s+/u, '')
    .trim();
  return cleaned.charAt(0) || 'ش';
}

export function normalizeArabicText(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}
