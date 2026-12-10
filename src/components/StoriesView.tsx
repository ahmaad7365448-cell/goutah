import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  Check,
  Eye,
  Lock,
  Moon,
  PenLine,
  Search,
  Share2,
  SquarePen,
  SunMedium,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { AuthUser, CityInfo, StoryRecord } from '../types';
import { formatRelativeDate } from '../utils/format';

const STORIES_READ_STORAGE_KEY = 'ghouta_stories_read_ids';

function hasReadStoryBefore(storyId: string): boolean {
  try {
    const raw = window.localStorage.getItem(STORIES_READ_STORAGE_KEY);
    if (!raw) return false;
    const ids = JSON.parse(raw) as unknown;
    return Array.isArray(ids) && ids.includes(storyId);
  } catch {
    return false;
  }
}

function markStoryAsReadInStorage(storyId: string): void {
  try {
    const raw = window.localStorage.getItem(STORIES_READ_STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const ids = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string')
      : [];
    if (!ids.includes(storyId)) {
      ids.push(storyId);
      window.localStorage.setItem(STORIES_READ_STORAGE_KEY, JSON.stringify(ids));
    }
  } catch {
    // Ignore storage restrictions
  }
}

interface StoriesViewProps {
  stories: StoryRecord[];
  cities: CityInfo[];
  user: AuthUser | null;
  token: string | null;
  selectedStoryId: string | null;
  openComposeRequested: boolean;
  onConsumeComposeRequest: () => void;
  onSelectStory: (storyId: string | null) => void;
  onRequireAuthForStory: () => void;
  onStoryCreated: (story: StoryRecord) => void;
  onStoryUpdated: (story: StoryRecord) => void;
  onStoryDeleted: (storyId: string) => void;
  onStoryRead: (storyId: string, readCount: number) => void;
  onBackHome: () => void;
}

export function StoriesView({
  stories,
  cities,
  user,
  token,
  selectedStoryId,
  openComposeRequested,
  onConsumeComposeRequest,
  onSelectStory,
  onRequireAuthForStory,
  onStoryCreated,
  onStoryUpdated,
  onStoryDeleted,
  onStoryRead,
  onBackHome,
}: StoriesViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [cityFilter, setCityFilter] = useState('all');

  const [composeOpen, setComposeOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [cityId, setCityId] = useState('arbin');
  const [timeframe, setTimeframe] = useState('');
  const [content, setContent] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editTitle, setEditTitle] = useState('');
  const [editCityId, setEditCityId] = useState('arbin');
  const [editTimeframe, setEditTimeframe] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editAnonymous, setEditAnonymous] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSaving, setEditSaving] = useState(false);

  const [confirmDelete, setConfirmDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const [readLoading, setReadLoading] = useState(false);
  const [storyReadDone, setStoryReadDone] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);
  const [nightComfortMode, setNightComfortMode] = useState(false);

  useEffect(() => {
    if (openComposeRequested && user) {
      setComposeOpen(true);
      onConsumeComposeRequest();
    }
  }, [openComposeRequested, user, onConsumeComposeRequest]);

  const cityOptions = useMemo(
    () => [
      ...cities.map((c) => ({ id: c.id, name: c.name })),
      { id: 'ghouta-general', name: 'الغوطة الشرقية بشكل عام' },
    ],
    [cities]
  );

  const filteredStories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return stories.filter((s) => {
      if (cityFilter !== 'all' && s.cityId !== cityFilter) return false;
      if (q) {
        const haystack =
          `${s.title} ${s.content} ${s.cityName} ${s.timeframe} ${s.authorDisplayName}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [stories, searchQuery, cityFilter]);

  const activeStory = useMemo(
    () => (selectedStoryId ? stories.find((s) => s.id === selectedStoryId) ?? null : null),
    [stories, selectedStoryId]
  );

  useEffect(() => {
    if (activeStory) {
      setStoryReadDone(hasReadStoryBefore(activeStory.id));
      setConfirmDelete(false);
    }
  }, [activeStory]);

  const handleOpenCompose = () => {
    if (!user || !token) {
      onRequireAuthForStory();
      return;
    }
    setSubmitError('');
    setComposeOpen(true);
  };

  const handleCreateStory = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onRequireAuthForStory();
      return;
    }

    setSubmitError('');
    setSubmitting(true);

    try {
      const res = await fetch('/api/stories', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: title.trim(),
          cityId,
          timeframe: timeframe.trim(),
          content: content.trim(),
          isAnonymous,
        }),
      });
      const data = (await res.json()) as { story?: StoryRecord; error?: string };
      if (!res.ok || !data.story) {
        setSubmitError(data.error || 'تعذّر نشر القصة، يرجى التحقق من البيانات.');
        return;
      }

      onStoryCreated(data.story);
      setTitle('');
      setCityId('arbin');
      setTimeframe('');
      setContent('');
      setIsAnonymous(false);
      setComposeOpen(false);
      onSelectStory(data.story.id);
    } catch {
      setSubmitError('تعذّر الاتصال بالخادم، يرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOpenEdit = (story: StoryRecord) => {
    setEditTitle(story.title);
    setEditCityId(story.cityId);
    setEditTimeframe(story.timeframe);
    setEditContent(story.content);
    setEditAnonymous(story.isAnonymous);
    setEditError('');
    setEditOpen(true);
  };

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeStory || !token) return;

    setEditError('');
    setEditSaving(true);
    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(activeStory.id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: editTitle.trim(),
          cityId: editCityId,
          timeframe: editTimeframe.trim(),
          content: editContent.trim(),
          isAnonymous: editAnonymous,
        }),
      });
      const data = (await res.json()) as { story?: StoryRecord; error?: string };
      if (!res.ok || !data.story) {
        setEditError(data.error || 'تعذّر حفظ التعديلات.');
        return;
      }
      onStoryUpdated(data.story);
      setEditOpen(false);
    } catch {
      setEditError('تعذّر الاتصال بالخادم.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleDeleteStory = async () => {
    if (!activeStory || !token || deleting) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(activeStory.id)}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) return;
      onStoryDeleted(activeStory.id);
      setConfirmDelete(false);
      onSelectStory(null);
    } finally {
      setDeleting(false);
    }
  };

  const handleMarkRead = async (storyId: string) => {
    if (readLoading || storyReadDone) return;
    setReadLoading(true);
    try {
      const res = await fetch(`/api/stories/${encodeURIComponent(storyId)}/read`, {
        method: 'POST',
      });
      if (!res.ok) return;
      const data = (await res.json()) as { readCount: number };
      onStoryRead(storyId, data.readCount);
      markStoryAsReadInStorage(storyId);
      setStoryReadDone(true);
    } finally {
      setReadLoading(false);
    }
  };

  const handleShareStory = async (story: StoryRecord) => {
    const url = `${window.location.origin}${window.location.pathname}#story=${story.id}`;
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${story.title} - قصص وشهادات من الغوطة`,
          text: `${story.title} (${story.cityName})`,
          url,
        });
        return;
      }
    } catch {
      // Fall back to clipboard copy
    }

    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // Fallback visual confirmation
    }
    setShareCopied(true);
    setTimeout(() => setShareCopied(false), 2600);
  };

  // Dedicated Comfortable Story Reading View
  if (activeStory) {
    const paragraphs = activeStory.content
      .split(/\n+/)
      .map((p) => p.trim())
      .filter(Boolean);

    const canDelete = Boolean(activeStory.canDelete || user?.role === 'admin');

    return (
      <article className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        <div
          className={`transition-colors duration-300 ${
            nightComfortMode
              ? 'bg-[#050507] border border-white/5 rounded-2xl p-6 sm:p-10'
              : ''
          }`}
        >
          <div className="pb-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
            <button
              type="button"
              onClick={() => onSelectStory(null)}
              className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
            >
              <ArrowRight className="w-4 h-4" />
              <span>العودة إلى قصص وشهادات الغوطة</span>
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {activeStory.canEdit && (
                <button
                  type="button"
                  onClick={() => handleOpenEdit(activeStory)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-xs text-[#F4F4F6] transition-colors"
                >
                  <SquarePen className="w-3.5 h-3.5 text-[#C5A47E]" />
                  <span>تعديل القصة</span>
                </button>
              )}

              {canDelete && (
                confirmDelete ? (
                  <div className="inline-flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={deleting}
                      onClick={() => void handleDeleteStory()}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors"
                    >
                      {deleting ? 'جاري الحذف...' : 'تأكيد الحذف'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(false)}
                      className="px-2.5 py-1.5 rounded-lg bg-[#1C1C21] border border-white/10 text-xs text-[#A1A1AA]"
                    >
                      إلغاء
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-rose-500/60 text-xs text-[#A1A1AA] hover:text-rose-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>حذف</span>
                  </button>
                )
              )}

              <button
                type="button"
                onClick={() => setNightComfortMode((prev) => !prev)}
                aria-pressed={nightComfortMode}
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  nightComfortMode
                    ? 'bg-[#14120F] border-[#C5A47E]/45 text-[#DFC49E] hover:border-[#C5A47E]'
                    : 'bg-[#1C1C21] border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] hover:border-[#C5A47E]/50'
                }`}
              >
                {nightComfortMode ? (
                  <>
                    <SunMedium className="w-3.5 h-3.5 text-[#C5A47E]" />
                    <span>الإضاءة القياسية</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#C5A47E]" />
                    <span>وضع القراءة الليلية</span>
                  </>
                )}
              </button>

              <span className="text-xs text-[#A1A1AA] tabular-nums hidden sm:inline">
                {formatRelativeDate(activeStory.createdAt)}
              </span>
            </div>
          </div>

          <header className="py-8 border-b border-white/10">
            <p
              className={`text-xs mb-3 ${
                nightComfortMode ? 'text-[#B08E68]' : 'text-[#C5A47E]'
              }`}
            >
              {activeStory.cityName}
              {activeStory.timeframe && (
                <>
                  <span aria-hidden="true" className="mx-2 text-white/20">·</span>
                  <span>{activeStory.timeframe}</span>
                </>
              )}
            </p>

            <h1
              className={`font-editorial text-3xl sm:text-5xl font-bold leading-[1.35] text-balance ${
                nightComfortMode ? 'text-[#DFD9CE]' : 'text-[#F4F4F6]'
              }`}
            >
              {activeStory.title}
            </h1>

            <div className="mt-5 flex flex-wrap items-center gap-4 text-sm text-[#A1A1AA]">
              <span
                className={`inline-flex items-center gap-2 ${
                  nightComfortMode ? 'text-[#D6C5AF]' : 'text-[#F4F4F6]'
                }`}
              >
                {activeStory.isAnonymous ? (
                  <Lock className="w-4 h-4 text-[#C5A47E]" aria-hidden="true" />
                ) : (
                  <User className="w-4 h-4 text-[#C5A47E]" aria-hidden="true" />
                )}
                <span>بقلم: {activeStory.authorDisplayName}</span>
              </span>
              <span aria-hidden="true" className="text-white/20">·</span>
              <span className="text-xs text-[#A1A1AA] tabular-nums">
                قرأها {activeStory.readCount} زائر
              </span>
            </div>
          </header>

          <div className="py-10 max-w-prose space-y-6">
            {paragraphs.map((para, idx) => (
              <p
                key={idx}
                className={`text-base sm:text-lg leading-[1.95] whitespace-pre-line transition-colors duration-300 ${
                  nightComfortMode ? 'text-[#C4BEB2]' : 'text-[#D4D4D8]'
                }`}
              >
                {para}
              </p>
            ))}
          </div>

          <div className="pt-8 border-t border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <button
              type="button"
              disabled={readLoading || storyReadDone}
              onClick={() => void handleMarkRead(activeStory.id)}
              className={
                storyReadDone
                  ? 'px-6 py-3 rounded-lg bg-[#1C1C21] border border-[#C5A47E]/50 text-[#C5A47E] font-bold text-sm inline-flex items-center justify-center gap-3 cursor-default'
                  : `px-6 py-3 rounded-lg font-bold text-sm inline-flex items-center justify-center gap-3 transition-colors disabled:opacity-60 ${
                      nightComfortMode
                        ? 'bg-[#C5A47E]/90 hover:bg-[#C5A47E] text-[#0A0A0C]'
                        : 'bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C]'
                    }`
              }
            >
              {storyReadDone ? (
                <>
                  <Check className="w-4 h-4 text-[#C5A47E]" />
                  <span>تمّت القراءة · رحم الله أهلنا</span>
                </>
              ) : (
                <>
                  <BookOpen className="w-4 h-4" />
                  <span>قرأت القصة · رحم الله أهلنا</span>
                </>
              )}
              <span
                className={
                  storyReadDone
                    ? 'tabular-nums text-xs bg-[#C5A47E]/15 text-[#C5A47E] px-2 py-0.5 rounded font-bold'
                    : 'tabular-nums text-xs bg-[#0A0A0C]/10 px-2 py-0.5 rounded font-bold'
                }
              >
                {activeStory.readCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => void handleShareStory(activeStory)}
              className="px-5 py-3 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm font-medium inline-flex items-center justify-center gap-2 transition-colors"
            >
              {shareCopied ? (
                <>
                  <Check className="w-4 h-4 text-[#C5A47E]" />
                  <span>تم نسخ رابط القصة للمشاركة</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4 text-[#C5A47E]" />
                  <span>مشاركة رابط القصة</span>
                </>
              )}
            </button>
          </div>

          {storyReadDone && (
            <p className="mt-4 text-xs text-[#C5A47E]">
              حفظ الله أهلنا في الغوطة ورحم الشهداء الأبرار.
            </p>
          )}
        </div>

        {/* Edit Story Modal */}
        {editOpen && user && (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-story-title"
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
          >
            <div className="w-full max-w-2xl rounded-xl bg-[#131316]/95 backdrop-blur-md border border-white/10 p-6 sm:p-8 relative my-8 shadow-2xl">
              <button
                type="button"
                onClick={() => setEditOpen(false)}
                aria-label="إغلاق نافذة تعديل القصة"
                className="absolute left-4 top-4 w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#F4F4F6] hover:bg-white/5 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>

              <p className="text-xs text-[#C5A47E] mb-1.5">تحديث الشهادة</p>
              <h2 id="edit-story-title" className="font-editorial text-3xl font-bold text-[#F4F4F6]">
                تعديل القصة
              </h2>

              <form onSubmit={handleSaveEdit} className="mt-6 space-y-5">
                <div>
                  <label htmlFor="ed-st-title" className="block text-xs text-[#A1A1AA] mb-1.5">
                    عنوان القصة أو الموقف *
                  </label>
                  <input
                    id="ed-st-title"
                    type="text"
                    required
                    value={editTitle}
                    onChange={(e) => setEditTitle(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="ed-st-city" className="block text-xs text-[#A1A1AA] mb-1.5">
                      المدينة أو البلدة *
                    </label>
                    <select
                      id="ed-st-city"
                      required
                      value={editCityId}
                      onChange={(e) => setEditCityId(e.target.value)}
                      className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm"
                    >
                      {cityOptions.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label htmlFor="ed-st-time" className="block text-xs text-[#A1A1AA] mb-1.5">
                      السنة أو الفترة الزمنية (اختياري)
                    </label>
                    <input
                      id="ed-st-time"
                      type="text"
                      value={editTimeframe}
                      onChange={(e) => setEditTimeframe(e.target.value)}
                      className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="ed-st-content" className="block text-xs text-[#A1A1AA] mb-1.5">
                    تفاصيل القصة أو الشهادة *
                  </label>
                  <textarea
                    id="ed-st-content"
                    rows={6}
                    required
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-3 text-sm leading-relaxed"
                  />
                </div>

                <div className="space-y-2">
                  <span className="block text-xs text-[#A1A1AA]">خصوصية النشر وهوية الكاتب *</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => setEditAnonymous(false)}
                      className={`p-3.5 rounded-lg text-right border transition-colors ${
                        !editAnonymous
                          ? 'bg-[#1C1C21] border-[#C5A47E] text-[#F4F4F6]'
                          : 'bg-[#0A0A0C] border-white/10 text-[#A1A1AA]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold mb-1">
                        <User className="w-4 h-4 text-[#C5A47E]" />
                        <span>إظهار اسمي ({user.name})</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditAnonymous(true)}
                      className={`p-3.5 rounded-lg text-right border transition-colors ${
                        editAnonymous
                          ? 'bg-[#1C1C21] border-[#C5A47E] text-[#F4F4F6]'
                          : 'bg-[#0A0A0C] border-white/10 text-[#A1A1AA]'
                      }`}
                    >
                      <div className="flex items-center gap-2 text-xs font-bold mb-1">
                        <Lock className="w-4 h-4 text-[#C5A47E]" />
                        <span>إخفاء اسمي (أحد أبناء الغوطة)</span>
                      </div>
                    </button>
                  </div>
                </div>

                {editError && (
                  <p role="alert" className="text-xs text-rose-400">
                    {editError}
                  </p>
                )}

                <div className="pt-2 flex items-center gap-3">
                  <button
                    type="submit"
                    disabled={editSaving}
                    className="px-7 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm transition-colors disabled:opacity-60"
                  >
                    {editSaving ? 'جاري الحفظ...' : 'حفظ التعديلات'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditOpen(false)}
                    className="px-5 py-3 rounded-lg bg-[#1C1C21] border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] text-sm transition-colors"
                  >
                    إلغاء
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </article>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Top Return Navigation */}
      <div className="pb-6 border-b border-white/10 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى الرئيسية</span>
        </button>

        <span className="text-xs text-[#A1A1AA] tabular-nums">
          إجمالي القصص والشهادات: {stories.length}
        </span>
      </div>

      {/* Page Header & Prominent CTA */}
      <section className="py-10 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl">
          <p className="text-xs text-[#C5A47E] mb-2">ذاكرة الإنسان والمكان</p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#F4F4F6] leading-tight">
            سِيَر وقصص من ذاكرة الغوطة
          </h1>
          <p className="mt-3 text-base text-[#A1A1AA] leading-relaxed">
            مساحةٌ صادقة لتوثيق المواقف الإنسانية، قصص التكافل بين الجيران، والتجارب التي
            عاشها أبناء عربين ومدن الغوطة الشرقية؛ اكتب شهادتك لتبقى حيّةً لا تُنسى.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenCompose}
          className="inline-flex items-center justify-center gap-2.5 px-7 py-3.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto"
        >
          <PenLine className="w-4 h-4" />
          <span>اكتب قصة صارت معك</span>
        </button>
      </section>

      {/* Search & City Filter Bar */}
      <section aria-label="البحث في القصص والشهادات" className="py-7 border-b border-white/10">
        <div className="flex flex-col md:flex-row gap-3">
          <div className="relative flex-1">
            <Search
              className="w-4 h-4 text-[#A1A1AA] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحث داخل عناوين ونصوص القصص..."
              aria-label="ابحث في القصص والشهادات"
              className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] pr-11 pl-4 py-3 text-sm"
            />
          </div>

          <select
            aria-label="تصفية القصص حسب المدينة"
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            className="rounded-lg bg-[#131316] border border-white/10 text-[#F4F4F6] text-sm px-4 py-3 focus:border-[#C5A47E] focus:outline-none min-w-[220px]"
          >
            <option value="all">المدينة: الكل</option>
            {cityOptions.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          {(searchQuery || cityFilter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setCityFilter('all');
              }}
              className="px-4 py-3 rounded-lg bg-[#1C1C21] border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] text-sm whitespace-nowrap transition-colors"
            >
              إعادة ضبط
            </button>
          )}
        </div>
      </section>

      {/* Literary Story Cards Grid */}
      <section className="py-10">
        {filteredStories.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredStories.map((story) => (
              <article
                key={story.id}
                className="group rounded-xl bg-[#131316] border border-white/10 hover:border-[#C5A47E]/50 transition-colors duration-200 flex flex-col"
              >
                <button
                  type="button"
                  onClick={() => onSelectStory(story.id)}
                  className="text-right p-6 flex-1 flex flex-col justify-between gap-5 rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A47E]"
                >
                  <div>
                    <p className="text-xs text-[#C5A47E] mb-2">
                      {story.cityName}
                      {story.timeframe && (
                        <>
                          <span aria-hidden="true" className="mx-1.5 text-white/20">·</span>
                          <span className="text-[#A1A1AA]">{story.timeframe}</span>
                        </>
                      )}
                    </p>

                    <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6] group-hover:text-[#C5A47E] transition-colors leading-snug">
                      {story.title}
                    </h2>

                    <p className="mt-3 text-sm text-[#A1A1AA] leading-relaxed line-clamp-4">
                      {story.content}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-[#A1A1AA]">
                    <span className="inline-flex items-center gap-1.5 text-[#F4F4F6] truncate">
                      {story.isAnonymous ? (
                        <Lock className="w-3.5 h-3.5 text-[#C5A47E] shrink-0" aria-hidden="true" />
                      ) : (
                        <User className="w-3.5 h-3.5 text-[#A1A1AA] shrink-0" aria-hidden="true" />
                      )}
                      <span className="truncate">{story.authorDisplayName}</span>
                    </span>

                    <span className="inline-flex items-center gap-1 text-[#C5A47E] tabular-nums shrink-0">
                      <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{story.readCount}</span>
                    </span>
                  </div>
                </button>
              </article>
            ))}
          </div>
        ) : (
          <div className="py-16 px-6 rounded-xl bg-[#131316] border border-white/10 text-center max-w-xl mx-auto">
            <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
              لا توجد قصص مطابقة لبحثك
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              جرّب تغيير كلمات البحث أو اختيار مدينة أخرى، أو شارك بقصة من ذاكرتك.
            </p>
          </div>
        )}
      </section>

      {/* Write Story Modal */}
      {composeOpen && user && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="compose-story-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
        >
          <div className="w-full max-w-2xl rounded-xl bg-[#131316]/95 backdrop-blur-md border border-white/10 p-6 sm:p-8 relative my-8 shadow-2xl">
            <button
              type="button"
              onClick={() => setComposeOpen(false)}
              aria-label="إغلاق نافذة كتابة القصة"
              className="absolute left-4 top-4 w-9 h-9 rounded-lg inline-flex items-center justify-center text-[#A1A1AA] hover:text-[#F4F4F6] hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <p className="text-xs text-[#C5A47E] mb-1.5">شهادات الذاكرة الجماعية</p>
            <h2 id="compose-story-title" className="font-editorial text-3xl font-bold text-[#F4F4F6]">
              اكتب قصة صارت معك
            </h2>
            <p className="mt-1.5 text-xs text-[#A1A1AA]">
              شارك موقفاً إنسانياً أو ذكرى عايشتها في الغوطة الشرقية، مع حرية إظهار اسمك أو نشرها
              بهوية مخفية.
            </p>

            <form onSubmit={handleCreateStory} className="mt-6 space-y-5">
              <div>
                <label htmlFor="st-title" className="block text-xs text-[#A1A1AA] mb-1.5">
                  عنوان القصة أو الموقف *
                </label>
                <input
                  id="st-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: الجار الذي اقتسم معنا آخر مؤونة في الشتاء"
                  className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="st-city" className="block text-xs text-[#A1A1AA] mb-1.5">
                    المدينة أو البلدة *
                  </label>
                  <select
                    id="st-city"
                    required
                    value={cityId}
                    onChange={(e) => setCityId(e.target.value)}
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm"
                  >
                    {cityOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="st-time" className="block text-xs text-[#A1A1AA] mb-1.5">
                    السنة أو الفترة الزمنية (اختياري)
                  </label>
                  <input
                    id="st-time"
                    type="text"
                    value={timeframe}
                    onChange={(e) => setTimeframe(e.target.value)}
                    placeholder="مثال: 2014 أو أيام الحصار"
                    className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-2.5 text-sm"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="st-content" className="block text-xs text-[#A1A1AA] mb-1.5">
                  تفاصيل القصة أو الشهادة *
                </label>
                <textarea
                  id="st-content"
                  rows={6}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="اسرد القصة كما عايشتها بتفاصيلها ومشاعرها الصادقة..."
                  className="w-full rounded-lg bg-[#0A0A0C] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] px-4 py-3 text-sm leading-relaxed"
                />
              </div>

              {/* Privacy Selector */}
              <div className="space-y-2">
                <span className="block text-xs text-[#A1A1AA]">خصوصية النشر وهوية الكاتب *</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setIsAnonymous(false)}
                    className={`p-3.5 rounded-lg text-right border transition-colors ${
                      !isAnonymous
                        ? 'bg-[#1C1C21] border-[#C5A47E] text-[#F4F4F6]'
                        : 'bg-[#0A0A0C] border-white/10 text-[#A1A1AA] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold mb-1">
                      <User className="w-4 h-4 text-[#C5A47E]" />
                      <span>إظهار اسمي</span>
                    </div>
                    <p className="text-xs text-[#A1A1AA]">
                      يُعرض اسم حسابك ({user.name}) ككاتب للقصة.
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsAnonymous(true)}
                    className={`p-3.5 rounded-lg text-right border transition-colors ${
                      isAnonymous
                        ? 'bg-[#1C1C21] border-[#C5A47E] text-[#F4F4F6]'
                        : 'bg-[#0A0A0C] border-white/10 text-[#A1A1AA] hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2 text-xs font-bold mb-1">
                      <Lock className="w-4 h-4 text-[#C5A47E]" />
                      <span>إخفاء اسمي (نشر بهوية مخفية)</span>
                    </div>
                    <p className="text-xs text-[#A1A1AA]">
                      يظهر للعامة: «أحد أبناء الغوطة» مع حفظ الخصوصية التامة.
                    </p>
                  </button>
                </div>
              </div>

              {submitError && (
                <p role="alert" className="text-xs text-rose-400">
                  {submitError}
                </p>
              )}

              <div className="pt-2 flex items-center gap-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-7 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-bold text-sm transition-colors disabled:opacity-60"
                >
                  {submitting ? 'جاري النشر...' : 'نشر القصة في السجل'}
                </button>
                <button
                  type="button"
                  onClick={() => setComposeOpen(false)}
                  className="px-5 py-3 rounded-lg bg-[#1C1C21] border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] text-sm transition-colors"
                >
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}