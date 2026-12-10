import { useState } from 'react';
import { ArrowLeft, Search } from 'lucide-react';
import type { CityInfo } from '../types';

interface CitiesIndexViewProps {
  cities: CityInfo[];
  onSelectCity: (cityId: string) => void;
}

export function CitiesIndexView({ cities, onSelectCity }: CitiesIndexViewProps) {
  const [cityQuery, setCityQuery] = useState('');

  const filtered = cityQuery.trim()
    ? cities.filter(
        (c) =>
          c.name.includes(cityQuery.trim()) ||
          c.description.includes(cityQuery.trim())
      )
    : cities;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-white/10">
        <div>
          <p className="text-xs text-[#C5A47E] mb-2">الجغرافيا والتوثيق</p>
          <h1 className="font-editorial text-4xl font-bold text-[#F4F4F6]">
            مدن وبلدات الغوطة الشرقية
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#A1A1AA] max-w-2xl">
            يضم السجلّ ست عشرة مدينة وبلدة من مدن الغوطة الشرقية؛ ولكل مدينة صفحة مستقلة
            بشهدائها وبحثها الخاص.
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search
            className="w-4 h-4 text-[#A1A1AA] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="تصفية اسم المدينة..."
            aria-label="تصفية أسماء المدن"
            className="w-full rounded-lg bg-[#131316] border border-white/10 focus:border-[#C5A47E] focus:outline-none text-[#F4F4F6] placeholder:text-[#71717A] pr-10 pl-3 py-2.5 text-sm"
          />
        </div>
      </div>

      <div className="py-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {filtered.map((city) => {
          const isFeatured = city.id === 'arbin';
          return (
            <button
              key={city.id}
              type="button"
              onClick={() => onSelectCity(city.id)}
              className={`text-right p-6 rounded-xl border transition-colors duration-150 flex flex-col justify-between gap-5 ${
                isFeatured
                  ? 'bg-[#17171B] border-[#C5A47E]/45 hover:border-[#C5A47E]'
                  : 'bg-[#131316] border-white/10 hover:border-[#C5A47E]/50'
              }`}
            >
              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h2 className="font-editorial text-2xl font-bold text-[#F4F4F6]">
                    {city.name}
                  </h2>
                  <span className="text-xs text-[#C5A47E] tabular-nums shrink-0">
                    {city.martyrCount ?? 0} شهيد
                  </span>
                </div>
                <p className="mt-3 text-sm text-[#A1A1AA] leading-relaxed">
                  {city.description}
                </p>
              </div>
              <span className="text-xs text-[#C5A47E] inline-flex items-center gap-1.5">
                <span>دخول قسم {city.name}</span>
                <ArrowLeft className="w-3.5 h-3.5" />
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
