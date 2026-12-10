import { useMemo, useState, type FormEvent } from 'react';
import { ArrowRight, RotateCcw, Search } from 'lucide-react';
import type { CityInfo, MartyrRecord } from '../types';
import {
  PROFESSION_CATEGORIES,
  extractYear,
  matchesProfessionFilter,
} from '../utils/format';
import { MartyrCard } from './MartyrCard';

interface CityViewProps {
  city: CityInfo;
  allCities: CityInfo[];
  cityMartyrs: MartyrRecord[];
  onBackHome: () => void;
  onSelectCity: (cityId: string) => void;
  onSelectMartyr: (martyrId: string) => void;
  onOpenAdd: (defaultCityId: string) => void;
}

export function CityView({
  city,
  allCities,
  cityMartyrs,
  onBackHome,
  onSelectCity,
  onSelectMartyr,
  onOpenAdd,
}: CityViewProps) {
  const [searchInput, setSearchInput] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [selectedYear, setSelectedYear] = useState('');
  const [selectedProfession, setSelectedProfession] = useState('');

  const availableYears = useMemo(() => {
    const years = new Set<string>();
    for (const m of cityMartyrs) {
      const y = extractYear(m.martyrdomDate, m.martyrdomYear);
      if (y) years.add(y);
    }
    return Array.from(years).sort((a, b) => b.localeCompare(a));
  }, [cityMartyrs]);

  const availableProfessions = useMemo(() => {
    const profs = new Set<string>();
    for (const m of cityMartyrs) {
      if (m.profession) profs.add(m.profession);
    }
    return Array.from(profs);
  }, [cityMartyrs]);

  const filteredMartyrs = useMemo(() => {
    const q = submittedQuery.trim().toLowerCase();
    return cityMartyrs.filter((m) => {
      const yr = extractYear(m.martyrdomDate, m.martyrdomYear);
      if (selectedYear && yr !== selectedYear) {
        return false;
      }
      if (selectedProfession && !matchesProfessionFilter(m.profession, selectedProfession)) {
        return false;
      }
      if (q) {
        const haystack = `${m.fullName} ${m.kunya} ${m.profession} ${m.biography} ${yr}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [cityMartyrs, submittedQuery, selectedYear, selectedProfession]);

  const hasActiveFilters = Boolean(submittedQuery || selectedYear || selectedProfession);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSubmittedQuery(searchInput.trim());
  };

  const handleReset = () => {
    setSearchInput('');
    setSubmittedQuery('');
    setSelectedYear('');
    setSelectedProfession('');
  };

  const handleCitySwitch = (cityId: string) => {
    handleReset();
    onSelectCity(cityId);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      {/* Breadcrumb & City Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى الرئيسية</span>
        </button>

        <div className="flex items-center gap-2">
          <label htmlFor="city-switcher" className="text-xs text-[#A1A1AA]">
            الانتقال إلى مدينة:
          </label>
          <select
            id="city-switcher"
            value={city.id}
            onChange={(e) => handleCitySwitch(e.target.value)}
            className="rounded-lg bg-[#131316] border border-white/10 text-[#F4F4F6] text-xs px-3 py-2 focus:border-[#C5A47E] focus:outline-none"
          >
            {allCities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.martyrCount ?? 0})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* City Header */}
      <div className="py-8 border-b border-white/10 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="max-w-3xl">
          <p className="text-xs text-[#C5A47E] mb-2">
            قسم مدن وبلدات الغوطة الشرقية · سِجلّ {city.name}
          </p>
          <h1 className="font-editorial text-4xl sm:text-5xl font-bold text-[#F4F4F6]">
            شهداء {city.name}
          </h1>
          <p className="mt-3 text-base text-[#A1A1AA] leading-relaxed">
            {city.description}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 shrink-0">
          <div>
            <p className="text-xs text-[#A1A1AA]">الشهداء الموثقون في {city.name}</p>
            <p className="text-3xl font-bold text-[#F4F4F6] tabular-nums mt-0.5">
              {cityMartyrs.length}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onOpenAdd(city.id)}
            className="px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors whitespace-nowrap"
          >
            إضافة شهيد من {city.name}
          </button>
        </div>
      </div>

      {/* Dedicated Scoped Search Bar & Quick Filters inside City Section */}
      <section aria-label={`البحث داخل شهداء ${city.name}`} className="py-8 border-b border-white/10">
        <form onSubmit={handleSearchSubmit} className="space-y-4">
          <div className="flex flex-col lg:flex-row gap-3">
            <div className="relative flex-1">
              <Search
                className="w-4 h-4 text-[#A1A1AA] absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchInput(val);
                  setSubmittedQuery(val.trim());
                }}
                placeholder={`ابحث داخل شهداء ${city.name} بالاسم الكامل، الكنية، المهنة، أو تفاصيل الاستشهاد...`}
                aria-label={`ابحث داخل شهداء ${city.name}`}
                className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] pr-11 pl-4 py-3 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <select
                aria-label="تصفية حسب سنة الاستشهاد"
                value={selectedYear}
                onChange={(e) => setSelectedYear(e.target.value)}
                className="rounded-lg bg-[#131316] border border-white/10 text-[#F4F4F6] text-sm px-3.5 py-3 focus:border-[#C5A47E] focus:outline-none tabular-nums"
              >
                <option value="">سنة الاستشهاد: الكل</option>
                {availableYears.map((y) => (
                  <option key={y} value={y}>
                    سنة {y}
                  </option>
                ))}
              </select>

              <select
                aria-label="تصفية حسب المهنة أو الفئة"
                value={selectedProfession}
                onChange={(e) => setSelectedProfession(e.target.value)}
                className="rounded-lg bg-[#131316] border border-white/10 text-[#F4F4F6] text-sm px-3.5 py-3 focus:border-[#C5A47E] focus:outline-none max-w-[230px]"
              >
                <option value="">المهنة / الفئة: الكل</option>
                <optgroup label="الفئات المهنية">
                  {PROFESSION_CATEGORIES.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.label}
                    </option>
                  ))}
                </optgroup>
                {availableProfessions.length > 0 && (
                  <optgroup label={`المهن المسجّلة في ${city.name}`}>
                    {availableProfessions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </optgroup>
                )}
              </select>

              <button
                type="submit"
                className="px-6 py-3 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] font-semibold text-sm transition-colors whitespace-nowrap"
              >
                بحث
              </button>
              <button
                type="button"
                onClick={handleReset}
                disabled={!hasActiveFilters && !searchInput}
                className="inline-flex items-center gap-1.5 px-4 py-3 rounded-lg bg-[#1C1C21] border border-white/10 text-[#A1A1AA] hover:text-[#F4F4F6] hover:border-white/25 disabled:opacity-40 disabled:pointer-events-none text-sm transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>إعادة ضبط</span>
              </button>
            </div>
          </div>

          {hasActiveFilters && (
            <p className="text-xs text-[#C5A47E] tabular-nums">
              عرض {filteredMartyrs.length} من أصل {cityMartyrs.length} سيرة في {city.name}
            </p>
          )}
        </form>
      </section>

      {/* City Martyrs Grid */}
      <section className="py-10">
        {filteredMartyrs.length > 0 ? (
          <div className="grid grid-cols-4 gap-1.5 md:grid-cols-6 md:gap-3 lg:grid-cols-8">
            {filteredMartyrs.map((martyr) => (
              <MartyrCard key={martyr.id} martyr={martyr} onSelect={onSelectMartyr} />
            ))}
          </div>
        ) : (
          <div className="py-16 px-6 rounded-xl bg-[#131316] border border-white/10 text-center max-w-2xl mx-auto">
            <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
              {cityMartyrs.length === 0
                ? `لم تُوثّق سير لشهداء ${city.name} بعد`
                : 'لا توجد نتائج مطابقة لبحثك'}
            </h2>
            <p className="mt-2 text-sm text-[#A1A1AA]">
              {cityMartyrs.length === 0
                ? `كن أول من يبادر بتوثيق سيرة شهيد من أبناء ${city.name} في هذا السجل.`
                : 'جرّب تغيير كلمات البحث أو إعادة ضبط الفلاتر لعرض جميع سير المدينة.'}
            </p>
            <div className="mt-6 flex items-center justify-center gap-3">
              {cityMartyrs.length > 0 ? (
                <button
                  type="button"
                  onClick={handleReset}
                  className="px-5 py-2.5 rounded-lg bg-[#1C1C21] border border-white/10 hover:border-[#C5A47E]/60 text-[#F4F4F6] text-sm transition-colors"
                >
                  عرض جميع شهداء {city.name}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onOpenAdd(city.id)}
                  className="px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors"
                >
                  إضافة سيرة شهيد من {city.name}
                </button>
              )}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
