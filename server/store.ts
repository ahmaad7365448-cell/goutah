import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import crypto from 'node:crypto';
import { createClient } from '@supabase/supabase-js';
import type {
  CityInfo,
  MartyrRecord,
  MartyrStatus,
  PublisherRelation,
  StoryRecord,
  Tribute,
  UserRole,
} from '../src/types.js';

const supabaseUrl = (
  process.env.SUPABASE_URL ||
  process.env.VITE_SUPABASE_URL ||
  ''
).trim();

const supabaseKey = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_ANON_KEY ||
  process.env.VITE_SUPABASE_ANON_KEY ||
  ''
).trim();

if (!supabaseUrl || !supabaseKey) {
  console.error(
    '⚠️ تنبيه: متغيرات VITE_SUPABASE_URL أو VITE_SUPABASE_ANON_KEY غير موجودة في ملف .env أو .env.local'
  );
} else {
  console.log('✅ تم التعرّف على إعدادات Supabase:', supabaseUrl);
}

export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder-key',
  {
    auth: { persistSession: false },
  }
);

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  passwordSalt: string;
  passwordHash: string;
  createdAt: string;
  username?: string;
  phone?: string;
  avatarUrl?: string;
}

export interface StoredStory extends StoryRecord {
  createdById: string;
}

export interface StoredVideo {
  id: string;
  title: string;
  videoUrl: string;
  filmingLocation: string;
  cityId: string;
  timeframe?: string;
  description?: string;
  publisherName: string;
  createdById: string;
  createdAt: string;
}

export const PUBLISHER_RELATIONS: PublisherRelation[] = [
  'أخ/أخت',
  'قريب',
  'صديق',
  'جار',
  'توثيق عام',
];

export const CITIES: CityInfo[] = [
  {
    id: 'arbin',
    name: 'عربين',
    featured: true,
    description:
      'مدينةُ المساجد والبساتين في قلب الغوطة الشرقية، عُرفت بأهلها المتكاتفين وصمودهم الإنساني والاجتماعي وتوثيقها الذاكرةَ الحيّة لأبنائها.',
  },
  {
    id: 'douma',
    name: 'دوما',
    description:
      'حاضرة الغوطة الشرقية الكبرى، ومدينة العلم والأسواق العريقة التي قدّمت خيرة أبنائها في ساحات التعليم والطب والعمل المدني.',
  },
  {
    id: 'harasta',
    name: 'حرستا',
    description:
      'البوابة الشمالية للغوطة الشرقية، مدينة الكوادر الهندسية والطاقات الشابة والأسر الدمشقية المتجذرة.',
  },
  {
    id: 'zamalka',
    name: 'زملكا',
    description:
      'البلدة المتاخمة لدمشق، ورمز الصبر والتضامن الشعبي في أحلك الظروف الإنسانية.',
  },
  {
    id: 'kafr-batna',
    name: 'كفر بطنا',
    description:
      'بلدة الأطباء والحرفيين والمزارعين، اشتهرت بسخاء أهلها ومبادراتها الإغاثية والتعليمية.',
  },
  {
    id: 'saqba',
    name: 'سقبا',
    description:
      'مدينة الصناعة والنجارة والعمل الدؤوب، وموطن العائلات المتآزرة في قلب الغوطة.',
  },
  {
    id: 'hamouriya',
    name: 'حمورية',
    description:
      'البلدة الزراعية الوادعة التي احتضنت آلاف النازحين وشاركتهم اللقمة والمأوى.',
  },
  {
    id: 'jisrin',
    name: 'جسرين',
    description:
      'بلدة البساتين الخضراء والمياه الجارية، وتاريخٌ طويل من الكرامة والعمل الاجتماعي.',
  },
  {
    id: 'ein-tarma',
    name: 'عين ترما',
    description:
      'الواحة القريبة من نهر بردى، وحاضنة العائلات الصامدة في وادي الغوطة.',
  },
  {
    id: 'maliha',
    name: 'المليحة',
    description:
      'بلدة التراث والكروم على تخوم الغوطة الجنوبية، وسجلّ حافل بالتضحية والوفاء.',
  },
  {
    id: 'nashabiya',
    name: 'النشابية',
    description:
      'حاضرة المرج الشرقي، بأرضها المعطاءة وأبنائها الذين ذادوا عن كرامة أهلهم.',
  },
  {
    id: 'hazza',
    name: 'حزة',
    description:
      'البلدة الهادئة بين سقبا وعربين، جمعت أهلها على المودّة والتكافل الإنساني.',
  },
  {
    id: 'misraba',
    name: 'مسرابا',
    description:
      'صلة الوصل بين مدن الغوطة الوسطى، وموطن الذكريات الدافئة والعمل التطوعي.',
  },
  {
    id: 'madyara',
    name: 'مديرا',
    description:
      'البلدة الواقعة على أطراف عربين وحرستا، حفظت سيرة أبنائها في ذاكرة الجوار.',
  },
  {
    id: 'beit-sawa',
    name: 'بيت سوى',
    description:
      'البلدة الزراعية العريقة التي ارتبط اسمها بأشجار الجوز والمشمش وأهلها الكرام.',
  },
  {
    id: 'otaya',
    name: 'أوتايا',
    description:
      'بلدة سهل الغوطة والمرج، بأصالة أهلها وصمودهم عبر السنوات الصعبة.',
  },
];

