import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  Film,
  MapPin,
  Play,
  PlusCircle,
  Search,
  Trash2,
  User,
  Video,
  X,
} from 'lucide-react';
import type { AuthUser, CityInfo, VideoRecord } from '../types';

interface VideosViewProps {
  cities: CityInfo[];
  user: AuthUser | null;
  token: string | null;
  onRequireAuth: () => void;
  onBackHome: () => void;
}

function extractYouTubeId(rawUrl: string): string | null {
  try {
    const url = new URL(rawUrl.trim());
    const host = url.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtu.be') {
      const id = url.pathname.replace(/^\//, '').split('/')[0];
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === 'youtube.com' || host === 'm.youtube.com' || host === 'youtube-nocookie.com') {
      if (url.pathname === '/watch') {
        const v = url.searchParams.get('v') || '';
        return /^[a-zA-Z0-9_-]{11}$/.test(v) ? v : null;
      }
      const embedMatch = /^\/(embed|shorts|live)\/([a-zA-Z0-9_-]{11})/.exec(url.pathname);
      if (embedMatch) {
        return embedMatch[2];
      }
    }
    return null;
  } catch {
    return null;
  }
}

function isDirectVideoFile(rawUrl: string): boolean {
  try {
    const url = new URL(rawUrl.trim());
    return /\.(mp4|webm|ogg)$/i.test(url.pathname);
  } catch {
    return false;
  }
}

