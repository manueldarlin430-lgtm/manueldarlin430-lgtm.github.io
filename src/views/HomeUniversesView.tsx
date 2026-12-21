import { useState } from 'react';
import { ArrowRight, Copy, FolderOpen, Plus, Trash2 } from 'lucide-react';
import { NavSection, NexoProject, STUDIO_MOTTO } from '../types';
import { formatDuration } from '../lib/storyGenerator';
import { StoryboardVisual } from '../components/StoryboardVisual';
import { OneWordStudio } from '../components/OneWordStudio';

interface HomeUniversesViewProps {
  projects: NexoProject[];
  activeProjectId: string;
  onOpenProject: (id: string) => void;
  onDuplicateProject: (id: string) => void;
  onDeleteProject: (id: string) => void;
  onNavigate: (section: NavSection) => void;
  onCreateProjectFromPlan: (project: NexoProject) => void;
}

export function HomeUniversesView({
  projects,
  activeProjectId,
  onOpenProject,
  onDuplicateProject,
  onDeleteProject,
  onNavigate,
  onCreateProjectFromPlan,
}: HomeUniversesViewProps) {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const featured = projects.find((p) => p.id === activeProjectId) || projects[0];
  const featuredSeconds = featured
    ? featured.frames.reduce((acc, f) => acc + (Number(f.durationSec) || 0), 0)
    : 0;

  return (
    <div className="space-y-10 pb-12">
      {/* Impactful Full-Bleed Cinematic Portada */}
      <section className="relative overflow-hidden rounded-3xl border border-violet-300/[0.2] shadow-[0_32px_90px_-28px_rgba(0,0,0,0.92),0_0_60px_-25px_rgba(124,92,255,0.45)]">
        {featured && (
          <div className="absolute inset-0">
            <StoryboardVisual
              imageUrl={featured.coverImage || featured.frames.find((f) => f.imageUrl)?.imageUrl}
              alt={featured.title}
              aspectClass="h-full w-full"
              shotType={featured.universe.name}
            />
          </div>
        )}
        {/* Rich blue-violet-gold cinematic scrim */}
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(to top, rgba(7,9,20,0.94) 0%, rgba(7,9,20,0.72) 52%, rgba(7,9,20,0.28) 100%), linear-gradient(105deg, rgba(7,9,20,0.97) 0%, rgba(16,13,38,0.92) 48%, rgba(7,9,20,0.66) 100%)',
          }}
        />
        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(ellipse 55% 65% at 12% 85%, rgba(234,180,74,0.16), transparent 70%)',
          }}
        />

        <div className="relative z-10 flex min-h-[420px] flex-col justify-end p-6 sm:min-h-[460px] sm:p-10 lg:p-12">
          <div className="max-w-2xl">
            <p className="font-display text-sm font-medium text-[#F7CC6B] sm:text-base">
              {STUDIO_MOTTO}
            </p>
            <h1 className="mt-3 text-balance font-display text-4xl font-bold leading-[1.04] tracking-tight text-white drop-shadow sm:text-6xl">
              NexoVerse Studio
            </h1>
            {featured && (
              <p className="relative z-10 mt-4 max-w-xl rounded-2xl bg-[#070914]/70 px-4 py-3 text-base leading-relaxed text-white shadow-[0_10px_36px_rgba(0,0,0,0.45)] ring-1 ring-white/10 backdrop-blur-sm [text-shadow:0_1px_10px_rgba(0,0,0,0.9)] sm:bg-[#070914]/55">
                Historia destacada: <strong className="font-semibold text-[#FBE1A0]">«{featured.title}»</strong> — {featured.subtitle}
              </p>
            )}

            <div className="mt-8 flex flex-wrap items-center gap-3.5">
              <button
                type="button"
                onClick={() => onNavigate('crear')}
                className="btn-gold flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl px-7 text-base font-semibold"
              >
                <Plus className="h-5 w-5" />
                Crear mi universo
              </button>
              {featured && (
                <button
                  type="button"
                  onClick={() => onNavigate('lienzo')}
                  className="btn-violet flex min-h-[54px] items-center justify-center gap-2.5 rounded-2xl px-6 text-base font-semibold backdrop-blur-md"
                >
                  Abrir NEXO INFINITY
                  <ArrowRight className="h-5 w-5 text-[#EAB44A]" />
                </button>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* UNA PALABRA — Plan con aprobación de Daniel */}
      <OneWordStudio onCreateProjectFromPlan={onCreateProjectFromPlan} />

      {/* Active Universe Quick Summary Strip */}
      {featured && (
        <section className="cinema-card grid grid-cols-2 gap-6 rounded-2xl p-5 sm:grid-cols-4 sm:p-6">
          <div>
            <p className="text-xs text-[#9EA7C2]">Proyecto abierto</p>
            <p className="mt-1 truncate font-display text-lg font-semibold text-white">
              {featured.title}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9EA7C2]">NEXO CHARACTER LOCK</p>
            <p className="font-mono-num mt-1 text-lg font-semibold text-[#F7CC6B]">
              {featured.characters.filter((c) => c.lock?.locked).length} / {featured.characters.length}
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9EA7C2]">NEXO INFINITY</p>
            <p className="font-mono-num mt-1 text-lg font-semibold text-[#C4B5FD]">
              {featured.frames.length} cuadros
            </p>
          </div>
          <div>
            <p className="text-xs text-[#9EA7C2]">Duración total</p>
            <p className="font-mono-num mt-1 text-lg font-semibold text-white">
              {formatDuration(featuredSeconds)}
            </p>
          </div>
        </section>
      )}

      {/* NexoVerse Universe Projects */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">
              NexoVerse Universe
            </h2>
            <p className="mt-1 text-sm text-[#9EA7C2]">
              Todos tus universos e historias guardados automáticamente en este dispositivo.
            </p>
          </div>
          <span className="font-mono-num text-sm text-[#EAB44A]">
            {projects.length} {projects.length === 1 ? 'proyecto' : 'proyectos'}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {projects.map((proj) => {
            const isActive = proj.id === activeProjectId;
            const totalSec = proj.frames.reduce((a, f) => a + (Number(f.durationSec) || 0), 0);
            const thumb = proj.coverImage || proj.frames.find((f) => f.imageUrl)?.imageUrl;

            return (
              <article
                key={proj.id}
                className={`cinema-card cinema-card-interactive flex flex-col overflow-hidden rounded-2xl ${
                  isActive ? 'ring-1 ring-[#EAB44A]/50' : ''
                }`}
              >
                <div className="relative">
                  <StoryboardVisual
                    imageUrl={thumb}
                    alt={proj.title}
                    shotType={proj.universe.name}
                    paletteIndex={proj.title.length % 6}
                    aspectClass="aspect-video"
                  />
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-[#0D1021] to-transparent" />
                </div>

                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-2 text-xs text-[#9EA7C2]">
                    <span className={isActive ? 'font-semibold text-[#F7CC6B]' : ''}>
                      {isActive ? 'Activo' : 'Guardado'}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{proj.frames.length} cuadros</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{formatDuration(totalSec)}</span>
                  </div>

                  <h3 className="mt-2 font-display text-xl font-semibold text-white">
                    {proj.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-[#AEB7D1]">
                    {proj.subtitle}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-violet-300/[0.1] pt-4">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj.id)}
                      className={`flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
                        isActive ? 'btn-gold' : 'btn-violet'
                      }`}
                    >
                      <FolderOpen className="h-4 w-4" />
                      {isActive ? 'Continuar' : 'Abrir'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onDuplicateProject(proj.id)}
                      title="Duplicar proyecto"
                      aria-label={`Duplicar ${proj.title}`}
                      className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-violet-300/[0.14] bg-white/[0.04] text-[#D1D6EA] transition-all hover:border-[#EAB44A]/50 hover:text-white active:scale-95"
                    >
                      <Copy className="h-4 w-4" />
                    </button>

                    {confirmDeleteId === proj.id ? (
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            onDeleteProject(proj.id);
                            setConfirmDeleteId(null);
                          }}
                          className="min-h-[44px] rounded-xl bg-[#E05263] px-3 text-xs font-semibold text-white hover:bg-[#EC6474]"
                        >
                          Borrar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="min-h-[44px] rounded-xl bg-white/[0.08] px-3 text-xs text-white"
                        >
                          No
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(proj.id)}
                        title="Borrar proyecto"
                        aria-label={`Borrar ${proj.title}`}
                        disabled={projects.length <= 1}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-violet-300/[0.14] bg-white/[0.04] text-[#D1D6EA] transition-all hover:border-[#E05263]/60 hover:text-[#FCA5A5] active:scale-95 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
