import { useState } from 'react';
import { ArrowRight, CheckCircle2, Loader2, Play } from 'lucide-react';
import { NavSection, NexoProject } from '../types';
import { applyCharacterLockToPrompt } from '../data/exampleProject';
import {
  buildFormatsFromProjectData,
  buildFramesFromStory,
  buildPublishData,
  uid,
} from '../lib/storyGenerator';

interface NexoFlowViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
  onOpenVideoPlayer: () => void;
}

interface FlowDef {
  id: string;
  title: string;
  description: string;
  steps: string[];
  targetSection: NavSection;
  targetLabel: string;
}

const FLOWS: FlowDef[] = [
  {
    id: 'idea-to-universe',
    title: 'Idea → Universo completo',
    description: 'Sincroniza estructura, Memoria del Universo, NEXO CHARACTER LOCK, capítulos, cuadros y formatos.',
    steps: [
      'Revisando idea semilla y reglas del mundo',
      'Bloqueando rasgos fijos en NEXO CHARACTER LOCK',
      'Actualizando Memoria del Universo',
      'Adaptando los 7 formatos narrativos',
      'Refrescando textos de publicación',
    ],
    targetSection: 'universo',
    targetLabel: 'Ver Universo',
  },
  {
    id: 'story-to-formats',
    title: 'Historia → Todos los formatos',
    description: 'Reescribe novela, manga, anime, película corta, serie vertical, cómic y audiolibro desde tu versión actual.',
    steps: [
      'Leyendo capítulos y personajes actuales',
      'Adaptando Novela, Manga y Cómic',
      'Adaptando Anime y Película corta',
      'Adaptando Serie vertical 9:16 y Audiolibro',
    ],
    targetSection: 'formatos',
    targetLabel: 'Abrir Formatos',
  },
  {
    id: 'chapter-to-infinity',
    title: 'Capítulo → Cuadros de NEXO INFINITY',
    description: 'Convierte las escenas del capítulo más reciente en cuadros conectados con prompts y Character Lock.',
    steps: [
      'Analizando escenas del último capítulo',
      'Creando cuadros conectados en secuencia',
      'Inyectando NEXO CHARACTER LOCK en cada prompt',
      'Asignando voces, música y subtítulos',
    ],
    targetSection: 'lienzo',
    targetLabel: 'Abrir NEXO INFINITY',
  },
  {
    id: 'frames-to-video',
    title: 'Cuadros → Video con música y subtítulos',
    description: 'Completa subtítulos, música y efectos faltantes en todos los cuadros y abre la Vista Video.',
    steps: [
      'Verificando duración y orden de secuencias',
      'Completando música y efectos faltantes',
      'Sincronizando subtítulos desde diálogos',
      'Abriendo reproductor Vista Video',
    ],
    targetSection: 'lienzo',
    targetLabel: 'Ver Vista Video',
  },
  {
    id: 'project-to-publish',
    title: 'Proyecto → Textos para publicar',
    description: 'Genera títulos, descripciones, hashtags y aviso de transparencia IA para Facebook, TikTok y YouTube.',
    steps: [
      'Extrayendo gancho y suspenso del proyecto',
      'Preparando publicación para Facebook',
      'Preparando guion y hashtags para TikTok y YouTube',
      'Verificando aviso obligatorio de IA',
    ],
    targetSection: 'publicar',
    targetLabel: 'Ir a Publicar',
  },
];

