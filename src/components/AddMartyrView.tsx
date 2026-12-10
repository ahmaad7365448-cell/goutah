import { useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { AlertTriangle, ArrowRight, CheckCircle2, ImagePlus, Lock, Trash2 } from 'lucide-react';
import type { AuthUser, CityInfo, MartyrRecord, PublisherRelation } from '../types';
import {
  MARTYRDOM_YEARS,
  PUBLISHER_RELATIONS,
  formatMartyrDateOrYear,
  normalizeArabicText,
} from '../utils/format';

interface DuplicateMatch {
  id: string;
  fullName: string;
  kunya: string;
  cityName: string;
  martyrdomYear: string;
  martyrdomDate: string;
}

interface AddMartyrViewProps {
  cities: CityInfo[];
  existingMartyrs: MartyrRecord[];
  defaultCityId?: string;
  user: AuthUser | null;
  token: string | null;
  onBack: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onSelectExistingMartyr: (martyrId: string) => void;
  onGoMyPosts: () => void;
  onGoReview: () => void;
  onPublished: (result: {
    martyr: MartyrRecord;
    cities: CityInfo[];
  }) => void;
}

export function AddMartyrView({
  cities,
  existingMartyrs,
  defaultCityId = 'arbin',
  user,
  token,
  onBack,
  onOpenAuth,
  onSelectExistingMartyr,
  onGoMyPosts,
  onGoReview,
  onPublished,
}: AddMartyrViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [fullName, setFullName] = useState('');
  const [kunya, setKunya] = useState('');
  const [cityId, setCityId] = useState(defaultCityId);
  const [profession, setProfession] = useState('');
  const [martyrdomYear, setMartyrdomYear] = useState('2015');
  const [martyrdomDate, setMartyrdomDate] = useState('');
  const [publisherRelation, setPublisherRelation] = useState<PublisherRelation>('قريب');
  const [biography, setBiography] = useState('');

  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [fileError, setFileError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submittedRecord, setSubmittedRecord] = useState<MartyrRecord | null>(null);

  const [remoteMatches, setRemoteMatches] = useState<DuplicateMatch[]>([]);

  // Local immediate duplicate detection once first + family name are typed
  const localMatches = useMemo<DuplicateMatch[]>(() => {
    const normalized = normalizeArabicText(fullName);
    const tokens = normalized.split(' ').filter((t) => t.length >= 2);
    if (tokens.length < 2) return [];

    const first = tokens[0];
    const last = tokens[tokens.length - 1];

    return existingMartyrs
      .filter((m) => {
        if (m.cityId !== cityId) return false;
        const candidate = normalizeArabicText(m.fullName);
        if (candidate === normalized) return true;
        const cTokens = candidate.split(' ').filter((t) => t.length >= 2);
        if (cTokens.length < 2) return false;
        const hasFirst = cTokens.some((t) => t === first || t.includes(first));
        const hasLast = cTokens.some((t) => t === last || t.includes(last));
        return hasFirst && hasLast;
      })
      .map((m) => ({
        id: m.id,
        fullName: m.fullName,
        kunya: m.kunya,
        cityName: m.cityName,
        martyrdomYear: m.martyrdomYear,
        martyrdomDate: m.martyrdomDate,
      }));
  }, [existingMartyrs, cityId, fullName]);

  // Also check server-side across pending/approved records when typing
  useEffect(() => {
    const tokens = normalizeArabicText(fullName).split(' ').filter((t) => t.length >= 2);
    if (tokens.length < 2) {
      setRemoteMatches([]);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `/api/martyrs/check-duplicate?cityId=${encodeURIComponent(cityId)}&name=${encodeURIComponent(fullName.trim())}`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const data = (await res.json()) as { matches?: DuplicateMatch[] };
        if (Array.isArray(data.matches)) {
          setRemoteMatches(data.matches);
        }
      } catch {
        // Ignore aborted or transient lookup errors
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [cityId, fullName]);

  const duplicateMatches = useMemo(() => {
    const map = new Map<string, DuplicateMatch>();
    for (const item of [...localMatches, ...remoteMatches]) {
      map.set(item.id, item);
    }
    return Array.from(map.values());
  }, [localMatches, remoteMatches]);

  const handleDateChange = (val: string) => {
    setMartyrdomDate(val);
    if (/^\d{4}-\d{2}-\d{2}$/.test(val)) {
      const yr = val.slice(0, 4);
      if (MARTYRDOM_YEARS.includes(yr)) {
        setMartyrdomYear(yr);
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setFileError('يرجى اختيار صورة بصيغة JPG أو PNG أو WEBP فقط.');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setFileError('حجم الصورة يجب ألا يتجاوز 2.5 ميغابايت.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearPhoto = () => {
    setPreviewDataUrl(null);
    setFileError('');
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onOpenAuth('login');
      return;
    }

    setSubmitError('');
    setSubmitting(true);

    try {
      let uploadedPhotoUrl: string | null = null;

      if (previewDataUrl) {
        const uploadRes = await fetch('/api/uploads', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ dataUrl: previewDataUrl }),
        });
        const uploadData = (await uploadRes.json()) as { photoUrl?: string; error?: string };
        if (!uploadRes.ok || !uploadData.photoUrl) {
          setSubmitError(uploadData.error || 'تعذّر رفع صورة الشهيد، يرجى المحاولة مجدداً.');
          return;
        }
        uploadedPhotoUrl = uploadData.photoUrl;
      }

      const res = await fetch('/api/martyrs', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          fullName: fullName.trim(),
          kunya: kunya.trim(),
          cityId,
          profession: profession.trim(),
          martyrdomYear,
          martyrdomDate,
          publisherRelation,
          biography: biography.trim(),
          photoUrl: uploadedPhotoUrl,
        }),
      });

      const data = (await res.json()) as {
        martyr?: MartyrRecord;
        cities?: CityInfo[];
        error?: string;
      };

      if (!res.ok || !data.martyr || !data.cities) {
        setSubmitError(data.error || 'تعذّر نشر السيرة، يرجى التحقق من الحقول المطلوبة.');
        return;
      }

      setSubmittedRecord(data.martyr);
      onPublished({ martyr: data.martyr, cities: data.cities });
    } catch {
      setSubmitError('حدث خطأ أثناء الاتصال بالخادم، يرجى المحاولة لاحقاً.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!user) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] mb-8 transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة</span>
        </button>

        <div className="rounded-xl bg-[#131316] border border-white/10 p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-lg mx-auto mb-4 flex items-center justify-center border border-[#C5A47E]/40 text-[#C5A47E]">
            <Lock className="w-5 h-5" />
          </div>
          <h1 className="font-editorial text-3xl font-bold text-[#F4F4F6]">
            تسجيل الدخول مطلوب لإضافة سيرة شهيد
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-lg mx-auto">
            حفاظاً على دقة التوثيق وأمانة السجل التاريخي، لا يُسمح بنشر سيرة شهيد جديد إلا بعد
            تسجيل الدخول أو إنشاء حساب موثّق.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => onOpenAuth('login')}
              className="px-6 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-semibold text-sm transition-colors"
            >
              تسجيل الدخول
            </button>
            <button
              type="button"
              onClick={() => onOpenAuth('register')}
              className="px-6 py-3 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] font-semibold text-sm transition-colors"
            >
              إنشاء حساب جديد
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (submittedRecord) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="rounded-xl bg-[#131316] border border-white/10 p-8 sm:p-10 text-center">
          <div className="w-12 h-12 rounded-lg mx-auto mb-4 flex items-center justify-center border border-[#C5A47E]/40 text-[#C5A47E]">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <h1 className="font-editorial text-3xl font-bold text-[#F4F4F6]">
            تم إرسال سيرة الشهيد «{submittedRecord.fullName}» للمراجعة
          </h1>
          <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed max-w-xl mx-auto">
            أُضيفت السيرة إلى قائمة «منشوراتي» بحالة قيد المراجعة، وبمجرد اعتمادها في «لوحة
            المراجعة» ستظهر مباشرةً في قسم {submittedRecord.cityName} مع شارة التوثيق.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onGoMyPosts}
              className="px-6 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-semibold text-sm transition-colors"
            >
              عرض في منشوراتي
            </button>
            {user.role === 'admin' && (
              <button
                type="button"
                onClick={onGoReview}
                className="px-6 py-3 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] font-semibold text-sm transition-colors"
              >
                فتح لوحة المراجعة والاعتماد
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setSubmittedRecord(null);
                setFullName('');
                setKunya('');
                setProfession('');
                setMartyrdomDate('');
                setBiography('');
                clearPhoto();
              }}
              className="px-5 py-3 rounded-lg bg-[#1C1C21] border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] text-sm transition-colors"
            >
              إضافة سيرة أخرى
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-white/10 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة</span>
        </button>
        <span className="text-xs text-[#A1A1AA]">
          التوثيق باسم: <strong className="text-[#F4F4F6] font-semibold">{user.name}</strong>
        </span>
      </div>

      <div className="py-8">
        <p className="text-xs text-[#C5A47E] mb-2">نموذج التوثيق التاريخي</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#F4F4F6]">
          إضافة سيرة شهيد جديد
        </h1>
        <p className="mt-2 text-sm text-[#A1A1AA]">
          تُحفظ السيرة في قسم «منشوراتي» وتُعرض في قسم المدينة فور اعتمادها من لوحة المراجعة.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Portrait Upload & Instant Preview (4 cols) */}
          <div className="lg:col-span-4 space-y-4">
            <label className="block text-xs text-[#A1A1AA]">
              صورة الشهيد (معاينة فورية)
            </label>

            <div className="aspect-[3/4] rounded-xl bg-[#131316] border border-dashed border-white/20 flex flex-col items-center justify-center overflow-hidden relative">
              {previewDataUrl ? (
                <>
                  <img
                    src={previewDataUrl}
                    alt="معاينة صورة الشهيد"
                    className="w-full h-full object-cover object-top"
                  />
                  <button
                    type="button"
                    onClick={clearPhoto}
                    aria-label="إزالة الصورة"
                    className="absolute bottom-3 left-3 px-3 py-1.5 rounded-lg bg-[#0A0A0C]/90 border border-white/10 text-xs text-rose-300 hover:text-white inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>إزالة</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full h-full flex flex-col items-center justify-center p-6 text-center hover:bg-white/[0.03] transition-colors"
                >
                  <ImagePlus className="w-8 h-8 text-[#C5A47E] mb-3" />
                  <span className="text-sm font-medium text-[#F4F4F6]">
                    اختر صورة الشهيد
                  </span>
                  <span className="mt-1 text-xs text-[#A1A1AA]">
                    JPG أو PNG أو WEBP · حد أقصى 2.5 ميغابايت
                  </span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full py-2.5 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-xs text-[#F4F4F6] transition-colors"
            >
              {previewDataUrl ? 'تغيير الصورة' : 'رفع صورة من الجهاز'}
            </button>

            {fileError && (
              <p role="alert" className="text-xs text-rose-400">
                {fileError}
              </p>
            )}
          </div>

          {/* Biographical Form Fields (8 cols) */}
          <div className="lg:col-span-8 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="m-fullname" className="block text-xs text-[#A1A1AA] mb-1.5">
                  الاسم الكامل للشهيد *
                </label>
                <input
                  id="m-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="مثال: عبد الرحمن الحمصي"
                  className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
                />
              </div>

              <div>
                <label htmlFor="m-kunya" className="block text-xs text-[#A1A1AA] mb-1.5">
                  الكنية
                </label>
                <input
                  id="m-kunya"
                  type="text"
                  value={kunya}
                  onChange={(e) => setKunya(e.target.value)}
                  placeholder="مثال: أبو محمد"
                  className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
                />
              </div>
            </div>

            {/* Duplicate Prevention Alert */}
            {duplicateMatches.length > 0 && (
              <div
                role="status"
                className="p-4 rounded-xl bg-[#131316] border border-[#C5A47E]/50 space-y-2"
              >
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F4F4F6]">
                  <AlertTriangle className="w-4 h-4 text-[#C5A47E] shrink-0" />
                  <span>تنبيه منع التكرار: يوجد سجلّ مشابه في نفس المدينة</span>
                </div>
                <ul className="space-y-1.5 text-xs text-[#A1A1AA]">
                  {duplicateMatches.map((match) => (
                    <li
                      key={match.id}
                      className="flex flex-wrap items-center justify-between gap-2 pt-1.5 border-t border-white/10"
                    >
                      <span>
                        <strong className="text-[#F4F4F6]">{match.fullName}</strong> ({match.kunya}) ·{' '}
                        {match.cityName} ·{' '}
                        <span className="tabular-nums">
                          {formatMartyrDateOrYear(match.martyrdomDate, match.martyrdomYear)}
                        </span>
                      </span>
                      <button
                        type="button"
                        onClick={() => onSelectExistingMartyr(match.id)}
                        className="text-[#C5A47E] hover:underline underline-offset-4 shrink-0"
                      >
                        معاينة السيرة الموجودة
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="m-city" className="block text-xs text-[#A1A1AA] mb-1.5">
                  المدينة أو البلدة *
                </label>
                <select
                  id="m-city"
                  required
                  value={cityId}
                  onChange={(e) => setCityId(e.target.value)}
                  className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm"
                >
                  {cities.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="m-relation" className="block text-xs text-[#A1A1AA] mb-1.5">
                  صلة القرابة أو صفة الناشر *
                </label>
                <select
                  id="m-relation"
                  required
                  value={publisherRelation}
                  onChange={(e) => setPublisherRelation(e.target.value as PublisherRelation)}
                  className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm"
                >
                  {PUBLISHER_RELATIONS.map((rel) => (
                    <option key={rel} value={rel}>
                      {rel}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
              <div>
                <label htmlFor="m-year" className="block text-xs text-[#A1A1AA] mb-1.5">
                  سنة الاستشهاد *
                </label>
                <select
                  id="m-year"
                  required
                  value={martyrdomYear}
                  onChange={(e) => setMartyrdomYear(e.target.value)}
                  className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm tabular-nums"
                >
                  {MARTYRDOM_YEARS.map((yr) => (
                    <option key={yr} value={yr}>
                      {yr}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="m-date" className="block text-xs text-[#A1A1AA] mb-1.5">
                  تاريخ الاستشهاد التفصيلي (اختياري)
                </label>
                <input
                  id="m-date"
                  type="date"
                  value={martyrdomDate}
                  onChange={(e) => handleDateChange(e.target.value)}
                  className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm tabular-nums"
                />
              </div>
            </div>

            <div>
              <label htmlFor="m-profession" className="block text-xs text-[#A1A1AA] mb-1.5">
                المهنة أو العمل (ماذا كان يعمل) *
              </label>
              <input
                id="m-profession"
                type="text"
                required
                value={profession}
                onChange={(e) => setProfession(e.target.value)}
                placeholder="مثال: معلّم، طبيب، نجّار، طالب جامعي، مسعف متطوع..."
                className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="m-bio" className="block text-xs text-[#A1A1AA] mb-1.5">
                السيرة وتفاصيل الاستشهاد *
              </label>
              <textarea
                id="m-bio"
                rows={7}
                required
                value={biography}
                onChange={(e) => setBiography(e.target.value)}
                placeholder="اكتب نبذةً وافية عن حياة الشهيد، وأخلاقه، وعمله، وتفاصيل وكيفية استشهاده..."
                className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-3 text-sm leading-relaxed"
              />
            </div>

            {submitError && (
              <p role="alert" className="text-sm text-rose-400">
                {submitError}
              </p>
            )}

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <button
                type="submit"
                disabled={submitting}
                className="px-8 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm transition-colors disabled:opacity-60"
              >
                {submitting ? 'جاري الإرسال والتوثيق...' : 'إرسال السيرة للتوثيق'}
              </button>
              <button
                type="button"
                onClick={onBack}
                className="px-5 py-3 rounded-lg bg-[#1C1C21] border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] text-sm transition-colors"
              >
                إلغاء
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
