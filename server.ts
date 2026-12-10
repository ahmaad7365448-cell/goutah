import dotenv from 'dotenv';
dotenv.config({ path: '.env.local' });
dotenv.config();

import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import path from 'node:path';
import type {
  MartyrStatus,
  PublisherRelation,
  StoryRecord,
  UserRole,
  VideoRecord,
} from './src/types';
import {
  PUBLISHER_RELATIONS,
  addTribute,
  createMartyr,
  createStory,
  createUser,
  createVideo,
  deleteStory,
  deleteTribute,
  deleteVideo,
  findDuplicateMartyrs,
  findUserByEmail,
  findUserById,
  getArchiveStats,
  getCitiesWithCounts,
  getMartyrById,
  getStoryById,
  getVideoById,
  incrementFatiha,
  incrementStoryRead,
  listMartyrs,
  listStories,
  listVideos,
  reviewMartyr,
  updateMartyr,
  updateStory,
  updateUserPassword,
  updateUserProfile,
  uploadMartyrPhoto,
  verifyPassword,
  type StoredStory,
  type StoredVideo,
} from './server/store.ts';

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : 'ghouta_default_session_secret_key_2026';

const TOKEN_TTL_MS = 1000 * 60 * 60 * 24 * 7;

interface TokenPayload {
  uid: string;
  exp: number;
}

function signSessionToken(uid: string): string {
  const payload: TokenPayload = {
    uid,
    exp: Date.now() + TOKEN_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(encoded).digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): TokenPayload | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!encoded || !sig) return null;

  const expectedSig = crypto
    .createHmac('sha256', SESSION_SECRET)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as TokenPayload;
    if (!parsed || typeof parsed.uid !== 'string' || typeof parsed.exp !== 'number') {
      return null;
    }
    if (Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

interface AuthedRequest extends Request {
  authUser?: {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    createdAt: string;
    username?: string;
    phone?: string;
    avatarUrl?: string;
  };
}

async function getOptionalViewer(req: Request) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return undefined;
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) return undefined;
  return findUserById(payload.uid);
}

function formatStoryForViewer(
  story: StoredStory,
  viewer?: { id: string; role: UserRole }
): StoryRecord {
  const { createdById, ...publicStory } = story;
  return {
    ...publicStory,
    canEdit: Boolean(viewer && createdById && viewer.id === createdById),
    canDelete: Boolean(
      viewer && (viewer.role === 'admin' || (createdById && viewer.id === createdById))
    ),
  };
}

function formatVideoForViewer(
  video: StoredVideo,
  viewer?: { id: string; role: UserRole }
): VideoRecord {
  const { createdById, ...publicVideo } = video;
  return {
    ...publicVideo,
    canDelete: Boolean(
      viewer && (viewer.role === 'admin' || (createdById && viewer.id === createdById))
    ),
  };
}

async function requireAuth(req: AuthedRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'يجب تسجيل الدخول أولاً لإتمام هذا الإجراء.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const payload = verifySessionToken(token);
  if (!payload) {
    res.status(401).json({ error: 'انتهت صلاحية الجلسة، يرجى تسجيل الدخول مجدداً.' });
    return;
  }
  const user = await findUserById(payload.uid);
  if (!user) {
    res.status(401).json({ error: 'الحساب غير موجود، يرجى تسجيل الدخول مجدداً.' });
    return;
  }
  req.authUser = {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    createdAt: user.createdAt,
    username: user.username,
    phone: user.phone,
    avatarUrl: user.avatarUrl,
  };
  next();
}

function requireAdmin(req: AuthedRequest, res: Response, next: NextFunction) {
  if (!req.authUser || req.authUser.role !== 'admin') {
    res.status(403).json({ error: 'هذه الصلاحية مخصّصة لمُراجعي السجل فقط.' });
    return;
  }
  next();
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function validateRelation(value: unknown): PublisherRelation {
  if (typeof value === 'string' && PUBLISHER_RELATIONS.includes(value as PublisherRelation)) {
    return value as PublisherRelation;
  }
  return 'توثيق عام';
}

function isSafePhotoUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed) return null;
  if (
    /^https:\/\/[a-z0-9-]+\.supabase\.co\/storage\/v1\/object\/public\/martyrs-photos\/[a-f0-9-]+\.(jpg|png|webp)$/.test(
      trimmed
    ) ||
    /^\/api\/uploads\/[a-f0-9-]+\.(jpg|png|webp)$/.test(trimmed) ||
    /^\/src\/assets\/images\/[a-zA-Z0-9_-]+\.(jpg|png|webp)$/.test(trimmed)
  ) {
    return trimmed;
  }
  return null;
}

