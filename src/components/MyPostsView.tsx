import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ArrowRight, BadgeCheck, Edit3, Eye, ImagePlus } from 'lucide-react';
import type { AuthUser, CityInfo, MartyrRecord, PublisherRelation } from '../types';
import {
  MARTYRDOM_YEARS,
  PUBLISHER_RELATIONS,
  formatMartyrDateOrYear,
} from '../utils/format';
import { MartyrPortrait } from './MartyrPortrait';

interface MyPostsViewProps {
  cities: CityInfo[];
  user: AuthUser | null;
  token: string | null;
  onBackHome: () => void;
  onOpenAdd: () => void;
  onOpenAuth: (mode: 'login' | 'register') => void;
  onSelectMartyr: (martyrId: string) => void;
  onUpdated: () => Promise<void>;
}

const STATUS_LABELS: Record<MartyrRecord['status'], string> = {
  approved: 'معتمد ومنشور',
  pending: 'قيد المراجعة',
  rejected: 'مرفوض',
};

export function MyPostsView({
  cities,
  user,
  token,
  onBackHome,
  onOpenAdd,
  onOpenAuth,
  onSelectMartyr,
  onUpdated,
}: MyPostsViewProps) {
  const [posts, setPosts] = useState<MartyrRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editing, setEditing] = useState<MartyrRecord | null>(null);
  const [fullName, setFullName] = useState('');
  const [kunya, setKunya] = useState('');
  const [cityId, setCityId] = useState('arbin');
  const [profession, setProfession] = useState('');
  const [martyrdomYear, setMartyrdomYear] = useState('2015');
  const [martyrdomDate, setMartyrdomDate] = useState('');
  const [publisherRelation, setPublisherRelation] = useState<PublisherRelation>('قريب');
  const [biography, setBiography] = useState('');
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const loadMyPosts = useCallback(async () => {
    if (!token) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/my-martyrs', {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        throw new Error('تعذّر جلب منشوراتك.');
      }
      const data = (await res.json()) as { martyrs: MartyrRecord[] };
      setPosts(data.martyrs);
    } catch {
      setError('تعذّر تحميل منشوراتك، يرجى المحاولة مجدداً.');
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    void loadMyPosts();
  }, [loadMyPosts]);

  const startEditing = (post: MartyrRecord) => {
    setEditing(post);
    setFullName(post.fullName);
    setKunya(post.kunya === 'غير مذكور' ? '' : post.kunya);
    setCityId(post.cityId);
    setProfession(post.profession);
    setMartyrdomYear(post.martyrdomYear || '2015');
    setMartyrdomDate(post.martyrdomDate || '');
    setPublisherRelation(post.publisherRelation);
    setBiography(post.biography);
    setPreviewDataUrl(null);
    setSaveError('');
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setSaveError('صيغة الصورة غير مدعومة.');
      return;
    }
    if (file.size > 2.5 * 1024 * 1024) {
      setSaveError('حجم الصورة يجب ألا يتجاوز 2.5 ميغابايت.');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPreviewDataUrl(reader.result);
        setSaveError('');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing || !token) return;
    setSaving(true);
    setSaveError('');

    try {
      let photoUrl: string | null | undefined = undefined;
      if (previewDataUrl) {
        const upRes = await fetch('/api/uploads', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ dataUrl: previewDataUrl }),
        });
        const upData = (await upRes.json()) as { photoUrl?: string; error?: string };
        if (!upRes.ok || !upData.photoUrl) {
          setSaveError(upData.error || 'تعذّر رفع الصورة.');
          return;
        }
        photoUrl = upData.photoUrl;
      }

      const res = await fetch(`/api/martyrs/${encodeURIComponent(editing.id)}`, {
        method: 'PUT',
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
          ...(photoUrl !== undefined ? { photoUrl } : {}),
        }),
      });
      const data = (await res.json()) as { martyr?: MartyrRecord; error?: string };
      if (!res.ok || !data.martyr) {
        setSaveError(data.error || 'تعذّر حفظ التعديلات.');
        return;
      }

      setPosts((prev) => prev.map((p) => (p.id === data.martyr!.id ? data.martyr! : p)));
      setEditing(null);
      await onUpdated();
    } catch {
      setSaveError('حدث خطأ أثناء حفظ التعديلات.');
    } finally {
      setSaving(false);
    }
  };

  if (!user || !token) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-editorial text-3xl font-bold text-[#F4F4F6]">منشوراتي</h1>
        <p className="mt-3 text-sm text-[#A1A1AA]">
          يرجى تسجيل الدخول لعرض وتعديل السِّير التي أضفتها إلى السجل.
        </p>
        <button
          type="button"
          onClick={() => onOpenAuth('login')}
          className="mt-6 px-6 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-semibold text-sm transition-colors"
        >
          تسجيل الدخول
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى الرئيسية</span>
        </button>

        <button
          type="button"
          onClick={onOpenAdd}
          className="px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors"
        >
          إضافة سيرة شهيد جديد
        </button>
      </div>

      <div className="py-8 border-b border-white/10">
        <p className="text-xs text-[#C5A47E] mb-2">حساب الموثّق · {user.name}</p>
        <h1 className="font-editorial text-4xl font-bold text-[#F4F4F6]">منشوراتي</h1>
        <p className="mt-2 text-sm text-[#A1A1AA]">
          السِّير التي قمت بإضافتها إلى سِجلّ الغوطة الشرقية مع إمكانية تعديل بياناتها ومتابعة حالة
          الاعتماد.
        </p>
      </div>

      {editing && (
        <section className="my-8 rounded-xl p-6 sm:p-8 bg-[#131316] border border-white/10">
          <div className="flex items-center justify-between gap-4 pb-4 border-b border-white/10">
            <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
              تعديل سيرة: {editing.fullName}
            </h2>
            <button
              type="button"
              onClick={() => setEditing(null)}
              className="text-xs text-[#A1A1AA] hover:text-[#F4F4F6]"
            >
              إلغاء التعديل
            </button>
          </div>

          <form onSubmit={handleSaveEdit} className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-3 space-y-3">
              <div className="aspect-[3/4] rounded-lg bg-[#0A0A0C] border border-white/10 overflow-hidden">
                {previewDataUrl ? (
                  <img
                    src={previewDataUrl}
                    alt="معاينة الصورة المحدثة"
                    className="w-full h-full object-cover object-top"
                  />
                ) : (
                  <MartyrPortrait
                    photoUrl={editing.photoUrl}
                    fullName={fullName || editing.fullName}
                    cityName={editing.cityName}
                  />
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
                className="w-full py-2 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-xs text-[#F4F4F6] inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <ImagePlus className="w-3.5 h-3.5 text-[#C5A47E]" />
                <span>تحديث الصورة</span>
              </button>
            </div>

            <div className="lg:col-span-9 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">الاسم الكامل *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">الكنية</label>
                  <input
                    type="text"
                    value={kunya}
                    onChange={(e) => setKunya(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">المدينة *</label>
                  <select
                    value={cityId}
                    onChange={(e) => setCityId(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3 py-2 text-sm"
                  >
                    {cities.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">سنة الاستشهاد *</label>
                  <select
                    value={martyrdomYear}
                    onChange={(e) => setMartyrdomYear(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3 py-2 text-sm tabular-nums"
                  >
                    {MARTYRDOM_YEARS.map((y) => (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">صلة الناشر *</label>
                  <select
                    value={publisherRelation}
                    onChange={(e) => setPublisherRelation(e.target.value as PublisherRelation)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3 py-2 text-sm"
                  >
                    {PUBLISHER_RELATIONS.map((rel) => (
                      <option key={rel} value={rel}>
                        {rel}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">المهنة / العمل *</label>
                  <input
                    type="text"
                    required
                    value={profession}
                    onChange={(e) => setProfession(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-[#A1A1AA] mb-1">تاريخ الاستشهاد التفصيلي</label>
                  <input
                    type="date"
                    value={martyrdomDate}
                    onChange={(e) => {
                      setMartyrdomDate(e.target.value);
                      if (/^\d{4}/.test(e.target.value)) {
                        setMartyrdomYear(e.target.value.slice(0, 4));
                      }
                    }}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-[#A1A1AA] mb-1">السيرة وتفاصيل الاستشهاد *</label>
                <textarea
                  rows={5}
                  required
                  value={biography}
                  onChange={(e) => setBiography(e.target.value)}
                  className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm leading-relaxed"
                />
              </div>

              {saveError && <p className="text-xs text-rose-400">{saveError}</p>}

              <div className="flex items-center gap-3">
                <button
                  type="submit"
                  disabled={saving}
                  className="px-6 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm transition-colors disabled:opacity-60"
                >
                  {saving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditing(null)}
                  className="px-5 py-2.5 rounded-lg bg-[#1C1C21] border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] text-sm transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </div>
          </form>
        </section>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-[#A1A1AA]">جاري تحميل منشوراتك...</div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-rose-400">{error}</div>
      ) : posts.length === 0 ? (
        <div className="py-16 px-6 rounded-xl bg-[#131316] border border-white/10 text-center max-w-xl mx-auto mt-10">
          <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
            لم تُضف أي سيرة شهيد حتى الآن
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA]">
            ابدأ بتوثيق سيرة شهيد من مدن الغوطة الشرقية ليظهر هنا وتتمكن من متابعته وتعديله.
          </p>
          <button
            type="button"
            onClick={onOpenAdd}
            className="mt-6 px-6 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-semibold text-sm transition-colors"
          >
            إضافة سيرة شهيد
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/10 mt-4">
          {posts.map((post) => (
            <div
              key={post.id}
              className="py-6 flex flex-col md:flex-row md:items-center justify-between gap-6"
            >
              <div className="flex items-start gap-4">
                <div className="w-20 shrink-0">
                  <MartyrPortrait
                    photoUrl={post.photoUrl}
                    fullName={post.fullName}
                    cityName={post.cityName}
                  />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                    <span className="text-[#C5A47E]">{post.cityName}</span>
                    <span aria-hidden="true" className="text-white/20">·</span>
                    <span
                      className={
                        post.status === 'approved'
                          ? 'text-emerald-400'
                          : post.status === 'rejected'
                            ? 'text-rose-400'
                            : 'text-[#C5A47E]'
                      }
                    >
                      {STATUS_LABELS[post.status]}
                    </span>
                    {post.verified && (
                      <>
                        <span aria-hidden="true" className="text-white/20">·</span>
                        <span className="inline-flex items-center gap-1 text-[#C5A47E]">
                          <BadgeCheck className="w-3.5 h-3.5" />
                          <span>موثّق</span>
                        </span>
                      </>
                    )}
                  </div>

                  <h3 className="font-editorial text-xl font-bold text-[#F4F4F6]">
                    {post.fullName} ({post.kunya})
                  </h3>
                  <p className="text-sm text-[#A1A1AA] mt-1">
                    {post.profession}
                    <span aria-hidden="true" className="mx-2 text-white/20">·</span>
                    <span className="tabular-nums">
                      {formatMartyrDateOrYear(post.martyrdomDate, post.martyrdomYear)}
                    </span>
                    <span aria-hidden="true" className="mx-2 text-white/20">·</span>
                    <span>صلة الناشر: {post.publisherRelation}</span>
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <button
                  type="button"
                  onClick={() => startEditing(post)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-xs font-semibold transition-colors"
                >
                  <Edit3 className="w-3.5 h-3.5 text-[#C5A47E]" />
                  <span>تعديل السيرة</span>
                </button>
                {post.status === 'approved' && (
                  <button
                    type="button"
                    onClick={() => onSelectMartyr(post.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-white/25 text-[#A1A1AA] hover:text-[#F4F4F6] text-xs transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>عرض الصفحة</span>
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