function rowToMartyr(row: Record<string, any>): MartyrRecord {
  return {
    id: row.id,
    fullName: row.full_name,
    kunya: row.kunya || 'غير مذكور',
    cityId: row.city_id,
    cityName: row.city_name,
    profession: row.profession,
    martyrdomYear: row.martyrdom_year,
    martyrdomDate: row.martyrdom_date || '',
    biography: row.biography,
    photoUrl: row.photo_url ?? null,
    fatihaCount: row.fatiha_count ?? 0,
    tributes: Array.isArray(row.tributes) ? row.tributes : [],
    publisherRelation: (row.publisher_relation as PublisherRelation) || 'توثيق عام',
    verified: Boolean(row.verified),
    status: (row.status as MartyrStatus) || 'approved',
    createdById: row.created_by_id,
    createdByName: row.created_by_name,
    createdAt: row.created_at,
  };
}

function rowToStory(row: Record<string, any>): StoredStory {
  const isAnonymous = Boolean(row.is_anonymous);
  return {
    id: row.id,
    title: row.title,
    cityId: row.city_id,
    cityName: row.city_name,
    timeframe: row.timeframe || '',
    content: row.content,
    isAnonymous,
    authorDisplayName: isAnonymous ? 'أحد أبناء الغوطة' : row.author_real_name,
    readCount: row.read_count ?? 0,
    createdAt: row.created_at,
    createdById: row.created_by_id || '',
  };
}

function rowToUser(row: Record<string, any>): StoredUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    role: row.role as UserRole,
    passwordSalt: row.password_salt,
    passwordHash: row.password_hash,
    createdAt: row.created_at,
    username: row.username ?? undefined,
    phone: row.phone ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
  };
}

function mapVideoRow(row: Record<string, unknown>): StoredVideo {
  return {
    id: String(row.id),
    title: String(row.title),
    videoUrl: String(row.video_url),
    filmingLocation: String(row.filming_location),
    cityId: String(row.city_id),
    timeframe: row.timeframe ? String(row.timeframe) : undefined,
    description: row.description ? String(row.description) : undefined,
    publisherName: String(row.publisher_name),
    createdById: String(row.created_by_id),
    createdAt: String(row.created_at),
  };
}

export async function getCitiesWithCounts(): Promise<CityInfo[]> {
  const { data } = await supabase
    .from('ghouta_martyrs')
    .select('city_id')
    .eq('status', 'approved');

  const counts = new Map<string, number>();
  for (const row of data || []) {
    counts.set(row.city_id, (counts.get(row.city_id) ?? 0) + 1);
  }

  return CITIES.map((city) => ({
    ...city,
    martyrCount: counts.get(city.id) ?? 0,
  }));
}

export async function getArchiveStats() {
  const { data } = await supabase
    .from('ghouta_martyrs')
    .select('city_id, fatiha_count')
    .eq('status', 'approved');

  const rows = data || [];
  const activeCityIds = new Set(rows.map((r) => r.city_id));
  const totalFatiha = rows.reduce((sum, r) => sum + (r.fatiha_count || 0), 0);

  return {
    totalMartyrs: rows.length,
    totalCities: CITIES.length,
    activeCities: activeCityIds.size,
    totalFatiha,
  };
}

