import { useEffect, useState } from 'react';
import { Clapperboard } from 'lucide-react';
import { getSessionVerifiedImageUrl } from '../lib/pollinationsEngine';

const SLATE_GRADIENTS = [
  'from-[#1E2E5C] via-[#1C1B44] to-[#4A2C1B]',
  'from-[#134157] via-[#1B254A] to-[#3B214A]',
  'from-[#472533] via-[#1F2544] to-[#14434A]',
  'from-[#263464] via-[#1E2246] to-[#563318]',
  'from-[#143D52] via-[#27204A] to-[#4C2235]',
  'from-[#2B3359] via-[#1B2C42] to-[#1E473D]',
];

const GLOW_ACCENTS = [
  'radial-gradient(ellipse 65% 55% at 30% 35%, rgba(234,180,74,0.32), transparent 70%)',
  'radial-gradient(ellipse 65% 55% at 70% 30%, rgba(56,189,248,0.30), transparent 70%)',
  'radial-gradient(ellipse 65% 55% at 50% 40%, rgba(167,139,250,0.32), transparent 70%)',
  'radial-gradient(ellipse 65% 55% at 35% 65%, rgba(245,158,11,0.32), transparent 70%)',
  'radial-gradient(ellipse 65% 55% at 65% 60%, rgba(244,114,182,0.28), transparent 70%)',
  'radial-gradient(ellipse 65% 55% at 50% 35%, rgba(52,211,153,0.28), transparent 70%)',
];

interface StoryboardVisualProps {
  imageUrl?: string;
  alt: string;
  order?: number;
  shotType?: string;
  paletteIndex?: number;
  aspectClass?: string;
  className?: string;
}

export function StoryboardVisual({
  imageUrl,
  alt,
  order,
  shotType,
  paletteIndex = 0,
  aspectClass = 'aspect-video',
  className = '',
}: StoryboardVisualProps) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [imageUrl]);

  const idx = Math.abs(paletteIndex) % SLATE_GRADIENTS.length;
  const grad = SLATE_GRADIENTS[idx];
  const glow = GLOW_ACCENTS[idx];

  const displaySrc = imageUrl ? getSessionVerifiedImageUrl(imageUrl) : undefined;

  if (displaySrc && !failed) {
    return (
      <div className={`relative w-full overflow-hidden bg-[#18203A] ${aspectClass} ${className}`}>
        <img
          src={displaySrc}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-500"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />
      </div>
    );
  }

  return (
    <div
      className={`relative flex w-full flex-col items-center justify-center overflow-hidden bg-gradient-to-br ${grad} ${aspectClass} ${className}`}
    >
      {/* Luminous atmospheric bloom so frames never look pitch black */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ backgroundImage: glow }}
      />
      {/* Subtle rule-of-thirds composition guide */}
      <div className="pointer-events-none absolute inset-0 opacity-[0.16]">
        <div className="absolute inset-y-0 left-1/3 w-px bg-white" />
        <div className="absolute inset-y-0 left-2/3 w-px bg-white" />
        <div className="absolute inset-x-0 top-1/3 h-px bg-white" />
        <div className="absolute inset-x-0 top-2/3 h-px bg-white" />
      </div>
      {/* Corner frame marks */}
      <div className="pointer-events-none absolute left-3 top-3 h-3.5 w-3.5 border-l-2 border-t-2 border-[#F7CC6B]/65" />
      <div className="pointer-events-none absolute right-3 top-3 h-3.5 w-3.5 border-r-2 border-t-2 border-[#F7CC6B]/65" />
      <div className="pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 border-b-2 border-l-2 border-[#F7CC6B]/65" />
      <div className="pointer-events-none absolute bottom-3 right-3 h-3.5 w-3.5 border-b-2 border-r-2 border-[#F7CC6B]/65" />

      <div className="relative z-10 flex flex-col items-center px-5 text-center">
        <Clapperboard className="mb-2 h-7 w-7 text-[#F7CC6B]" strokeWidth={1.7} />
        <span className="font-mono-num text-xs font-semibold text-[#FDE6A8] drop-shadow">
          {order ? `Cuadro ${String(order).padStart(2, '0')}` : 'Escena visual'}
        </span>
        {shotType && (
          <span className="mt-1 line-clamp-1 text-xs font-medium text-[#E6ECFA] drop-shadow">
            {shotType}
          </span>
        )}
        <span className="mt-1.5 line-clamp-2 max-w-md text-[11px] text-[#C8D1E8]/90">
          {alt}
        </span>
      </div>
    </div>
  );
}
