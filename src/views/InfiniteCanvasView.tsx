import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { WorldPropagationBanner } from '../components/WorldPropagationBanner';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpenText,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  Edit3,
  Film,
  GitBranch,
  HardDrive,
  Headphones,
  LayoutGrid,
  Link2,
  List,
  ListChecks,
  Loader2,
  Lock,
  Play,
  Plus,
  RefreshCw,
  ScanFace,
  Sparkles,
  Square,
  Trash2,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { CanvasFrame, FrameStatus, NavSection, NexoProject } from '../types';
import { applyCharacterLockToPrompt } from '../data/exampleProject';
import { analyzeProjectConsistency } from '../lib/characterConsistency';
import { computeVisualRhythm } from '../lib/actionDirector';
import { analyzeSceneConnections } from '../lib/sceneConnector';
import { getEffectById } from '../data/effectsLibrary';
import { buildFramesFromStory, formatDuration, uid } from '../lib/storyGenerator';
import { copyToClipboard } from '../lib/exportUtils';
import {
  POLLINATIONS_HONESTY_NOTE,
  POLLINATIONS_MAX_AUTO_RETRIES,
  POLLINATIONS_RATE_LIMIT_HONESTY_NOTE,
  POLLINATIONS_RATE_LIMIT_MESSAGE,
  PollinationsError,
  buildConsistentPollinationsPrompt,
  generateFrameImageWithRetry,
  getFrameAspect,
  getFrameDimensions,
  getPollinationsCooldownRemainingSec,
  getProjectBaseSeed,
} from '../lib/pollinationsEngine';
import { useHideAiLogoPreference } from '../lib/aiLogoPreference';
import { HideAiLogoSwitch } from '../components/HideAiLogoSwitch';
import { StoryboardVisual } from '../components/StoryboardVisual';
import { VideoPlayerModal } from '../components/VideoPlayerModal';
import { EffectLayerRenderer, resolveActiveEffects } from '../components/EffectLayerRenderer';
import {
  VERTICAL_EPISODE_SEQUENCE,
  VERTICAL_EPISODE_TITLE,
  getVerticalEpisodeFrames,
} from '../data/verticalEpisode';

interface InfiniteCanvasViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  externalVideoOpen?: boolean;
  onCloseExternalVideo?: () => void;
  onOpenEffectsLibrary?: (frameId?: string) => void;
  onNavigate?: (section: NavSection) => void;
}

const STATUS_META: Record<FrameStatus, { label: string; textClass: string }> = {
  pendiente: { label: 'Pendiente', textClass: 'text-[#F5D693]' },
  lista: { label: 'Lista', textClass: 'text-[#93C5FD]' },
  aprobada: { label: 'Aprobada', textClass: 'text-[#7BE0B2]' },
};