export async function listMartyrs(filters: {
  cityId?: string;
  q?: string;
  profession?: string;
  year?: string;
  includeAllStatuses?: boolean;
  createdById?: string;
  status?: MartyrStatus;
}): Promise<MartyrRecord[]> {
  let query = supabase
    .from('ghouta_martyrs')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters.createdById) {
    query = query.eq('created_by_id', filters.createdById);
  }
  if (filters.status) {
    query = query.eq('status', filters.status);
  } else if (!filters.includeAllStatuses) {
    query = query.eq('status', 'approved');
  }
  if (filters.cityId?.trim()) {
    query = query.eq('city_id', filters.cityId.trim());
  }

  const { data, error } = await query;
  if (error || !data) return [];

  const q = filters.q?.trim().toLowerCase() ?? '';
  const profession = filters.profession?.trim().toLowerCase() ?? '';
  const year = filters.year?.trim() ?? '';

  return data.map(rowToMartyr).filter((m) => {
    if (profession && !m.profession.toLowerCase().includes(profession)) return false;
    if (year && m.martyrdomYear !== year && !m.martyrdomDate.startsWith(year)) return false;
    if (q) {
      const haystack = [
        m.fullName,
        m.kunya,
        m.profession,
        m.cityName,
        m.biography,
        m.martyrdomDate,
        m.martyrdomYear,
      ]
        .join(' ')
        .toLowerCase();
      if (!haystack.includes(q)) return false;
    }
    return true;
  });
}

export async function getMartyrById(id: string): Promise<MartyrRecord | undefined> {
  const { data, error } = await supabase
    .from('ghouta_martyrs')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return undefined;
  return rowToMartyr(data);
}

