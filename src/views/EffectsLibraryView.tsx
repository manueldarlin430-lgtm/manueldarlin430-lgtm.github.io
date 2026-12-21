import { useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  Film,
  Music,
  Play,
  Search,
  Sparkles,
  Star,
  X,
} from 'lucide-react';
import { EffectCategoryId, NavSection, NexoProject } from '../types';
import {
  EFFECT_CATEGORIES,
  EFFECTS_LIBRARY,
  getCategoryMeta,
  StudioEffect,
} from '../data/effectsLibrary';
import { getEffectLicense } from '../lib/advancedStudio';
import { uid } from '../lib/storyGenerator';
import { StoryboardVisual } from '../components/StoryboardVisual';
import {
  EffectLayerRenderer,
  getTextEffectClass,
  resolveActiveEffects,
} from '../components/EffectLayerRenderer';

interface EffectsLibraryViewProps {
  project: NexoProject;
  preselectedFrameId?: string | null;
  onClearPreselectedFrame?: () => void;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onNavigate: (section: NavSection) => void;
  onOpenVideoPlayer: () => void;
}

type FilterTab = 'all' | 'favorites' | EffectCategoryId;
type ApplyMode = 'single' | 'multiple' | 'all';

function EffectPreviewCardScene({
  effect,
  sampleImage,
  sampleOrder,
  sampleShot,
  samplePalette,
}: {
  effect: StudioEffect;
  sampleImage?: string;
  sampleOrder: number;
  sampleShot: string;
  samplePalette: number;
}) {
  const resolved = resolveActiveEffects([effect.id]);

  return (
    <div className="fx-loop relative aspect-video w-full overflow-hidden rounded-t-2xl bg-[#060814]">
      <div
        className={`h-full w-full ${resolved.transitionClass || ''} ${resolved.cameraClass || ''}`}
        style={{ filter: resolved.filterCss }}
      >
        <StoryboardVisual
          imageUrl={sampleImage}
          alt={effect.name}
          order={sampleOrder}
          shotType={sampleShot}
          paletteIndex={samplePalette}
          aspectClass="h-full w-full"
        />
      </div>

      {/* Live particle / ambient / character overlays */}
      <EffectLayerRenderer effectIds={[effect.id]} compact />

      {/* Styled text preview for 'textos' category */}
      {effect.category === 'textos' && effect.textStyle && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/35 px-3 text-center">
          <span className={`${getTextEffectClass(effect.textStyle)} text-lg sm:text-xl leading-tight`}>
            {effect.previewText || effect.name}
          </span>
        </div>
      )}

      {/* Visual soundwave preview for 'audio' category */}
      {effect.category === 'audio' && (
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-end bg-gradient-to-t from-[#050712]/90 via-[#050712]/30 to-transparent p-3">
          <div className="flex items-end gap-1.5 h-8">
            {[40, 82, 55, 100, 68, 90, 48, 76].map((h, i) => (
              <span
                key={i}
                className="w-1.5 rounded-full bg-gradient-to-t from-violet-500 to-[#F7CC6B]"
                style={{
                  height: `${h}%`,
                  animation: `fxAuraPulse ${0.85 + (i % 4) * 0.25}s ease-in-out ${i * 0.1}s infinite`,
                }}
              />
            ))}
          </div>
          <p className="mt-1.5 line-clamp-1 text-[11px] font-medium text-[#FBE1A0]">
            {effect.musicPreset}
          </p>
        </div>
      )}

      {/* Category subtle label */}
      <div className="pointer-events-none absolute left-2.5 top-2.5 rounded-lg bg-[#070914]/80 px-2 py-0.5 text-[10px] font-medium text-[#C4B5FD] backdrop-blur-sm">
        {getCategoryMeta(effect.category).shortLabel}
      </div>
    </div>
  );
}

