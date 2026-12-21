import { useMemo } from 'react';
import { getEffectById, StudioEffect } from '../data/effectsLibrary';

interface EffectLayerRendererProps {
  effectIds: string[];
  /** Compact mode uses fewer DOM particles for smooth preview grids */
  compact?: boolean;
}

const PARTICLE_SEEDS = Array.from({ length: 18 }, (_, i) => ({
  id: i,
  left: ((i * 37 + 11) % 96) + 2,
  top: ((i * 53 + 7) % 88) + 4,
  delay: (i * 0.27) % 2.8,
  dur: 1.4 + ((i * 19) % 14) / 10,
  size: 2 + (i % 4),
}));

export function resolveActiveEffects(effectIds: string[] = []): {
  all: StudioEffect[];
  filterCss: string | undefined;
  transitionClass: string | undefined;
  cameraClass: string | undefined;
  textStyle: StudioEffect['textStyle'] | undefined;
  ambients: NonNullable<StudioEffect['ambientStyle']>[];
  particles: NonNullable<StudioEffect['particleType']>[];
  characterFxs: NonNullable<StudioEffect['characterFx']>[];
} {
  const all = effectIds
    .map((id) => getEffectById(id))
    .filter((e): e is StudioEffect => Boolean(e));

  const filters = all.filter((e) => e.filterCss).map((e) => e.filterCss!);
  const filterCss = filters.length > 0 ? filters.join(' ') : undefined;
  const transitionClass = all.find((e) => e.transitionClass)?.transitionClass;
  const cameraClass = all.find((e) => e.cameraClass)?.cameraClass;
  const textStyle = all.find((e) => e.textStyle)?.textStyle;
  const ambients = all
    .map((e) => e.ambientStyle)
    .filter((x): x is NonNullable<StudioEffect['ambientStyle']> => Boolean(x));
  const particles = all
    .map((e) => e.particleType)
    .filter((x): x is NonNullable<StudioEffect['particleType']> => Boolean(x));
  const characterFxs = all
    .map((e) => e.characterFx)
    .filter((x): x is NonNullable<StudioEffect['characterFx']> => Boolean(x));

  return {
    all,
    filterCss,
    transitionClass,
    cameraClass,
    textStyle,
    ambients,
    particles,
    characterFxs,
  };
}

export function getTextEffectClass(style?: StudioEffect['textStyle']): string {
  switch (style) {
    case 'titulo_grande':
      return 'fx-txt-titulo-grande text-2xl sm:text-4xl';
    case 'karaoke':
      return 'fx-txt-karaoke font-display font-bold';
    case 'fuego':
      return 'fx-txt-fuego font-display';
    case 'neon':
      return 'fx-txt-neon font-display';
    case 'elegante':
      return 'fx-txt-elegante';
    case 'comic':
      return 'fx-txt-comic text-xl sm:text-3xl';
    default:
      return 'font-display font-medium text-white';
  }
}