export function VideosView({
  cities,
  user,
  token,
  onRequireAuth,
  onBackHome,
}: VideosViewProps) {
  const [videos, setVideos] = useState<VideoRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedCity, setSelectedCity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [showAddForm, setShowAddForm] = useState(false);
  const [titleInput, setTitleInput] = useState('');
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [filmingLocationInput, setFilmingLocationInput] = useState('');
  const [cityIdInput, setCityIdInput] = useState('arbin');
  const [timeframeInput, setTimeframeInput] = useState('');
  const [descriptionInput, setDescriptionInput] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [formSuccess, setFormSuccess] = useState('');

  const [activeVideoId, setActiveVideoId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const cityMap = useMemo(() => {
    const map = new Map<string, string>();
    map.set('ghouta-general', 'عموم الغوطة الشرقية');
    cities.forEach((c) => map.set(c.id, c.name));
    return map;
  }, [cities]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError('');

    fetch('/api/videos', {
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error('تعذّر تحميل قائمة الفيديوهات الوثائقية.');
        }
        const data = (await res.json()) as { videos: VideoRecord[] };
        if (!cancelled) {
          setVideos(data.videos || []);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'حدث خطأ أثناء تحميل الفيديوهات.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const filteredVideos = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return videos.filter((video) => {
      if (selectedCity !== 'all' && video.cityId !== selectedCity) return false;
      if (!q) return true;
      const cityName = (cityMap.get(video.cityId) || '').toLowerCase();
      return (
        video.title.toLowerCase().includes(q) ||
        video.filmingLocation.toLowerCase().includes(q) ||
        (video.description || '').toLowerCase().includes(q) ||
        (video.timeframe || '').toLowerCase().includes(q) ||
        cityName.includes(q)
      );
    });
  }, [videos, selectedCity, searchQuery, cityMap]);

  const handleOpenForm = () => {
    if (!user || !token) {
      onRequireAuth();
      return;
    }
    setFormError('');
    setFormSuccess('');
    setShowAddForm((prev) => !prev);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user || !token) {
      onRequireAuth();
      return;
    }

    setFormError('');
    setFormSuccess('');

    const trimmedTitle = titleInput.trim();
    const trimmedUrl = videoUrlInput.trim();
    const trimmedLocation = filmingLocationInput.trim();

    if (trimmedTitle.length < 4) {
      setFormError('يرجى إدخال عنوان واضح للمقطع الوثائقي (4 أحرف على الأقل).');
      return;
    }
    if (!trimmedUrl) {
      setFormError('يرجى إدخال رابط الفيديو (YouTube أو رابط فيديو مباشر بصيغة MP4 / WebM).');
      return;
    }
    if (trimmedLocation.length < 3) {
      setFormError('يرجى تحديد مكان التصوير بدقة (مثلاً: عربين — الحي الشرقي، أو ساحة دوما).');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/videos', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: trimmedTitle,
          videoUrl: trimmedUrl,
          filmingLocation: trimmedLocation,
          cityId: cityIdInput,
          timeframe: timeframeInput.trim(),
          description: descriptionInput.trim(),
        }),
      });

      const data = (await res.json()) as { video?: VideoRecord; error?: string };
      if (!res.ok || !data.video) {
        setFormError(data.error || 'تعذّر حفظ المقطع الوثائقي.');
        return;
      }

      setVideos((prev) => [data.video!, ...prev]);
      setTitleInput('');
      setVideoUrlInput('');
      setFilmingLocationInput('');
      setTimeframeInput('');
      setDescriptionInput('');
      setShowAddForm(false);
      setFormSuccess('تمت إضافة المقطع الوثائقي وتوثيق مكان تصويره بنجاح.');
    } catch {
      setFormError('تعذّر الاتصال بالخادم، يرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteVideo = async (videoId: string) => {
    if (!token) return;
    setDeletingId(videoId);
    try {
      const res = await fetch(`/api/videos/${videoId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        setVideos((prev) => prev.filter((v) => v.id !== videoId));
        if (activeVideoId === videoId) {
          setActiveVideoId(null);
        }
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
      <button
        type="button"
        onClick={onBackHome}
        className="inline-flex items-center gap-2 text-xs text-[#A1A1AA] hover:text-[#C5A47E] transition-colors mb-6"
      >
        <ArrowRight className="w-4 h-4" />
        <span>العودة إلى الرئيسية</span>
      </button>

      {/* Section Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#C5A47E]/15 border border-[#C5A47E]/30 text-[#C5A47E] text-xs font-semibold mb-3">
            <Film className="w-3.5 h-3.5" />
            <span>الأرشيف المرئي والتوثيقي</span>
          </div>
          <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#F4F4F6]">
            فيديوهات وثائقية ومشاهد مصوّرة
          </h1>
          <p className="text-sm text-[#A1A1AA] mt-2 max-w-2xl leading-relaxed">
            مقاطع مرئية وشهادات مصوّرة توثّق الحياة والصمود والأحداث في مدن وبلدات الغوطة الشرقية،
            مع تحديد دقيق لمكان تصوير كل مقطع وسياقه التاريخي.
          </p>
        </div>

        <button
          type="button"
          onClick={handleOpenForm}
          className="self-start md:self-auto px-5 py-3 rounded-xl bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-xs sm:text-sm font-bold inline-flex items-center gap-2 transition-colors shadow-lg"
        >
          {showAddForm ? <X className="w-4 h-4" /> : <PlusCircle className="w-4 h-4" />}
          <span>{showAddForm ? 'إغلاق نموذج الإضافة' : 'إضافة مقطع فيديو وثائقي'}</span>
        </button>
      </div>

      {formSuccess && (
        <div className="mt-6 rounded-xl bg-emerald-500/10 border border-emerald-500/30 px-4 py-3 text-xs sm:text-sm text-emerald-300 flex items-center justify-between gap-3">
          <span>{formSuccess}</span>
          <button
            type="button"
            onClick={() => setFormSuccess('')}
            className="text-emerald-300/70 hover:text-emerald-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Add Video Form */}
      {showAddForm && (
        <form
          onSubmit={handleSubmit}
          className="mt-6 rounded-2xl bg-[#131316] border border-[#C5A47E]/35 p-6 sm:p-8 shadow-2xl space-y-5"
        >
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <div className="flex items-center gap-2.5">
              <Video className="w-5 h-5 text-[#C5A47E]" />
              <h2 className="font-editorial text-xl font-bold text-[#F4F4F6]">
                توثيق مقطع فيديو جديد
              </h2>
            </div>
            <span className="text-[11px] text-[#A1A1AA]">
              يُرجى التأكد من دقة مكان التصوير والمحتوى
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {/* Title */}
            <div>
              <label htmlFor="video-title" className="block text-xs text-[#A1A1AA] mb-1.5">
                عنوان المقطع الوثائقي *
              </label>
              <input
                id="video-title"
                type="text"
                required
                minLength={4}
                maxLength={140}
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="مثال: مشاهد من شوارع عربين بعد القصف"
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Video URL */}
            <div>
              <label htmlFor="video-url" className="block text-xs text-[#A1A1AA] mb-1.5">
                رابط الفيديو (YouTube أو رابط MP4 مباشر) *
              </label>
              <input
                id="video-url"
                type="url"
                dir="ltr"
                required
                maxLength={400}
                value={videoUrlInput}
                onChange={(e) => setVideoUrlInput(e.target.value)}
                placeholder="https://www.youtube.com/watch?v=..."
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm text-left"
              />
            </div>

            {/* Filming Location (أين تم تصويره) */}
            <div>
              <label
                htmlFor="video-filming-location"
                className="flex items-center gap-1.5 text-xs text-[#C5A47E] font-semibold mb-1.5"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>أين تم تصويره؟ (الموقع / الحي / النقطة) *</span>
              </label>
              <input
                id="video-filming-location"
                type="text"
                required
                minLength={3}
                maxLength={140}
                value={filmingLocationInput}
                onChange={(e) => setFilmingLocationInput(e.target.value)}
                placeholder="مثال: عربين — قرب المسجد الكبير / دوما — السوق الشعبي"
                className="w-full rounded-lg bg-[#0A0A0C] border border-[#C5A47E]/40 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* City / Town */}
            <div>
              <label htmlFor="video-city" className="block text-xs text-[#A1A1AA] mb-1.5">
                المدينة أو البلدة *
              </label>
              <select
                id="video-city"
                value={cityIdInput}
                onChange={(e) => setCityIdInput(e.target.value)}
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              >
                {cities.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
                <option value="ghouta-general">عموم الغوطة الشرقية</option>
              </select>
            </div>

            {/* Timeframe */}
            <div className="sm:col-span-2">
              <label htmlFor="video-timeframe" className="block text-xs text-[#A1A1AA] mb-1.5">
                تاريخ أو سنة التصوير (اختياري)
              </label>
              <input
                id="video-timeframe"
                type="text"
                maxLength={60}
                value={timeframeInput}
                onChange={(e) => setTimeframeInput(e.target.value)}
                placeholder="مثال: شتاء 2013 أو آب 2013 أو شباط 2018"
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              />
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label htmlFor="video-description" className="block text-xs text-[#A1A1AA] mb-1.5">
                وصف وسياق المقطع (اختياري)
              </label>
              <textarea
                id="video-description"
                rows={3}
                maxLength={1500}
                value={descriptionInput}
                onChange={(e) => setDescriptionInput(e.target.value)}
                placeholder="اكتب نبذة مختصرة عمّا يوثّقه الفيديو أو الظروف التي صُوّر فيها..."
                className="w-full rounded-lg bg-[#0A0A0C] border border-white/15 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-3.5 py-2.5 text-sm"
              />
            </div>
          </div>

          {formError && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/25 rounded-lg px-3.5 py-2.5">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="px-4 py-2.5 rounded-lg bg-white/5 hover:bg-white/10 text-xs text-[#A1A1AA]"
            >
              إلغاء
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-6 py-2.5 rounded-lg bg-[#C5A47E] hover:bg-[#d2b38e] text-[#0A0A0C] text-xs font-bold transition-colors disabled:opacity-60"
            >
              {submitting ? 'جارٍ حفظ المقطع...' : 'نشر المقطع في الأرشيف'}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Bar */}
      <div className="mt-8 flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#71717A] absolute right-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث بالعنوان، مكان التصوير، الحي، أو السنة..."
            className="w-full rounded-xl bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] pr-10 pl-4 py-2.5 text-sm"
          />
        </div>

        <select
          value={selectedCity}
          onChange={(e) => setSelectedCity(e.target.value)}
          aria-label="تصفية حسب المدينة"
          className="rounded-xl bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] px-4 py-2.5 text-sm sm:w-56"
        >
          <option value="all">جميع المدن والبلدات ({videos.length})</option>
          {cities.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
          <option value="ghouta-general">عموم الغوطة الشرقية</option>
        </select>
      </div>

      {/* Videos Grid */}
      {loading ? (
        <div className="mt-12 text-center text-sm text-[#A1A1AA]">
          جارٍ تحميل المقاطع الوثائقية...
        </div>
      ) : error ? (
        <div className="mt-8 rounded-xl bg-rose-500/10 border border-rose-500/25 p-5 text-center text-xs sm:text-sm text-rose-300">
          {error}
        </div>
      ) : filteredVideos.length === 0 ? (
        <div className="mt-10 rounded-2xl bg-[#131316] border border-white/10 p-10 text-center">
          <Film className="w-10 h-10 text-[#C5A47E]/60 mx-auto mb-3" />
          <h3 className="font-editorial text-xl font-bold text-[#F4F4F6]">
            لا توجد مقاطع فيديو مطابقة حالياً
          </h3>
          <p className="text-xs sm:text-sm text-[#A1A1AA] mt-2 max-w-md mx-auto">
            كن أول من يضيف مقطعاً وثائقياً أو شهادة مصوّرة مع ذكر مكان تصويرها لحفظها في هذا القسم.
          </p>
        </div>
      ) : (
        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
          {filteredVideos.map((video) => {
            const youtubeId = extractYouTubeId(video.videoUrl);
            const directVideo = !youtubeId && isDirectVideoFile(video.videoUrl);
            const isPlaying = activeVideoId === video.id;
            const cityName = cityMap.get(video.cityId) || video.cityId;
            const addedDate = video.createdAt
              ? new Date(video.createdAt).toLocaleDateString('ar-SY', {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })
              : '';

            return (
              <article
                key={video.id}
                className="rounded-2xl bg-[#131316] border border-white/10 overflow-hidden flex flex-col justify-between shadow-lg hover:border-white/20 transition-colors"
              >
                <div>
                  {/* Video Player / Preview */}
                  <div className="relative aspect-video bg-[#0A0A0C] border-b border-white/10">
                    {youtubeId ? (
                      isPlaying ? (
                        <iframe
                          src={`https://www.youtube-nocookie.com/embed/${youtubeId}?autoplay=1&rel=0`}
                          title={video.title}
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                          allowFullScreen
                          className="w-full h-full"
                        />
                      ) : (
                        <button
                          type="button"
                          onClick={() => setActiveVideoId(video.id)}
                          className="group relative w-full h-full block text-right focus:outline-none"
                        >
                          <img
                            src={`https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`}
                            alt={video.title}
                            loading="lazy"
                            className="w-full h-full object-cover opacity-85 group-hover:opacity-100 transition-opacity"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
                          <div className="absolute inset-0 flex items-center justify-center">
                            <span className="w-14 h-14 rounded-full bg-[#C5A47E] text-[#0A0A0C] flex items-center justify-center shadow-xl group-hover:scale-105 transition-transform">
                              <Play className="w-6 h-6 fill-current ml-0.5" />
                            </span>
                          </div>
                          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/75 border border-white/15 text-[11px] text-[#F4F4F6]">
                            <MapPin className="w-3 h-3 text-[#C5A47E]" />
                            {video.filmingLocation}
                          </span>
                        </button>
                      )
                    ) : directVideo ? (
                      <video
                        src={video.videoUrl}
                        controls
                        preload="metadata"
                        className="w-full h-full object-contain bg-black"
                      />
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center">
                        <Video className="w-10 h-10 text-[#C5A47E] mb-3" />
                        <p className="text-xs text-[#A1A1AA] mb-3">مقطع فيديو خارجي موثّق</p>
                        <a
                          href={video.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#C5A47E] text-[#0A0A0C] text-xs font-bold hover:bg-[#d2b38e] transition-colors"
                        >
                          <span>مشاهدة المقطع</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Content */}
                  <div className="p-5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] mb-2.5">
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#C5A47E]/15 text-[#C5A47E] border border-[#C5A47E]/30 font-semibold">
                        <MapPin className="w-3 h-3" />
                        مكان التصوير: {video.filmingLocation}
                      </span>

                      <span className="px-2.5 py-0.5 rounded-full bg-white/5 text-[#A1A1AA] border border-white/10">
                        {cityName}
                      </span>

                      {video.timeframe && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/5 text-[#A1A1AA] border border-white/10">
                          <Calendar className="w-3 h-3" />
                          {video.timeframe}
                        </span>
                      )}
                    </div>

                    <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#F4F4F6] leading-snug">
                      {video.title}
                    </h2>

                    {video.description && (
                      <p className="text-xs sm:text-sm text-[#A1A1AA] mt-2 leading-relaxed whitespace-pre-line">
                        {video.description}
                      </p>
                    )}
                  </div>
                </div>

                {/* Footer */}
                <div className="px-5 py-3.5 bg-[#0A0A0C]/60 border-t border-white/10 flex items-center justify-between gap-3 text-[11px] text-[#71717A]">
                  <div className="flex items-center gap-2">
                    <User className="w-3.5 h-3.5 text-[#C5A47E]" />
                    <span>أضافه: {video.publisherName}</span>
                    {addedDate && <span>• {addedDate}</span>}
                  </div>

                  <div className="flex items-center gap-3">
                    <a
                      href={video.videoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="فتح الرابط الأصلي"
                      className="text-[#A1A1AA] hover:text-[#C5A47E] inline-flex items-center gap-1 transition-colors"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      <span>المصدر</span>
                    </a>

                    {video.canDelete && (
                      <button
                        type="button"
                        disabled={deletingId === video.id}
                        onClick={() => handleDeleteVideo(video.id)}
                        className="text-rose-400 hover:text-rose-300 inline-flex items-center gap-1 transition-colors disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>{deletingId === video.id ? 'جارٍ الحذف...' : 'حذف'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}