import { useState } from 'react';
import { getInitialMonogram } from '../utils/format';

interface MartyrPortraitProps {
  photoUrl: string | null;
  fullName: string;
  cityName: string;
  aspect?: 'portrait' | 'square';
  compact?: boolean;
  className?: string;
}

export function MartyrPortrait({
  photoUrl,
  fullName,
  cityName,
  aspect = 'portrait',
  compact = false,
  className = '',
}: MartyrPortraitProps) {
  const [failed, setFailed] = useState(false);
  const showImage = Boolean(photoUrl) && !failed;
  const aspectClass = aspect === 'portrait' ? 'aspect-[3/4]' : 'aspect-square';
  const monogram = getInitialMonogram(fullName);

  return (
    <div
      className={`relative overflow-hidden bg-[#131316] ${
        compact ? '' : 'rounded-lg border border-white/10'
      } ${aspectClass} ${className}`}
    >
      {showImage ? (
        <>
          <img
            src={photoUrl ?? ''}
            alt={`صورة الشهيد ${fullName} من ${cityName}`}
            referrerPolicy="no-referrer"
            onError={() => setFailed(true)}
            className={`w-full h-full object-cover object-top transition-transform duration-300 ease-out ${
              compact ? 'group-hover:scale-105 group-active:scale-[1.03]' : 'group-hover:scale-[1.02]'
            }`}
          />
          {!compact && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0A0A0C]/75 via-transparent to-transparent"
            />
          )}
        </>
      ) : (
        <div
          aria-label={`شعار تذكاري للشهيد ${fullName}`}
          className={`w-full h-full flex flex-col items-center justify-center text-center bg-gradient-to-b from-[#1A1A1F] via-[#131316] to-[#0A0A0C] ${
            compact ? 'p-2 pb-6' : 'p-6'
          }`}
        >
          <svg
            viewBox="0 0 120 120"
            className={
              compact
                ? 'w-7 h-7 sm:w-10 sm:h-10 text-[#C5A47E]/75 mb-1'
                : 'w-24 h-24 text-[#C5A47E]/80 mb-3'
            }
            fill="none"
            aria-hidden="true"
          >
            <circle
              cx="60"
              cy="60"
              r="50"
              stroke="currentColor"
              strokeWidth="1"
              strokeOpacity="0.35"
            />
            <circle
              cx="60"
              cy="60"
              r="42"
              stroke="currentColor"
              strokeWidth="0.75"
              strokeDasharray="3 4"
              strokeOpacity="0.45"
            />
            <path
              d="M35 82 C35 60, 42 42, 60 30 C78 42, 85 60, 85 82"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
            <path
              d="M44 86 C52 90, 68 90, 76 86"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeOpacity="0.6"
              strokeLinecap="round"
            />
          </svg>
          <span
            className={`font-editorial text-[#C5A47E] leading-none ${
              compact ? 'text-lg sm:text-2xl' : 'text-4xl mb-2'
            }`}
            aria-hidden="true"
          >
            {monogram}
          </span>
          {!compact && (
            <span className="text-xs text-[#A1A1AA] tracking-wide">{cityName}</span>
          )}
        </div>
      )}
    </div>
  );
}