export function EffectLayerRenderer({ effectIds, compact = false }: EffectLayerRendererProps) {
  const { ambients, particles, characterFxs } = useMemo(
    () => resolveActiveEffects(effectIds),
    [effectIds]
  );

  if (ambients.length === 0 && particles.length === 0 && characterFxs.length === 0) {
    return null;
  }

  const seeds = compact ? PARTICLE_SEEDS.slice(0, 10) : PARTICLE_SEEDS;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      {/* --- Ambient lighting overlays --- */}
      {ambients.map((amb) => {
        if (amb === 'amanecer') {
          return (
            <div
              key={amb}
              className="absolute inset-0 bg-gradient-to-t from-amber-500/35 via-rose-400/20 to-indigo-900/20 mix-blend-screen"
            />
          );
        }
        if (amb === 'neon') {
          return (
            <div
              key={amb}
              className="absolute inset-0 bg-gradient-to-tr from-fuchsia-600/30 via-transparent to-cyan-400/30 mix-blend-screen"
            />
          );
        }
        if (amb === 'tormenta') {
          return (
            <div key={amb} className="absolute inset-0">
              <div className="absolute inset-0 bg-slate-950/38" />
              <div
                className="absolute inset-0 bg-blue-100/70"
                style={{ animation: 'fxLightningFlash 4.2s infinite' }}
              />
            </div>
          );
        }
        if (amb === 'niebla') {
          return (
            <div
              key={amb}
              className="absolute inset-y-0 -inset-x-10 bg-gradient-to-t from-slate-200/40 via-slate-300/18 to-transparent"
              style={{ animation: 'fxFogDrift 5.5s ease-in-out infinite alternate' }}
            />
          );
        }
        if (amb === 'fuego') {
          return (
            <div
              key={amb}
              className="absolute inset-0 bg-gradient-to-t from-orange-600/50 via-amber-500/18 to-transparent mix-blend-screen"
              style={{ animation: 'fxFireFlicker 1.1s ease-in-out infinite' }}
            />
          );
        }
        if (amb === 'agua') {
          return (
            <div
              key={amb}
              className="absolute inset-0 bg-gradient-to-b from-cyan-400/35 via-teal-600/22 to-blue-950/45 mix-blend-screen"
              style={{ animation: 'fxWaterRipple 3.6s ease-in-out infinite' }}
            />
          );
        }
        if (amb === 'eclipse') {
          return (
            <div
              key={amb}
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(234,180,74,0.18) 0%, rgba(124,58,237,0.34) 48%, rgba(4,4,16,0.72) 100%)',
              }}
            />
          );
        }
        if (amb === 'dorada') {
          return (
            <div
              key={amb}
              className="absolute inset-0 bg-gradient-to-br from-amber-300/30 via-orange-400/14 to-transparent mix-blend-screen"
            />
          );
        }
        return null;
      })}

      {/* --- Animated Particles --- */}
      {particles.map((pt) => (
        <div key={pt} className="absolute inset-0">
          {seeds.map((s) => {
            if (pt === 'lluvia') {
              return (
                <span
                  key={s.id}
                  className="absolute block w-[1.5px] rounded-full bg-sky-200/80"
                  style={{
                    left: `${s.left}%`,
                    top: '-15%',
                    height: compact ? '18px' : '30px',
                    animation: `fxRainDrop ${0.65 + (s.id % 5) * 0.12}s linear ${s.delay * 0.4}s infinite`,
                  }}
                />
              );
            }
            if (pt === 'nieve') {
              return (
                <span
                  key={s.id}
                  className="absolute block rounded-full bg-white/90"
                  style={{
                    left: `${s.left}%`,
                    top: '-8%',
                    width: `${compact ? s.size + 1 : s.size + 2}px`,
                    height: `${compact ? s.size + 1 : s.size + 2}px`,
                    animation: `fxSnowFall ${2.6 + s.dur}s linear ${s.delay}s infinite`,
                  }}
                />
              );
            }
            if (pt === 'chispas') {
              return (
                <span
                  key={s.id}
                  className="absolute block rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,146,60,0.95)]"
                  style={{
                    left: `${s.left}%`,
                    bottom: '-5%',
                    width: `${compact ? s.size + 1 : s.size + 2}px`,
                    height: `${compact ? s.size + 1 : s.size + 2}px`,
                    animation: `fxSparkRise ${1.5 + s.dur * 0.6}s ease-out ${s.delay * 0.7}s infinite`,
                  }}
                />
              );
            }
            if (pt === 'petalos') {
              return (
                <span
                  key={s.id}
                  className="absolute block rounded-full bg-pink-300/90 shadow-[0_0_6px_rgba(244,114,182,0.5)]"
                  style={{
                    left: `${s.left}%`,
                    top: '-8%',
                    width: `${compact ? 6 : 9}px`,
                    height: `${compact ? 4 : 6}px`,
                    animation: `fxPetalDrift ${2.8 + s.dur}s ease-in-out ${s.delay}s infinite`,
                  }}
                />
              );
            }
            if (pt === 'polvo') {
              return (
                <span
                  key={s.id}
                  className="absolute block rounded-full bg-[#F7CC6B] shadow-[0_0_8px_rgba(234,180,74,0.85)]"
                  style={{
                    left: `${s.left}%`,
                    top: `${s.top}%`,
                    width: `${s.size + 1}px`,
                    height: `${s.size + 1}px`,
                    animation: `fxDustFloat ${2.4 + s.dur}s ease-in-out ${s.delay}s infinite`,
                  }}
                />
              );
            }
            if (pt === 'burbujas') {
              return (
                <span
                  key={s.id}
                  className="absolute block rounded-full border border-cyan-100/80 bg-cyan-200/15"
                  style={{
                    left: `${s.left}%`,
                    bottom: '-8%',
                    width: `${compact ? s.size + 4 : s.size + 7}px`,
                    height: `${compact ? s.size + 4 : s.size + 7}px`,
                    animation: `fxBubbleRise ${2.5 + s.dur}s ease-in ${s.delay}s infinite`,
                  }}
                />
              );
            }
            if (pt === 'luciernagas') {
              return (
                <span
                  key={s.id}
                  className="absolute block rounded-full bg-lime-200 shadow-[0_0_12px_rgba(190,242,100,0.95)]"
                  style={{
                    left: `${s.left}%`,
                    top: `${s.top}%`,
                    width: `${compact ? 4 : 6}px`,
                    height: `${compact ? 4 : 6}px`,
                    animation: `fxFireflyGlow ${2 + s.dur}s ease-in-out ${s.delay}s infinite`,
                  }}
                />
              );
            }
            if (pt === 'ceniza') {
              return (
                <span
                  key={s.id}
                  className="absolute block rounded-sm bg-slate-300/70"
                  style={{
                    left: `${s.left}%`,
                    top: '-6%',
                    width: `${s.size + 1}px`,
                    height: `${Math.max(2, s.size - 1)}px`,
                    animation: `fxAshFall ${2.6 + s.dur}s linear ${s.delay}s infinite`,
                  }}
                />
              );
            }
            return null;
          })}
        </div>
      ))}

      {/* --- Character FX Overlays --- */}
      {characterFxs.map((fx) => {
        if (fx === 'aura') {
          return (
            <div
              key={fx}
              className="absolute inset-0 rounded-[inherit]"
              style={{
                boxShadow:
                  'inset 0 0 42px 14px rgba(139,92,246,0.58), inset 0 0 24px 6px rgba(234,180,74,0.42)',
                animation: 'fxAuraPulse 1.8s ease-in-out infinite',
              }}
            />
          );
        }
        if (fx === 'velocidad') {
          return (
            <div
              key={fx}
              className="absolute inset-0"
              style={{
                background:
                  'repeating-conic-gradient(from 0deg at 50% 50%, rgba(255,255,255,0.22) 0deg 2deg, transparent 2deg 14deg)',
                maskImage: 'radial-gradient(circle at 50% 50%, transparent 28%, black 75%)',
                WebkitMaskImage: 'radial-gradient(circle at 50% 50%, transparent 28%, black 75%)',
                animation: 'fxSpeedPulse 0.45s linear infinite',
              }}
            />
          );
        }
        if (fx === 'ojos') {
          return (
            <div key={fx} className="absolute left-1/2 top-[34%] -translate-x-1/2 -translate-y-1/2 flex gap-7">
              {[0, 1].map((idx) => (
                <span
                  key={idx}
                  className="block h-5 w-5 rounded-full bg-white shadow-[0_0_16px_6px_rgba(247,204,107,0.95)]"
                  style={{
                    animation: `fxEyeGleam 2.4s ease-in-out ${idx * 0.15}s infinite`,
                  }}
                />
              ))}
            </div>
          );
        }
        if (fx === 'lagrimas') {
          return (
            <div key={fx} className="absolute left-1/2 top-[38%] -translate-x-1/2 flex gap-10">
              {[0, 1].map((idx) => (
                <span
                  key={idx}
                  className="block h-3.5 w-1.5 rounded-full bg-sky-200/90 shadow-[0_0_8px_rgba(125,211,252,0.9)]"
                  style={{
                    animation: `fxSnowFall ${2.1 + idx * 0.4}s ease-in infinite`,
                  }}
                />
              ))}
            </div>
          );
        }
        if (fx === 'sonrisa') {
          return (
            <div
              key={fx}
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 42%, rgba(251,191,36,0.22) 0%, rgba(244,114,182,0.12) 45%, transparent 72%)',
              }}
            />
          );
        }
        if (fx === 'silueta') {
          return (
            <div
              key={fx}
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 45%, rgba(247,204,107,0.25) 0%, rgba(7,9,20,0.45) 48%, rgba(2,3,10,0.82) 100%)',
              }}
            />
          );
        }
        if (fx === 'poder') {
          return (
            <div
              key={fx}
              className="absolute inset-0"
              style={{
                background:
                  'radial-gradient(circle at 50% 50%, rgba(254,240,138,0.42) 0%, rgba(234,180,74,0.25) 36%, transparent 72%)',
                boxShadow: 'inset 0 0 36px 10px rgba(234,180,74,0.5)',
                animation: 'fxAuraPulse 1.1s ease-in-out infinite',
              }}
            />
          );
        }
        return null;
      })}
    </div>
  );
}
