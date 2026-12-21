import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clapperboard,
  Download,
  Film,
  Layers,
  ListChecks,
  Lock,
  Pause,
  Play,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Subtitles,
  Trash2,
  Upload,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
  CINEMA_HONESTY_NOTE,
  CanvasFrame,
  CharacterPerformance,
  CinemaMotionType,
  CinemaOutputType,
  CinemaSceneStatus,
  CinemaTransitionType,
  NavSection,
  NexoProject,
} from '../types';
import {
  CINEMA_MOTION_OPTIONS,
  CINEMA_SCENE_STATUS_OPTIONS,
  CINEMA_TRANSITION_OPTIONS,
  OUTPUT_TYPE_META,
  buildExportPackage,
  buildSrtFromFrames,
  buildTimedSubtitles,
  detectBrowserVideoExportSupport,
  enqueueCinemaRequest,
  formatTimelineClock,
  getMotionClass,
  getTransitionClass,
  recordLocalAnimationVideo,
} from '../lib/cinemaTools';
import {
  checkSpanishSpeechSupport,
  getSpanishVoices,
  getVoiceProfileForSpeaker,
  pickVoiceForCharacter,
  UnderwaterMusicEngine,
} from '../lib/episodeAudio';
import { getEffectById } from '../data/effectsLibrary';
import { analyzeProjectConsistency, getOrInitMasterSheet } from '../lib/characterConsistency';
import { computeVisualRhythm } from '../lib/actionDirector';
import { analyzeSceneConnections } from '../lib/sceneConnector';
import { downloadTextFile, safeSlug } from '../lib/exportUtils';
import { formatDuration } from '../lib/storyGenerator';
import { StoryboardVisual } from '../components/StoryboardVisual';
import { HideAiLogoSwitch } from '../components/HideAiLogoSwitch';

type CinemaTab = 'sala' | 'performance' | 'voces_srt' | 'ficha_cola';

interface NexoCinemaViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

const DEFAULT_PERF: CharacterPerformance = {
  emotion: '',
  expression: '',
  movement: '',
  gaze: '',
  gestures: '',
};