function isSafeVideoUrl(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (!trimmed || trimmed.length > 400) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();
    const isYouTube =
      host === 'youtube.com' ||
      host === 'm.youtube.com' ||
      host === 'youtu.be' ||
      host === 'youtube-nocookie.com';
    const isDirectVideo = /\.(mp4|webm|ogg)(\?.*)?$/i.test(parsed.pathname);
    if (!isYouTube && !isDirectVideo) return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function detectImageType(buffer: Buffer): { ext: 'jpg' | 'png' | 'webp'; mime: string } | null {
  if (buffer.length < 12) return null;
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return { ext: 'jpg', mime: 'image/jpeg' };
  }
  if (
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  ) {
    return { ext: 'png', mime: 'image/png' };
  }
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { ext: 'webp', mime: 'image/webp' };
  }
  return null;
}

// Generic IP rate limiter for sensitive endpoints
const rateLimitBuckets = new Map<string, number[]>();

function isRateLimited(bucket: string, ip: string, maxHits: number, windowMs: number): boolean {
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const recent = (rateLimitBuckets.get(key) || []).filter((ts) => now - ts < windowMs);
  if (recent.length >= maxHits) {
    rateLimitBuckets.set(key, recent);
    return true;
  }
  recent.push(now);
  rateLimitBuckets.set(key, recent);
  return false;
}

function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string' && forwarded.trim()) {
    return forwarded.split(',')[0].trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

