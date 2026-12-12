import { useState, type FormEvent } from 'react';
import { ArrowLeft, BookOpen, Search, Video, X } from 'lucide-react';
import type { ArchiveStats, CityInfo, MartyrRecord } from '../types';
import { MartyrCard } from './MartyrCard';

interface HomeViewProps {
  cities: CityInfo[];
  martyrs: MartyrRecord[];
  stats: ArchiveStats;
  onSelectCity: (cityId: string) => void;
  onSelectMartyr: (martyrId: string) => void;
  onOpenCities: () => void;
  onOpenLatest: () => void;
  onOpenAdd: () => void;
  onOpenStories: () => void;
  onOpenVideos: () => void;
}

const HERO_IMAGE = '/src/assets/images/hero_ghouta_orchards_1796661097245.jpg';

export function HomeView({
  cities,
  martyrs,
  stats,
  onSelectCity,
  onSelectMartyr,
  onOpenCities,
  onOpenLatest,
  onOpenAdd,
  onOpenStories,
  onOpenVideos,
}: HomeViewProps) {
  const [quickQuery, setQuickQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');

  const arbinCity = cities.find((c) => c.id === 'arbin');
  const arbinMartyrs = martyrs.filter((m) => m.cityId === 'arbin').slice(0, 8);

  const searchResults = activeQuery
    ? martyrs.filter((m) => {
        const q = activeQuery.toLowerCase();
        return (
          m.fullName.toLowerCase().includes(q) ||
          m.kunya.toLowerCase().includes(q) ||
          m.profession.toLowerCase().includes(q) ||
          m.cityName.toLowerCase().includes(q) ||
          m.biography.toLowerCase().includes(q)
        );
      })
    : [];

  const handleQuickSearch = (e: FormEvent) => {
    e.preventDefault();
    setActiveQuery(quickQuery.trim());
  };

  const handleResetQuickSearch = () => {
    setQuickQuery('');
    setActiveQuery('');
  };

  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-white/10">
        <div className="absolute inset-0">
          <img
            src={HERO_IMAGE}
            alt="بساتين الغوطة الشرقية عند الغسق"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-35"
          />
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-b from-[#0A0A0C]/75 via-[#0A0A0C]/80 to-[#0A0A0C]"
          />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-16 lg:pt-20 lg:pb-24">
          <div className="max-w-3xl">
            <p className="text-xs sm:text-sm text-[#C5A47E] tracking-wide mb-3">
              أرشيف إنساني وتاريخي · عربين ومدن الغوطة الشرقية
            </p>
            <h1 className="font-editorial text-4xl sm:text-5xl lg:text-6xl font-bold text-[#F4F4F6] leading-[1.2] text-balance">
              سِجلّ الغوطة الشرقية
            </h1>
            <p className="mt-4 text-base sm:text-lg text-[#A1A1AA] leading-relaxed max-w-2xl">
              ذاكرةٌ تحفظ أسماء وسِيَر شهداء مدينة عربين ومدن وبلدات الغوطة الشرقية؛ لتبقى قصصهم
              الإنسانية ومهنهم وتضحياتهم حاضرةً في وجدان الأجيال.
            </p>

            {/* Quick Global Search Bar */}
            <form
              onSubmit={handleQuickSearch}
              className="mt-8 flex flex-col sm:flex-row gap-3 max-w-2xl"
            >
              <div className="relative flex-1">
                <Search
                  className="w-4 h-4 text-[#A1A1AA] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={quickQuery}
                  onChange={(e) => {
                    setQuickQuery(e.target.value);
                    if (!e.target.value.trim()) setActiveQuery('');
                  }}
                  placeholder="ابحث بالاسم، الكنية، المدينة، أو المهنة..."
                  aria-label="بحث سريع في السجل"
                  className="w-full rounded-lg bg-[#131316]/90 backdrop-blur-md border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] pr-11 pl-4 py-3 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="submit"
                  className="px-6 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-semibold text-sm transition-colors whitespace-nowrap shrink-0"
                >
                  بحث في السجل
                </button>
                {activeQuery && (
                  <button
                    type="button"
                    onClick={handleResetQuickSearch}
                    aria-label="إلغاء البحث"
                    className="px-4 py-3 rounded-lg bg-[#1C1C21] border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] hover:border-white/25 text-sm transition-colors whitespace-nowrap shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
            </form>

            {/* Direct Navigation Buttons */}
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenAdd}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors whitespace-nowrap"
              >
                <span>إضافة سيرة شهيد</span>
              </button>
              <button
                type="button"
                onClick={onOpenStories}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1C21]/90 backdrop-blur-md border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4 text-[#C5A47E]" />
                <span>قصص وشهادات</span>
              </button>
              <button
                type="button"
                onClick={onOpenVideos}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1C21]/90 backdrop-blur-md border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <Video className="w-4 h-4 text-[#C5A47E]" />
                <span>فيديوهات وثائقية</span>
              </button>
              <button
                type="button"
                onClick={onOpenLatest}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1C21]/90 backdrop-blur-md border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>أحدث السِّير المضافة ({stats.totalMartyrs})</span>
                <ArrowLeft className="w-4 h-4 text-[#C5A47E]" />
              </button>
              <button
                type="button"
                onClick={onOpenCities}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1C21]/90 backdrop-blur-md border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm font-medium transition-colors whitespace-nowrap"
              >
                <span>مدن وبلدات الغوطة ({stats.totalCities})</span>
                <ArrowLeft className="w-4 h-4 text-[#A1A1AA]" />
              </button>
            </div>
          </div>

          {/* Quantitative Archive Strip */}
          <dl className="mt-12 pt-8 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-y-6 sm:gap-y-0 max-w-4xl">
            <div className="pl-5 border-l border-white/10 sm:pr-0 sm:pl-6">
              <dt className="text-xs text-[#A1A1AA] mb-1">الشهداء الموثقون</dt>
              <dd className="text-2xl sm:text-3xl font-bold text-[#F4F4F6] tabular-nums">
                {stats.totalMartyrs}
              </dd>
            </div>
            <div className="pr-5 sm:px-6 sm:border-l sm:border-white/10">
              <dt className="text-xs text-[#A1A1AA] mb-1">مدن وبلدات الغوطة</dt>
              <dd className="text-2xl sm:text-3xl font-bold text-[#F4F4F6] tabular-nums">
                {stats.totalCities}
              </dd>
            </div>
            <div className="pl-5 border-l border-white/10 sm:px-6">
              <dt className="text-xs text-[#A1A1AA] mb-1">قسم عربين المميّز</dt>
              <dd className="text-2xl sm:text-3xl font-bold text-[#F4F4F6] tabular-nums">
                {arbinCity?.martyrCount ?? 0}
              </dd>
            </div>
            <div className="pr-5 sm:pr-6 sm:pl-0">
              <dt className="text-xs text-[#A1A1AA] mb-1">قراءات الفاتحة</dt>
              <dd className="text-2xl sm:text-3xl font-bold text-[#F4F4F6] tabular-nums">
                {stats.totalFatiha}
              </dd>
            </div>
          </dl>
        </div>
      </section>

      {/* Live Quick Search Results (when active) */}
      {activeQuery && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 border-b border-white/10">
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
                نتائج البحث عن «{activeQuery}»
              </h2>
              <p className="text-sm text-[#A1A1AA] mt-1 tabular-nums">
                تم العثور على {searchResults.length} سيرة مطابقة
              </p>
            </div>
            <button
              type="button"
              onClick={handleResetQuickSearch}
              className="text-sm text-[#C5A47E] hover:text-[#F4F4F6] underline underline-offset-4 transition-colors"
            >
              مسح نتائج البحث
            </button>
          </div>

          {searchResults.length > 0 ? (
            <div className="grid grid-cols-4 gap-1.5 md:grid-cols-6 md:gap-3 lg:grid-cols-8">
              {searchResults.map((martyr) => (
                <MartyrCard key={martyr.id} martyr={martyr} onSelect={onSelectMartyr} />
              ))}
            </div>
          ) : (
            <div className="py-12 px-6 rounded-xl bg-[#131316] border border-white/10 text-center">
              <p className="text-[#A1A1AA]">
                لم يتم العثور على سيرة مطابقة لـ «{activeQuery}» في السجل الحالي.
              </p>
            </div>
          )}
        </section>
      )}

      {/* Featured Arbin Section */}
      {arbinCity && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 mb-8">
            <div className="max-w-2xl">
              <p className="text-xs text-[#C5A47E] mb-2">القسم الرئيسي في السجل</p>
              <h2 className="font-editorial text-3xl sm:text-4xl font-bold text-[#F4F4F6]">
                شهداء مدينة عربين
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[#A1A1AA] leading-relaxed">
                {arbinCity.description}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => onSelectCity('arbin')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm font-medium transition-colors"
              >
                <span>استعراض قسم عربين كاملاً ({arbinCity.martyrCount ?? 0})</span>
                <ArrowLeft className="w-4 h-4 text-[#C5A47E]" />
              </button>
              <button
                type="button"
                onClick={onOpenLatest}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors"
              >
                <span>أحدث السِّير المضافة</span>
                <ArrowLeft className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-4 gap-1.5 md:grid-cols-6 md:gap-3 lg:grid-cols-8">
            {arbinMartyrs.map((martyr) => (
              <MartyrCard key={martyr.id} martyr={martyr} onSelect={onSelectMartyr} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}