export function NexoCinemaView({
  project,
  onUpdateProject,
  onNavigate,
}: NexoCinemaViewProps) {
  const sequences = useMemo(() => {
    const list: string[] = [];
    for (const f of project.frames) {
      if (f.sequence && !list.includes(f.sequence)) list.push(f.sequence);
    }
    return list;
  }, [project.frames]);

  const [tab, setTab] = useState<CinemaTab>('sala');
  const [selectedSeq, setSelectedSeq] = useState<string>('ALL');
  const [aspectMode, setAspectMode] = useState<'16:9' | '9:16'>('16:9');
  const [frameIndex, setFrameIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Separate volume tracks (0 - 100)
  const [voiceVol, setVoiceVol] = useState(90);
  const [musicVol, setMusicVol] = useState(65);
  const [sfxVol, setSfxVol] = useState(50);
  const [voiceOn, setVoiceOn] = useState(true);
  const [musicOn, setMusicOn] = useState(true);

  // Per-frame uploaded audio (in-session object URLs, never uploaded externally)
  const [frameAudioUrls, setFrameAudioUrls] = useState<Record<string, string>>({});
  const audioInputRef = useRef<HTMLInputElement | null>(null);
  const audioPlayerRef = useRef<HTMLAudioElement | null>(null);
  const musicRef = useRef<UnderwaterMusicEngine | null>(null);

  // Local video export state
  const [exporting, setExporting] = useState(false);
  const [exportPct, setExportPct] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  const speechInfo = useMemo(() => checkSpanishSpeechSupport(), []);
  const videoSupport = useMemo(() => detectBrowserVideoExportSupport(), []);

  const visibleFrames = useMemo(() => {
    const base =
      selectedSeq === 'ALL'
        ? project.frames
        : project.frames.filter((f) => f.sequence === selectedSeq);
    return [...base].sort((a, b) => a.order - b.order);
  }, [project.frames, selectedSeq]);

  const currentFrame: CanvasFrame | undefined =
    visibleFrames[Math.min(frameIndex, Math.max(0, visibleFrames.length - 1))];
  const totalSec = visibleFrames.reduce((sum, f) => sum + (Number(f.durationSec) || 6), 0);
  const visibleRhythm = useMemo(() => computeVisualRhythm(visibleFrames), [visibleFrames]);
  const sceneContinuity = useMemo(() => analyzeSceneConnections(project), [project]);

  const timedSubs = useMemo(() => buildTimedSubtitles(visibleFrames), [visibleFrames]);
  const srtPreview = useMemo(() => buildSrtFromFrames(visibleFrames), [visibleFrames]);

  const stopAllAudio = () => {
    if (musicRef.current) {
      musicRef.current.stop();
      musicRef.current = null;
    }
    if (audioPlayerRef.current) {
      audioPlayerRef.current.pause();
    }
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  };

  useEffect(() => {
    return () => {
      stopAllAudio();
      Object.values(frameAudioUrls).forEach((url) => URL.revokeObjectURL(url));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    setFrameIndex(0);
    setPlaying(false);
    stopAllAudio();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selectedSeq, project.id]);

  // Speak or play uploaded frame audio when playing
  useEffect(() => {
    if (!playing || !currentFrame || !voiceOn) return;
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    const customUrl = frameAudioUrls[currentFrame.id];
    if (customUrl && audioPlayerRef.current) {
      audioPlayerRef.current.src = customUrl;
      audioPlayerRef.current.volume = Math.max(0, Math.min(1, voiceVol / 100));
      void audioPlayerRef.current.play().catch(() => {
        /* ignore autoplay rejection */
      });
      return;
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const rawText = currentFrame.subtitles || currentFrame.dialogue || currentFrame.title;
    if (!rawText.trim()) return;

    const speaker = currentFrame.speaker || 'Narradora';
    const profile = getVoiceProfileForSpeaker(speaker);
    const savedChar = project.characters.find((c) =>
      speaker.toLowerCase().includes(c.name.toLowerCase())
    );
    const customVoice = savedChar ? project.characterVoiceSettings?.[savedChar.id] : undefined;
    const chosen = pickVoiceForCharacter(profile, getSpanishVoices());

    const utter = new SpeechSynthesisUtterance(rawText);
    utter.lang = 'es-ES';
    utter.pitch = customVoice?.pitch ?? profile.pitch;
    utter.rate = customVoice?.rate ?? profile.rate;
    utter.volume = Math.max(0, Math.min(1, voiceVol / 100));
    if (chosen) utter.voice = chosen;
    window.speechSynthesis.speak(utter);
  }, [playing, frameIndex, currentFrame, voiceOn, voiceVol, frameAudioUrls, project.characters, project.characterVoiceSettings]);

  // Auto-advance frames according to durationSec
  useEffect(() => {
    if (!playing || !currentFrame) return;
    const ms = Math.max(2000, (Number(currentFrame.durationSec) || 6) * 1000);
    const timer = window.setTimeout(() => {
      if (frameIndex + 1 < visibleFrames.length) {
        setFrameIndex((i) => i + 1);
      } else {
        setPlaying(false);
        stopAllAudio();
      }
    }, ms);
    return () => window.clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, frameIndex, visibleFrames.length, currentFrame]);

  const updateFrame = (frameId: string, patch: Partial<CanvasFrame>) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      frames: p.frames.map((f) => (f.id === frameId ? { ...f, ...patch } : f)),
    }));
  };

  const updatePerformance = (frameId: string, patch: Partial<CharacterPerformance>) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      frames: p.frames.map((f) =>
        f.id === frameId
          ? {
              ...f,
              performance: { ...DEFAULT_PERF, ...(f.performance || {}), ...patch },
            }
          : f
      ),
    }));
  };

  const updateCharVoice = (charId: string, pitch: number, rate: number) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characterVoiceSettings: {
        ...(p.characterVoiceSettings || {}),
        [charId]: { pitch, rate },
      },
    }));
  };

  const togglePlay = () => {
    if (visibleFrames.length === 0) return;
    if (playing) {
      setPlaying(false);
      stopAllAudio();
    } else {
      if (frameIndex >= visibleFrames.length - 1) setFrameIndex(0);
      if (musicOn && musicVol > 0) {
        const eng = new UnderwaterMusicEngine();
        eng.start();
        musicRef.current = eng;
      }
      setPlaying(true);
    }
  };

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    if (playing) {
      if (next && !musicRef.current) {
        const eng = new UnderwaterMusicEngine();
        eng.start();
        musicRef.current = eng;
      } else if (!next && musicRef.current) {
        musicRef.current.stop();
        musicRef.current = null;
      }
    }
  };

  const handleUploadFrameAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !currentFrame) return;
    const prevUrl = frameAudioUrls[currentFrame.id];
    if (prevUrl) URL.revokeObjectURL(prevUrl);
    const url = URL.createObjectURL(file);
    setFrameAudioUrls((prev) => ({ ...prev, [currentFrame.id]: url }));
    updateFrame(currentFrame.id, { uploadedAudioName: file.name });
    setNotice(`Audio «${file.name}» asignado al cuadro #${currentFrame.order} (guardado localmente en sesión).`);
    e.target.value = '';
  };

  const testCharVoice = (charId: string, charName: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setNotice('Tu navegador no soporta síntesis de voz local.');
      return;
    }
    window.speechSynthesis.cancel();
    const profile = getVoiceProfileForSpeaker(charName);
    const saved = project.characterVoiceSettings?.[charId];
    const chosen = pickVoiceForCharacter(profile, getSpanishVoices());
    const utter = new SpeechSynthesisUtterance(
      `Hola, soy ${charName}. Probando tono y velocidad de mi voz en ${project.title}.`
    );
    utter.lang = 'es-ES';
    utter.pitch = saved?.pitch ?? profile.pitch;
    utter.rate = saved?.rate ?? profile.rate;
    utter.volume = Math.max(0, Math.min(1, voiceVol / 100));
    if (chosen) utter.voice = chosen;
    window.speechSynthesis.speak(utter);
  };

  const handleEnqueue = (frame: CanvasFrame, outputType: CinemaOutputType) => {
    const res = enqueueCinemaRequest(project.cinemaQueue || [], frame, outputType);
    if (res.added) {
      onUpdateProject((p) => ({
        ...p,
        updatedAt: new Date().toISOString(),
        cinemaQueue: res.queue,
      }));
    }
    setNotice(res.reason);
  };

  const removeQueueItem = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      cinemaQueue: (p.cinemaQueue || []).filter((q) => q.id !== id),
    }));
  };

  const handleExportLocalVideo = async () => {
    if (!videoSupport.supported || visibleFrames.length === 0 || exporting) return;
    setExporting(true);
    setExportPct(0);
    setNotice(null);
    try {
      const dims = aspectMode === '9:16' ? { width: 540, height: 960 } : { width: 960, height: 540 };
      const res = await recordLocalAnimationVideo(visibleFrames, {
        ...dims,
        onProgress: setExportPct,
      });
      const url = URL.createObjectURL(res.blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${safeSlug(project.title)}-animacion-local.${res.extension}`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.setTimeout(() => URL.revokeObjectURL(url), 4000);
      setNotice(
        `Exportado como animación local real en formato .${res.extension.toUpperCase()}. No contiene video generado por IA.`
      );
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'No se pudo exportar el video en este navegador.');
    } finally {
      setExporting(false);
    }
  };

  const downloadPackageFile = (kind: 'project' | 'script' | 'srt' | 'csv' | 'all') => {
    const pkg = buildExportPackage(project, visibleFrames);
    const slug = safeSlug(project.title);
    if (kind === 'project' || kind === 'all') {
      downloadTextFile(`${slug}-proyecto.json`, pkg.projectJson, 'application/json;charset=utf-8');
    }
    if (kind === 'script' || kind === 'all') {
      downloadTextFile(`${slug}-guion-performance.txt`, pkg.scriptTxt, 'text/plain;charset=utf-8');
    }
    if (kind === 'srt' || kind === 'all') {
      downloadTextFile(`${slug}-subtitulos.srt`, pkg.subtitlesSrt, 'text/plain;charset=utf-8');
    }
    if (kind === 'csv' || kind === 'all') {
      downloadTextFile(`${slug}-lista-produccion.csv`, pkg.productionCsv, 'text/csv;charset=utf-8');
    }
    setNotice(
      kind === 'all'
        ? 'Paquete completo descargado: proyecto (.json), guion (.txt), subtítulos (.srt) y lista de producción (.csv).'
        : 'Archivo descargado correctamente en tu dispositivo.'
    );
  };

  const currentOutputType: CinemaOutputType = currentFrame?.cinemaOutputType || 'animacion_local';
  const currentChars = useMemo(() => {
    if (!currentFrame) return [];
    const byId = project.characters.filter((c) => currentFrame.characterIds?.includes(c.id));
    return byId.length > 0 ? byId : project.characters;
  }, [currentFrame, project.characters]);

  const queue = project.cinemaQueue || [];
  const activeEffects = (currentFrame?.effects || []).map((id) => getEffectById(id)).filter(Boolean);
  const consistencyInfo = useMemo(() => analyzeProjectConsistency(project), [project]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <audio ref={audioPlayerRef} className="hidden" />
      <input
        ref={audioInputRef}
        type="file"
        accept="audio/*"
        className="hidden"
        onChange={handleUploadFrameAudio}
      />

      {/* Header */}
      <div className="cinema-card space-y-4 rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
            <Clapperboard className="h-4 w-4" />
            NEXO CINEMA · Modo local sin pago
          </div>
          <button
            type="button"
            onClick={() => onNavigate('modelos')}
            className="text-xs font-semibold text-[#93C5FD] underline underline-offset-2"
          >
            Ver estado real en MODEL BRIDGE
          </button>
        </div>

        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          NEXO CINEMA
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
          Etiquetado honesto para «{project.title}»: elige y revisa qué es animación local, qué es
          montaje de clips y qué requiere Video IA real (actualmente sin acceso gratuito confirmado).
        </p>

        {/* Honest 3-type cards */}
        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {(['animacion_local', 'montaje_clips', 'video_ia_real'] as CinemaOutputType[]).map((type) => {
            const meta = OUTPUT_TYPE_META[type];
            return (
              <div
                key={type}
                className={`rounded-xl border p-3.5 text-xs space-y-1.5 ${meta.badgeClass}`}
              >
                <div className="flex items-center justify-between gap-2 font-semibold">
                  <span>{meta.label}</span>
                  <span>{meta.availableNow ? 'Disponible' : 'No conectado'}</span>
                </div>
                <p className="opacity-90 leading-relaxed">{meta.honestDescription}</p>
              </div>
            );
          })}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl border border-violet-300/[0.18] bg-[#080B18]/80 px-3.5 py-2.5 text-xs text-[#C4CCE2]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
          <span>{CINEMA_HONESTY_NOTE}</span>
        </div>
      </div>

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            { id: 'sala', label: 'Sala y Multipista', icon: Film },
            { id: 'performance', label: 'Performance & Lock', icon: Users },
            { id: 'voces_srt', label: 'Voces y SRT', icon: Subtitles },
            { id: 'ficha_cola', label: 'Ficha, Cola y Paquete', icon: ListChecks },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all sm:text-sm ${
                active
                  ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/22 to-violet-500/20 text-[#FBE1A0]'
                  : 'border-violet-300/[0.14] bg-[#0B0E1E] text-[#C4CCE2] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {notice && (
        <div className="rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 px-4 py-3 text-sm text-[#D7F5E8]">
          {notice}
        </div>
      )}

      {/* Sequence & Aspect Selector */}
      <div className="cinema-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar secuencia"
            value={selectedSeq}
            onChange={(e) => setSelectedSeq(e.target.value)}
            className="min-h-[42px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
          >
            <option value="ALL">Todo el proyecto ({project.frames.length} cuadros)</option>
            {sequences.map((seq) => (
              <option key={seq} value={seq}>
                {seq}
              </option>
            ))}
          </select>

          <div className="flex rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-1">
            {(['16:9', '9:16'] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setAspectMode(mode)}
                className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold ${
                  aspectMode === mode ? 'bg-[#EAB44A] text-[#0B0D12]' : 'text-[#AEB7D1]'
                }`}
              >
                {mode === '16:9' ? 'Horizontal 16:9' : 'Vertical 9:16'}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono-num text-xs text-[#F7CC6B]">
            Duración: {formatDuration(totalSec)} · {visibleFrames.length} cuadros · {visibleRhythm.shotsPerMinute} pl/min ({visibleRhythm.avgShotSec} s/plano)
          </span>
          <button
            type="button"
            onClick={() => onNavigate('accion')}
            className="text-xs font-semibold text-[#C4B5FD] underline underline-offset-2"
          >
            Action Director
          </button>
          <button
            type="button"
            onClick={() => onNavigate('conexiones')}
            className="text-xs font-semibold text-[#7BE0B2] underline underline-offset-2"
          >
            Scene Connector{sceneContinuity.issues.length > 0 ? ` (${sceneContinuity.issues.length} aviso${sceneContinuity.issues.length === 1 ? '' : 's'})` : ''}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('biblia')}
            className="text-xs font-semibold text-[#F7CC6B] underline underline-offset-2"
          >
            Biblia
          </button>
          <button
            type="button"
            onClick={() => onNavigate('audio')}
            className="text-xs font-semibold text-[#C4B5FD] underline underline-offset-2"
          >
            Audio Director
          </button>
          <button
            type="button"
            onClick={() => onNavigate('exportar')}
            className="text-xs font-semibold text-[#7BE0B2] underline underline-offset-2"
          >
            Export Master
          </button>
        </div>
      </div>

      {/* TAB 1: SALA Y MULTIPISTA */}
      {tab === 'sala' && currentFrame && (
        <div className="space-y-6">
          <section className="cinema-card space-y-5 rounded-3xl p-4 sm:p-6">
            <div className="flex justify-center">
              <div
                className={`relative overflow-hidden rounded-2xl border border-violet-300/[0.25] bg-black shadow-2xl ${
                  aspectMode === '9:16'
                    ? 'w-full max-w-[340px] aspect-[9/16]'
                    : 'w-full aspect-video'
                } ${getTransitionClass(currentFrame.cinemaTransition)}`}
              >
                <div className={`h-full w-full ${getMotionClass(currentFrame.cinemaMotion, playing)}`}>
                  <StoryboardVisual
                    imageUrl={currentFrame.imageUrl}
                    alt={currentFrame.title}
                    order={currentFrame.order}
                    shotType={currentFrame.shotType}
                    paletteIndex={currentFrame.paletteIndex}
                    aspectClass="h-full w-full"
                  />
                </div>

                <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
                  <span className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold backdrop-blur ${OUTPUT_TYPE_META[currentOutputType].badgeClass}`}>
                    {OUTPUT_TYPE_META[currentOutputType].shortLabel}
                  </span>
                  <span className="rounded-lg bg-black/70 px-2.5 py-1 font-mono-num text-[11px] text-[#FBE1A0]">
                    #{currentFrame.order} · {currentFrame.durationSec}s
                  </span>
                </div>

                {activeEffects.length > 0 && (
                  <div className="pointer-events-none absolute right-3 top-3 flex max-w-[45%] flex-wrap justify-end gap-1">
                    {activeEffects.slice(0, 3).map((ef) => (
                      <span
                        key={ef!.id}
                        className="rounded-lg bg-violet-950/80 px-2 py-0.5 text-[10px] font-medium text-[#E4DCFF]"
                      >
                        {ef!.name}
                      </span>
                    ))}
                  </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 space-y-1 bg-gradient-to-t from-black/95 via-black/65 to-transparent p-4 text-center sm:p-6">
                  {currentFrame.speaker && (
                    <p className="text-xs font-semibold text-[#F7CC6B]">{currentFrame.speaker}</p>
                  )}
                  <p className="text-sm font-medium leading-snug text-white drop-shadow sm:text-lg">
                    {currentFrame.subtitles || currentFrame.dialogue || currentFrame.title}
                  </p>
                </div>
              </div>
            </div>

            {/* Playback Buttons */}
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                aria-label="Cuadro anterior"
                onClick={() => setFrameIndex((i) => Math.max(0, i - 1))}
                disabled={frameIndex <= 0}
                className="btn-violet flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl disabled:opacity-35"
              >
                <SkipBack className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={togglePlay}
                className="btn-gold flex min-h-[52px] items-center gap-2 rounded-2xl px-8 text-base font-bold"
              >
                {playing ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5" />}
                {playing ? 'Pausar' : 'Vista previa'}
              </button>
              <button
                type="button"
                aria-label="Siguiente cuadro"
                onClick={() => setFrameIndex((i) => Math.min(visibleFrames.length - 1, i + 1))}
                disabled={frameIndex >= visibleFrames.length - 1}
                className="btn-violet flex min-h-[48px] min-w-[48px] items-center justify-center rounded-xl disabled:opacity-35"
              >
                <SkipForward className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={toggleMusic}
                className={`flex min-h-[48px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold ${
                  musicOn
                    ? 'border-[#34A876]/50 bg-[#34A876]/18 text-[#7BE0B2]'
                    : 'border-white/[0.14] bg-[#0B0E1E] text-[#9EA7C2]'
                }`}
              >
                {musicOn ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
                Música {musicOn ? 'ON' : 'OFF'}
              </button>
              <button
                type="button"
                onClick={() => setVoiceOn((v) => !v)}
                className={`flex min-h-[48px] items-center gap-1.5 rounded-xl border px-4 text-xs font-semibold ${
                  voiceOn
                    ? 'border-[#EAB44A]/50 bg-[#EAB44A]/18 text-[#FBE1A0]'
                    : 'border-white/[0.14] bg-[#0B0E1E] text-[#9EA7C2]'
                }`}
              >
                Voz {voiceOn ? 'ON' : 'OFF'}
              </button>
            </div>

            {/* Per-frame Camera / Transition / Output Type */}
            <div className="grid grid-cols-1 gap-3 border-t border-violet-300/[0.12] pt-4 sm:grid-cols-3">
              <label className="space-y-1 text-xs text-[#9EA7C2]">
                <span>Movimiento de cámara</span>
                <select
                  value={currentFrame.cinemaMotion || 'zoom_in'}
                  onChange={(e) =>
                    updateFrame(currentFrame.id, { cinemaMotion: e.target.value as CinemaMotionType })
                  }
                  className="min-h-[42px] w-full rounded-xl border border-white/[0.14] bg-[#080B18] px-3 text-sm text-white"
                >
                  {CINEMA_MOTION_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs text-[#9EA7C2]">
                <span>Transición</span>
                <select
                  value={currentFrame.cinemaTransition || 'fundido'}
                  onChange={(e) =>
                    updateFrame(currentFrame.id, { cinemaTransition: e.target.value as CinemaTransitionType })
                  }
                  className="min-h-[42px] w-full rounded-xl border border-white/[0.14] bg-[#080B18] px-3 text-sm text-white"
                >
                  {CINEMA_TRANSITION_OPTIONS.map((o) => (
                    <option key={o.id} value={o.id}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs text-[#9EA7C2]">
                <span>Tipo de resultado (etiqueta honesta)</span>
                <select
                  value={currentOutputType}
                  onChange={(e) => {
                    const nextType = e.target.value as CinemaOutputType;
                    updateFrame(currentFrame.id, { cinemaOutputType: nextType });
                    if (nextType === 'video_ia_real') {
                      setNotice('Aviso honesto: Video IA real está «sin acceso gratuito confirmado». No se simulará generación.');
                    }
                  }}
                  className="min-h-[42px] w-full rounded-xl border border-white/[0.14] bg-[#080B18] px-3 text-sm text-white"
                >
                  {(['animacion_local', 'montaje_clips', 'video_ia_real'] as CinemaOutputType[]).map((t) => (
                    <option key={t} value={t}>
                      {OUTPUT_TYPE_META[t].label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {currentOutputType === 'video_ia_real' && (
              <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/45 bg-amber-500/12 p-3 text-xs text-[#FDE68A]">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Este cuadro está marcado como «Video IA real», pero hoy no hay acceso gratuito
                  confirmado. Se mantendrá en animación local hasta conectar un proveedor real en
                  MODEL BRIDGE.
                </span>
              </div>
            )}

            {/* Separate Volume Tracks */}
            <div className="grid grid-cols-1 gap-3 rounded-xl border border-violet-300/[0.14] bg-[#080B18]/80 p-4 sm:grid-cols-3">
              <label className="space-y-1.5 text-xs">
                <span className="flex justify-between text-[#FBE1A0]">
                  <span>Pista Voz / Diálogo</span>
                  <span className="font-mono-num">{voiceVol}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={voiceVol}
                  onChange={(e) => setVoiceVol(Number(e.target.value))}
                  className="w-full accent-[#EAB44A]"
                />
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="flex justify-between text-[#7BE0B2]">
                  <span>Pista Música (WebAudio)</span>
                  <span className="font-mono-num">{musicVol}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={musicVol}
                  onChange={(e) => setMusicVol(Number(e.target.value))}
                  className="w-full accent-[#34A876]"
                />
              </label>
              <label className="space-y-1.5 text-xs">
                <span className="flex justify-between text-[#C4B5FD]">
                  <span>Pista Efectos (SFX)</span>
                  <span className="font-mono-num">{sfxVol}%</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={sfxVol}
                  onChange={(e) => setSfxVol(Number(e.target.value))}
                  className="w-full accent-[#A78BFA]"
                />
              </label>
            </div>
          </section>

          {/* 5-Track Multipista Timeline */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-5 w-5 text-[#F7CC6B]" />
                <h2 className="font-display text-xl font-semibold text-white">
                  Línea de tiempo multipista (5 pistas)
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('efectos')}
                className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
              >
                Abrir Biblioteca de Efectos
              </button>
            </div>

            <div className="overflow-x-auto pb-2">
              <div className="min-w-[680px] space-y-2 text-xs">
                {[
                  {
                    label: '1. Imagen',
                    color: 'border-sky-300/35 bg-sky-500/15 text-[#BAE6FD]',
                    content: (f: CanvasFrame) => `#${f.order} ${f.title.slice(0, 14)} · ${f.cinemaMotion || 'zoom_in'}`,
                  },
                  {
                    label: '2. Diálogo',
                    color: 'border-[#EAB44A]/40 bg-[#EAB44A]/14 text-[#FDE68A]',
                    content: (f: CanvasFrame) =>
                      f.uploadedAudioName
                        ? `Audio: ${f.uploadedAudioName.slice(0, 14)}`
                        : f.speaker || f.dialogue.slice(0, 16) || '—',
                  },
                  {
                    label: '3. Música',
                    color: 'border-emerald-300/35 bg-emerald-500/14 text-[#A7F3D0]',
                    content: (f: CanvasFrame) => (f.music ? f.music.slice(0, 18) : 'Sin música'),
                  },
                  {
                    label: '4. Efectos',
                    color: 'border-violet-300/35 bg-violet-500/14 text-[#E4DCFF]',
                    content: (f: CanvasFrame) =>
                      (f.effects?.length || 0) > 0
                        ? `${f.effects!.length} efecto(s) · ${f.sfx.slice(0, 10)}`
                        : f.sfx.slice(0, 16) || '—',
                  },
                  {
                    label: '5. Subtítulos',
                    color: 'border-white/[0.2] bg-white/[0.06] text-[#E2E8F0]',
                    content: (f: CanvasFrame) => (f.subtitles || f.dialogue || '—').slice(0, 20),
                  },
                ].map((track) => (
                  <div key={track.label} className="grid grid-cols-[120px_1fr] items-center gap-2">
                    <div className="font-semibold text-[#C4CCE2]">{track.label}</div>
                    <div className="flex gap-1.5">
                      {visibleFrames.map((f, idx) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setFrameIndex(idx)}
                          className={`min-w-[116px] flex-1 truncate rounded-lg border px-2.5 py-2 text-left transition-all ${track.color} ${
                            idx === frameIndex ? 'ring-2 ring-[#EAB44A]' : 'opacity-85 hover:opacity-100'
                          }`}
                        >
                          {track.content(f)}
                        </button>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Honest Browser Video Export */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 max-w-2xl">
                <h2 className="font-display text-lg font-semibold text-white">
                  Exportar video local (solo si tu navegador lo soporta)
                </h2>
                <p className="text-xs leading-relaxed text-[#AEB7D1]">
                  Estado real: <strong className={videoSupport.supported ? 'text-[#7BE0B2]' : 'text-[#F7CC6B]'}>{videoSupport.label}</strong> — {videoSupport.reason}
                </p>
              </div>
              {videoSupport.supported ? (
                <button
                  type="button"
                  disabled={exporting}
                  onClick={handleExportLocalVideo}
                  className="btn-gold flex min-h-[48px] items-center gap-2 rounded-xl px-6 text-sm font-bold disabled:opacity-50"
                >
                  <Download className="h-4 w-4" />
                  {exporting
                    ? `Grabando ${exportPct}%...`
                    : `Exportar animación local (.${videoSupport.extension?.toUpperCase()})`}
                </button>
              ) : (
                <span className="rounded-xl border border-amber-300/40 bg-amber-500/12 px-4 py-2.5 text-xs font-semibold text-[#FDE68A]">
                  No compatible aquí (no se promete MP4)
                </span>
              )}
            </div>
            <HideAiLogoSwitch extraNote="En la exportación local de video la app no dibuja ningún logo ni marca propia sobre tus cuadros, y aún no hay proveedor externo de Video IA conectado." />
          </section>
        </div>
      )}

      {/* TAB 2: CHARACTER PERFORMANCE */}
      {tab === 'performance' && currentFrame && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6 lg:col-span-7">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-xl font-semibold text-white">
                CHARACTER PERFORMANCE · Cuadro #{currentFrame.order}
              </h2>
              <select
                aria-label="Elegir cuadro"
                value={frameIndex}
                onChange={(e) => setFrameIndex(Number(e.target.value))}
                className="min-h-[40px] rounded-xl border border-white/[0.15] bg-[#080B18] px-3 text-xs text-white"
              >
                {visibleFrames.map((f, idx) => (
                  <option key={f.id} value={idx}>
                    #{f.order} · {f.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-3 text-sm">
              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#FBE1A0]">Diálogo del cuadro</span>
                <textarea
                  rows={2}
                  value={currentFrame.dialogue}
                  onChange={(e) => updateFrame(currentFrame.id, { dialogue: e.target.value })}
                  className="w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-3 text-white"
                />
              </label>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {(
                  [
                    { key: 'emotion', label: 'Emoción', placeholder: 'Ej: Asombro contenido y miedo' },
                    { key: 'expression', label: 'Expresión facial', placeholder: 'Ej: Ojos muy abiertos, cejas tensas' },
                    { key: 'movement', label: 'Movimiento corporal', placeholder: 'Ej: Da un paso atrás lentamente' },
                    { key: 'gaze', label: 'Mirada', placeholder: 'Ej: Fija en el faro encendido' },
                  ] as const
                ).map((field) => (
                  <label key={field.key} className="block space-y-1">
                    <span className="text-xs font-medium text-[#C4B5FD]">{field.label}</span>
                    <input
                      type="text"
                      value={currentFrame.performance?.[field.key] || ''}
                      placeholder={field.placeholder}
                      onChange={(e) => updatePerformance(currentFrame.id, { [field.key]: e.target.value })}
                      className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
                    />
                  </label>
                ))}
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-medium text-[#C4B5FD]">Gestos y manos</span>
                <textarea
                  rows={2}
                  value={currentFrame.performance?.gestures || ''}
                  placeholder="Ej: Sostiene la mano de Clara con firmeza mientras señala hacia la corriente"
                  onChange={(e) => updatePerformance(currentFrame.id, { gestures: e.target.value })}
                  className="w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-3 text-white"
                />
              </label>
            </div>
          </section>

          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6 lg:col-span-5">
            <div className="flex items-center gap-2">
              <Lock className="h-4 w-4 text-[#F7CC6B]" />
              <h3 className="font-display text-lg font-semibold text-white">
                Conectado con CHARACTER LOCK
              </h3>
            </div>
            <p className="text-xs text-[#9EA7C2]">
              Estos rasgos fijos guían la continuidad visual y de voz mientras editas la actuación de
              esta escena.
            </p>
            <div className="space-y-3">
              {currentChars.map((c) => {
                const sheet = getOrInitMasterSheet(c);
                const sum = consistencyInfo.summaries.find((s) => s.characterId === c.id);
                return (
                  <div
                    key={c.id}
                    className="space-y-1 rounded-xl border border-[#EAB44A]/30 bg-[#080B18]/85 p-3.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#FBE1A0]">{c.name}</span>
                      <span className="text-[11px] text-[#7BE0B2]">
                        {c.lock?.locked ? 'Bloqueado' : 'Editable'} · Ficha v{sheet.version}
                      </span>
                    </div>
                    <p className="text-[#CBD5E1]"><strong>Rostro:</strong> {sheet.fields.face || c.lock?.face || '—'}</p>
                    <p className="text-[#CBD5E1]"><strong>Cabello:</strong> {sheet.fields.hair || '—'}</p>
                    <p className="text-[#CBD5E1]"><strong>Ojos:</strong> {sheet.fields.eyes || 'Por completar'}</p>
                    <p className="text-[#CBD5E1]"><strong>Ropa:</strong> {sheet.fields.clothing || c.lock?.clothing || '—'}</p>
                    <p className="text-[#CBD5E1]"><strong>Voz:</strong> {sheet.fields.voice || c.lock?.voice || '—'}</p>
                    <p className="pt-1 text-[11px] text-[#FDE6A8]">
                      Coincidencia estimada: ~{sum?.estimatedMatchPct ?? 0}% (rostro visual no verificado automáticamente)
                    </p>
                  </div>
                );
              })}
              <button
                type="button"
                onClick={() => onNavigate('consistencia')}
                className="btn-violet min-h-[40px] w-full rounded-xl px-4 text-xs font-semibold"
              >
                Abrir NEXO CHARACTER CONSISTENCY
              </button>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: VOCES Y SRT */}
      {tab === 'voces_srt' && (
        <div className="space-y-6">
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Voces por personaje (tono y velocidad propios)
                </h2>
                <p className="text-xs text-[#9EA7C2]">
                  {speechInfo.hasSpanishVoice
                    ? `${speechInfo.spanishVoiceCount} voz(es) en español disponible(s) en tu navegador.`
                    : 'Este navegador no reportó voces en español instaladas; puedes subir audio propio por cuadro.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => window.speechSynthesis?.cancel()}
                className="btn-violet min-h-[40px] rounded-xl px-4 text-xs font-semibold"
              >
                Silenciar prueba
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {project.characters.map((c) => {
                const profile = getVoiceProfileForSpeaker(c.name);
                const pitch = project.characterVoiceSettings?.[c.id]?.pitch ?? profile.pitch;
                const rate = project.characterVoiceSettings?.[c.id]?.rate ?? profile.rate;
                return (
                  <div key={c.id} className="space-y-3 rounded-xl border border-violet-300/[0.15] bg-[#0B0E1E]/85 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-semibold text-white">{c.name}</p>
                        <p className="text-xs text-[#9EA7C2]">{c.role}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => testCharVoice(c.id, c.name)}
                        className="btn-gold min-h-[40px] rounded-xl px-3.5 text-xs font-semibold"
                      >
                        Probar voz
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <label className="space-y-1">
                        <span className="flex justify-between text-[#C4CCE2]">
                          <span>Tono</span>
                          <span className="font-mono-num">{pitch.toFixed(2)}</span>
                        </span>
                        <input
                          type="range"
                          min={0.5}
                          max={1.6}
                          step={0.05}
                          value={pitch}
                          onChange={(e) => updateCharVoice(c.id, Number(e.target.value), rate)}
                          className="w-full accent-[#EAB44A]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="flex justify-between text-[#C4CCE2]">
                          <span>Velocidad</span>
                          <span className="font-mono-num">{rate.toFixed(2)}x</span>
                        </span>
                        <input
                          type="range"
                          min={0.6}
                          max={1.5}
                          step={0.05}
                          value={rate}
                          onChange={(e) => updateCharVoice(c.id, pitch, Number(e.target.value))}
                          className="w-full accent-[#34A876]"
                        />
                      </label>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {currentFrame && (
            <section className="cinema-card flex flex-wrap items-center justify-between gap-4 rounded-2xl p-5 sm:p-6">
              <div>
                <h3 className="font-display text-lg font-semibold text-white">
                  Subir audio propio para el cuadro #{currentFrame.order}
                </h3>
                <p className="text-xs text-[#9EA7C2]">
                  {currentFrame.uploadedAudioName
                    ? `Audio asignado: ${currentFrame.uploadedAudioName}`
                    : 'Usa una grabación propia (.mp3, .wav, .ogg, .m4a). No se sube a servidores.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => audioInputRef.current?.click()}
                className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                <Upload className="h-4 w-4 text-[#F7CC6B]" />
                Subir audio para cuadro #{currentFrame.order}
              </button>
            </section>
          )}

          {/* Timed Subtitles & SRT Export */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Subtítulos con tiempos y exportar SRT
                </h2>
                <p className="text-xs text-[#9EA7C2]">
                  Cada línea usa la duración exacta de su cuadro para generar un archivo .srt real.
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadPackageFile('srt')}
                className="btn-gold flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                <Download className="h-4 w-4" />
                Descargar .srt
              </button>
            </div>

            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {timedSubs.map((s) => (
                <div
                  key={s.frameId}
                  className="grid grid-cols-1 gap-2 rounded-xl border border-violet-300/[0.14] bg-[#0B0E1E]/85 p-3 sm:grid-cols-[120px_1fr]"
                >
                  <div className="font-mono-num text-xs text-[#F7CC6B]">
                    {formatTimelineClock(s.startSec)} → {formatTimelineClock(s.endSec)}
                  </div>
                  <input
                    type="text"
                    value={s.text}
                    onChange={(e) => updateFrame(s.frameId, { subtitles: e.target.value })}
                    className="min-h-[38px] w-full rounded-lg border border-white/[0.1] bg-[#080B18] px-3 text-sm text-white"
                  />
                </div>
              ))}
            </div>

            <pre className="max-h-40 overflow-auto rounded-xl border border-white/[0.1] bg-[#070914] p-3 font-mono text-[11px] text-[#AEB7D1]">
              {srtPreview || 'Sin subtítulos para exportar todavía.'}
            </pre>
          </section>
        </div>
      )}

      {/* TAB 4: FICHA, COLA Y PAQUETE */}
      {tab === 'ficha_cola' && (
        <div className="space-y-6">
          {/* Export Packages */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Exportación en paquetes
                </h2>
                <p className="text-xs text-[#9EA7C2]">
                  Descarga todo por separado o el paquete completo de producción.
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadPackageFile('all')}
                className="btn-gold flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-bold"
              >
                <Download className="h-4 w-4" />
                Descargar paquete completo (4)
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              <button type="button" onClick={() => downloadPackageFile('project')} className="btn-violet min-h-[44px] rounded-xl text-xs font-semibold">
                Proyecto (.json)
              </button>
              <button type="button" onClick={() => downloadPackageFile('script')} className="btn-violet min-h-[44px] rounded-xl text-xs font-semibold">
                Guion (.txt)
              </button>
              <button type="button" onClick={() => downloadPackageFile('srt')} className="btn-violet min-h-[44px] rounded-xl text-xs font-semibold">
                Subtítulos (.srt)
              </button>
              <button type="button" onClick={() => downloadPackageFile('csv')} className="btn-violet min-h-[44px] rounded-xl text-xs font-semibold">
                Lista prod. (.csv)
              </button>
            </div>
          </section>

          {/* Continuity from Memoria del Universo */}
          <section className="cinema-card space-y-3 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              Continuidad desde Memoria del Universo ({(project.memory || []).length})
            </h2>
            <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
              {(project.memory || []).slice(0, 6).map((m) => (
                <div key={m.id} className="rounded-xl border border-violet-300/[0.14] bg-[#0B0E1E] p-3 text-xs">
                  <p className="font-semibold text-[#FBE1A0]">{m.title}</p>
                  <p className="mt-1 text-[#AEB7D1]">{m.detail}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Deduplicated Queue */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Cola sin solicitudes duplicadas ({queue.length})
                </h2>
                <p className="text-xs text-[#9EA7C2]">
                  Si una escena ya fue procesada con los mismos parámetros, la cola evita repetirla.
                </p>
              </div>
              {currentFrame && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleEnqueue(currentFrame, 'animacion_local')}
                    className="btn-violet min-h-[40px] rounded-xl px-3 text-xs font-semibold"
                  >
                    + Cola animación local
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEnqueue(currentFrame, 'montaje_clips')}
                    className="btn-violet min-h-[40px] rounded-xl px-3 text-xs font-semibold"
                  >
                    + Cola montaje
                  </button>
                  <button
                    type="button"
                    onClick={() => handleEnqueue(currentFrame, 'video_ia_real')}
                    className="min-h-[40px] rounded-xl border border-amber-300/40 bg-amber-500/12 px-3 text-xs font-semibold text-[#FDE68A]"
                  >
                    Probar cola Video IA
                  </button>
                </div>
              )}
            </div>

            {queue.length === 0 ? (
              <p className="text-xs text-[#9EA7C2]">La cola está vacía todavía.</p>
            ) : (
              <div className="space-y-2">
                {queue.map((item) => (
                  <div
                    key={item.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/[0.1] bg-[#0B0E1E] p-3.5 text-xs"
                  >
                    <div className="space-y-0.5">
                      <p className="font-semibold text-white">
                        #{item.frameOrder} {item.frameTitle} ·{' '}
                        <span className="text-[#F7CC6B]">
                          {OUTPUT_TYPE_META[item.outputType].shortLabel}
                        </span>
                      </p>
                      <p className="text-[#AEB7D1]">{item.note}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                          item.status === 'bloqueado_sin_acceso'
                            ? 'bg-amber-500/18 text-[#FDE68A]'
                            : 'bg-[#34A876]/20 text-[#7BE0B2]'
                        }`}
                      >
                        {item.status === 'bloqueado_sin_acceso' ? (
                          <AlertTriangle className="h-3 w-3" />
                        ) : (
                          <CheckCircle2 className="h-3 w-3" />
                        )}
                        {item.status === 'bloqueado_sin_acceso' ? 'Sin acceso' : 'Listo local'}
                      </span>
                      <button
                        type="button"
                        aria-label="Quitar de la cola"
                        onClick={() => removeQueueItem(item.id)}
                        className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-white/[0.12] text-[#AEB7D1] hover:text-[#FCA5A5]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Scene Technical Sheet */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-white">
              Ficha técnica por escena ({visibleFrames.length})
            </h2>
            <div className="divide-y divide-white/[0.08]">
              {visibleFrames.map((f) => (
                <div
                  key={f.id}
                  className="grid grid-cols-1 gap-3 py-4 lg:grid-cols-12 lg:items-center"
                >
                  <div className="space-y-1 lg:col-span-7">
                    <p className="text-sm font-semibold text-white">
                      Escena {String(f.order).padStart(2, '0')} · {f.title}{' '}
                      <span className="font-mono-num text-xs text-[#F7CC6B]">({f.durationSec}s)</span>
                    </p>
                    <p className="text-xs text-[#AEB7D1]">
                      Salida: <strong>{OUTPUT_TYPE_META[f.cinemaOutputType || 'animacion_local'].label}</strong> ·{' '}
                      Cámara: {f.cinemaMotion || 'zoom_in'} · Transición: {f.cinemaTransition || 'fundido'}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 lg:col-span-5 lg:justify-end">
                    <select
                      aria-label={`Estado de escena ${f.order}`}
                      value={f.cinemaStatus || 'pendiente'}
                      onChange={(e) =>
                        updateFrame(f.id, { cinemaStatus: e.target.value as CinemaSceneStatus })
                      }
                      className="min-h-[40px] rounded-xl border border-white/[0.15] bg-[#080B18] px-3 text-xs text-white"
                    >
                      {CINEMA_SCENE_STATUS_OPTIONS.map((st) => (
                        <option key={st.id} value={st.id}>
                          {st.label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => handleEnqueue(f, f.cinemaOutputType || 'animacion_local')}
                      className="btn-violet min-h-[40px] rounded-xl px-3 text-xs font-semibold"
                    >
                      A la cola
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