const CONTACT_CATEGORY_LABELS: Record<string, string> = {
  correction: '✏️ تصحيح بيانات شهيد',
  duplicate: '⚠️ إبلاغ عن تكرار أو مخالفة',
  privacy: '🛡️ طلب خصوصية أو تعديل عائلي',
  bug: '🐞 إبلاغ عن مشكلة تقنية',
  general: '📩 رسالة تواصل أو اقتراح عام',
};

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  // Public: Contact & Report -> Forward directly to Telegram Bot
  app.post('/api/contact', async (req, res) => {
    try {
      if (isRateLimited('contact', getClientIp(req), 5, 10 * 60 * 1000)) {
        res.status(429).json({
          error: 'لقد أرسلت عدة رسائل خلال وقت قصير، يرجى الانتظار بضع دقائق قبل الإرسال مجدداً.',
        });
        return;
      }

      const categoryKey = sanitizeText(req.body?.category, 30) || 'general';
      const categoryLabel =
        CONTACT_CATEGORY_LABELS[categoryKey] || CONTACT_CATEGORY_LABELS.general;
      const senderName = sanitizeText(req.body?.senderName, 100);
      const contactInfo = sanitizeText(req.body?.contactInfo, 140);
      const recordReference = sanitizeText(req.body?.recordReference, 200);
      const accountEmail = sanitizeText(req.body?.accountEmail, 120);
      const message = sanitizeText(req.body?.message, 2500);

      if (senderName.length < 2) {
        res.status(400).json({ error: 'يرجى إدخال الاسم الكريم.' });
        return;
      }
      if (message.length < 10) {
        res.status(400).json({ error: 'يرجى كتابة تفاصيل الرسالة (10 أحرف على الأقل).' });
        return;
      }

      const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
      const chatId = (process.env.TELEGRAM_CHAT_ID || '').trim();

      if (!botToken || !chatId) {
        console.warn('⚠️ TELEGRAM_BOT_TOKEN أو TELEGRAM_CHAT_ID غير مضبوط في .env.local');
        res.status(503).json({
          error:
            'خدمة الاستقبال عبر تيليغرام قيد التفعيل حالياً. يرجى إضافة TELEGRAM_BOT_TOKEN و TELEGRAM_CHAT_ID في ملف البيئة.',
        });
        return;
      }

      const lines = [
        `<b>🏛️ سِجلّ الغوطة الشرقية — بلاغ / رسالة جديدة</b>`,
        ``,
        `<b>الموضوع:</b> ${escapeHtml(categoryLabel)}`,
        `<b>المرسل:</b> ${escapeHtml(senderName)}${
          accountEmail ? ` <i>(حساب مسجّل: ${escapeHtml(accountEmail)})</i>` : ''
        }`,
      ];

      if (contactInfo) {
        lines.push(`<b>وسيلة التواصل:</b> <code>${escapeHtml(contactInfo)}</code>`);
      }
      if (recordReference) {
        lines.push(`<b>السيرة / السجل المعني:</b> ${escapeHtml(recordReference)}`);
      }

      lines.push(``, `<b>التفاصيل:</b>`, escapeHtml(message));

      const telegramRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: lines.join('\n'),
          parse_mode: 'HTML',
          disable_web_page_preview: true,
        }),
      });

      if (!telegramRes.ok) {
        const errBody = await telegramRes.text();
        console.error('❌ Telegram API error:', errBody);
        res.status(502).json({
          error: 'تعذّر إيصال الرسالة إلى بوت تيليغرام، يرجى التأكد من إعدادات البوت والمحاولة مجدداً.',
        });
        return;
      }

      res.status(201).json({ ok: true });
    } catch (err) {
      console.error('❌ Contact route error:', err);
      res.status(500).json({ error: 'حدث خطأ غير متوقع أثناء إرسال الرسالة.' });
    }
  });

  // Public: Cities & Stats
  app.get('/api/cities', async (_req, res) => {
    const [cities, stats] = await Promise.all([getCitiesWithCounts(), getArchiveStats()]);
    res.json({ cities, stats });
  });

  // Public: Approved martyrs list & search
  app.get('/api/martyrs', async (req, res) => {
    const cityId = typeof req.query.city === 'string' ? req.query.city : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const profession =
      typeof req.query.profession === 'string' ? req.query.profession : undefined;
    const year = typeof req.query.year === 'string' ? req.query.year : undefined;

    const [results, stats] = await Promise.all([
      listMartyrs({ cityId, q, profession, year }),
      getArchiveStats(),
    ]);
    res.json({
      martyrs: results,
      stats,
    });
  });

  // Public: Duplicate check by city and fullName
  app.get('/api/martyrs/check-duplicate', async (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId.trim() : '';
    const name = typeof req.query.name === 'string' ? req.query.name.trim() : '';
    if (!cityId || name.length < 4) {
      res.json({ matches: [] });
      return;
    }
    const duplicates = await findDuplicateMartyrs(cityId, name);
    const matches = duplicates.map((m) => ({
      id: m.id,
      fullName: m.fullName,
      kunya: m.kunya,
      cityName: m.cityName,
      martyrdomYear: m.martyrdomYear,
      martyrdomDate: m.martyrdomDate,
    }));
    res.json({ matches });
  });

  // Public: Single martyr profile
  app.get('/api/martyrs/:id', async (req: AuthedRequest, res) => {
    const martyr = await getMartyrById(req.params.id);
    if (!martyr) {
      res.status(404).json({ error: 'السيرة المطلوبة غير موجودة في السجل.' });
      return;
    }
    if (martyr.status !== 'approved') {
      const viewer = await getOptionalViewer(req);
      const canViewUnapproved =
        viewer && (viewer.role === 'admin' || viewer.id === martyr.createdById);
      if (!canViewUnapproved) {
        res.status(404).json({ error: 'السيرة المطلوبة قيد المراجعة أو غير متاحة.' });
        return;
      }
    }
    res.json({ martyr });
  });

  // Auth: Register (Rate limited: max 5 per 15 mins per IP)
  app.post('/api/auth/register', async (req, res) => {
    try {
      if (isRateLimited('register', getClientIp(req), 5, 15 * 60 * 1000)) {
        res.status(429).json({
          error: 'تم تجاوز الحد المسموح لإنشاء الحسابات مؤقتاً، يرجى المحاولة بعد قليل.',
        });
        return;
      }

      const name = sanitizeText(req.body?.name, 80);
      const email = sanitizeText(req.body?.email, 120).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (name.length < 2) {
        res.status(400).json({ error: 'يرجى إدخال الاسم الكامل (حرفين على الأقل).' });
        return;
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        res.status(400).json({ error: 'يرجى إدخال بريد إلكتروني صحيح.' });
        return;
      }
      if (password.length < 6 || password.length > 128) {
        res.status(400).json({ error: 'كلمة المرور يجب أن تكون 6 أحرف على الأقل.' });
        return;
      }

      if (await findUserByEmail(email)) {
        res.status(409).json({ error: 'هذا البريد الإلكتروني مسجّل مسبقاً.' });
        return;
      }

      const user = await createUser({ name, email, password });
      const token = signSessionToken(user.id);
      res.status(201).json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          username: user.username,
          phone: user.phone,
          avatarUrl: user.avatarUrl,
        },
      });
    } catch (err) {
      console.error('❌ Register route error:', err);
      const message =
        err instanceof Error ? err.message : 'تعذّر إنشاء الحساب، يرجى المحاولة مجدداً.';
      res.status(500).json({ error: message });
    }
  });

  // Auth: Login (Rate limited: max 10 per 10 mins per IP)
  app.post('/api/auth/login', async (req, res) => {
    try {
      if (isRateLimited('login', getClientIp(req), 10, 10 * 60 * 1000)) {
        res.status(429).json({
          error: 'محاولات تسجيل دخول كثيرة، يرجى الانتظار بضع دقائق قبل المحاولة مجدداً.',
        });
        return;
      }

      const email = sanitizeText(req.body?.email, 120).toLowerCase();
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!email || !password) {
        res.status(400).json({ error: 'يرجى إدخال البريد الإلكتروني وكلمة المرور.' });
        return;
      }

      const user = await findUserByEmail(email);
      if (!user || !verifyPassword(user, password)) {
        res.status(401).json({ error: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' });
        return;
      }

      const token = signSessionToken(user.id);
      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          username: user.username,
          phone: user.phone,
          avatarUrl: user.avatarUrl,
        },
      });
    } catch (err) {
      console.error('❌ Login route error:', err);
      res.status(500).json({ error: 'حدث خطأ أثناء تسجيل الدخول.' });
    }
  });

  // Auth: Google OAuth via Supabase
  app.post('/api/auth/google', async (req, res) => {
    try {
      const accessToken =
        typeof req.body?.accessToken === 'string' ? req.body.accessToken.trim() : '';
      if (!accessToken) {
        res.status(400).json({ error: 'رمز مصادقة Google مفقود.' });
        return;
      }

      const supabaseUrl = (
        process.env.SUPABASE_URL ||
        process.env.VITE_SUPABASE_URL ||
        ''
      ).replace(/\/$/, '');
      const supabaseAnonKey =
        process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '';

      if (!supabaseUrl || !supabaseAnonKey) {
        res.status(500).json({ error: 'إعدادات Supabase غير مكتملة على الخادم.' });
        return;
      }

      const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
        headers: {
          Authorization: `Bearer ${accessToken}`,
          apikey: supabaseAnonKey,
        },
      });

      if (!userRes.ok) {
        res.status(401).json({ error: 'تعذّر التحقق من جلسة Google.' });
        return;
      }

      const supaUser = (await userRes.json()) as {
        email?: string;
        user_metadata?: { full_name?: string; name?: string };
      };

      const email = sanitizeText(supaUser.email, 120).toLowerCase();
      if (!email) {
        res.status(400).json({ error: 'لم يتم توفير بريد إلكتروني من حساب Google.' });
        return;
      }

      let user = await findUserByEmail(email);
      if (!user) {
        const rawName =
          supaUser.user_metadata?.full_name ||
          supaUser.user_metadata?.name ||
          email.split('@')[0];
        const name = sanitizeText(rawName, 80) || 'مستخدم السجل';
        const randomPassword = crypto.randomBytes(24).toString('hex');
        user = await createUser({ name, email, password: randomPassword });
      }

      const token = signSessionToken(user.id);
      res.json({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
          createdAt: user.createdAt,
          username: user.username,
          phone: user.phone,
          avatarUrl: user.avatarUrl,
        },
      });
    } catch (err) {
      console.error('❌ Google OAuth route error:', err);
      res.status(500).json({ error: 'حدث خطأ أثناء تسجيل الدخول عبر Google.' });
    }
  });

  // Auth: Me
  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: req.authUser });
  });

  // Auth: Update Full Profile (Avatar, Name, Username, Private Phone)
  app.put('/api/auth/profile', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const name = sanitizeText(req.body?.name, 80);
      if (name.length < 2) {
        res.status(400).json({ error: 'يرجى إدخال الاسم الظاهر (حرفين على الأقل).' });
        return;
      }

      const rawUsername = sanitizeText(req.body?.username, 30).toLowerCase();
      if (rawUsername && !/^[a-z0-9._]{3,30}$/.test(rawUsername)) {
        res.status(400).json({
          error: 'اسم المستخدم يجب أن يكون بالإنجليزية (3 إلى 30 حرفاً أو رقماً أو _ أو .).',
        });
        return;
      }

      const rawPhone = sanitizeText(req.body?.phone, 25);
      if (rawPhone && !/^[+0-9\s()-]{6,25}$/.test(rawPhone)) {
        res.status(400).json({ error: 'يرجى إدخال رقم هاتف صحيح أو ترك الحقل فارغاً.' });
        return;
      }

      const hasAvatarField = Object.prototype.hasOwnProperty.call(req.body ?? {}, 'avatarUrl');
      const avatarUrl = hasAvatarField ? isSafePhotoUrl(req.body?.avatarUrl) : undefined;

      const updated = await updateUserProfile(req.authUser!.id, {
        name,
        username: rawUsername || null,
        phone: rawPhone || null,
        avatarUrl,
      });

      if (!updated) {
        res.status(404).json({ error: 'تعذّر تحديث بيانات الملف الشخصي.' });
        return;
      }

      res.json({
        user: {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
          createdAt: updated.createdAt,
          username: updated.username,
          phone: updated.phone,
          avatarUrl: updated.avatarUrl,
        },
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذّر حفظ التعديلات.';
      res.status(400).json({ error: message });
    }
  });

  // Auth: Change Password
  app.put('/api/auth/password', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const currentPassword =
        typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
      const newPassword =
        typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

      if (!currentPassword || !newPassword) {
        res.status(400).json({ error: 'يرجى إدخال كلمة المرور الحالية وكلمة المرور الجديدة.' });
        return;
      }
      if (newPassword.length < 6 || newPassword.length > 128) {
        res.status(400).json({ error: 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل.' });
        return;
      }
      if (currentPassword === newPassword) {
        res.status(400).json({ error: 'كلمة المرور الجديدة مطابقة لكلمة المرور الحالية.' });
        return;
      }

      const storedUser = await findUserById(req.authUser!.id);
      if (!storedUser || !verifyPassword(storedUser, currentPassword)) {
        res.status(401).json({ error: 'كلمة المرور الحالية غير صحيحة.' });
        return;
      }

      const ok = await updateUserPassword(storedUser.id, newPassword);
      if (!ok) {
        res.status(500).json({ error: 'تعذّر تحديث كلمة المرور في قاعدة البيانات.' });
        return;
      }

      res.json({ ok: true });
    } catch {
      res.status(500).json({ error: 'حدث خطأ أثناء تغيير كلمة المرور.' });
    }
  });

  // Protected: Upload martyr or avatar photo (Rate limited: max 15 uploads per 10 mins)
  app.post('/api/uploads', requireAuth, async (req: AuthedRequest, res) => {
    try {
      if (isRateLimited('uploads', req.authUser!.id, 15, 10 * 60 * 1000)) {
        res.status(429).json({
          error: 'تم تجاوز الحد المسموح لرفع الصور مؤقتاً، يرجى الانتظار بضع دقائق.',
        });
        return;
      }

      const dataUrl = typeof req.body?.dataUrl === 'string' ? req.body.dataUrl : '';
      const match = /^data:image\/(jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
      if (!match) {
        res
          .status(400)
          .json({ error: 'صيغة الصورة غير مدعومة. يرجى اختيار صورة JPG أو PNG أو WEBP.' });
        return;
      }

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 2.5 * 1024 * 1024) {
        res.status(400).json({ error: 'حجم الصورة يتجاوز الحد المسموح (2.5 ميغابايت).' });
        return;
      }

      const detected = detectImageType(buffer);
      if (!detected) {
        res.status(400).json({ error: 'ملف الصورة غير صالح أو تالف.' });
        return;
      }

      const photoUrl = await uploadMartyrPhoto(buffer, detected.ext, detected.mime);
      res.status(201).json({ photoUrl });
    } catch (err) {
      console.error('❌ Upload route error:', err);
      const message =
        err instanceof Error ? err.message : 'تعذّر رفع الصورة، يرجى المحاولة مجدداً.';
      res.status(500).json({ error: message });
    }
  });

  // Protected: Publish new martyr biography
  app.post('/api/martyrs', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const fullName = sanitizeText(req.body?.fullName, 120);
      const kunya = sanitizeText(req.body?.kunya, 80);
      const cityId = sanitizeText(req.body?.cityId, 40);
      const profession = sanitizeText(req.body?.profession, 120);
      const martyrdomYear = sanitizeText(req.body?.martyrdomYear, 4);
      const rawDate = sanitizeText(req.body?.martyrdomDate, 20);
      const biography = sanitizeText(req.body?.biography, 5000);
      const photoUrl = isSafePhotoUrl(req.body?.photoUrl);
      const publisherRelation = validateRelation(req.body?.publisherRelation);

      if (fullName.length < 3) {
        res.status(400).json({ error: 'يرجى إدخال الاسم الكامل للشهيد.' });
        return;
      }
      if (!cityId) {
        res.status(400).json({ error: 'يرجى اختيار المدينة أو البلدة.' });
        return;
      }
      if (profession.length < 2) {
        res.status(400).json({ error: 'يرجى إدخال المهنة أو العمل.' });
        return;
      }
      if (!/^(201[1-9]|202[0-6])$/.test(martyrdomYear)) {
        res.status(400).json({ error: 'يرجى اختيار سنة استشهاد صحيحة (2011 - 2026).' });
        return;
      }
      const martyrdomDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '';
      if (biography.length < 15) {
        res.status(400).json({ error: 'يرجى كتابة نبذة واضحة عن سيرة الشهيد وتفاصيل استشهاده.' });
        return;
      }

      const martyr = await createMartyr({
        fullName,
        kunya: kunya || 'غير مذكور',
        cityId,
        profession,
        martyrdomYear,
        martyrdomDate,
        biography,
        photoUrl,
        publisherRelation,
        createdById: req.authUser!.id,
        createdByName: req.authUser!.name,
        autoApprove: req.authUser!.role === 'admin',
      });

      const [cities, stats] = await Promise.all([getCitiesWithCounts(), getArchiveStats()]);
      res.status(201).json({
        martyr,
        cities,
        stats,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذّر حفظ السيرة.';
      res.status(400).json({ error: message });
    }
  });

  // Protected: My Posts list
  app.get('/api/my-martyrs', requireAuth, async (req: AuthedRequest, res) => {
    const mine = await listMartyrs({
      includeAllStatuses: true,
      createdById: req.authUser!.id,
    });
    res.json({ martyrs: mine });
  });

  // Protected: Edit martyr biography
  app.put('/api/martyrs/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const existing = await getMartyrById(req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'السيرة المطلوبة غير موجودة.' });
        return;
      }
      if (existing.createdById !== req.authUser!.id && req.authUser!.role !== 'admin') {
        res.status(403).json({ error: 'لا تملك صلاحية تعديل هذه السيرة.' });
        return;
      }

      const fullName = sanitizeText(req.body?.fullName, 120);
      const kunya = sanitizeText(req.body?.kunya, 80);
      const cityId = sanitizeText(req.body?.cityId, 40);
      const profession = sanitizeText(req.body?.profession, 120);
      const martyrdomYear = sanitizeText(req.body?.martyrdomYear, 4);
      const rawDate = sanitizeText(req.body?.martyrdomDate, 20);
      const biography = sanitizeText(req.body?.biography, 5000);
      const publisherRelation = validateRelation(req.body?.publisherRelation);
      const hasPhotoField = Object.prototype.hasOwnProperty.call(req.body ?? {}, 'photoUrl');
      const photoUrl = hasPhotoField ? isSafePhotoUrl(req.body?.photoUrl) : undefined;

      if (fullName.length < 3 || !cityId || profession.length < 2 || biography.length < 15) {
        res.status(400).json({ error: 'يرجى استكمال جميع الحقول الأساسية بشكل صحيح.' });
        return;
      }
      if (!/^(201[1-9]|202[0-6])$/.test(martyrdomYear)) {
        res.status(400).json({ error: 'يرجى اختيار سنة استشهاد صحيحة.' });
        return;
      }

      const martyrdomDate = /^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : '';
      const updated = await updateMartyr(req.params.id, {
        fullName,
        kunya: kunya || 'غير مذكور',
        cityId,
        profession,
        martyrdomYear,
        martyrdomDate,
        biography,
        photoUrl,
        publisherRelation,
      });

      const [cities, stats] = await Promise.all([getCitiesWithCounts(), getArchiveStats()]);
      res.json({
        martyr: updated,
        cities,
        stats,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذّر تعديل السيرة.';
      res.status(400).json({ error: message });
    }
  });

  // Admin/Reviewer: List all submissions
  app.get('/api/review/martyrs', requireAuth, requireAdmin, async (_req: AuthedRequest, res) => {
    const all = await listMartyrs({ includeAllStatuses: true });
    res.json({ martyrs: all });
  });

  // Admin/Reviewer: Approve, reject, or toggle verified badge
  app.post(
    '/api/martyrs/:id/review',
    requireAuth,
    requireAdmin,
    async (req: AuthedRequest, res) => {
      const rawStatus = req.body?.status;
      const status: MartyrStatus | undefined =
        rawStatus === 'approved' || rawStatus === 'pending' || rawStatus === 'rejected'
          ? rawStatus
          : undefined;
      const verified =
        typeof req.body?.verified === 'boolean' ? req.body.verified : undefined;

      if (!status && verified === undefined) {
        res.status(400).json({ error: 'يرجى تحديد قرار المراجعة.' });
        return;
      }

      const updated = await reviewMartyr(req.params.id, { status, verified });
      if (!updated) {
        res.status(404).json({ error: 'السيرة غير موجودة.' });
        return;
      }

      const [cities, stats] = await Promise.all([getCitiesWithCounts(), getArchiveStats()]);
      res.json({
        martyr: updated,
        cities,
        stats,
      });
    }
  );

  // Public interaction: Read Al-Fatiha counter
  app.post('/api/martyrs/:id/fatiha', async (req, res) => {
    const martyr = await getMartyrById(req.params.id);
    if (!martyr || martyr.status !== 'approved') {
      res.status(404).json({ error: 'السيرة غير موجودة.' });
      return;
    }
    const updatedCount = await incrementFatiha(req.params.id);
    const stats = await getArchiveStats();
    res.json({ fatihaCount: updatedCount, stats });
  });

  // Public interaction: Add prayer or kind memory (Rate limited: max 10 tributes per 10 mins per IP)
  app.post('/api/martyrs/:id/tributes', async (req, res) => {
    if (isRateLimited('tributes', getClientIp(req), 10, 10 * 60 * 1000)) {
      res.status(429).json({
        error: 'تم إرسال عدة مشاركات خلال وقت قصير، يرجى الانتظار بضع دقائق.',
      });
      return;
    }

    const existing = await getMartyrById(req.params.id);
    if (!existing || existing.status !== 'approved') {
      res.status(404).json({ error: 'السيرة غير موجودة.' });
      return;
    }
    const authorName = sanitizeText(req.body?.authorName, 80);
    const relation = sanitizeText(req.body?.relation, 80) || 'زائر ومُحبّ';
    const message = sanitizeText(req.body?.message, 800);

    if (authorName.length < 2) {
      res.status(400).json({ error: 'يرجى كتابة اسمك الكريم.' });
      return;
    }
    if (message.length < 4) {
      res.status(400).json({ error: 'يرجى كتابة الدعاء أو الذكرى الطيبة.' });
      return;
    }

    const tribute = await addTribute(req.params.id, { authorName, relation, message });
    if (!tribute) {
      res.status(404).json({ error: 'السيرة غير موجودة.' });
      return;
    }
    res.status(201).json({ tribute });
  });

  // Admin/Reviewer: Delete inappropriate tribute
  app.delete(
    '/api/martyrs/:id/tributes/:tributeId',
    requireAuth,
    requireAdmin,
    async (req: AuthedRequest, res) => {
      const ok = await deleteTribute(req.params.id, req.params.tributeId);
      if (!ok) {
        res.status(404).json({ error: 'التعليق المطلوب غير موجود.' });
        return;
      }
      res.json({ ok: true });
    }
  );

  // Public: Stories & testimonies list
  app.get('/api/stories', async (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const [stories, viewer] = await Promise.all([
      listStories({ cityId, q }),
      getOptionalViewer(req),
    ]);
    res.json({
      stories: stories.map((s) => formatStoryForViewer(s, viewer)),
    });
  });

  // Public: Single story
  app.get('/api/stories/:id', async (req, res) => {
    const [story, viewer] = await Promise.all([
      getStoryById(req.params.id),
      getOptionalViewer(req),
    ]);
    if (!story) {
      res.status(404).json({ error: 'القصة غير موجودة.' });
      return;
    }
    res.json({ story: formatStoryForViewer(story, viewer) });
  });

  // Protected: Create new story with privacy option
  app.post('/api/stories', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const title = sanitizeText(req.body?.title, 140);
      const cityId = sanitizeText(req.body?.cityId, 40) || 'ghouta-general';
      const timeframe = sanitizeText(req.body?.timeframe, 60);
      const content = sanitizeText(req.body?.content, 6000);
      const isAnonymous = Boolean(req.body?.isAnonymous);

      if (title.length < 4) {
        res.status(400).json({ error: 'يرجى كتابة عنوان واضح للقصة أو الموقف.' });
        return;
      }
      if (content.length < 20) {
        res.status(400).json({ error: 'يرجى كتابة تفاصيل القصة بشكل وافٍ (20 حرفاً على الأقل).' });
        return;
      }

      const story = await createStory({
        title,
        cityId,
        timeframe,
        content,
        isAnonymous,
        authorRealName: req.authUser!.name,
        createdById: req.authUser!.id,
      });

      res.status(201).json({ story: formatStoryForViewer(story, req.authUser) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذّر نشر القصة.';
      res.status(400).json({ error: message });
    }
  });

  // Protected: Edit own story
  app.put('/api/stories/:id', requireAuth, async (req: AuthedRequest, res) => {
    try {
      const existing = await getStoryById(req.params.id);
      if (!existing) {
        res.status(404).json({ error: 'القصة غير موجودة.' });
        return;
      }
      if (existing.createdById !== req.authUser!.id) {
        res.status(403).json({ error: 'لا تملك صلاحية تعديل هذه القصة.' });
        return;
      }

      const title = sanitizeText(req.body?.title, 140);
      const cityId = sanitizeText(req.body?.cityId, 40) || 'ghouta-general';
      const timeframe = sanitizeText(req.body?.timeframe, 60);
      const content = sanitizeText(req.body?.content, 6000);
      const isAnonymous = Boolean(req.body?.isAnonymous);

      if (title.length < 4) {
        res.status(400).json({ error: 'يرجى كتابة عنوان واضح للقصة أو الموقف.' });
        return;
      }
      if (content.length < 20) {
        res.status(400).json({ error: 'يرجى كتابة تفاصيل القصة بشكل وافٍ (20 حرفاً على الأقل).' });
        return;
      }

      const updated = await updateStory(req.params.id, {
        title,
        cityId,
        timeframe,
        content,
        isAnonymous,
      });

      if (!updated) {
        res.status(404).json({ error: 'تعذّر تعديل القصة.' });
        return;
      }

      res.json({ story: formatStoryForViewer(updated, req.authUser) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذّر تعديل القصة.';
      res.status(400).json({ error: message });
    }
  });

  // Protected: Delete story (author or admin)
  app.delete('/api/stories/:id', requireAuth, async (req: AuthedRequest, res) => {
    const existing = await getStoryById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'القصة غير موجودة.' });
      return;
    }
    if (existing.createdById !== req.authUser!.id && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'لا تملك صلاحية حذف هذه القصة.' });
      return;
    }

    const ok = await deleteStory(req.params.id);
    if (!ok) {
      res.status(500).json({ error: 'تعذّر حذف القصة.' });
      return;
    }
    res.json({ ok: true });
  });

  // Public interaction: Increment story read/prayer count
  app.post('/api/stories/:id/read', async (req, res) => {
    const readCount = await incrementStoryRead(req.params.id);
    if (readCount === null) {
      res.status(404).json({ error: 'القصة غير موجودة.' });
      return;
    }
    res.json({ readCount });
  });

  // Public: Documentary videos list
  app.get('/api/videos', async (req, res) => {
    const cityId = typeof req.query.cityId === 'string' ? req.query.cityId : undefined;
    const q = typeof req.query.q === 'string' ? req.query.q : undefined;
    const [videos, viewer] = await Promise.all([
      listVideos({ cityId, q }),
      getOptionalViewer(req),
    ]);
    res.json({
      videos: videos.map((v) => formatVideoForViewer(v, viewer)),
    });
  });

  // Protected: Add documentary video with filming location
  app.post('/api/videos', requireAuth, async (req: AuthedRequest, res) => {
    try {
      if (isRateLimited('videos', req.authUser!.id, 10, 15 * 60 * 1000)) {
        res.status(429).json({
          error: 'تم تجاوز الحد المسموح لإضافة المقاطع مؤقتاً، يرجى الانتظار بضع دقائق.',
        });
        return;
      }

      const title = sanitizeText(req.body?.title, 140);
      const videoUrl = isSafeVideoUrl(req.body?.videoUrl);
      const filmingLocation = sanitizeText(req.body?.filmingLocation, 140);
      const cityId = sanitizeText(req.body?.cityId, 40) || 'ghouta-general';
      const timeframe = sanitizeText(req.body?.timeframe, 60);
      const description = sanitizeText(req.body?.description, 1500);

      if (title.length < 4) {
        res.status(400).json({ error: 'يرجى كتابة عنوان واضح للمقطع (4 أحرف على الأقل).' });
        return;
      }
      if (!videoUrl) {
        res.status(400).json({
          error: 'يرجى إدخال رابط YouTube صالح أو رابط فيديو مباشر بصيغة MP4 / WebM.',
        });
        return;
      }
      if (filmingLocation.length < 3) {
        res.status(400).json({ error: 'يرجى تحديد مكان التصوير بدقة (3 أحرف على الأقل).' });
        return;
      }

      const video = await createVideo({
        title,
        videoUrl,
        filmingLocation,
        cityId,
        timeframe,
        description,
        publisherName: req.authUser!.name,
        createdById: req.authUser!.id,
      });

      res.status(201).json({ video: formatVideoForViewer(video, req.authUser) });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'تعذّر حفظ المقطع الوثائقي.';
      res.status(400).json({ error: message });
    }
  });

  // Protected: Delete documentary video (author or admin)
  app.delete('/api/videos/:id', requireAuth, async (req: AuthedRequest, res) => {
    const existing = await getVideoById(req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'المقطع غير موجود.' });
      return;
    }
    if (existing.createdById !== req.authUser!.id && req.authUser!.role !== 'admin') {
      res.status(403).json({ error: 'لا تملك صلاحية حذف هذا المقطع.' });
      return;
    }

    const ok = await deleteVideo(req.params.id);
    if (!ok) {
      res.status(500).json({ error: 'تعذّر حذف المقطع.' });
      return;
    }
    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});