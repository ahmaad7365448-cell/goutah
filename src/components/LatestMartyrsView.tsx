import { ArrowRight } from 'lucide-react';
import type { MartyrRecord } from '../types';
import { MartyrCard } from './MartyrCard';

interface LatestMartyrsViewProps {
  martyrs: MartyrRecord[];
  onBackHome: () => void;
  onSelectMartyr: (martyrId: string) => void;
  onOpenAdd: () => void;
}

export function LatestMartyrsView({
  martyrs,
  onBackHome,
  onSelectMartyr,
  onOpenAdd,
}: LatestMartyrsViewProps) {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="pb-6 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-sm text-[#A1A1AA] hover:text-[#F4F4F6] transition-colors"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة إلى الرئيسية</span>
        </button>

        <span className="text-xs text-[#A1A1AA] tabular-nums">
          إجمالي السِّير الموثقة: {martyrs.length}
        </span>
      </div>

      <div className="py-8 border-b border-white/10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
        <div>
          <p className="text-xs text-[#C5A47E] mb-2">التوثيق المستمر</p>
          <h1 className="font-editorial text-4xl font-bold text-[#F4F4F6]">
            أحدث السِّير المضافة
          </h1>
          <p className="mt-2 text-sm sm:text-base text-[#A1A1AA] max-w-2xl">
            استعرض أحدث سِيَر الشهداء التي أُضيفت إلى سِجلّ الغوطة الشرقية مرتّبةً من الأحدث إلى
            الأقدم.
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenAdd}
          className="px-5 py-2.5 rounded-lg bg-[#F4F4F6] hover:bg-[#E4E4E8] text-[#0A0A0C] text-sm font-semibold transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          إضافة سيرة شهيد جديد
        </button>
      </div>

      <div className="py-10 grid grid-cols-4 gap-1.5 md:grid-cols-6 md:gap-3 lg:grid-cols-8">
        {martyrs.map((martyr) => (
          <MartyrCard key={martyr.id} martyr={martyr} onSelect={onSelectMartyr} />
        ))}
      </div>
    </div>
  );
}