export function normalizeArabic(text: string): string {
  return text
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

export async function findDuplicateMartyrs(
  cityId: string,
  fullName: string
): Promise<MartyrRecord[]> {
  const normalized = normalizeArabic(fullName);
  const tokens = normalized.split(' ').filter((t) => t.length >= 2);
  if (tokens.length < 2) return [];

  const { data } = await supabase
    .from('ghouta_martyrs')
    .select('*')
    .eq('city_id', cityId)
    .neq('status', 'rejected');

  if (!data) return [];

  const first = tokens[0];
  const last = tokens[tokens.length - 1];

  return data.map(rowToMartyr).filter((m) => {
    const candidate = normalizeArabic(m.fullName);
    if (candidate === normalized) return true;
    const cTokens = candidate.split(' ').filter((t) => t.length >= 2);
    if (cTokens.length < 2) return false;
    const hasFirst = cTokens.some((t) => t === first || t.includes(first));
    const hasLast = cTokens.some((t) => t === last || t.includes(last));
    return hasFirst && hasLast;
  });
}

export async function uploadMartyrPhoto(
  buffer: Buffer,
  ext: 'jpg' | 'png' | 'webp',
  mime: string
): Promise<string> {
  const filename = `${crypto.randomUUID()}.${ext}`;
  const { error } = await supabase.storage
    .from('martyrs-photos')
    .upload(filename, buffer, {
      contentType: mime,
      upsert: false,
    });

  if (error) {
    console.error('❌ Supabase upload error:', error);
    throw new Error(`فشل رفع الصورة: ${error.message}`);
  }

  const { data } = supabase.storage.from('martyrs-photos').getPublicUrl(filename);
  return data.publicUrl;
}

export async function createMartyr(input: {
  fullName: string;
  kunya: string;
  cityId: string;
  profession: string;
  martyrdomYear: string;
  martyrdomDate: string;
  biography: string;
  photoUrl: string | null;
  publisherRelation: PublisherRelation;
  createdById: string;
  createdByName: string;
  autoApprove?: boolean;
}): Promise<MartyrRecord> {
  const city = CITIES.find((c) => c.id === input.cityId);
  if (!city) {
    throw new Error('المدينة المختارة غير موجودة');
  }

  const id = `m-${city.id}-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  const row = {
    id,
    full_name: input.fullName,
    kunya: input.kunya,
    city_id: city.id,
    city_name: city.name,
    profession: input.profession,
    martyrdom_year: input.martyrdomYear,
    martyrdom_date: input.martyrdomDate,
    biography: input.biography,
    photo_url: input.photoUrl,
    fatiha_count: 0,
    tributes: [],
    publisher_relation: input.publisherRelation,
    verified: Boolean(input.autoApprove),
    status: input.autoApprove ? 'approved' : 'pending',
    created_by_id: input.createdById,
    created_by_name: input.createdByName,
    created_at: now,
  };

  const { data, error } = await supabase
    .from('ghouta_martyrs')
    .insert(row)
    .select()
    .single();

  if (error || !data) {
    console.error('❌ Supabase createMartyr error:', error);
    throw new Error(
      error?.message
        ? `تعذّر حفظ السيرة: ${error.message}`
        : 'تعذّر حفظ السيرة في قاعدة البيانات.'
    );
  }

  return rowToMartyr(data);
}

export async function updateMartyr(
  id: string,
  updates: {
    fullName: string;
    kunya: string;
    cityId: string;
    profession: string;
    martyrdomYear: string;
    martyrdomDate: string;
    biography: string;
    photoUrl?: string | null;
    publisherRelation: PublisherRelation;
  }
): Promise<MartyrRecord | null> {
  const city = CITIES.find((c) => c.id === updates.cityId);
  if (!city) {
    throw new Error('المدينة المختارة غير موجودة');
  }

  const patch: Record<string, any> = {
    full_name: updates.fullName,
    kunya: updates.kunya,
    city_id: city.id,
    city_name: city.name,
    profession: updates.profession,
    martyrdom_year: updates.martyrdomYear,
    martyrdom_date: updates.martyrdomDate,
    biography: updates.biography,
    publisher_relation: updates.publisherRelation,
  };

  if (updates.photoUrl !== undefined) {
    patch.photo_url = updates.photoUrl;
  }

  const { data, error } = await supabase
    .from('ghouta_martyrs')
    .update(patch)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error || !data) return null;
  return rowToMartyr(data);
}

export async function reviewMartyr(
  id: string,
  decision: { status?: MartyrStatus; verified?: boolean }
): Promise<MartyrRecord | null> {
  const patch: Record<string, any> = {};

  if (decision.status) {
    patch.status = decision.status;
    if (decision.status === 'approved' && decision.verified === undefined) {
      patch.verified = true;
    }
    if (decision.status === 'rejected') {
      patch.verified = false;
    }
  }
  if (typeof decision.verified === 'boolean') {
    patch.verified = decision.verified;
  }

  const { data, error } = await supabase
    .from('ghouta_martyrs')
    .update(patch)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error || !data) return null;
  return rowToMartyr(data);
}

export async function incrementFatiha(id: string): Promise<number | null> {
  const current = await getMartyrById(id);
  if (!current) return null;

  const nextCount = (current.fatihaCount || 0) + 1;
  const { error } = await supabase
    .from('ghouta_martyrs')
    .update({ fatiha_count: nextCount })
    .eq('id', id);

  if (error) return null;
  return nextCount;
}

export async function addTribute(
  martyrId: string,
  input: { authorName: string; relation: string; message: string }
): Promise<Tribute | null> {
  const current = await getMartyrById(martyrId);
  if (!current) return null;

  const tribute: Tribute = {
    id: `t-${crypto.randomUUID().slice(0, 8)}`,
    authorName: input.authorName,
    relation: input.relation,
    message: input.message,
    createdAt: new Date().toISOString(),
  };

  const nextTributes = [tribute, ...(current.tributes || [])];
  const { error } = await supabase
    .from('ghouta_martyrs')
    .update({ tributes: nextTributes })
    .eq('id', martyrId);

  if (error) return null;
  return tribute;
}

export async function deleteTribute(martyrId: string, tributeId: string): Promise<boolean> {
  const current = await getMartyrById(martyrId);
  if (!current) return false;

  const nextTributes = (current.tributes || []).filter((t) => t.id !== tributeId);
  if (nextTributes.length === (current.tributes || []).length) return false;

  const { error } = await supabase
    .from('ghouta_martyrs')
    .update({ tributes: nextTributes })
    .eq('id', martyrId);

  return !error;
}

export async function findUserByEmail(email: string): Promise<StoredUser | undefined> {
  const normalized = email.trim().toLowerCase();
  const { data, error } = await supabase
    .from('ghouta_users')
    .select('*')
    .eq('email', normalized)
    .maybeSingle();

  if (error) {
    console.error('❌ Supabase findUserByEmail error:', error);
  }

  return data ? rowToUser(data) : undefined;
}

export async function findUserById(id: string): Promise<StoredUser | undefined> {
  const { data } = await supabase
    .from('ghouta_users')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  return data ? rowToUser(data) : undefined;
}

export async function createUser(input: {
  name: string;
  email: string;
  password: string;
}): Promise<StoredUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(input.password, salt, 64).toString('hex');

  const { count, error: countError } = await supabase
    .from('ghouta_users')
    .select('*', { count: 'exact', head: true });

  if (countError) {
    console.error('❌ Supabase ghouta_users count error:', countError);
    throw new Error(`خطأ في جدول المستخدمين: ${countError.message}`);
  }

  const isFirstUser = (count ?? 0) === 0;

  const row = {
    id: `u-${crypto.randomUUID().slice(0, 10)}`,
    name: input.name.trim(),
    email: normalizedEmail,
    role: isFirstUser ? 'admin' : 'member',
    password_salt: salt,
    password_hash: hash,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('ghouta_users')
    .insert(row)
    .select()
    .single();

  if (error || !data) {
    console.error('❌ Supabase createUser insert error:', error);
    throw new Error(
      error?.message
        ? `تعذّر إنشاء الحساب: ${error.message}`
        : 'تعذّر إنشاء الحساب في قاعدة البيانات.'
    );
  }

  return rowToUser(data);
}

export async function findOrCreateOAuthUser(input: {
  name: string;
  email: string;
}): Promise<StoredUser> {
  const existing = await findUserByEmail(input.email);
  if (existing) {
    return existing;
  }
  const randomPassword = crypto.randomBytes(24).toString('hex');
  return createUser({
    name: input.name || input.email.split('@')[0],
    email: input.email,
    password: randomPassword,
  });
}

export function verifyPassword(user: StoredUser, password: string): boolean {
  const candidate = crypto.scryptSync(password, user.passwordSalt, 64);
  const stored = Buffer.from(user.passwordHash, 'hex');
  if (candidate.length !== stored.length) return false;
  return crypto.timingSafeEqual(candidate, stored);
}

export async function listStories(filters: {
  cityId?: string;
  q?: string;
}): Promise<StoredStory[]> {
  let query = supabase
    .from('ghouta_stories')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters.cityId && filters.cityId !== 'all') {
    query = query.eq('city_id', filters.cityId.trim());
  }

  const { data, error } = await query;
  if (error || !data) return [];

  const q = filters.q?.trim().toLowerCase() ?? '';
  return data.map(rowToStory).filter((s) => {
    if (!q) return true;
    const haystack =
      `${s.title} ${s.content} ${s.cityName} ${s.timeframe} ${s.authorDisplayName}`.toLowerCase();
    return haystack.includes(q);
  });
}

export async function getStoryById(id: string): Promise<StoredStory | undefined> {
  const { data } = await supabase
    .from('ghouta_stories')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  return data ? rowToStory(data) : undefined;
}

export async function createStory(input: {
  title: string;
  cityId: string;
  timeframe: string;
  content: string;
  isAnonymous: boolean;
  authorRealName: string;
  createdById: string;
}): Promise<StoredStory> {
  let cityName = 'الغوطة الشرقية بشكل عام';
  if (input.cityId !== 'ghouta-general') {
    const foundCity = CITIES.find((c) => c.id === input.cityId);
    if (!foundCity) {
      throw new Error('المدينة المختارة غير موجودة');
    }
    cityName = foundCity.name;
  }

  const row = {
    id: `st-${crypto.randomUUID().slice(0, 8)}`,
    title: input.title,
    city_id: input.cityId,
    city_name: cityName,
    timeframe: input.timeframe,
    content: input.content,
    is_anonymous: input.isAnonymous,
    author_real_name: input.authorRealName,
    created_by_id: input.createdById,
    read_count: 0,
    created_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('ghouta_stories')
    .insert(row)
    .select()
    .single();

  if (error || !data) {
    console.error('❌ Supabase createStory error:', error);
    throw new Error(
      error?.message
        ? `تعذّر نشر القصة: ${error.message}`
        : 'تعذّر نشر القصة في قاعدة البيانات.'
    );
  }

  return rowToStory(data);
}

export async function updateStory(
  id: string,
  updates: {
    title: string;
    cityId: string;
    timeframe: string;
    content: string;
    isAnonymous: boolean;
  }
): Promise<StoredStory | null> {
  let cityName = 'الغوطة الشرقية بشكل عام';
  if (updates.cityId !== 'ghouta-general') {
    const foundCity = CITIES.find((c) => c.id === updates.cityId);
    if (!foundCity) {
      throw new Error('المدينة المختارة غير موجودة');
    }
    cityName = foundCity.name;
  }

  const { data, error } = await supabase
    .from('ghouta_stories')
    .update({
      title: updates.title,
      city_id: updates.cityId,
      city_name: cityName,
      timeframe: updates.timeframe,
      content: updates.content,
      is_anonymous: updates.isAnonymous,
    })
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error || !data) return null;
  return rowToStory(data);
}

export async function deleteStory(id: string): Promise<boolean> {
  const { error } = await supabase.from('ghouta_stories').delete().eq('id', id);
  return !error;
}

export async function incrementStoryRead(id: string): Promise<number | null> {
  const { data } = await supabase
    .from('ghouta_stories')
    .select('read_count')
    .eq('id', id)
    .maybeSingle();

  if (!data) return null;

  const nextCount = (data.read_count || 0) + 1;
  const { error } = await supabase
    .from('ghouta_stories')
    .update({ read_count: nextCount })
    .eq('id', id);

  if (error) return null;
  return nextCount;
}

export async function updateUserProfile(
  id: string,
  updates: {
    name: string;
    username?: string | null;
    phone?: string | null;
    avatarUrl?: string | null;
  }
): Promise<StoredUser | undefined> {
  const cleanUsername = updates.username ? updates.username.trim().toLowerCase() : null;

  if (cleanUsername) {
    const { data: existing } = await supabase
      .from('ghouta_users')
      .select('id')
      .eq('username', cleanUsername)
      .neq('id', id)
      .maybeSingle();

    if (existing) {
      throw new Error('اسم المستخدم هذا مستخدم بالفعل، يرجى اختيار اسم آخر.');
    }
  }

  const payload: Record<string, unknown> = {
    name: updates.name.trim(),
    username: cleanUsername,
    phone: updates.phone ? updates.phone.trim() : null,
  };

  if (updates.avatarUrl !== undefined) {
    payload.avatar_url = updates.avatarUrl;
  }

  const { data, error } = await supabase
    .from('ghouta_users')
    .update(payload)
    .eq('id', id)
    .select()
    .maybeSingle();

  if (error || !data) return undefined;
  return rowToUser(data);
}

export async function updateUserPassword(id: string, newPassword: string): Promise<boolean> {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(newPassword, salt, 64).toString('hex');

  const { error } = await supabase
    .from('ghouta_users')
    .update({
      password_salt: salt,
      password_hash: hash,
    })
    .eq('id', id);

  return !error;
}

export async function listVideos(filters?: {
  cityId?: string;
  q?: string;
}): Promise<StoredVideo[]> {
  let query = supabase
    .from('ghouta_videos')
    .select('*')
    .order('created_at', { ascending: false });

  if (filters?.cityId && filters.cityId !== 'all') {
    query = query.eq('city_id', filters.cityId);
  }

  const { data, error } = await query;
  if (error || !data) return [];

  let items = data.map((row) => mapVideoRow(row as Record<string, unknown>));

  if (filters?.q && filters.q.trim()) {
    const q = filters.q.trim().toLowerCase();
    items = items.filter(
      (v) =>
        v.title.toLowerCase().includes(q) ||
        v.filmingLocation.toLowerCase().includes(q) ||
        (v.description || '').toLowerCase().includes(q) ||
        (v.timeframe || '').toLowerCase().includes(q)
    );
  }

  return items;
}

export async function getVideoById(id: string): Promise<StoredVideo | null> {
  const { data, error } = await supabase
    .from('ghouta_videos')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error || !data) return null;
  return mapVideoRow(data as Record<string, unknown>);
}

export async function createVideo(input: {
  title: string;
  videoUrl: string;
  filmingLocation: string;
  cityId: string;
  timeframe?: string;
  description?: string;
  publisherName: string;
  createdById: string;
}): Promise<StoredVideo> {
  const id = `vid_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  const createdAt = new Date().toISOString();

  const { data, error } = await supabase
    .from('ghouta_videos')
    .insert({
      id,
      title: input.title,
      video_url: input.videoUrl,
      filming_location: input.filmingLocation,
      city_id: input.cityId,
      timeframe: input.timeframe || null,
      description: input.description || null,
      publisher_name: input.publisherName,
      created_by_id: input.createdById,
      created_at: createdAt,
    })
    .select('*')
    .single();

  if (error || !data) {
    console.error('❌ Supabase createVideo error:', error);
    throw new Error(
      error?.message
        ? `تعذّر حفظ المقطع الوثائقي: ${error.message}`
        : 'تعذّر حفظ المقطع الوثائقي في قاعدة البيانات.'
    );
  }

  return mapVideoRow(data as Record<string, unknown>);
}

export async function deleteVideo(id: string): Promise<boolean> {
  const { error } = await supabase.from('ghouta_videos').delete().eq('id', id);
  return !error;
}