import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, BadgeCheck, BookOpen, Check, Download, Share2 } from 'lucide-react';
import type { MartyrRecord, Tribute } from '../types';
import { downloadMartyrCardPng } from '../utils/cardGenerator';
import { formatMartyrDateOrYear, formatRelativeDate } from '../utils/format';
import { MartyrPortrait } from './MartyrPortrait';

const FATIHA_STORAGE_KEY = 'ghouta_fatiha_read_ids';

function hasReadFatihaBefore(martyrId: string): boolean {
  try {
    const raw = window.localStorage.getItem(FATIHA_STORAGE_KEY);
    if (!raw) return false;
    const ids = JSON.parse(raw) as unknown;
    return Array.isArray(ids) && ids.includes(martyrId);
  } catch {
    return false;
  }
}

function markFatihaAsRead(martyrId: string): void {
  try {
    const raw = window.localStorage.getItem(FATIHA_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const ids = Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
    if (!ids.includes(martyrId)) {
      ids.push(martyrId);
      window.localStorage.setItem(FATIHA_STORAGE_KEY, JSON.stringify(ids));
    }
  } catch {
    // Ignore storage restrictions
  }
}

interface MartyrProfileViewProps {
  martyr: MartyrRecord;
  onBackCity: (cityId: string) => void;
  onReadFatiha: (martyrId: string) => Promise<void>;
  onAddTribute: (
    martyrId: string,
    payload: { authorName: string; relation: string; message: string }
  ) => Promise<Tribute>;
}

export function MartyrProfileView({
  martyr,
  onBackCity,
  onReadFatiha,
  onAddTribute,
}: MartyrProfileViewProps) {
  const [fatihaLoading, setFatihaLoading] = useState(false);
  const [fatihaRead, setFatihaRead] = useState<boolean>(() => hasReadFatihaBefore(martyr.id));
  const [shareCopied, setShareCopied] = useState(false);
  const [cardDownloading, setCardDownloading] = useState(false);
  const [cardError, setCardError] = useState('');

  const [authorName, setAuthorName] = useState('');
  const [relation, setRelation] = useState('');
  const [message, setMessage] = useState('');
  const [tributeError, setTributeError] = useState('');
  const [tributeSuccess, setTributeSuccess] = useState('');
  const [submittingTribute, setSubmittingTribute] = useState(false);

  useEffect(() => {
    setFatihaRead(hasReadFatihaBefore(martyr.id));
  }, [martyr.id]);

  const handleFatiha = async () => {
    if (fatihaLoading || fatihaRead) return;
    setFatihaLoading(true);
    try {
      await onReadFatiha(martyr.id);
      markFatihaAsRead(martyr.id);
      setFatihaRead(true);
    } finally {
      setFatihaLoading(false);
    }
  };

  const handleDownloadCard = async () => {
    if (cardDownloading) return;
    setCardError('');
    setCardDownloading(true);
    try {
      await downloadMartyrCardPng(martyr);
    } catch {
      setCardError('تعذّر توليد بطاقة الشهيد، يرجى المحاولة مجدداً.');
    } finally {
      setCardDownloading(false);
    }
  };

  const handleShare = async () => {
    const url = `${window.location.origin}${window.location.pathname}#martyr=${martyr.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `الشهيد ${martyr.fullName} - سِجلّ الغوطة الشرقية`,
          text: `سيرة الشهيد ${martyr.fullName} (${martyr.kunya}) من ${martyr.cityName}`,
          url,
        });
        return;
      }
    } catch {
      // Fall back to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(url);
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2600);
    } catch {
      setShareCopied(true);
      setTimeout(() => setShareCopied(false), 2600);
    }
  };

  const handleTributeSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setTributeError('');
    setTributeSuccess('');

    if (authorName.trim().length < 2) {
      setTributeError('يرجى إدخال اسمك الكريم.');
      return;
    }
    if (message.trim().length < 4) {
      setTributeError('يرجى كتابة الدعاء أو الذكرى الطيبة.');
      return;
    }

    setSubmittingTribute(true);
    try {
      await onAddTribute(martyr.id, {
        authorName: authorName.trim(),
        relation: relation.trim() || 'زائر ومُحبّ',
        message: message.trim(),
      });
      setAuthorName('');
      setRelation('');
      setMessage('');
      setTributeSuccess('تمت إضافة دعائك وذكراك الطيبة إلى السجل.');
    } catch (err) {
      setTributeError(
        err instanceof Error ? err.message : 'تعذّر حفظ المشاركة، يرجى المحاولة مجدداً.'
      );
    } finally {
      setSubmittingTribute(false);
    }
  };

  const paragraphs = martyr.biography
    .split(/\n+/)
    .map((p) => p.trim())
    .filter(Boolean);

  const formattedDate = formatMartyrDateOrYear(
    martyr.martyrdomDate,
    martyr.martyrdomYear
  );

  return (
    <article className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Return Navigation */}
      <div className="pb-6 border-b border-white/10 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => onBackCity(martyr.cityId)}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى شهداء {martyr.cityName}</span>
        </button>

        <span className="text-xs text-[#A1A1AA]">
          رقم السجل: <span className="tabular-nums text-[#F4F4F6]">{martyr.id}</span>
        </span>
      </div>

      {/* Main 2-Column Memorial Layout */}
      <div className="py-10 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 border-b border-white/10">
        {/* Portrait & Accession Card (4 cols) */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="p-2 rounded-xl bg-[#131316] border border-white/10">
            <MartyrPortrait
              photoUrl={martyr.photoUrl}
              fullName={martyr.fullName}
              cityName={martyr.cityName}
            />
          </div>

          <dl className="divide-y divide-white/10 border-t border-b border-white/10 text-sm">
            <div className="py-3 flex items-baseline justify-between gap-4">
              <dt className="text-[#A1A1AA] shrink-0">المدينة / البلدة</dt>
              <dd className="text-[#F4F4F6] font-medium">
                <button
                  type="button"
                  onClick={() => onBackCity(martyr.cityId)}
                  className="text-[#C5A47E] hover:underline underline-offset-4"
                >
                  {martyr.cityName}
                </button>
              </dd>
            </div>
            <div className="py-3 flex items-baseline justify-between gap-4">
              <dt className="text-[#A1A1AA] shrink-0">الكنية</dt>
              <dd className="text-[#F4F4F6] font-medium">{martyr.kunya}</dd>
            </div>
            <div className="py-3 flex items-baseline justify-between gap-4">
              <dt className="text-[#A1A1AA] shrink-0">المهنة / العمل</dt>
              <dd className="text-[#F4F4F6] text-left">{martyr.profession}</dd>
            </div>
            <div className="py-3 flex items-baseline justify-between gap-4">
              <dt className="text-[#A1A1AA] shrink-0">سنة الاستشهاد</dt>
              <dd className="text-[#F4F4F6] tabular-nums">{martyr.martyrdomYear}</dd>
            </div>
            <div className="py-3 flex items-baseline justify-between gap-4">
              <dt className="text-[#A1A1AA] shrink-0">تاريخ الاستشهاد</dt>
              <dd className="text-[#F4F4F6] tabular-nums">{formattedDate}</dd>
            </div>
            <div className="py-3 flex items-baseline justify-between gap-4">
              <dt className="text-[#A1A1AA] shrink-0">صلة الناشر</dt>
              <dd className="text-[#F4F4F6]">{martyr.publisherRelation}</dd>
            </div>
            <div className="py-3 flex items-baseline justify-between gap-4">
              <dt className="text-[#A1A1AA] shrink-0">التوثيق بواسطة</dt>
              <dd className="text-[#A1A1AA]">{martyr.createdByName}</dd>
            </div>
          </dl>

          {/* Dignified Interaction Buttons */}
          <div className="space-y-3 pt-1">
            <button
              type="button"
              onClick={handleFatiha}
              disabled={fatihaLoading || fatihaRead}
              className={
                fatihaRead
                  ? 'w-full py-3.5 px-5 rounded-lg bg-[#1C1C21] border border-[#C5A47E]/50 text-[#C5A47E] font-bold text-sm flex items-center justify-between cursor-default'
                  : 'w-full py-3.5 px-5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm flex items-center justify-between transition-colors disabled:opacity-60'
              }
            >
              <span className="inline-flex items-center gap-2">
                {fatihaRead ? (
                  <>
                    <Check className="w-4 h-4 text-[#C5A47E]" />
                    <span>تمّت قراءة الفاتحة</span>
                  </>
                ) : (
                  <>
                    <BookOpen className="w-4 h-4" />
                    <span>{fatihaLoading ? 'جاري التسجيل...' : 'قراءة الفاتحة'}</span>
                  </>
                )}
              </span>
              <span
                className={
                  fatihaRead
                    ? 'tabular-nums text-xs bg-[#C5A47E]/15 text-[#C5A47E] px-2.5 py-0.5 rounded font-bold'
                    : 'tabular-nums text-xs bg-[#0A0A0C]/10 px-2.5 py-0.5 rounded font-bold'
                }
              >
                {martyr.fatihaCount}
              </span>
            </button>

            {fatihaRead && (
              <p className="text-xs text-[#C5A47E] text-center">
                رحمه الله وتقبّل الله قراءتك ودعاءك.
              </p>
            )}

            <button
              type="button"
              onClick={handleDownloadCard}
              disabled={cardDownloading}
              className="w-full py-3 px-5 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm font-semibold flex items-center justify-center gap-2 transition-colors disabled:opacity-60"
            >
              <Download className="w-4 h-4 text-[#C5A47E]" />
              <span>{cardDownloading ? 'جاري تجهيز البطاقة...' : 'تحميل بطاقة الشهيد'}</span>
            </button>

            {cardError && (
              <p role="alert" className="text-xs text-rose-400 text-center">
                {cardError}
              </p>
            )}

            <button
              type="button"
              onClick={handleShare}
              className="w-full py-3 px-5 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-white/25 text-[#A1A1AA] hover:text-[#F4F4F6] text-sm font-medium flex items-center justify-center gap-2 transition-colors"
            >
              {shareCopied ? (
                <>
                  <Check className="w-4 h-4 text-[#C5A47E]" />
                  <span>تم نسخ رابط السيرة للمشاركة</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[#C5A47E]" />
                  <span>مشاركة السيرة</span>
                </>
              )}
            </button>
          </div>
        </aside>

        {/* Main Biography Narrative (8 cols) */}
        <div className="lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-2">
            <p className="text-xs text-[#C5A47E]">
              سيرة شهيد · {martyr.cityName} · {martyr.kunya}
            </p>
            {martyr.verified && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C5A47E]">
                <BadgeCheck className="w-4 h-4 text-[#C5A47E]" aria-hidden="true" />
                <span>موثّق</span>
              </span>
            )}
          </div>

          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#F4F4F6] leading-tight">
            {martyr.fullName}
          </h1>
          <p className="mt-3 text-base text-[#A1A1AA]">
            {martyr.profession}
            <span aria-hidden="true" className="mx-2 text-white/20">·</span>
            <span className="tabular-nums">استُشهد في {formattedDate}</span>
            <span aria-hidden="true" className="mx-2 text-white/20">·</span>
            <span>صلة الناشر: {martyr.publisherRelation}</span>
          </p>

          <div className="my-8 border-t border-white/10" />

          <section aria-label="سيرة الشهيد وتفاصيل استشهاده" className="max-w-prose space-y-5">
            <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
              السيرة وتفاصيل الاستشهاد
            </h2>
            {paragraphs.map((para, idx) => (
              <p
                key={idx}
                className="text-base sm:text-lg text-[#D4D4D8] leading-[1.9] whitespace-pre-line"
              >
                {para}
              </p>
            ))}
          </section>
        </div>
      </div>

      {/* Prayers & Good Memories Section */}
      <section className="py-12 grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5">
          <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
            دعاء أو ذكرى طيبة
          </h2>
          <p className="mt-2 text-sm text-[#A1A1AA] leading-relaxed">
            اكتب دعاءً للشهيد أو شارك شهادةً وذكرى طيبة تعرفها عنه لتبقى محفوظةً في سِجلّه.
          </p>

          <form onSubmit={handleTributeSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="tribute-name" className="block text-xs text-[#A1A1AA] mb-1.5">
                الاسم الكريم *
              </label>
              <input
                id="tribute-name"
                type="text"
                value={authorName}
                onChange={(e) => setAuthorName(e.target.value)}
                placeholder="مثال: حسام الدالاتي"
                required
                className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="tribute-relation" className="block text-xs text-[#A1A1AA] mb-1.5">
                الصفة أو الصلة (اختياري)
              </label>
              <input
                id="tribute-relation"
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                placeholder="مثال: جار العائلة، زميل الدراسة، أحد طلابه"
                className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="tribute-message" className="block text-xs text-[#A1A1AA] mb-1.5">
                الدعاء أو الذكرى *
              </label>
              <textarea
                id="tribute-message"
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="اكتب دعاءً صادقاً أو موقفاً تذكره عن الشهيد..."
                required
                className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm leading-relaxed"
              />
            </div>

            {tributeError && (
              <p role="alert" className="text-xs text-rose-400">
                {tributeError}
              </p>
            )}
            {tributeSuccess && (
              <p className="text-xs text-[#C5A47E]">
                {tributeSuccess}
              </p>
            )}

            <button
              type="submit"
              disabled={submittingTribute}
              className="px-6 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-semibold text-sm transition-colors disabled:opacity-60"
            >
              {submittingTribute ? 'جاري الحفظ...' : 'إرسال الدعاء والذكرى'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-7">
          <div className="flex items-baseline justify-between pb-4 border-b border-white/10">
            <h3 className="font-editorial text-xl font-bold text-[#F4F4F6]">
              شهادات وأدعية الزوار
            </h3>
            <span className="text-xs text-[#A1A1AA] tabular-nums">
              {martyr.tributes.length} مشاركة
            </span>
          </div>

          {martyr.tributes.length > 0 ? (
            <div className="divide-y divide-white/10">
              {martyr.tributes.map((t) => (
                <div key={t.id} className="py-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2">
                    <div className="text-sm">
                      <span className="font-semibold text-[#F4F4F6]">{t.authorName}</span>
                      {t.relation && (
                        <>
                          <span aria-hidden="true" className="mx-1.5 text-white/20">·</span>
                          <span className="text-xs text-[#C5A47E]">{t.relation}</span>
                        </>
                      )}
                    </div>
                    <span className="text-xs text-[#71717A] tabular-nums">
                      {formatRelativeDate(t.createdAt)}
                    </span>
                  </div>
                  <p className="text-sm sm:text-base text-[#D4D4D8] leading-relaxed">
                    {t.message}
                  </p>
                </div>
              ))}
            </div>
          ) : (
            <div className="py-10 text-sm text-[#A1A1AA]">
              لا توجد مشاركات بعد. كن أول من يترك دعاءً أو ذكرى طيبة للشهيد.
            </div>
          )}
        </div>
      </section>
    </article>
  );
}