export function EffectsLibraryView({
  project,
  preselectedFrameId,
  onClearPreselectedFrame,
  onUpdateProject,
  onNavigate,
  onOpenVideoPlayer,
}: EffectsLibraryViewProps) {
  const [search, setSearch] = useState('');
  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [applyingEffect, setApplyingEffect] = useState<StudioEffect | null>(null);
  const [applyMode, setApplyMode] = useState<ApplyMode>(
    preselectedFrameId ? 'single' : 'all'
  );
  const [selectedFrameIds, setSelectedFrameIds] = useState<string[]>(() => {
    if (preselectedFrameId && project.frames.some((f) => f.id === preselectedFrameId)) {
      return [preselectedFrameId];
    }
    return project.frames[0] ? [project.frames[0].id] : [];
  });
  const [feedback, setFeedback] = useState<string | null>(null);

  const favorites = project.favoriteEffects || [];

  const categoryCounts = useMemo(() => {
    const map: Record<string, number> = {};
    EFFECT_CATEGORIES.forEach((c) => {
      map[c.id] = 0;
    });
    EFFECTS_LIBRARY.forEach((e) => {
      map[e.category] = (map[e.category] || 0) + 1;
    });
    return map;
  }, []);

  const totalAppliedCount = useMemo(
    () => project.frames.reduce((acc, f) => acc + (f.effects?.length || 0), 0),
    [project.frames]
  );

  const sampleFrame =
    project.frames.find((f) => f.id === preselectedFrameId) ||
    project.frames.find((f) => Boolean(f.imageUrl)) ||
    project.frames[0];

  const preselectedFrame = project.frames.find((f) => f.id === preselectedFrameId) || null;

  const filteredEffects = useMemo(() => {
    const q = search
      .trim()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase();

    return EFFECTS_LIBRARY.filter((eff) => {
      if (activeTab === 'favorites' && !favorites.includes(eff.id)) return false;
      if (activeTab !== 'all' && activeTab !== 'favorites' && eff.category !== activeTab) {
        return false;
      }
      if (!q) return true;
      const haystack = `${eff.name} ${eff.description} ${eff.keywords.join(' ')} ${getCategoryMeta(eff.category).label}`
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();
      return haystack.includes(q);
    });
  }, [search, activeTab, favorites]);

  const toggleFavorite = (effectId: string) => {
    onUpdateProject((p) => {
      const current = p.favoriteEffects || [];
      const next = current.includes(effectId)
        ? current.filter((id) => id !== effectId)
        : [...current, effectId];
      return { ...p, updatedAt: new Date().toISOString(), favoriteEffects: next };
    });
  };

  const openApplyModal = (effect: StudioEffect) => {
    setApplyingEffect(effect);
    if (preselectedFrameId && project.frames.some((f) => f.id === preselectedFrameId)) {
      setApplyMode('single');
      setSelectedFrameIds([preselectedFrameId]);
    } else if (project.frames.length > 0 && selectedFrameIds.length === 0) {
      setSelectedFrameIds([project.frames[0].id]);
    }
  };

  const toggleSelectedFrame = (frameId: string) => {
    setSelectedFrameIds((prev) =>
      prev.includes(frameId) ? prev.filter((id) => id !== frameId) : [...prev, frameId]
    );
  };

  const handleConfirmApply = () => {
    if (!applyingEffect || project.frames.length === 0) return;

    const targetIds =
      applyMode === 'all'
        ? project.frames.map((f) => f.id)
        : applyMode === 'single'
          ? selectedFrameIds.slice(0, 1)
          : selectedFrameIds;

    if (targetIds.length === 0) return;

    const eff = applyingEffect;
    const catLabel = getCategoryMeta(eff.category).label;

    onUpdateProject((p) => {
      const nextFrames = p.frames.map((f) => {
        if (!targetIds.includes(f.id)) return f;
        const currentEffects = Array.isArray(f.effects) ? f.effects : [];
        const updatedEffects = currentEffects.includes(eff.id)
          ? currentEffects
          : [...currentEffects, eff.id];

        return {
          ...f,
          effects: updatedEffects,
          // Audio mood presets also update the frame's Music field directly
          music: eff.category === 'audio' && eff.musicPreset ? eff.musicPreset : f.music,
        };
      });

      const scopeSummary =
        applyMode === 'all'
          ? `los ${targetIds.length} cuadros`
          : targetIds.length === 1
            ? `el cuadro #${p.frames.find((x) => x.id === targetIds[0])?.order ?? ''}`
            : `${targetIds.length} cuadros elegidos`;

      const nextMemory = [
        {
          id: uid('mem'),
          category: 'decision' as const,
          title: `Efecto aplicado: ${eff.name}`,
          detail: `Se aplicó «${eff.name}» (${catLabel}) en ${scopeSummary} desde la Biblioteca de Efectos. No se agregaron cuadros nuevos.`,
          source: 'Biblioteca de Efectos',
        },
        ...(p.memory || []),
      ];

      return {
        ...p,
        updatedAt: new Date().toISOString(),
        frames: nextFrames,
        memory: nextMemory,
        universe:
          eff.category === 'audio' && eff.musicPreset && applyMode === 'all'
            ? { ...p.universe, musicStyle: eff.musicPreset }
            : p.universe,
      };
    });

    const scopeMsg =
      applyMode === 'all'
        ? `todos los ${targetIds.length} cuadros`
        : targetIds.length === 1
          ? `el cuadro #${project.frames.find((x) => x.id === targetIds[0])?.order ?? ''}`
          : `${targetIds.length} cuadros seleccionados`;

    setFeedback(
      `Apliqué «${eff.name}» en ${scopeMsg}${eff.category === 'audio' ? ' y actualicé el campo Música/Sonido' : ''}. Guardado en Memoria del Universo. No agregué cuadros nuevos.`
    );
    setApplyingEffect(null);
  };

  return (
    <div className="space-y-7 pb-12">
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-12 h-44 w-44 rounded-full bg-[#EAB44A]/15 blur-3xl"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-medium text-[#C4B5FD]">
              100% gratis integrados en la app · Sin pagos ni licencias externas
            </p>
            <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
              Biblioteca de Efectos
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
              Elige transiciones, movimientos de cámara, luces, partículas, filtros de color,
              estilos de texto, música por ambiente y efectos de personaje. Se aplican directo a
              los cuadros de «{project.title}» y cobran vida en la Vista Video.
            </p>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-xs text-[#C4CCE2]">
              <span>
                <span className="font-mono-num font-semibold text-[#F7CC6B]">{EFFECTS_LIBRARY.length}</span> efectos gratis
              </span>
              <span aria-hidden="true" className="text-violet-300/40">·</span>
              <span>
                <span className="font-mono-num font-semibold text-[#C4B5FD]">{EFFECT_CATEGORIES.length}</span> categorías
              </span>
              <span aria-hidden="true" className="text-violet-300/40">·</span>
              <span>
                <span className="font-mono-num font-semibold text-[#FBE1A0]">{favorites.length}</span> favoritos
              </span>
              <span aria-hidden="true" className="text-violet-300/40">·</span>
              <span>
                <span className="font-mono-num font-semibold text-[#7BE0B2]">{totalAppliedCount}</span> aplicados en cuadros
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={onOpenVideoPlayer}
              disabled={project.frames.length === 0}
              className="btn-gold flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-40"
            >
              <Play className="h-4 w-4" />
              Vista Video
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lienzo')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-medium"
            >
              <ArrowLeft className="h-4 w-4 text-[#F7CC6B]" />
              NEXO INFINITY
            </button>
          </div>
        </div>
      </div>

      {/* Preselected frame indicator when opened from a specific card */}
      {preselectedFrame && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#EAB44A]/40 bg-[#1B160B]/70 px-4 py-3 text-sm text-[#FBE1A0]">
          <span>
            Cuadro elegido desde NEXO INFINITY:{' '}
            <strong>
              #{String(preselectedFrame.order).padStart(2, '0')} · {preselectedFrame.title}
            </strong>
          </span>
          {onClearPreselectedFrame && (
            <button
              type="button"
              onClick={onClearPreselectedFrame}
              className="flex min-h-[36px] items-center gap-1 rounded-lg border border-white/[0.15] px-3 text-xs text-white hover:bg-white/[0.08]"
            >
              <X className="h-3.5 w-3.5" />
              Quitar selección
            </button>
          )}
        </div>
      )}

      {/* Feedback Banner */}
      {feedback && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#34A876]/45 bg-[#34A876]/12 px-4 py-3.5 text-sm text-[#D7F5E8]">
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
            <span>{feedback}</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onOpenVideoPlayer}
              className="min-h-[36px] rounded-lg bg-[#34A876]/25 px-3 text-xs font-semibold text-white hover:bg-[#34A876]/40"
            >
              Probar en Video
            </button>
            <button
              type="button"
              aria-label="Cerrar aviso"
              onClick={() => setFeedback(null)}
              className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#D7F5E8] hover:bg-white/[0.1]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Search & Category Filters */}
      <div className="space-y-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9EA7C2]" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar efecto por nombre o para qué sirve (ej: lluvia, cine, glitch, triste, aura)..."
            className="min-h-[48px] w-full rounded-xl border border-violet-300/[0.18] bg-[#0B0E1D] pl-11 pr-10 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
          />
          {search && (
            <button
              type="button"
              aria-label="Limpiar búsqueda"
              onClick={() => setSearch('')}
              className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-[#9EA7C2] hover:bg-white/[0.08] hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'all'
                ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/22 to-violet-500/22 text-[#FBE1A0]'
                : 'border-violet-300/[0.14] bg-[#0F1224] text-[#AEB7D1] hover:text-white'
            }`}
          >
            Todos <span className="font-mono-num opacity-80">({EFFECTS_LIBRARY.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('favorites')}
            className={`flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'favorites'
                ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/25 to-violet-500/20 text-[#FBE1A0]'
                : 'border-violet-300/[0.14] bg-[#0F1224] text-[#AEB7D1] hover:text-white'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${favorites.length > 0 ? 'fill-[#F7CC6B] text-[#F7CC6B]' : ''}`} />
            Favoritos <span className="font-mono-num opacity-80">({favorites.length})</span>
          </button>

          {EFFECT_CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setActiveTab(cat.id)}
              className={`min-h-[42px] rounded-xl border px-3.5 text-xs font-medium whitespace-nowrap transition-all ${
                activeTab === cat.id
                  ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/22 to-violet-500/22 text-[#FBE1A0]'
                  : 'border-violet-300/[0.14] bg-[#0F1224] text-[#AEB7D1] hover:text-white'
              }`}
            >
              {cat.shortLabel} <span className="font-mono-num opacity-75">({categoryCounts[cat.id] || 0})</span>
            </button>
          ))}
        </div>

        {activeTab !== 'all' && activeTab !== 'favorites' && (
          <p className="text-xs text-[#AEB7D1]">
            {getCategoryMeta(activeTab).label}: {getCategoryMeta(activeTab).description}
          </p>
        )}
      </div>

      {/* Effects Grid */}
      {filteredEffects.length === 0 ? (
        <div className="cinema-card rounded-2xl p-10 text-center">
          <Sparkles className="mx-auto h-9 w-9 text-[#C4B5FD]" />
          <p className="mt-3 text-base font-medium text-white">
            {activeTab === 'favorites'
              ? 'Aún no has marcado efectos favoritos'
              : 'No encontré efectos con esa búsqueda'}
          </p>
          <p className="mt-1 text-xs text-[#9EA7C2]">
            {activeTab === 'favorites'
              ? 'Toca la estrella en cualquier efecto para guardarlo aquí.'
              : 'Prueba con otra palabra como «lluvia», «cine», «zoom» o «triste».'}
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setActiveTab('all');
            }}
            className="btn-violet mt-4 min-h-[44px] rounded-xl px-5 text-sm font-medium"
          >
            Ver los {EFFECTS_LIBRARY.length} efectos
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {filteredEffects.map((eff) => {
            const isFav = favorites.includes(eff.id);
            const appliedFramesCount = project.frames.filter((f) =>
              (f.effects || []).includes(eff.id)
            ).length;

            return (
              <article
                key={eff.id}
                className="cinema-card cinema-card-interactive flex flex-col overflow-hidden rounded-2xl"
              >
                <EffectPreviewCardScene
                  effect={eff}
                  sampleImage={sampleFrame?.imageUrl}
                  sampleOrder={sampleFrame?.order ?? 1}
                  sampleShot={sampleFrame?.shotType ?? 'Plano cinematográfico'}
                  samplePalette={sampleFrame?.paletteIndex ?? 0}
                />

                <div className="flex flex-1 flex-col p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-display text-lg font-semibold text-white">
                        {eff.name}
                      </h2>
                      <p className="text-[11px] text-[#C4B5FD]">
                        {getCategoryMeta(eff.category).label}
                        {appliedFramesCount > 0 && (
                          <span className="text-[#7BE0B2]">
                            {' '}
                            · En {appliedFramesCount} cuadro{appliedFramesCount === 1 ? '' : 's'}
                          </span>
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleFavorite(eff.id)}
                      aria-label={isFav ? `Quitar ${eff.name} de favoritos` : `Marcar ${eff.name} como favorito`}
                      className={`flex min-h-[40px] min-w-[40px] shrink-0 items-center justify-center rounded-xl border transition-all active:scale-95 ${
                        isFav
                          ? 'border-[#EAB44A]/60 bg-[#EAB44A]/18 text-[#F7CC6B]'
                          : 'border-violet-300/[0.14] bg-[#0B0E1D] text-[#9EA7C2] hover:text-[#F7CC6B]'
                      }`}
                    >
                      <Star className={`h-4 w-4 ${isFav ? 'fill-[#F7CC6B]' : ''}`} />
                    </button>
                  </div>

                  <p className="mt-2 flex-1 text-sm leading-relaxed text-[#AEB7D1]">
                    {eff.description}
                  </p>

                  {(() => {
                    const lic = getEffectLicense(eff);
                    return (
                      <div
                        className={`mt-2.5 flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 text-[11px] ${
                          lic.commercialAllowed
                            ? 'border-[#34A876]/35 bg-[#0D211B]/55 text-[#7BE0B2]'
                            : 'border-amber-300/45 bg-amber-500/12 text-[#FDE68A]'
                        }`}
                      >
                        <span className="font-semibold">Licencia: {lic.label}</span>
                        <span>{lic.commercialAllowed ? 'Apto comercial' : 'Excluido comercial'}</span>
                      </div>
                    );
                  })()}

                  {eff.category === 'audio' && eff.musicPreset && (
                    <p className="mt-2 flex items-center gap-1.5 text-xs text-[#F7CC6B]">
                      <Music className="h-3.5 w-3.5 shrink-0" />
                      <span className="line-clamp-1">{eff.musicPreset}</span>
                    </p>
                  )}

                  <div className="mt-4 pt-3 border-t border-violet-300/[0.1]">
                    <button
                      type="button"
                      disabled={project.frames.length === 0}
                      onClick={() => openApplyModal(eff)}
                      className="btn-gold flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-40"
                    >
                      <Sparkles className="h-4 w-4" />
                      Aplicar
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Apply Effect Modal (portaled above mobile bottom bar) */}
      {applyingEffect &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-end justify-center bg-[#04050C]/85 px-0 pt-6 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:items-center sm:p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            onClick={() => setApplyingEffect(null)}
          >
            <div
              className="cinema-card flex max-h-[calc(100dvh-2rem)] w-full max-w-xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-start justify-between gap-4 border-b border-violet-300/[0.14] px-5 pt-5 pb-4 sm:px-6 sm:pt-6">
              <div>
                <p className="text-xs font-medium text-[#C4B5FD]">
                  {getCategoryMeta(applyingEffect.category).label}
                </p>
                <h2 className="font-display text-xl font-semibold text-white">
                  Aplicar «{applyingEffect.name}»
                </h2>
              </div>
              <button
                type="button"
                aria-label="Cerrar ventana"
                onClick={() => setApplyingEffect(null)}
                className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-violet-300/[0.16] bg-[#0F1224] text-[#ECEFF6] hover:bg-violet-500/15"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

              <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4 sm:px-6">
                <p className="text-sm leading-relaxed text-[#AEB7D1]">
                {applyingEffect.description}
                {applyingEffect.category === 'audio' && applyingEffect.musicPreset && (
                  <>
                    {' '}
                    Se guardará en Música/Sonido:{' '}
                    <span className="text-[#F7CC6B]">«{applyingEffect.musicPreset}»</span>.
                  </>
                )}
              </p>

              {/* Mode Selector */}
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: 'single', label: 'Un cuadro' },
                    { id: 'multiple', label: 'Varios' },
                    { id: 'all', label: `Todos (${project.frames.length})` },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => {
                      setApplyMode(m.id);
                      if (m.id === 'single' && selectedFrameIds.length === 0 && project.frames[0]) {
                        setSelectedFrameIds([project.frames[0].id]);
                      }
                    }}
                    className={`min-h-[44px] rounded-xl border px-3 text-xs font-semibold transition-all ${
                      applyMode === m.id
                        ? 'border-[#EAB44A]/70 bg-gradient-to-r from-[#EAB44A]/22 to-violet-500/22 text-[#FBE1A0]'
                        : 'border-violet-300/[0.14] bg-[#080B18] text-[#AEB7D1] hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {/* Frame Picker for single or multiple */}
              {applyMode !== 'all' && (
                <div className="space-y-2">
                  <p className="text-xs text-[#C4B5FD]">
                    {applyMode === 'single'
                      ? 'Elige el cuadro donde quieres aplicar este efecto:'
                      : 'Toca todos los cuadros donde quieres aplicar este efecto:'}
                  </p>
                  <div className="max-h-60 space-y-1.5 overflow-y-auto pr-1">
                    {project.frames.map((fr) => {
                      const active =
                        applyMode === 'single'
                          ? selectedFrameIds[0] === fr.id
                          : selectedFrameIds.includes(fr.id);
                      const alreadyHas = (fr.effects || []).includes(applyingEffect.id);

                      return (
                        <button
                          key={fr.id}
                          type="button"
                          onClick={() =>
                            applyMode === 'single'
                              ? setSelectedFrameIds([fr.id])
                              : toggleSelectedFrame(fr.id)
                          }
                          className={`flex min-h-[46px] w-full items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-left transition-all ${
                            active
                              ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/18 to-violet-500/18 text-white'
                              : 'border-violet-300/[0.12] bg-[#080B18] text-[#C4CCE2] hover:border-violet-300/35'
                          }`}
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <span className="font-mono-num text-xs font-semibold text-[#F7CC6B]">
                              #{String(fr.order).padStart(2, '0')}
                            </span>
                            <span className="truncate text-sm">{fr.title}</span>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {alreadyHas && (
                              <span className="text-[10px] text-[#7BE0B2]">Ya aplicado</span>
                            )}
                            <span
                              className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                                active
                                  ? 'border-[#EAB44A] bg-[#EAB44A] text-[#0B0D18]'
                                  : 'border-violet-300/30 bg-transparent'
                              }`}
                            >
                              {active && <Check className="h-3.5 w-3.5" />}
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

                <div className="rounded-xl border border-[#34A876]/30 bg-[#34A876]/10 px-3.5 py-2.5 text-xs text-[#D7F5E8]">
                  <Film className="mr-1.5 inline h-3.5 w-3.5 text-[#7BE0B2]" />
                  No se agregará ningún cuadro nuevo. Se guardará en Memoria del Universo automáticamente.
                </div>
              </div>

              <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-end gap-2.5 border-t border-violet-300/[0.18] bg-[#0B0E1E]/98 px-5 py-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:px-6 sm:pb-4">
                <button
                  type="button"
                  onClick={() => setApplyingEffect(null)}
                  className="btn-violet min-h-[46px] rounded-xl px-4 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={applyMode !== 'all' && selectedFrameIds.length === 0}
                  onClick={handleConfirmApply}
                  className="btn-gold flex min-h-[46px] items-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:opacity-40"
                >
                  <Sparkles className="h-4 w-4" />
                  Confirmar y aplicar
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
