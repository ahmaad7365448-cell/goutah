import type { MartyrRecord } from '../types';
import { MartyrPortrait } from './MartyrPortrait';

interface MartyrCardProps {
  martyr: MartyrRecord;
  onSelect: (id: string) => void;
}

export function MartyrCard({ martyr, onSelect }: MartyrCardProps) {
  const titleLabel =
    martyr.kunya && martyr.kunya !== '—'
      ? `${martyr.fullName} (${martyr.kunya})`
      : martyr.fullName;

  return (
    <article className="group relative aspect-square rounded-lg overflow-hidden bg-[#131316] border border-white/10 hover:border-[#C5A47E]/65 transition-colors duration-200">
      <button
        type="button"
        onClick={() => onSelect(martyr.id)}
        title={titleLabel}
        aria-label={`عرض سيرة الشهيد ${martyr.fullName} — ${martyr.cityName}`}
        className="relative block w-full h-full text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C5A47E] focus-visible:ring-inset"
      >
        <MartyrPortrait
          photoUrl={martyr.photoUrl}
          fullName={martyr.fullName}
          cityName={martyr.cityName}
          aspect="square"
          compact
          className="w-full h-full"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[#0A0A0C]/95 via-[#0A0A0C]/60 to-transparent"
        />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 px-1.5 pb-1.5 sm:px-2.5 sm:pb-2">
          <p className="text-[11px] sm:text-xs font-medium text-[#F4F4F6] group-hover:text-[#C5A47E] transition-colors truncate leading-tight">
            {martyr.fullName}
          </p>
        </div>
      </button>
    </article>
  );
}
