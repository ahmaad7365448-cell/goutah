import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Check,
  MessageSquare,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import type { AuthUser, MartyrRecord, MartyrStatus, StoryRecord } from '../types';
import { formatMartyrDateOrYear, formatRelativeDate } from '../utils/format';
import { MartyrPortrait } from './MartyrPortrait';

interface ReviewPanelViewProps {
  user: AuthUser | null;
  token: string | null;
  onBackHome: () => void;
  onSelectMartyr: (martyrId: string) => void;
  onArchiveChanged: () => Promise<void>;
}

type SectionTab = 'martyrs' | 'tributes' | 'stories';
type FilterTab = 'pending' | 'approved' | 'rejected' | 'all';

export function ReviewPanelView({
  user,
  token,
  onBackHome,
  onSelectMartyr,
  onArchiveChanged,
}: ReviewPanelViewProps) {
  const [sectionTab, setSectionTab] = useState<SectionTab>('martyrs');
  const [items, setItems] = useState<MartyrRecord[]>([]);
  const [stories, setStories] = useState<StoryRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filterTab, setFilterTab] = useState<FilterTab>('pending');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const loadReviewQueue = useCallback(async () => {
    if (!token || user?.role !== 'admin') {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [martyrsRes, storiesRes] = await Promise.all([
        fetch('/api/review/martyrs', {
          headers: { Authorization: `Bearer ${token}` },
        }),
        fetch('/api/stories', {
          headers: { Authorization: `Bearer ${token}` },
        }),
      ]);

      if (!martyrsRes.ok) {
        const data = (await martyrsRes.json()) as { error?: string };
        throw new Error(data.error || 'تعذّر تحميل قائمة المراجعة.');
      }

      const martyrsData = (await martyrsRes.json()) as { martyrs: MartyrRecord[] };
      setItems(martyrsData.martyrs);

      if (storiesRes.ok) {
        const storiesData = (await storiesRes.json()) as { stories: StoryRecord[] };
        setStories(storiesData.stories);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'تعذّر تحميل قائمة المراجعة.');
    } finally {
      setLoading(false);
    }
  }, [token, user?.role]);

  useEffect(() => {
    void loadReviewQueue();
  }, [loadReviewQueue]);

  const handleDecision = async (
    id: string,
    decision: { status?: MartyrStatus; verified?: boolean }
  ) => {
    if (!token) return;
    setActionBusyId(id);
    try {
      const res = await fetch(`/api/martyrs/${encodeURIComponent(id)}/review`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(decision),
      });
      const data = (await res.json()) as { martyr?: MartyrRecord; error?: string };
      if (!res.ok || !data.martyr) {
        setError(data.error || 'تعذّر تحديث حالة السيرة.');
        return;
      }
      setItems((prev) => prev.map((m) => (m.id === id ? data.martyr! : m)));
      await onArchiveChanged();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteTribute = async (martyrId: string, tributeId: string) => {
    if (!token) return;
    setActionBusyId(tributeId);
    try {
      const res = await fetch(
        `/api/martyrs/${encodeURIComponent(martyrId)}/tributes/${encodeURIComponent(tributeId)}`,
        {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      if (!res.ok) {
        setError('تعذّر حذف التعليق.');
        return;
      }
      setItems((prev) =>
        prev.map((m) =>
          m.id === martyrId
            ? { ...m, tributes: m.tributes.filter((t) => t.id !== tributeId) }
            : m
        )
      );
      setConfirmDeleteId(null);
      await onArchiveChanged();
    } finally {
      setActionBusyId(null);
    }
  };

  const handleDeleteStory = async (storyId: string) => {
    if (!token) return;
    setActionBusyId(storyId);
    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(storyId)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) {
        setError('تعذّر حذف القصة.');
        return;
      }
      setStories((prev) => prev.filter((s) => s.id !== storyId));
      setConfirmDeleteId(null);
      await onArchiveChanged();
    } finally {
      setActionBusyId(null);
    }
  };

  const counts = useMemo(() => {
    return {
      pending: items.filter((i) => i.status === 'pending').length,
      approved: items.filter((i) => i.status === 'approved').length,
      rejected: items.filter((i) => i.status === 'rejected').length,
      all: items.length,
    };
  }, [items]);

  const filteredItems = useMemo(() => {
    if (filterTab === 'all') return items;
    return items.filter((i) => i.status === filterTab);
  }, [items, filterTab]);

  const allTributes = useMemo(() => {
    const list: Array<{
      martyrId: string;
      martyrName: string;
      cityName: string;
      id: string;
      authorName: string;
      relation: string;
      message: string;
      createdAt: string;
    }> = [];

    for (const m of items) {
      for (const t of m.tributes || []) {
        list.push({
          martyrId: m.id,
          martyrName: m.fullName,
          cityName: m.cityName,
          id: t.id,
          authorName: t.authorName,
          relation: t.relation,
          message: t.message,
          createdAt: t.createdAt,
        });
      }
    }

    return list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [items]);

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <h1 className="font-editorial text-3xl font-bold text-[#F4F4F6]">لوحة المراجعة</h1>
        <p className="mt-3 text-sm text-[#A1A1AA]">
          هذه اللوحة مخصّصة لحسابات المراجعة والإشراف لاعتماد المنشورات الجديدة.
        </p>
        <button
          type="button"
          onClick={onBackHome}
          className="mt-6 px-6 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-semibold text-sm transition-colors"
        >
          العودة إلى الرئيسية
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-white/10 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى الرئيسية</span>
        </button>

        <span className="inline-flex items-center gap-1.5 text-xs text-[#C5A47E]">
          <ShieldCheck className="w-4 h-4 text-[#C5A47E]" />
          <span>صلاحية المراجعة والتوثيق</span>
        </span>
      </div>

      <div className="py-8 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs text-[#C5A47E] mb-2">الإدارة والتحقق التاريخي</p>
          <h1 className="font-editorial text-4xl font-bold text-[#F4F4F6]">لوحة المراجعة</h1>
          <p className="mt-2 text-sm text-[#A1A1AA] max-w-2xl">
            مراجعة المنشورات الجديدة واعتمادها، والإشراف على تعليقات الزوار والقصص المنشورة.
          </p>
        </div>

        {/* Main Section Switcher */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#131316] border border-white/10">
          <button
            type="button"
            onClick={() => setSectionTab('martyrs')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 tabular-nums ${
              sectionTab === 'martyrs'
                ? 'bg-[#C5A47E] text-[#0A0A0C]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>السِّير ({counts.all})</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('tributes')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 tabular-nums ${
              sectionTab === 'tributes'
                ? 'bg-[#C5A47E] text-[#0A0A0C]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>التعليقات والأدعية ({allTributes.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setSectionTab('stories')}
            className={`px-4 py-2 rounded-md text-xs font-semibold transition-colors inline-flex items-center gap-1.5 tabular-nums ${
              sectionTab === 'stories'
                ? 'bg-[#C5A47E] text-[#0A0A0C]'
                : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
            }`}
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>القصص ({stories.length})</span>
          </button>
        </div>
      </div>

      {loading ? (
        <div className="py-16 text-center text-sm text-[#A1A1AA]">جاري تحميل قائمة المراجعة...</div>
      ) : error ? (
        <div className="py-12 text-center text-sm text-rose-400">{error}</div>
      ) : sectionTab === 'martyrs' ? (
        <>
          {/* Martyrs Sub-Filter Tabs */}
          <div className="pt-6 pb-2 flex justify-end">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#131316] border border-white/10">
              {(
                [
                  { id: 'pending', label: `قيد المراجعة (${counts.pending})` },
                  { id: 'approved', label: `المعتمدة (${counts.approved})` },
                  { id: 'rejected', label: `المرفوضة (${counts.rejected})` },
                  { id: 'all', label: `الكل (${counts.all})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilterTab(tab.id)}
                  className={`px-3.5 py-2 rounded-md text-xs font-semibold transition-colors tabular-nums ${
                    filterTab === tab.id
                      ? 'bg-[#F4F4F6] text-[#0A0A0C]'
                      : 'text-[#A1A1AA] hover:text-[#F4F4F6]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredItems.length === 0 ? (
            <div className="py-16 px-6 rounded-xl bg-[#131316] border border-white/10 text-center max-w-xl mx-auto mt-10">
              <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
                لا توجد منشورات في هذا التصنيف حالياً
              </h2>
              <p className="mt-2 text-sm text-[#A1A1AA]">
                عند إرسال أي سيرة جديدة من قبل المستخدمين ستظهر هنا فوراً للمراجعة والاعتماد.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-white/10 mt-4">
              {filteredItems.map((item) => {
                const busy = actionBusyId === item.id;
                return (
                  <article key={item.id} className="py-6 grid grid-cols-1 lg:grid-cols-12 gap-6">
                    <div className="lg:col-span-2">
                      <div className="max-w-[140px]">
                        <MartyrPortrait
                          photoUrl={item.photoUrl}
                          fullName={item.fullName}
                          cityName={item.cityName}
                        />
                      </div>
                    </div>

                    <div className="lg:col-span-7 space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="text-[#C5A47E]">{item.cityName}</span>
                        <span aria-hidden="true" className="text-white/20">·</span>
                        <span className="text-[#A1A1AA]">{item.kunya}</span>
                        <span aria-hidden="true" className="text-white/20">·</span>
                        <span className="text-[#A1A1AA]">
                          الناشر: {item.createdByName} ({item.publisherRelation})
                        </span>
                        <span aria-hidden="true" className="text-white/20">·</span>
                        <span
                          className={
                            item.status === 'approved'
                              ? 'text-emerald-400'
                              : item.status === 'rejected'
                                ? 'text-rose-400'
                                : 'text-[#C5A47E]'
                          }
                        >
                          {item.status === 'approved'
                            ? 'معتمد'
                            : item.status === 'rejected'
                              ? 'مرفوض'
                              : 'قيد المراجعة'}
                        </span>
                      </div>

                      <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
                        {item.fullName}
                      </h2>

                      <p className="text-xs text-[#A1A1AA]">
                        {item.profession}
                        <span aria-hidden="true" className="mx-1.5 text-white/20">·</span>
                        <span className="tabular-nums">
                          {formatMartyrDateOrYear(item.martyrdomDate, item.martyrdomYear)}
                        </span>
                      </p>

                      <p className="text-sm text-[#D4D4D8] leading-relaxed line-clamp-3 pt-1">
                        {item.biography}
                      </p>
                    </div>

                    <div className="lg:col-span-3 flex flex-col justify-center gap-2.5">
                      {item.status !== 'approved' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleDecision(item.id, { status: 'approved', verified: true })
                          }
                          className="w-full py-2.5 px-4 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-xs inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <Check className="w-4 h-4" />
                          <span>اعتماد ونشر في السجل</span>
                        </button>
                      )}

                      {item.status === 'approved' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDecision(item.id, { verified: !item.verified })}
                          className="w-full py-2.5 px-4 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <BadgeCheck className="w-4 h-4 text-[#C5A47E]" />
                          <span>{item.verified ? 'إلغاء شارة موثّق' : 'منح شارة موثّق'}</span>
                        </button>
                      )}

                      {item.status !== 'rejected' && (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void handleDecision(item.id, { status: 'rejected', verified: false })
                          }
                          className="w-full py-2.5 px-4 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-rose-500/70 text-[#A1A1AA] hover:text-rose-300 text-xs inline-flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                        >
                          <X className="w-4 h-4" />
                          <span>رفض / إخفاء</span>
                        </button>
                      )}

                      {item.status === 'approved' && (
                        <button
                          type="button"
                          onClick={() => onSelectMartyr(item.id)}
                          className="w-full py-2 text-xs text-[#A1A1AA] hover:text-[#F4F4F6] underline underline-offset-4"
                        >
                          فتح صفحة الشهيد
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      ) : sectionTab === 'tributes' ? (
        /* Tributes Moderation List */
        allTributes.length === 0 ? (
          <div className="py-16 px-6 rounded-xl bg-[#131316] border border-white/10 text-center max-w-xl mx-auto mt-10">
            <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
              لا توجد تعليقات أو أدعية بعد
            </h2>
          </div>
        ) : (
          <div className="divide-y divide-white/10 mt-4">
            {allTributes.map((t) => {
              const busy = actionBusyId === t.id;
              const isConfirming = confirmDeleteId === t.id;
              return (
                <div
                  key={t.id}
                  className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5 max-w-3xl">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[#F4F4F6]">{t.authorName}</span>
                      <span className="text-[#C5A47E]">({t.relation})</span>
                      <span aria-hidden="true" className="text-white/20">·</span>
                      <button
                        type="button"
                        onClick={() => onSelectMartyr(t.martyrId)}
                        className="text-[#A1A1AA] hover:text-[#C5A47E] underline underline-offset-4"
                      >
                        الشهيد: {t.martyrName} ({t.cityName})
                      </button>
                      <span aria-hidden="true" className="text-white/20">·</span>
                      <span className="text-[#71717A] tabular-nums">
                        {formatRelativeDate(t.createdAt)}
                      </span>
                    </div>
                    <p className="text-sm text-[#D4D4D8] leading-relaxed">{t.message}</p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {isConfirming ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteTribute(t.martyrId, t.id)}
                          className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                        >
                          {busy ? 'جاري الحذف...' : 'تأكيد الحذف'}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-3 py-2 rounded-lg bg-[#1C1C21] border border-white/10 text-xs text-[#A1A1AA]"
                        >
                          إلغاء
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(t.id)}
                        className="px-3.5 py-2 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-rose-500/60 text-[#A1A1AA] hover:text-rose-300 text-xs inline-flex items-center gap-1.5 transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>حذف التعليق</span>
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )
      ) : /* Stories Moderation List */
      stories.length === 0 ? (
        <div className="py-16 px-6 rounded-xl bg-[#131316] border border-white/10 text-center max-w-xl mx-auto mt-10">
          <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
            لا توجد قصص منشورة حالياً
          </h2>
        </div>
      ) : (
        <div className="divide-y divide-white/10 mt-4">
          {stories.map((story) => {
            const busy = actionBusyId === story.id;
            const isConfirming = confirmDeleteId === story.id;
            return (
              <div
                key={story.id}
                className="py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1.5 max-w-3xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="text-[#C5A47E]">{story.cityName}</span>
                    {story.timeframe && (
                      <>
                        <span aria-hidden="true" className="text-white/20">·</span>
                        <span className="text-[#A1A1AA]">{story.timeframe}</span>
                      </>
                    )}
                    <span aria-hidden="true" className="text-white/20">·</span>
                    <span className="text-[#A1A1AA]">بقلم: {story.authorDisplayName}</span>
                    <span aria-hidden="true" className="text-white/20">·</span>
                    <span className="text-[#71717A] tabular-nums">
                      {formatRelativeDate(story.createdAt)}
                    </span>
                  </div>
                  <h3 className="font-editorial text-xl font-bold text-[#F4F4F6]">{story.title}</h3>
                  <p className="text-sm text-[#A1A1AA] line-clamp-2">{story.content}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isConfirming ? (
                    <>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleDeleteStory(story.id)}
                        className="px-3.5 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
                      >
                        {busy ? 'جاري الحذف...' : 'تأكيد الحذف'}
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setConfirmDeleteId(null)}
                        className="px-3 py-2 rounded-lg bg-[#1C1C21] border border-white/10 text-xs text-[#A1A1AA]"
                      >
                        إلغاء
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(story.id)}
                      className="px-3.5 py-2 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-rose-500/60 text-[#A1A1AA] hover:text-rose-300 text-xs inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>حذف القصة</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}