export function InfiniteCanvasView({
  project,
  onUpdateProject,
  externalVideoOpen = false,
  onCloseExternalVideo,
  onOpenEffectsLibrary,
  onNavigate,
}: InfiniteCanvasViewProps) {
  const consistency = useMemo(() => analyzeProjectConsistency(project), [project]);
  const sceneContinuity = useMemo(() => analyzeSceneConnections(project), [project]);
  const discrepanciesByFrame = useMemo(() => {
    const map = new Map<string, number>();
    for (const d of consistency.discrepancies) {
      map.set(d.frameId, (map.get(d.frameId) || 0) + 1);
    }
    return map;
  }, [consistency.discrepancies]);
  const [viewMode, setViewMode] = useState<'grid' | 'sequence'>('grid');
  const [statusFilter, setStatusFilter] = useState<'all' | FrameStatus>('all');
  const [sequenceFilter, setSequenceFilter] = useState<string>('all');
  const [editingFrameId, setEditingFrameId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);
  const [episodePlayerOpen, setEpisodePlayerOpen] = useState(false);
  const [lockNotice, setLockNotice] = useState<string | null>(null);
  const [generatingFrameId, setGeneratingFrameId] = useState<string | null>(null);
  const [frameGenError, setFrameGenError] = useState<Record<string, string>>({});
  const [frameGenStatus, setFrameGenStatus] = useState<string | null>(null);
  const [cooldownSec, setCooldownSec] = useState<number>(() => getPollinationsCooldownRemainingSec());
  const [countdownLabel, setCountdownLabel] = useState<string | null>(null);
  const [hideAiLogo] = useHideAiLogoPreference();
  const [showConsistencyPrompt, setShowConsistencyPrompt] = useState(false);
  const [batchRunning, setBatchRunning] = useState(false);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number; currentTitle: string } | null>(null);
  const [batchNotice, setBatchNotice] = useState<string | null>(null);
  const batchCancelRef = useRef(false);
  const activeAbortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const sync = () => setCooldownSec(getPollinationsCooldownRemainingSec());
    sync();
    const timer = window.setInterval(sync, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const isPlayerVisible = playerOpen || externalVideoOpen || episodePlayerOpen;
  const projectBaseSeed = useMemo(() => getProjectBaseSeed(project), [project]);
  const pendingImageFrames = useMemo(
    () => project.frames.filter((f) => !f.imageUrl),
    [project.frames]
  );

  const verticalEpisodeFrames = useMemo(
    () => getVerticalEpisodeFrames(project),
    [project]
  );
  const verticalEpisodeDuration = useMemo(
    () => verticalEpisodeFrames.reduce((acc, f) => acc + Math.max(1, Number(f.durationSec) || 6), 0),
    [verticalEpisodeFrames]
  );
  const verticalEpisodeRhythm = useMemo(
    () => computeVisualRhythm(verticalEpisodeFrames),
    [verticalEpisodeFrames]
  );

  const sequences = useMemo(() => {
    const set = new Set<string>();
    project.frames.forEach((f) => set.add(f.sequence || 'General'));
    return Array.from(set);
  }, [project.frames]);

  const filteredFrames = useMemo(() => {
    return project.frames.filter((f) => {
      if (statusFilter !== 'all' && f.status !== statusFilter) return false;
      if (sequenceFilter !== 'all' && (f.sequence || 'General') !== sequenceFilter) return false;
      return true;
    });
  }, [project.frames, statusFilter, sequenceFilter]);

  const totalSec = useMemo(
    () => filteredFrames.reduce((acc, f) => acc + Math.max(1, Number(f.durationSec) || 5), 0),
    [filteredFrames]
  );
  const filteredRhythm = useMemo(() => computeVisualRhythm(filteredFrames), [filteredFrames]);

  const editingFrame = project.frames.find((f) => f.id === editingFrameId) || null;

  const reindex = (frames: CanvasFrame[]): CanvasFrame[] =>
    frames.map((f, idx) => ({ ...f, order: idx + 1 }));

  const addFrames = (count: number) => {
    const activeChapter = project.chapters[project.chapters.length - 1] || {
      id: 'ch-1',
      number: 1,
      title: 'Escena nueva',
      summary: project.structure.inicio,
      scenes: [],
      cliffhanger: 'La escena queda abierta.',
    };
    const seqLabel = sequenceFilter !== 'all' ? sequenceFilter : `Episodio ${project.chapters.length || 1}`;
    const newOnes = buildFramesFromStory(
      project.title,
      project.seed,
      project.universe,
      project.characters,
      project.structure,
      activeChapter,
      count,
      project.frames.length + 1,
      seqLabel
    );
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      frames: reindex([...p.frames, ...newOnes]),
    }));
  };

  const updateFrame = (id: string, patch: Partial<CanvasFrame>) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      frames: p.frames.map((f) => (f.id === id ? { ...f, ...patch } : f)),
    }));
  };

  const toggleCharacterInFrame = (frame: CanvasFrame, charId: string) => {
    const current = frame.characterIds || [];
    const nextIds = current.includes(charId)
      ? current.filter((id) => id !== charId)
      : [...current, charId];
    const nextPrompt = applyCharacterLockToPrompt(frame.imagePrompt, nextIds, project.characters);
    updateFrame(frame.id, { characterIds: nextIds, imagePrompt: nextPrompt });
  };

  const removeEffectFromFrame = (frameId: string, effectId: string) => {
    const eff = getEffectById(effectId);
    onUpdateProject((p) => {
      const nextFrames = p.frames.map((f) => {
        if (f.id !== frameId) return f;
        return {
          ...f,
          effects: (f.effects || []).filter((id) => id !== effectId),
        };
      });
      const frame = p.frames.find((f) => f.id === frameId);
      const nextMemory = eff
        ? [
            {
              id: uid('mem'),
              category: 'decision' as const,
              title: `Efecto quitado: ${eff.name}`,
              detail: `Se quitó «${eff.name}» del cuadro #${frame?.order ?? ''}. No se agregaron ni borraron cuadros.`,
              source: 'NEXO INFINITY',
            },
            ...(p.memory || []),
          ]
        : p.memory;
      return {
        ...p,
        updatedAt: new Date().toISOString(),
        frames: nextFrames,
        memory: nextMemory,
      };
    });
  };

  const syncAllLocks = () => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      frames: p.frames.map((f) => ({
        ...f,
        imagePrompt: applyCharacterLockToPrompt(f.imagePrompt, f.characterIds || [], p.characters),
      })),
    }));
    setLockNotice('NEXO CHARACTER LOCK actualizado en todos los cuadros asignados.');
    window.setTimeout(() => setLockNotice(null), 2200);
  };

  const duplicateFrame = (frame: CanvasFrame) => {
    onUpdateProject((p) => {
      const idx = p.frames.findIndex((f) => f.id === frame.id);
      const copy: CanvasFrame = { ...frame, id: uid('fr'), title: `${frame.title} (copia)` };
      const next = [...p.frames];
      next.splice(idx + 1, 0, copy);
      return { ...p, updatedAt: new Date().toISOString(), frames: reindex(next) };
    });
  };

  const deleteFrame = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      frames: reindex(p.frames.filter((f) => f.id !== id)),
    }));
    if (editingFrameId === id) setEditingFrameId(null);
  };

  const moveFrame = (id: string, delta: number) => {
    onUpdateProject((p) => {
      const idx = p.frames.findIndex((f) => f.id === id);
      const target = idx + delta;
      if (idx < 0 || target < 0 || target >= p.frames.length) return p;
      const next = [...p.frames];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return { ...p, updatedAt: new Date().toISOString(), frames: reindex(next) };
    });
  };

  const handleCopyPrompt = async (frame: CanvasFrame) => {
    const ok = await copyToClipboard(frame.imagePrompt);
    if (ok) {
      setCopiedId(frame.id);
      window.setTimeout(() => setCopiedId((prev) => (prev === frame.id ? null : prev)), 1800);
    }
  };

  const handleStopGeneration = () => {
    batchCancelRef.current = true;
    activeAbortRef.current?.abort();
    activeAbortRef.current = null;
  };

  const handleGenerateSingleFrame = async (frame: CanvasFrame, isRegenerate: boolean) => {
    if (generatingFrameId || batchRunning) return;

    // Si Daniel pulsa Generar antes de tiempo, mostrar la cuenta regresiva en vez de disparar la petición
    const remaining = getPollinationsCooldownRemainingSec();
    if (remaining > 0) {
      setCooldownSec(remaining);
      setFrameGenStatus(`Siguiente imagen en ${remaining} s…`);
      setFrameGenError((prev) => ({
        ...prev,
        [frame.id]: `${POLLINATIONS_RATE_LIMIT_MESSAGE} Podrás generar en ${remaining} s.`,
      }));
      return;
    }

    batchCancelRef.current = false;
    const controller = new AbortController();
    activeAbortRef.current = controller;
    setGeneratingFrameId(frame.id);
    setFrameGenStatus('Verificando respuesta real de Pollinations… puede tardar.');
    setCountdownLabel(null);
    setFrameGenError((prev) => {
      const next = { ...prev };
      delete next[frame.id];
      return next;
    });

    try {
      const baseSeed = getProjectBaseSeed(project);
      const res = await generateFrameImageWithRetry(project, frame, {
        isRegenerate,
        maxAttempts: POLLINATIONS_MAX_AUTO_RETRIES,
        hideAiLogo,
        signal: controller.signal,
        isCancelled: () => batchCancelRef.current,
        onAttemptStart: (attemptNum, maxAttempts) => {
          setCountdownLabel(null);
          setFrameGenStatus(
            attemptNum === 1
              ? 'Generando y verificando imagen real con Pollinations…'
              : `Reintentando automáticamente (${attemptNum} de ${maxAttempts}) con la misma semilla y prompt…`
          );
        },
        onCountdown: (sec, reason, attemptNum) => {
          setCooldownSec(sec);
          if (sec > 0) {
            const label =
              reason === 'retry'
                ? `Siguiente imagen en ${sec} s… (reintento automático ${attemptNum} de ${POLLINATIONS_MAX_AUTO_RETRIES})`
                : `Siguiente imagen en ${sec} s…`;
            setCountdownLabel(label);
            setFrameGenStatus(`${POLLINATIONS_RATE_LIMIT_MESSAGE} ${label}`);
          } else {
            setCountdownLabel(null);
          }
        },
        onAttemptFailed: (attemptNum, maxAttempts, message, willRetry) => {
          setFrameGenError((prev) => ({
            ...prev,
            [frame.id]: willRetry
              ? `${message} (Intento ${attemptNum} de ${maxAttempts} falló; esperando para reintentar con la misma semilla.)`
              : message,
          }));
        },
      });
      onUpdateProject((p) => ({
        ...p,
        updatedAt: new Date().toISOString(),
        pollinationsBaseSeed: p.pollinationsBaseSeed || baseSeed,
        frames: p.frames.map((f) =>
          f.id === frame.id
            ? {
                ...f,
                imageUrl: res.imageUrl,
                imageSeed: res.seed,
                imageAttempt: res.attempt,
                imageFinalPrompt: res.finalPrompt,
                imageAspect: res.aspectLabel,
              }
            : f
        ),
      }));
      setCooldownSec(getPollinationsCooldownRemainingSec());
      setFrameGenError((prev) => {
        const next = { ...prev };
        delete next[frame.id];
        return next;
      });
      setLockNotice(
        isRegenerate
          ? `Nueva versión validada y guardada para cuadro #${frame.order} (semilla ${res.seed}, versión +${res.attempt}${res.retried ? `, intento ${res.attemptsUsed}` : ''}).`
          : `Imagen real validada y guardada para cuadro #${frame.order} (semilla fija ${res.seed}${res.retried ? `, intento ${res.attemptsUsed}` : ''}).`
      );
      window.setTimeout(() => setLockNotice(null), 4500);
    } catch (err) {
      if (err instanceof PollinationsError && err.kind === 'cancelled') {
        setLockNotice('Generación detenida por ti. No se guardó ningún aviso en el cuadro.');
        window.setTimeout(() => setLockNotice(null), 3500);
        return;
      }
      const msg =
        err instanceof Error
          ? err.message
          : POLLINATIONS_RATE_LIMIT_MESSAGE;
      setFrameGenError((prev) => ({
        ...prev,
        [frame.id]: msg,
      }));
      setCooldownSec(getPollinationsCooldownRemainingSec());
    } finally {
      activeAbortRef.current = null;
      batchCancelRef.current = false;
      setGeneratingFrameId(null);
      setFrameGenStatus(null);
      setCountdownLabel(null);
    }
  };

  const handleGenerateAllPending = async () => {
    if (batchRunning || generatingFrameId) return;
    const queue = project.frames.filter((f) => !f.imageUrl);
    if (queue.length === 0) {
      setBatchNotice('Todos los cuadros ya tienen imagen guardada.');
      return;
    }

    batchCancelRef.current = false;
    const controller = new AbortController();
    activeAbortRef.current = controller;
    setBatchRunning(true);
    setBatchNotice(null);
    setCountdownLabel(null);
    const baseSeed = getProjectBaseSeed(project);
    let okCount = 0;
    let failCount = 0;

    for (let i = 0; i < queue.length; i++) {
      if (batchCancelRef.current) break;
      const frame = queue[i];
      setBatchProgress({ done: i, total: queue.length, currentTitle: `#${frame.order} ${frame.title}` });
      setGeneratingFrameId(frame.id);
      try {
        const res = await generateFrameImageWithRetry(project, frame, {
          isRegenerate: false,
          maxAttempts: POLLINATIONS_MAX_AUTO_RETRIES,
          hideAiLogo,
          signal: controller.signal,
          isCancelled: () => batchCancelRef.current,
          onAttemptStart: (attemptNum, maxAttempts) => {
            setCountdownLabel(null);
            setFrameGenStatus(
              `Cuadro #${frame.order}: intento ${attemptNum} de ${maxAttempts} (semilla ${baseSeed + (frame.imageAttempt || 0)})…`
            );
          },
          onCountdown: (sec, reason, attemptNum) => {
            setCooldownSec(sec);
            if (sec > 0) {
              setCountdownLabel(
                reason === 'retry'
                  ? `Siguiente imagen en ${sec} s… (reintento ${attemptNum} de ${POLLINATIONS_MAX_AUTO_RETRIES} para #${frame.order})`
                  : `Siguiente imagen en ${sec} s…`
              );
            } else {
              setCountdownLabel(null);
            }
          },
          onAttemptFailed: (attemptNum, maxAttempts, message, willRetry) => {
            setFrameGenError((prev) => ({
              ...prev,
              [frame.id]: willRetry
                ? `${message} (Intento ${attemptNum} de ${maxAttempts}; esperando para reintentar.)`
                : message,
            }));
          },
        });
        okCount += 1;
        setFrameGenError((prev) => {
          const next = { ...prev };
          delete next[frame.id];
          return next;
        });
        onUpdateProject((p) => ({
          ...p,
          updatedAt: new Date().toISOString(),
          pollinationsBaseSeed: p.pollinationsBaseSeed || baseSeed,
          frames: p.frames.map((f) =>
            f.id === frame.id
              ? {
                  ...f,
                  imageUrl: res.imageUrl,
                  imageSeed: res.seed,
                  imageAttempt: res.attempt,
                  imageFinalPrompt: res.finalPrompt,
                  imageAspect: res.aspectLabel,
                }
              : f
          ),
        }));
      } catch (err) {
        if (err instanceof PollinationsError && err.kind === 'cancelled') {
          break;
        }
        failCount += 1;
        const msg = err instanceof Error ? err.message : POLLINATIONS_RATE_LIMIT_MESSAGE;
        setFrameGenError((prev) => ({
          ...prev,
          [frame.id]: msg,
        }));
      }
      setBatchProgress({ done: i + 1, total: queue.length, currentTitle: `#${frame.order} ${frame.title}` });
    }

    const stopped = batchCancelRef.current;
    activeAbortRef.current = null;
    batchCancelRef.current = false;
    setGeneratingFrameId(null);
    setBatchRunning(false);
    setFrameGenStatus(null);
    setCountdownLabel(null);
    setCooldownSec(getPollinationsCooldownRemainingSec());
    setBatchNotice(
      stopped
        ? `Generación detenida: ${okCount} validada(s) y guardada(s), ${failCount} con error. No se guardó ningún aviso.`
        : `Lote finalizado: ${okCount} imagen(es) real(es) guardada(s) con Pollinations (semilla fija ${baseSeed})${failCount > 0 ? `, ${failCount} fallida(s)` : ''}.`
    );
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>, frameId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        updateFrame(frameId, { imageUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div className="space-y-6 pb-12">
      <WorldPropagationBanner project={project} moduleId="lienzo" onNavigate={onNavigate} />
      {/* Header */}
      <div className="cinema-card flex flex-wrap items-end justify-between gap-4 rounded-2xl p-5 sm:p-6">
        <div>
          <p className="text-xs font-medium text-[#C4B5FD]">
            Cuadros conectados → Storyboard → Sala de cine
          </p>
          <h1 className="mt-1 font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO INFINITY
          </h1>
          <p className="mt-1 text-sm text-[#AEB7D1]">
            <span className="font-mono-num text-[#F7CC6B]">{project.frames.length}</span> cuadros guardados
            <span aria-hidden="true"> · </span>
            <span className="font-mono-num text-[#C4B5FD]">{formatDuration(totalSec)}</span> en secuencia
            <span aria-hidden="true"> · </span>
            <span className="font-mono-num text-[#7BE0B2]">{filteredRhythm.shotsPerMinute} planos/min ({filteredRhythm.avgShotSec} s/plano)</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {!batchRunning ? (
            <button
              type="button"
              disabled={pendingImageFrames.length === 0 || Boolean(generatingFrameId)}
              onClick={handleGenerateAllPending}
              className="btn-gold flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-45"
            >
              <Sparkles className="h-4 w-4" />
              {pendingImageFrames.length > 0
                ? `Generar todas las imágenes pendientes (${pendingImageFrames.length})`
                : 'Todas las imágenes listas'}
            </button>
          ) : (
            <button
              type="button"
              onClick={handleStopGeneration}
              className="flex min-h-[46px] items-center gap-2 rounded-xl border border-[#FCA5A5]/50 bg-[#3B1219] px-5 text-sm font-semibold text-[#FECACA]"
            >
              <Square className="h-4 w-4" />
              Detener ({batchProgress ? `${batchProgress.done} de ${batchProgress.total}` : '...'})
            </button>
          )}
          <button
            type="button"
            disabled={filteredFrames.length === 0}
            onClick={() => setPlayerOpen(true)}
            className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-40"
          >
            <Play className="h-4 w-4 text-[#F7CC6B]" />
            Vista Video
          </button>
          {onOpenEffectsLibrary && (
            <button
              type="button"
              onClick={() => onOpenEffectsLibrary()}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <Sparkles className="h-4 w-4 text-[#F7CC6B]" />
              Efectos
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('consistencia')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <ScanFace className="h-4 w-4 text-[#7BE0B2]" />
              Consistencia{consistency.discrepancies.length > 0 ? ` (${consistency.discrepancies.length})` : ''}
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('accion')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <Zap className="h-4 w-4 text-[#F7CC6B]" />
              Action / Ritmo
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('conexiones')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <GitBranch className="h-4 w-4 text-[#7BE0B2]" />
              Scene Connector{sceneContinuity.issues.length > 0 ? ` (${sceneContinuity.issues.length})` : ''}
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('recovery')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <HardDrive className="h-4 w-4 text-[#7BE0B2]" />
              Recovery{(project.recoveryErrors || []).filter((e) => e.status === 'pendiente').length > 0
                ? ` (${(project.recoveryErrors || []).filter((e) => e.status === 'pendiente').length})`
                : ''}
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('biblia')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <BookOpenText className="h-4 w-4 text-[#F7CC6B]" />
              Biblia
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('audio')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <Headphones className="h-4 w-4 text-[#C4B5FD]" />
              Audio / Voces
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('produccion')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <ListChecks className="h-4 w-4 text-[#7BE0B2]" />
              Tareas
            </button>
          )}
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('exportar')}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <Download className="h-4 w-4 text-[#F7CC6B]" />
              Exportar
            </button>
          )}
          <button
            type="button"
            onClick={() => addFrames(1)}
            className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-sm font-medium"
          >
            <Plus className="h-4 w-4 text-[#EAB44A]" />
            Agregar cuadro
          </button>
          <button
            type="button"
            onClick={() => addFrames(10)}
            className="flex min-h-[46px] items-center gap-2 rounded-xl border border-violet-300/[0.18] bg-white/[0.04] px-4 text-sm font-medium text-[#ECEFF6] transition-all hover:border-[#EAB44A]/50 hover:bg-white/[0.08] active:scale-95"
          >
            +10 cuadros
          </button>
        </div>
      </div>

      {/* Featured Vertical Episode 1 Banner */}
      {verticalEpisodeFrames.length > 0 && (
        <section className="cinema-card flex flex-col gap-4 rounded-2xl border-[#EAB44A]/35 bg-gradient-to-r from-[#131833]/95 via-[#0F1329]/95 to-[#1F170D]/90 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="h-28 w-16 shrink-0 overflow-hidden rounded-xl ring-1 ring-[#EAB44A]/50 sm:h-32 sm:w-[72px]">
            <StoryboardVisual
              imageUrl={verticalEpisodeFrames[0].imageUrl}
              alt={VERTICAL_EPISODE_TITLE}
              order={verticalEpisodeFrames[0].order}
              aspectClass="h-full w-full"
            />
          </div>
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="rounded-lg border border-[#EAB44A]/45 bg-[#EAB44A]/18 px-2.5 py-0.5 font-semibold text-[#FDE6A8]">
                Serie vertical 9:16
              </span>
              <span className="font-mono-num text-[#C4B5FD]">
                {verticalEpisodeFrames.length} cuadros · {formatDuration(verticalEpisodeDuration)} exacto
              </span>
              <span className="font-mono-num text-[#F7CC6B]">
                · Ritmo: {verticalEpisodeRhythm.shotsPerMinute} pl/min ({verticalEpisodeRhythm.avgShotSec} s/plano)
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-white sm:text-xl">
              {VERTICAL_EPISODE_TITLE}
            </h2>
            <p className="text-xs leading-relaxed text-[#C4CCE2]">
              Diálogos entre Narradora, Elian, Clara y Noah · 6 s por cuadro · Voces del navegador y música suave WebAudio (piano triste, violonchelo y campanas de agua).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-stretch">
            <button
              type="button"
              onClick={() => setEpisodePlayerOpen(true)}
              className="btn-gold flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl px-5 text-sm font-semibold"
            >
              <Play className="h-4 w-4" />
              Reproducir episodio {formatDuration(verticalEpisodeDuration)}
            </button>
            <button
              type="button"
              onClick={() =>
                setSequenceFilter((prev) =>
                  prev === VERTICAL_EPISODE_SEQUENCE ? 'all' : VERTICAL_EPISODE_SEQUENCE
                )
              }
              className="btn-violet flex min-h-[40px] items-center justify-center whitespace-nowrap rounded-xl px-4 text-xs font-semibold"
            >
              {sequenceFilter === VERTICAL_EPISODE_SEQUENCE
                ? 'Ver todos los cuadros'
                : `Filtrar sus ${verticalEpisodeFrames.length} cuadros`}
            </button>
          </div>
        </section>
      )}

      {/* Batch generation progress & honest Pollinations note */}
      <div className="space-y-2.5 rounded-2xl border border-[#34A876]/30 bg-[#0A141A]/90 px-4 py-3 text-xs text-[#D7F5E8]">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span>
            <strong className="text-[#7BE0B2]">Pollinations gratis (sin clave ni tarjeta):</strong>{' '}
            {POLLINATIONS_RATE_LIMIT_HONESTY_NOTE}
          </span>
          <span className="font-mono-num shrink-0 rounded-lg bg-[#0B0E1E] px-2.5 py-1 text-[11px] text-[#FDE6A8]">
            Semilla fija del proyecto: #{projectBaseSeed}
          </span>
        </div>
        <HideAiLogoSwitch />
        {cooldownSec > 0 && !batchRunning && !generatingFrameId && (
          <p className="font-mono-num text-[11px] font-semibold text-[#FDE6A8]">
            Siguiente imagen en {cooldownSec} s… (pausa automática para evitar avisos de límite)
          </p>
        )}
        {batchRunning && batchProgress && (
          <div className="space-y-1.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#FDE6A8]">
              <span className="inline-flex items-center gap-1.5 font-semibold">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                {countdownLabel
                  ? `${countdownLabel} · (${batchProgress.done} de ${batchProgress.total})`
                  : frameGenStatus ||
                    `Generando ${Math.min(batchProgress.done + 1, batchProgress.total)} de ${batchProgress.total} (${batchProgress.currentTitle})…`}
              </span>
              <span className="font-mono-num">
                {Math.round((batchProgress.done / Math.max(1, batchProgress.total)) * 100)}%
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.1]">
              <div
                className="h-full bg-gradient-to-r from-[#EAB44A] to-[#7BE0B2] transition-all duration-300"
                style={{ width: `${Math.round((batchProgress.done / Math.max(1, batchProgress.total)) * 100)}%` }}
              />
            </div>
          </div>
        )}
        {batchNotice && !batchRunning && (
          <p className="font-semibold text-[#FDE6A8]">{batchNotice}</p>
        )}
      </div>

      {/* Filters & View Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-violet-300/[0.12] pb-4">
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center rounded-xl border border-violet-300/[0.14] bg-[#0F1224] p-1">
            {(['all', 'pendiente', 'lista', 'aprobada'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-all ${
                  statusFilter === st
                    ? 'bg-gradient-to-r from-[#EAB44A]/25 to-violet-500/25 text-[#FBE1A0] shadow-inner'
                    : 'text-[#9EA7C2] hover:text-white'
                }`}
              >
                {st === 'all' ? 'Todos' : STATUS_META[st].label}
              </button>
            ))}
          </div>

          <select
            aria-label="Filtrar por secuencia"
            value={sequenceFilter}
            onChange={(e) => setSequenceFilter(e.target.value)}
            className="min-h-[44px] rounded-xl border border-violet-300/[0.14] bg-[#0F1224] px-3 text-xs text-[#ECEFF6]"
          >
            <option value="all" className="bg-[#0F1224]">Todas las secuencias</option>
            {sequences.map((seq) => (
              <option key={seq} value={seq} className="bg-[#0F1224]">{seq}</option>
            ))}
          </select>

          <button
            type="button"
            onClick={syncAllLocks}
            className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-violet-300/[0.14] bg-[#0F1224] px-3.5 text-xs text-[#D6DDF0] transition-colors hover:border-[#EAB44A]/50"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#EAB44A]" />
            Sincronizar Character Lock
          </button>
        </div>

        <div className="flex items-center rounded-xl border border-violet-300/[0.14] bg-[#0F1224] p-1">
          <button
            type="button"
            onClick={() => setViewMode('grid')}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
              viewMode === 'grid' ? 'bg-violet-500/25 text-white' : 'text-[#9EA7C2]'
            }`}
          >
            <LayoutGrid className="h-3.5 w-3.5" />
            Tablero
          </button>
          <button
            type="button"
            onClick={() => setViewMode('sequence')}
            className={`flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors ${
              viewMode === 'sequence' ? 'bg-violet-500/25 text-white' : 'text-[#9EA7C2]'
            }`}
          >
            <List className="h-3.5 w-3.5" />
            Secuencia
          </button>
        </div>
      </div>

      {lockNotice && (
        <p className="text-xs text-[#7BE0B2]">{lockNotice}</p>
      )}

      <p className="text-xs leading-relaxed text-[#8E96A6]">
        Sin límite práctico de cuadros dentro de NexoVerse Studio. Cada cuadro conserva su prompt
        listo con NEXO CHARACTER LOCK para generar imágenes o video con las herramientas externas
        que elijas y sus propios límites.
      </p>

      {filteredFrames.length === 0 ? (
        <div className="cinema-card rounded-2xl p-10 text-center">
          <Film className="mx-auto h-9 w-9 text-[#C4B5FD]" />
          <p className="mt-3 text-base font-medium text-white">No hay cuadros en este filtro</p>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setSequenceFilter('all');
            }}
            className="btn-violet mt-4 min-h-[44px] rounded-xl px-5 text-sm font-medium"
          >
            Ver todos los cuadros
          </button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-x-6 gap-y-7 md:grid-cols-2 xl:grid-cols-3">
          {filteredFrames.map((frame, visIdx) => {
            const globalIndex = project.frames.findIndex((f) => f.id === frame.id);
            const st = STATUS_META[frame.status];
            const charNames = (frame.characterIds || [])
              .map((id) => project.characters.find((c) => c.id === id))
              .filter(Boolean)
              .map((c) => c!.name.split(' ')[0]);
            const appliedFx = resolveActiveEffects(frame.effects || []);
            const hasNext = visIdx < filteredFrames.length - 1;

            return (
              <div key={frame.id} className="relative flex flex-col">
                <article className="cinema-card cinema-card-interactive flex flex-1 flex-col overflow-hidden rounded-2xl">
                  <div
                    className="relative cursor-pointer overflow-hidden"
                    onClick={() => setEditingFrameId(frame.id)}
                  >
                    <div
                      className="h-full w-full"
                      style={{ filter: appliedFx.filterCss }}
                    >
                      <StoryboardVisual
                        imageUrl={frame.imageUrl}
                        alt={frame.title}
                        order={frame.order}
                        shotType={frame.shotType}
                        paletteIndex={frame.paletteIndex}
                        aspectClass="aspect-video"
                      />
                    </div>
                    <EffectLayerRenderer effectIds={frame.effects || []} compact />
                    <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-lg bg-[#070914]/80 px-2.5 py-1 backdrop-blur-md ring-1 ring-[#EAB44A]/45">
                      <span className="font-mono-num text-xs font-semibold text-[#F7CC6B]">
                        #{String(frame.order).padStart(2, '0')}
                      </span>
                    </div>
                    <div className="pointer-events-none absolute right-3 top-3 rounded-lg bg-[#070914]/80 px-2 py-1 font-mono-num text-[11px] text-[#E6E8EE] backdrop-blur-md">
                      {frame.durationSec}s
                    </div>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate text-[#9EA7C2]">{frame.sequence}</span>
                      <span className={`font-semibold shrink-0 ${st.textClass}`}>{st.label}</span>
                    </div>

                    <h3 className="mt-1.5 font-display text-lg font-semibold text-white">
                      {frame.title}
                    </h3>
                    <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-[#AEB7D1]">
                      {frame.imageDescription}
                    </p>

                    <div className="mt-3 flex-1 space-y-1.5 text-xs text-[#9EA7C2]">
                      {charNames.length > 0 && (
                        <p className="flex items-center gap-1.5 text-[#F7CC6B]">
                          <Lock className="h-3 w-3 shrink-0" />
                          <span className="truncate">Character Lock: {charNames.join(', ')}</span>
                        </p>
                      )}
                      {(discrepanciesByFrame.get(frame.id) || 0) > 0 && (
                        <button
                          type="button"
                          onClick={() => onNavigate?.('consistencia')}
                          className="inline-flex items-center gap-1 rounded-md border border-[#EAB44A]/40 bg-[#EAB44A]/12 px-2 py-0.5 text-[11px] font-semibold text-[#FDE6A8] hover:bg-[#EAB44A]/20"
                        >
                          <AlertTriangle className="h-3 w-3" />
                          {discrepanciesByFrame.get(frame.id)} dif. con ficha maestra
                        </button>
                      )}
                      {appliedFx.all.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                          {appliedFx.all.slice(0, 3).map((eff) => (
                            <span
                              key={eff.id}
                              className="inline-flex items-center gap-1 rounded-md border border-violet-300/[0.2] bg-violet-500/15 px-2 py-0.5 text-[11px] text-[#E9D5FF]"
                            >
                              {eff.name}
                              <button
                                type="button"
                                aria-label={`Quitar efecto ${eff.name}`}
                                onClick={() => removeEffectFromFrame(frame.id, eff.id)}
                                className="hover:text-[#FCA5A5]"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </span>
                          ))}
                          {appliedFx.all.length > 3 && (
                            <span className="text-[11px] text-[#C4B5FD]">
                              +{appliedFx.all.length - 3} más
                            </span>
                          )}
                        </div>
                      )}
                      <p className="line-clamp-1">
                        <span className="text-[#E6E8EE]">Diálogo:</span> {frame.dialogue || 'Sin diálogo'}
                      </p>
                    </div>

                    {/* Luminous connection bar leading to next card */}
                    {hasNext && (
                      <div className="mt-3 flex items-center gap-2 pt-2">
                        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#EAB44A]" />
                        <div className="luminous-line h-[2px] flex-1 rounded-full" />
                        <span className="flex items-center gap-1 text-[11px] font-medium text-[#C4B5FD] whitespace-nowrap">
                          <Link2 className="h-3 w-3 text-[#EAB44A]" />
                          → #{String(filteredFrames[visIdx + 1].order).padStart(2, '0')}
                        </span>
                      </div>
                    )}

                    <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-violet-300/[0.1] pt-3">
                      <button
                        type="button"
                        onClick={() => setEditingFrameId(frame.id)}
                        className="btn-violet flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-[#EAB44A]" />
                        Editar
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyPrompt(frame)}
                        className="flex min-h-[40px] items-center gap-1.5 rounded-xl border border-violet-300/[0.14] bg-white/[0.03] px-3 text-xs text-[#D6DDF0] hover:border-[#EAB44A]/50"
                      >
                        {copiedId === frame.id ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-[#7BE0B2]" />
                            Copiado
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" />
                            Prompt
                          </>
                        )}
                      </button>
                      <button
                        type="button"
                        aria-label="Mover arriba"
                        disabled={globalIndex <= 0}
                        onClick={() => moveFrame(frame.id, -1)}
                        className="flex min-h-[40px] min-w-[34px] items-center justify-center rounded-xl border border-violet-300/[0.12] text-[#C8CFDC] disabled:opacity-25 hover:border-[#EAB44A]/40"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Mover abajo"
                        disabled={globalIndex >= project.frames.length - 1}
                        onClick={() => moveFrame(frame.id, 1)}
                        className="flex min-h-[40px] min-w-[34px] items-center justify-center rounded-xl border border-violet-300/[0.12] text-[#C8CFDC] disabled:opacity-25 hover:border-[#EAB44A]/40"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Duplicar cuadro"
                        onClick={() => duplicateFrame(frame)}
                        className="flex min-h-[40px] min-w-[34px] items-center justify-center rounded-xl border border-violet-300/[0.12] text-[#C8CFDC] hover:border-[#EAB44A]/40"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label="Borrar cuadro"
                        onClick={() => deleteFrame(frame.id)}
                        className="flex min-h-[40px] min-w-[34px] items-center justify-center rounded-xl border border-violet-300/[0.12] text-[#C8CFDC] hover:border-[#E05263]/60 hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </article>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="cinema-card divide-y divide-violet-300/[0.1] overflow-hidden rounded-2xl">
          {filteredFrames.map((frame, i) => {
            const st = STATUS_META[frame.status];
            return (
              <div
                key={frame.id}
                className="flex flex-col gap-4 p-4 transition-colors hover:bg-violet-500/[0.05] sm:flex-row sm:items-center"
              >
                <div className="w-full shrink-0 sm:w-44 overflow-hidden rounded-xl ring-1 ring-violet-300/[0.14]">
                  <StoryboardVisual
                    imageUrl={frame.imageUrl}
                    alt={frame.title}
                    order={frame.order}
                    shotType={frame.shotType}
                    paletteIndex={frame.paletteIndex}
                    aspectClass="aspect-video"
                  />
                </div>
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#9EA7C2]">
                    <span className="font-mono-num font-semibold text-[#F7CC6B]">
                      Cuadro #{String(frame.order).padStart(2, '0')}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{frame.sequence}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-num">{frame.durationSec} s</span>
                    <span aria-hidden="true">·</span>
                    <span className={`font-medium ${st.textClass}`}>{st.label}</span>
                    {i < filteredFrames.length - 1 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#C4B5FD]">→ #{String(filteredFrames[i + 1].order).padStart(2, '0')}</span>
                      </>
                    )}
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">{frame.title}</h3>
                  <p className="line-clamp-1 text-sm text-[#AEB7D1]">{frame.subtitles || frame.dialogue}</p>
                  <p className="line-clamp-1 text-xs text-[#8E96B0]">
                    Voz: {frame.voice} · Música: {frame.music}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingFrameId(frame.id)}
                    className="btn-violet min-h-[42px] rounded-xl px-4 text-xs font-semibold"
                  >
                    Editar
                  </button>
                  <button
                    type="button"
                    aria-label="Borrar cuadro"
                    onClick={() => deleteFrame(frame.id)}
                    className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-violet-300/[0.14] text-[#AEB7D1] transition-colors hover:border-[#E05263]/60 hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Frame Full Editor Modal (portaled above mobile nav) */}
      {editingFrame &&
        typeof document !== 'undefined' &&
        (() => {
          const isGenThis = generatingFrameId === editingFrame.id;
          const genErr = frameGenError[editingFrame.id];
          const dims = getFrameDimensions(editingFrame);
          const promptBuild = buildConsistentPollinationsPrompt(project, editingFrame);
          const frameSeedDisplay = projectBaseSeed + (editingFrame.imageAttempt || 0);
          const activeAspect = getFrameAspect(editingFrame);

          return createPortal(
            <div
              className="fixed inset-0 z-[115] flex items-end justify-center bg-[#04050C]/88 px-0 pt-4 pb-[calc(env(safe-area-inset-bottom,0px)+0.75rem)] sm:items-center sm:p-4 backdrop-blur-md"
              role="dialog"
              aria-modal="true"
              onClick={() => setEditingFrameId(null)}
            >
              <div
                className="cinema-card flex max-h-[calc(100dvh-1.5rem)] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl sm:rounded-2xl"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-center justify-between gap-4 border-b border-violet-300/[0.14] px-5 pt-5 pb-4 sm:px-6">
                  <div>
                    <p className="font-mono-num text-xs font-semibold text-[#F7CC6B]">
                      NEXO INFINITY · Cuadro #{String(editingFrame.order).padStart(2, '0')}
                    </p>
                    <h2 className="font-display text-xl font-semibold text-white">
                      Editor de cuadro, Pollinations y audio
                    </h2>
                  </div>
                  <button
                    type="button"
                    aria-label="Cerrar editor"
                    onClick={() => setEditingFrameId(null)}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-violet-300/[0.16] bg-[#0F1224] text-[#ECEFF6] hover:bg-violet-500/15"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="flex-1 space-y-5 overflow-y-auto px-5 py-5 sm:px-6">
                  <div className="overflow-hidden rounded-xl border border-violet-300/[0.18]">
                    <StoryboardVisual
                      imageUrl={editingFrame.imageUrl}
                      alt={editingFrame.title}
                      order={editingFrame.order}
                      shotType={editingFrame.shotType}
                      paletteIndex={editingFrame.paletteIndex}
                      aspectClass={activeAspect === '9:16' ? 'aspect-[9/16] max-h-[420px] mx-auto' : activeAspect === '1:1' ? 'aspect-square max-h-[380px] mx-auto' : 'aspect-video'}
                    />
                  </div>

                  {/* Pollinations Real Free Image Generation Controls */}
                  <div className="space-y-3 rounded-2xl border border-[#EAB44A]/35 bg-[#0D1124] p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-[#FDE6A8]">
                        Tamaño: {dims.width}×{dims.height} ({dims.aspectLabel})
                      </span>
                      <span className="font-mono-num text-[#7BE0B2]">
                        Semilla: #{editingFrame.imageSeed ?? frameSeedDisplay}
                        {(editingFrame.imageAttempt || 0) > 0
                          ? ` (versión +${editingFrame.imageAttempt})`
                          : ' (base fija)'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {(['16:9', '9:16', '1:1'] as const).map((fmt) => (
                        <button
                          key={fmt}
                          type="button"
                          onClick={() => updateFrame(editingFrame.id, { imageAspect: fmt })}
                          className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold ${
                            activeAspect === fmt
                              ? 'border-[#EAB44A]/70 bg-[#EAB44A]/20 text-[#FDE6A8]'
                              : 'border-white/[0.12] bg-[#080B18] text-[#AEB7D1] hover:text-white'
                          }`}
                        >
                          {fmt} {fmt === '16:9' ? '(1024×576)' : fmt === '9:16' ? '(576×1024)' : '(1024×1024)'}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={Boolean(generatingFrameId) || batchRunning}
                        onClick={() => handleGenerateSingleFrame(editingFrame, Boolean(editingFrame.imageUrl))}
                        className="btn-gold flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl px-5 text-sm font-bold disabled:opacity-55 sm:flex-none"
                      >
                        {isGenThis ? (
                          <>
                            <Loader2 className="h-4 w-4 animate-spin" />
                            {countdownLabel || 'Generando imagen… puede tardar'}
                          </>
                        ) : cooldownSec > 0 ? (
                          <>
                            <RefreshCw className="h-4 w-4" />
                            Siguiente imagen en {cooldownSec} s…
                          </>
                        ) : editingFrame.imageUrl ? (
                          <>
                            <RefreshCw className="h-4 w-4" />
                            Regenerar / Otra versión
                          </>
                        ) : (
                          <>
                            <Sparkles className="h-4 w-4" />
                            🎨 Generar imagen
                          </>
                        )}
                      </button>

                      {isGenThis && (
                        <button
                          type="button"
                          onClick={handleStopGeneration}
                          className="flex min-h-[48px] items-center gap-2 rounded-xl border border-[#FCA5A5]/50 bg-[#3B1219] px-4 text-xs font-semibold text-[#FECACA]"
                        >
                          <Square className="h-3.5 w-3.5" />
                          Detener
                        </button>
                      )}

                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={(e) => handleImageUpload(e, editingFrame.id)}
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="btn-violet flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
                      >
                        <Upload className="h-4 w-4 text-[#F7CC6B]" />
                        Subir imagen
                      </button>
                      {editingFrame.imageUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateFrame(editingFrame.id, {
                              imageUrl: undefined,
                              imageSeed: undefined,
                              imageFinalPrompt: undefined,
                            })
                          }
                          className="min-h-[44px] rounded-xl border border-violet-300/[0.16] px-3 text-xs text-[#C4CCE2] hover:border-[#E05263]/50 hover:text-[#FCA5A5]"
                        >
                          Quitar imagen
                        </button>
                      )}
                    </div>

                    {isGenThis && frameGenStatus && (
                      <p className="rounded-xl border border-[#EAB44A]/35 bg-[#1B1609]/85 px-3 py-2 text-xs text-[#FDE6A8]">
                        {frameGenStatus}
                      </p>
                    )}

                    {genErr && (
                      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-rose-400/45 bg-rose-950/60 p-3 text-xs text-rose-100">
                        <span className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                          <span>{genErr}</span>
                        </span>
                        <button
                          type="button"
                          disabled={Boolean(generatingFrameId) || batchRunning}
                          onClick={() => handleGenerateSingleFrame(editingFrame, false)}
                          className="rounded-lg border border-rose-300/45 bg-rose-500/20 px-3 py-1.5 font-semibold text-white hover:bg-rose-500/35 disabled:opacity-50"
                        >
                          {cooldownSec > 0 ? `Esperar ${cooldownSec} s` : 'Reintentar'}
                        </button>
                      </div>
                    )}

                    {/* Collapsible consistency prompt inspector */}
                    <div className="rounded-xl border border-violet-300/[0.18] bg-[#080B18]/85">
                      <button
                        type="button"
                        onClick={() => setShowConsistencyPrompt((s) => !s)}
                        className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-semibold text-[#C4B5FD] hover:text-white"
                      >
                        <span>Ver prompt de consistencia</span>
                        {showConsistencyPrompt ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                      {showConsistencyPrompt && (
                        <div className="space-y-2 border-t border-violet-300/[0.12] px-3.5 py-3 text-[11px] leading-relaxed text-[#C4CCE2]">
                          <p><strong className="text-[#F7CC6B]">a) Estilo fijo:</strong> {promptBuild.sections.styleLock}</p>
                          <p><strong className="text-[#7BE0B2]">b) Personajes:</strong> {promptBuild.sections.characterLock}</p>
                          <p><strong className="text-[#93C5FD]">c) Mundo:</strong> {promptBuild.sections.worldLock}</p>
                          <p><strong className="text-[#E9D5FF]">d) Acción del cuadro:</strong> {promptBuild.sections.frameAction}</p>
                        </div>
                      )}
                    </div>

                    <HideAiLogoSwitch />

                    <p className="text-[11px] text-[#9EA7C2]">
                      {POLLINATIONS_HONESTY_NOTE}
                    </p>
                  </div>

              {/* Character Lock Assigner */}
              <div className="space-y-2 rounded-xl border border-[#EAB44A]/30 bg-gradient-to-br from-violet-950/40 via-[#0C0F20] to-[#1A150E]/60 p-4">
                <div className="flex items-center gap-2 text-xs font-semibold text-[#F7CC6B]">
                  <Lock className="h-3.5 w-3.5" />
                  Personajes presentes en este cuadro (NEXO CHARACTER LOCK)
                </div>
                <p className="text-[11px] text-[#AEB7D1]">
                  Toca los personajes que aparecen en la toma para insertar automáticamente sus rasgos fijos en el prompt.
                </p>
                <div className="flex flex-wrap gap-2 pt-1">
                  {project.characters.map((ch) => {
                    const selected = (editingFrame.characterIds || []).includes(ch.id);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleCharacterInFrame(editingFrame, ch.id)}
                        className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-medium transition-all ${
                          selected
                            ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/20 to-violet-500/20 text-[#FBE1A0]'
                            : 'border-violet-300/[0.14] bg-[#0F1224] text-[#C4CCE2] hover:border-violet-300/35'
                        }`}
                      >
                        {ch.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Applied Effects Manager */}
              <div className="space-y-2.5 rounded-xl border border-violet-300/[0.2] bg-[#080B18]/85 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#C4B5FD]">
                    <Sparkles className="h-3.5 w-3.5 text-[#F7CC6B]" />
                    Efectos aplicados a este cuadro ({(editingFrame.effects || []).length})
                  </div>
                  {onOpenEffectsLibrary && (
                    <button
                      type="button"
                      onClick={() => {
                        const id = editingFrame.id;
                        setEditingFrameId(null);
                        onOpenEffectsLibrary(id);
                      }}
                      className="btn-violet min-h-[36px] rounded-lg px-3 text-xs font-semibold"
                    >
                      Abrir Biblioteca de Efectos
                    </button>
                  )}
                </div>
                {(editingFrame.effects || []).length === 0 ? (
                  <p className="text-xs text-[#9EA7C2]">
                    Aún no tiene efectos. Abre la Biblioteca para añadir lluvia, filtros, transiciones o cámara gratis.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(editingFrame.effects || []).map((effId) => {
                      const eff = getEffectById(effId);
                      if (!eff) return null;
                      return (
                        <span
                          key={effId}
                          className="inline-flex items-center gap-2 rounded-xl border border-violet-300/[0.24] bg-violet-500/15 px-3 py-1.5 text-xs font-medium text-white"
                        >
                          <span>{eff.name}</span>
                          <button
                            type="button"
                            aria-label={`Quitar ${eff.name}`}
                            onClick={() => removeEffectFromFrame(editingFrame.id, effId)}
                            className="flex h-5 w-5 items-center justify-center rounded-md bg-white/[0.08] text-[#FCA5A5] hover:bg-[#E05263]/30"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </span>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs text-[#98A2B3]">Título del cuadro</label>
                  <input
                    value={editingFrame.title}
                    onChange={(e) => updateFrame(editingFrame.id, { title: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#98A2B3]">Secuencia / Episodio</label>
                  <input
                    value={editingFrame.sequence}
                    onChange={(e) => updateFrame(editingFrame.id, { sequence: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#98A2B3]">Tipo de plano</label>
                  <input
                    value={editingFrame.shotType}
                    onChange={(e) => updateFrame(editingFrame.id, { shotType: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-xs text-[#98A2B3]">Duración (seg)</label>
                    <input
                      type="number"
                      min={1}
                      max={120}
                      value={editingFrame.durationSec}
                      onChange={(e) => updateFrame(editingFrame.id, { durationSec: Math.max(1, Number(e.target.value) || 5) })}
                      className="font-mono-num min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-xs text-[#98A2B3]">Estado</label>
                    <select
                      value={editingFrame.status}
                      onChange={(e) => updateFrame(editingFrame.id, { status: e.target.value as FrameStatus })}
                      className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-2.5 text-sm text-[#F4F1EA]"
                    >
                      <option value="pendiente">Pendiente</option>
                      <option value="lista">Lista</option>
                      <option value="aprobada">Aprobada</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#98A2B3]">Descripción de la imagen</label>
                <textarea
                  rows={2}
                  value={editingFrame.imageDescription}
                  onChange={(e) => updateFrame(editingFrame.id, { imageDescription: e.target.value })}
                  className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] p-3 text-sm text-[#E6E8EE]"
                />
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-medium text-[#E5A93B]">
                    Prompt listo para generar imagen (incluye CHARACTER LOCK)
                  </label>
                  <button
                    type="button"
                    onClick={() => handleCopyPrompt(editingFrame)}
                    className="flex items-center gap-1 text-xs text-[#E5A93B] hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedId === editingFrame.id ? 'Copiado' : 'Copiar prompt'}
                  </button>
                </div>
                <textarea
                  rows={4}
                  value={editingFrame.imagePrompt}
                  onChange={(e) => updateFrame(editingFrame.id, { imagePrompt: e.target.value })}
                  className="w-full rounded-lg border border-[#E5A93B]/30 bg-[#0B0D12] p-3 text-xs leading-relaxed text-[#E6E8EE]"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <label className="text-xs text-[#98A2B3]">Diálogo</label>
                  <textarea
                    rows={2}
                    value={editingFrame.dialogue}
                    onChange={(e) => updateFrame(editingFrame.id, { dialogue: e.target.value })}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] p-2.5 text-sm text-[#E6E8EE]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#98A2B3]">Subtítulos en video</label>
                  <textarea
                    rows={2}
                    value={editingFrame.subtitles}
                    onChange={(e) => updateFrame(editingFrame.id, { subtitles: e.target.value })}
                    className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] p-2.5 text-sm text-[#E6E8EE]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#98A2B3]">Voz / Interpretación</label>
                  <input
                    value={editingFrame.voice}
                    onChange={(e) => updateFrame(editingFrame.id, { voice: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3 text-sm text-[#E6E8EE]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[#98A2B3]">Música / Sonido</label>
                  <input
                    value={editingFrame.music}
                    onChange={(e) => updateFrame(editingFrame.id, { music: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3 text-sm text-[#E6E8EE]"
                  />
                </div>
                <div className="space-y-1 sm:col-span-2">
                  <label className="text-xs text-[#98A2B3]">Efectos de sonido (SFX)</label>
                  <input
                    value={editingFrame.sfx}
                    onChange={(e) => updateFrame(editingFrame.id, { sfx: e.target.value })}
                    className="min-h-[42px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3 text-sm text-[#E6E8EE]"
                  />
                </div>
              </div>

                </div>

                <div className="sticky bottom-0 z-10 flex justify-end gap-2 border-t border-violet-300/[0.18] bg-[#0B0E1E]/98 px-5 py-4 pb-[calc(env(safe-area-inset-bottom,0px)+1rem)] sm:px-6 sm:pb-4">
                  <button
                    type="button"
                    onClick={() => setEditingFrameId(null)}
                    className="btn-gold min-h-[46px] rounded-xl px-6 text-sm font-semibold"
                  >
                    Listo, guardar
                  </button>
                </div>
              </div>
            </div>,
            document.body
          );
        })()}

      <VideoPlayerModal
        open={isPlayerVisible}
        frames={episodePlayerOpen ? verticalEpisodeFrames : filteredFrames}
        projectTitle={project.title}
        musicStyle={project.universe.musicStyle}
        initialAspectMode={episodePlayerOpen ? '9:16' : '16:9'}
        autoStartAudio={episodePlayerOpen}
        episodeTitle={episodePlayerOpen ? VERTICAL_EPISODE_TITLE : undefined}
        onClose={() => {
          setPlayerOpen(false);
          setEpisodePlayerOpen(false);
          if (onCloseExternalVideo) onCloseExternalVideo();
        }}
      />
    </div>
  );
}