export function NexoFlowView({
  project,
  onApplyProject,
  onNavigate,
  onOpenVideoPlayer,
}: NexoFlowViewProps) {
  const [runningId, setRunningId] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState<number>(-1);
  const [doneFlow, setDoneFlow] = useState<{ id: string; summary: string } | null>(null);

  const runFlow = async (flow: FlowDef) => {
    if (runningId) return;
    setRunningId(flow.id);
    setDoneFlow(null);

    for (let i = 0; i < flow.steps.length; i++) {
      setStepIndex(i);
      await new Promise((r) => window.setTimeout(r, 280));
    }

    const now = new Date().toISOString();
    let updated: NexoProject = { ...project, updatedAt: now };
    let summary = '';

    if (flow.id === 'idea-to-universe') {
      const nextFormats = buildFormatsFromProjectData(
        project.title,
        project.seed,
        project.universe,
        project.characters,
        project.structure,
        project.chapters
      );
      const nextFrames = project.frames.map((f) => ({
        ...f,
        imagePrompt: applyCharacterLockToPrompt(f.imagePrompt, f.characterIds || [], project.characters),
      }));
      const nextPublish = buildPublishData(
        project.title,
        project.subtitle,
        project.seed.genres,
        project.chapters[0]?.cliffhanger || project.structure.climax
      );
      const nextMemory = [
        {
          id: uid('mem'),
          category: 'decision' as const,
          title: 'Universo sincronizado por NEXO FLOW',
          detail: `Se revisaron ${project.characters.length} personajes, ${nextFrames.length} cuadros y 7 formatos para mantener coherencia.`,
          source: 'NEXO FLOW',
        },
        ...(project.memory || []),
      ];
      updated = {
        ...updated,
        formats: nextFormats,
        frames: nextFrames,
        publish: nextPublish,
        memory: nextMemory,
      };
      summary = 'Universo completo sincronizado: NEXO CHARACTER LOCK, Memoria del Universo, 7 formatos y publicación.';
    } else if (flow.id === 'story-to-formats') {
      updated = {
        ...updated,
        formats: buildFormatsFromProjectData(
          project.title,
          project.seed,
          project.universe,
          project.characters,
          project.structure,
          project.chapters
        ),
      };
      summary = 'Los 7 formatos (Novela, Manga, Anime, Película corta, Serie vertical, Cómic y Audiolibro) fueron regenerados.';
    } else if (flow.id === 'chapter-to-infinity') {
      const ch = project.chapters[project.chapters.length - 1] || {
        id: 'ch-1',
        number: 1,
        title: 'Capítulo 1',
        summary: project.structure.inicio,
        scenes: [project.structure.inicio],
        cliffhanger: 'La escena queda abierta.',
      };
      const count = Math.max(3, ch.scenes.length);
      const newFrames = buildFramesFromStory(
        project.title,
        project.seed,
        project.universe,
        project.characters,
        project.structure,
        ch,
        count,
        project.frames.length + 1,
        `Capítulo ${ch.number} · ${ch.title}`
      );
      updated = {
        ...updated,
        frames: [...project.frames, ...newFrames],
        memory: [
          {
            id: uid('mem'),
            category: 'hecho' as const,
            title: `Capítulo ${ch.number} llevado a NEXO INFINITY`,
            detail: `Se generaron ${count} cuadros conectados con NEXO CHARACTER LOCK.`,
            source: 'NEXO FLOW',
          },
          ...(project.memory || []),
        ],
      };
      summary = `Se crearon ${count} cuadros conectados en NEXO INFINITY desde el Capítulo ${ch.number}.`;
    } else if (flow.id === 'frames-to-video') {
      const patchedFrames = project.frames.map((f) => ({
        ...f,
        durationSec: Math.max(1, Number(f.durationSec) || 5),
        music: f.music || project.universe.musicStyle,
        sfx: f.sfx || project.universe.soundPalette,
        subtitles: f.subtitles || f.dialogue || f.title,
      }));
      updated = { ...updated, frames: patchedFrames };
      summary = 'Todos los cuadros tienen música, efectos y subtítulos listos. Abriendo Vista Video.';
    } else if (flow.id === 'project-to-publish') {
      updated = {
        ...updated,
        publish: buildPublishData(
          project.title,
          project.subtitle,
          project.seed.genres,
          project.chapters[0]?.cliffhanger || project.structure.climax
        ),
      };
      summary = 'Publicaciones listas para Facebook, TikTok y YouTube actualizadas con aviso de IA.';
    }

    onApplyProject(updated);
    setStepIndex(flow.steps.length);
    setRunningId(null);
    setDoneFlow({ id: flow.id, summary });

    if (flow.id === 'frames-to-video') {
      window.setTimeout(() => onOpenVideoPlayer(), 250);
    }
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-blue-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-0 left-1/3 h-32 w-60 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div className="relative space-y-1.5">
          <p className="text-xs font-medium text-[#C4B5FD]">
            Automatizaciones de un toque · Flujos conectados
          </p>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">NEXO FLOW</h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
            Ejecuta varios pasos seguidos dentro de «{project.title}» con progreso en vivo,
            conexiones luminosas y resultados reales guardados al instante.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {FLOWS.map((flow, flowIdx) => {
          const isRunning = runningId === flow.id;
          const isDone = doneFlow?.id === flow.id;
          const progressPct = isRunning
            ? Math.round(((stepIndex + 1) / flow.steps.length) * 100)
            : isDone
              ? 100
              : 0;

          return (
            <article
              key={flow.id}
              className={`cinema-card cinema-card-interactive flex flex-col justify-between space-y-5 rounded-2xl p-5 sm:p-6 ${
                isRunning
                  ? '!border-[#EAB44A]/70 shadow-[0_0_32px_-10px_rgba(234,180,74,0.45)]'
                  : isDone
                    ? '!border-[#34A876]/60 shadow-[0_0_28px_-12px_rgba(52,168,118,0.4)]'
                    : ''
              }`}
            >
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <span className="font-mono-num text-xs font-semibold text-[#F7CC6B]">
                    Flujo {String(flowIdx + 1).padStart(2, '0')}
                  </span>
                  <h2 className="font-display text-xl font-semibold text-white">{flow.title}</h2>
                  <p className="text-sm leading-relaxed text-[#AEB7D1]">{flow.description}</p>
                </div>

                {/* Connected luminous step pipeline */}
                <ol className="relative space-y-2.5 pl-1 pt-1 text-xs">
                  {flow.steps.map((st, idx) => {
                    const completed = isDone || (isRunning && idx < stepIndex);
                    const active = isRunning && idx === stepIndex;
                    const hasNext = idx < flow.steps.length - 1;
                    return (
                      <li
                        key={st}
                        className={`relative flex items-start gap-3 ${
                          completed
                            ? 'text-[#7BE0B2]'
                            : active
                              ? 'font-semibold text-[#FBE1A0]'
                              : 'text-[#9EA7C2]'
                        }`}
                      >
                        <div className="relative flex flex-col items-center">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border text-[10px] font-semibold transition-all ${
                              completed
                                ? 'border-[#34A876] bg-[#34A876]/20 text-[#7BE0B2]'
                                : active
                                  ? 'border-[#EAB44A] bg-[#EAB44A]/20 text-[#F7CC6B] shadow-[0_0_12px_rgba(234,180,74,0.65)]'
                                  : 'border-violet-300/[0.25] bg-[#0B0E1D] text-[#C4B5FD]'
                            }`}
                          >
                            {completed ? (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            ) : active ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : (
                              <span className="font-mono-num">{idx + 1}</span>
                            )}
                          </span>
                          {hasNext && (
                            <span
                              aria-hidden="true"
                              className={`mt-1 h-4 w-[2px] rounded-full ${
                                completed
                                  ? 'bg-[#34A876]/70'
                                  : active
                                    ? 'bg-gradient-to-b from-[#EAB44A] to-violet-500/40'
                                    : 'bg-gradient-to-b from-violet-400/35 to-blue-400/20'
                              }`}
                            />
                          )}
                        </div>
                        <span className="pt-0.5 leading-snug">{st}</span>
                      </li>
                    );
                  })}
                </ol>

                {(isRunning || isDone) && (
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        isDone
                          ? 'bg-gradient-to-r from-[#34A876] via-[#5EEAD4] to-[#EAB44A]'
                          : 'luminous-line'
                      }`}
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                )}

                {isDone && doneFlow && (
                  <div className="rounded-xl border border-[#34A876]/35 bg-[#34A876]/12 px-3.5 py-2.5 text-xs text-[#D7F5E8]">
                    {doneFlow.summary}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5 border-t border-violet-300/[0.12] pt-4">
                <button
                  type="button"
                  disabled={Boolean(runningId)}
                  onClick={() => runFlow(flow)}
                  className="btn-gold flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold disabled:opacity-45"
                >
                  {isRunning ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Ejecutando…
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" />
                      Ejecutar flujo
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    flow.id === 'frames-to-video'
                      ? onOpenVideoPlayer()
                      : onNavigate(flow.targetSection)
                  }
                  className="btn-violet flex min-h-[46px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                >
                  {flow.targetLabel}
                  <ArrowRight className="h-3.5 w-3.5 text-[#F7CC6B]" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
