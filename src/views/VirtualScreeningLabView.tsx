import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clapperboard,
  FlaskConical,
  Headphones,
  ListChecks,
  Pause,
  Play,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  SkipBack,
  SkipForward,
  Sparkles,
  Volume2,
  VolumeX,
  XCircle,
} from 'lucide-react';
import type {
  NavSection,
  NexoProject,
  ScreeningLabSelfTestResult,
  ScreeningSuggestion,
} from '../types';
import {
  SCREENING_SIMULATION_DISCLAIMER,
  decideScreeningSuggestion,
  runScreeningLabSelfTests,
  runVirtualScreeningSimulation,
} from '../lib/screeningLab';
import { checkSpanishSpeechSupport } from '../lib/episodeAudio';
import { getVoicePresetById } from '../lib/audioDirector';

interface VirtualScreeningLabViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

type ScreeningTab = 'sala' | 'curva' | 'sugerencias' | 'pruebas';

const PALETTE_GRADIENTS = [
  'from-[#1B2246] via-[#131936] to-[#0B0E1E]',
  'from-[#261B3E] via-[#1A1530] to-[#0A0D1C]',
  'from-[#152B3C] via-[#101F2E] to-[#090E1B]',
  'from-[#2B201E] via-[#1C161B] to-[#0B0C18]',
  'from-[#142D2A] via-[#0F2122] to-[#090E1A]',
];

export function VirtualScreeningLabView({
  project,
  onApplyProject,
  onNavigate,
}: VirtualScreeningLabViewProps) {
  const [tab, setTab] = useState<ScreeningTab>('sala');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [voiceEnabled, setVoiceEnabled] = useState(false);
  const [clampToRhythm, setClampToRhythm] = useState(true);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selfTests, setSelfTests] = useState<ScreeningLabSelfTestResult[] | null>(null);
  const timerRef = useRef<number | null>(null);

  const sortedFrames = useMemo(
    () => [...(project.frames || [])].sort((a, b) => a.order - b.order),
    [project.frames]
  );

  const { reactions, suggestions, summary } = useMemo(
    () => runVirtualScreeningSimulation(project),
    [project]
  );

  const speechSupport = useMemo(() => checkSpanishSpeechSupport(), []);
  const decisions = project.screeningDecisions || {};
  const approvedTasksCount = (project.screeningTasks || []).length;

  const safeIndex = sortedFrames.length > 0 ? Math.min(currentIndex, sortedFrames.length - 1) : 0;
  const activeFrame = sortedFrames[safeIndex];
  const activeReaction = reactions[safeIndex];

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 5000);
  };

  // Speak frame dialogue/subtitles using AUDIO DIRECTOR voice preset when enabled
  useEffect(() => {
    if (!playing || !voiceEnabled || !activeFrame || !speechSupport.supported) return;
    const text = activeFrame.dialogue?.trim() || activeFrame.narration?.trim() || activeFrame.subtitles?.trim();
    if (!text) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'es-ES';
      const framePreset = project.frameAudioPresets?.[activeFrame.id]?.voicePresetId;
      const preset = getVoicePresetById(framePreset);
      if (preset) {
        utter.pitch = preset.pitch;
        utter.rate = preset.rate;
        utter.volume = preset.volume;
      }
      const voices = window.speechSynthesis.getVoices();
      const esVoice = voices.find((v) => v.lang.toLowerCase().startsWith('es'));
      if (esVoice) utter.voice = esVoice;
      window.speechSynthesis.speak(utter);
    } catch {
      // Honest silent fallback if browser blocks autoplay speech
    }
  }, [playing, voiceEnabled, activeFrame, project.frameAudioPresets, speechSupport.supported]);

  // Playback timer honoring 2-3s rhythm or real frame duration
  useEffect(() => {
    if (!playing || sortedFrames.length === 0) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      return;
    }
    const rawSec = activeFrame?.durationSec || 2.5;
    const effectiveSec = clampToRhythm ? Math.max(2, Math.min(3, rawSec)) : Math.max(1.5, rawSec);
    timerRef.current = window.setTimeout(() => {
      if (safeIndex + 1 < sortedFrames.length) {
        setCurrentIndex(safeIndex + 1);
      } else {
        setPlaying(false);
      }
    }, effectiveSec * 1000);

    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
  }, [playing, safeIndex, sortedFrames.length, activeFrame?.durationSec, clampToRhythm]);

  // Stop speech when leaving or pausing
  useEffect(() => {
    if (!playing && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, [playing]);

  const handleDecision = (sug: ScreeningSuggestion, decision: 'aprobada' | 'rechazada') => {
    const updated = decideScreeningSuggestion(project, sug, decision);
    onApplyProject(updated);
    notify(
      decision === 'aprobada'
        ? `Sugerencia aprobada: agregada como tarea en PRODUCTION MANAGER (sin alterar tus cuadros).`
        : 'Sugerencia rechazada: tu proyecto permanece intacto.'
    );
  };

  const handleRunSelfTests = () => {
    const res = runScreeningLabSelfTests(project);
    setSelfTests(res);
    const passed = res.filter((t) => t.passed).length;
    notify(`Pruebas internas de SCREENING LAB: ${passed} / ${res.length} aprobadas.`);
  };

  // Build SVG polyline points for Interest Curve
  const svgPoints = useMemo(() => {
    if (reactions.length === 0) return '';
    const w = 680;
    const h = 150;
    const padX = 20;
    const padY = 16;
    const innerW = w - padX * 2;
    const innerH = h - padY * 2;
    return reactions
      .map((r, i) => {
        const x = reactions.length === 1 ? w / 2 : padX + (i / (reactions.length - 1)) * innerW;
        const y = padY + (1 - r.interest / 100) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [reactions]);

  const boredomPoints = useMemo(() => {
    if (reactions.length === 0) return '';
    const w = 680;
    const h = 150;
    const padX = 20;
    const padY = 16;
    const innerW = w - padX * 2;
    const innerH = h - padY * 2;
    return reactions
      .map((r, i) => {
        const x = reactions.length === 1 ? w / 2 : padX + (i / (reactions.length - 1)) * innerW;
        const y = padY + (1 - r.boredom / 100) * innerH;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');
  }, [reactions]);

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="cinema-card space-y-4 rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
            <Clapperboard className="h-4 w-4" />
            NEXO VIRTUAL SCREENING LAB · Estreno simulado
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs font-semibold">
            <span className="text-[#7BE0B2]">{summary.totalFrames} cuadros</span>
            <span className="text-[#FDE6A8]">{suggestions.length} sugerencias</span>
            <span className="text-[#93C5FD]">{approvedTasksCount} en Production Manager</span>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          NEXO VIRTUAL SCREENING LAB
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
          Sala de estreno privada para previsualizar «<strong className="text-white">{project.title}</strong>»
          cuadro por cuadro con ritmo visual de 2–3 segundos, subtítulos y voces locales. No publica
          nada, no usa claves ni facturación y nunca altera cuadros en silencio.
        </p>

        {/* PERMANENT HONEST SIMULATION DISCLAIMER */}
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/40 bg-[#1B1609] px-4 py-3 text-xs text-[#FDE6A8]">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            <strong>{SCREENING_SIMULATION_DISCLAIMER}</strong>
          </span>
        </div>

        {/* Connected Modules Quick Jumps */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'cinema', label: 'NEXO CINEMA', icon: Clapperboard },
              { id: 'calidad', label: 'QUALITY LAB', icon: ShieldCheck },
              { id: 'audio', label: 'AUDIO DIRECTOR', icon: Headphones },
              { id: 'produccion', label: 'PRODUCTION MANAGER', icon: ListChecks },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onNavigate(m.id)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#080B18]/80 px-3 text-[11px] font-semibold text-[#C4CCE2] hover:border-[#F7CC6B]/45 hover:text-[#F7CC6B]"
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
                <ArrowRight className="h-3 w-3" />
              </button>
            );
          })}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#34A876]/40 bg-[#091817] px-4 py-3 text-xs font-medium text-[#D7F5E8]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7BE0B2]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'sala', label: 'Sala de estreno', icon: Play },
            { id: 'curva', label: 'Curva de interés', icon: Sparkles },
            { id: 'sugerencias', label: `Sugerencias (${suggestions.length})`, icon: AlertTriangle },
            { id: 'pruebas', label: 'Pruebas internas', icon: FlaskConical },
          ] as { id: ScreeningTab; label: string; icon: typeof Play }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition ${
                active
                  ? 'border-[#F7CC6B]/60 bg-[#1B1E38] text-[#F7CC6B]'
                  : 'border-white/[0.1] bg-[#0B0E1E]/80 text-[#AEB7D1] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: SCREENING ROOM */}
      {tab === 'sala' && activeFrame && activeReaction && (
        <section className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {/* Main Screening Canvas */}
          <div className="cinema-card space-y-4 rounded-2xl p-5 lg:col-span-2">
            <div
              className={`relative flex aspect-video w-full flex-col justify-between overflow-hidden rounded-xl border border-white/[0.12] bg-gradient-to-br p-4 sm:p-5 ${
                PALETTE_GRADIENTS[activeFrame.paletteIndex % PALETTE_GRADIENTS.length]
              }`}
            >
              {activeFrame.imageUrl && (
                <img
                  src={activeFrame.imageUrl}
                  alt={activeFrame.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-80"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-black/45" />

              <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="rounded-lg bg-black/60 px-2.5 py-1 font-semibold text-[#F7CC6B]">
                  Cuadro #{activeFrame.order} / {sortedFrames.length} · {activeFrame.shotType}
                </span>
                <span
                  className={`rounded-lg px-2.5 py-1 font-mono-num font-semibold ${
                    activeFrame.durationSec > 3
                      ? 'bg-rose-500/80 text-white'
                      : 'bg-black/60 text-[#7BE0B2]'
                  }`}
                >
                  {activeFrame.durationSec}s
                </span>
              </div>

              <div className="relative z-10 space-y-1.5 text-center">
                <p className="text-xs font-semibold text-[#93C5FD]">{activeFrame.title}</p>
                <p className="mx-auto max-w-xl rounded-lg bg-black/65 px-3 py-2 text-sm font-medium text-white">
                  {activeFrame.subtitles || activeFrame.dialogue || activeFrame.narration || activeFrame.imageDescription}
                </p>
              </div>
            </div>

            {/* Transport Controls */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label="Cuadro anterior"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentIndex((i) => Math.max(0, i - 1));
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.14] bg-[#0B0E1E] text-white"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224] hover:bg-[#fde092]"
                >
                  {playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {playing ? 'Pausar' : 'Reproducir estreno'}
                </button>
                <button
                  type="button"
                  aria-label="Cuadro siguiente"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentIndex((i) => Math.min(sortedFrames.length - 1, i + 1));
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.14] bg-[#0B0E1E] text-white"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Reiniciar"
                  onClick={() => {
                    setPlaying(false);
                    setCurrentIndex(0);
                  }}
                  className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.14] bg-[#0B0E1E] text-[#AEB7D1]"
                >
                  <RotateCcw className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <button
                  type="button"
                  onClick={() => setClampToRhythm((v) => !v)}
                  className={`min-h-[36px] rounded-lg border px-2.5 font-semibold ${
                    clampToRhythm
                      ? 'border-[#34A876]/50 bg-[#34A876]/20 text-[#7BE0B2]'
                      : 'border-white/[0.14] bg-[#0B0E1E] text-[#AEB7D1]'
                  }`}
                >
                  {clampToRhythm ? 'Ritmo 2–3 s activo' : 'Duración original'}
                </button>
                <button
                  type="button"
                  disabled={!speechSupport.supported}
                  onClick={() => setVoiceEnabled((v) => !v)}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 font-semibold disabled:opacity-40 ${
                    voiceEnabled
                      ? 'border-[#F7CC6B]/60 bg-[#F7CC6B]/20 text-[#F7CC6B]'
                      : 'border-white/[0.14] bg-[#0B0E1E] text-[#AEB7D1]'
                  }`}
                >
                  {voiceEnabled ? <Volume2 className="h-3.5 w-3.5" /> : <VolumeX className="h-3.5 w-3.5" />}
                  {speechSupport.supported ? (voiceEnabled ? 'Voz local activa' : 'Voz local') : 'Sin voz'}
                </button>
              </div>
            </div>

            {/* Frame Strip */}
            <div className="flex gap-1.5 overflow-x-auto pb-1">
              {sortedFrames.map((f, idx) => {
                const r = reactions[idx];
                const active = idx === safeIndex;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setPlaying(false);
                      setCurrentIndex(idx);
                    }}
                    className={`min-w-[56px] shrink-0 rounded-lg border px-2 py-1.5 text-center text-[11px] font-semibold transition ${
                      active
                        ? 'border-[#F7CC6B] bg-[#1D2040] text-[#F7CC6B]'
                        : r?.dominantLabel === 'Confuso'
                          ? 'border-amber-400/40 bg-amber-500/10 text-[#FDE6A8]'
                          : r?.dominantLabel === 'Lento / aburre'
                            ? 'border-rose-400/40 bg-rose-500/10 text-rose-200'
                            : 'border-white/[0.1] bg-[#080B18] text-[#AEB7D1]'
                    }`}
                  >
                    #{f.order}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Live Simulated Audience Reaction Panel */}
          <aside className="cinema-card flex flex-col gap-4 rounded-2xl p-5 text-xs">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1 rounded-lg bg-[#EAB44A]/20 px-2 py-0.5 text-[10px] font-bold uppercase text-[#FDE6A8]">
                Audiencia simulada (no real)
              </span>
              <h2 className="font-display text-lg font-bold text-white">
                Reacción del cuadro #{activeReaction.order}
              </h2>
              <p className="text-[11px] text-[#9EA7C2]">
                Estado dominante:{' '}
                <strong className="text-[#F7CC6B]">{activeReaction.dominantLabel}</strong>
              </p>
            </div>

            {(
              [
                { label: 'Interés', val: activeReaction.interest, color: 'bg-[#7BE0B2]' },
                { label: 'Emoción', val: activeReaction.emotion, color: 'bg-[#93C5FD]' },
                { label: 'Confusión', val: activeReaction.confusion, color: 'bg-[#FDE6A8]' },
                { label: 'Aburrimiento', val: activeReaction.boredom, color: 'bg-rose-400' },
              ] as const
            ).map((m) => (
              <div key={m.label} className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-[#C4CCE2]">{m.label}</span>
                  <span className="font-mono-num font-bold text-white">{m.val}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div className={`h-full rounded-full ${m.color}`} style={{ width: `${m.val}%` }} />
                </div>
              </div>
            ))}

            <div className="space-y-1.5 rounded-xl bg-[#080B18]/85 p-3">
              <p className="text-[11px] font-semibold text-[#93C5FD]">Por qué reacciona así:</p>
              <ul className="space-y-1 text-[11px] text-[#AEB7D1]">
                {activeReaction.reasons.map((r, i) => (
                  <li key={i}>• {r}</li>
                ))}
              </ul>
            </div>
          </aside>
        </section>
      )}

      {/* TAB 2: INTEREST CURVE & SCREENING SUMMARY */}
      {tab === 'curva' && (
        <section className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="cinema-card rounded-2xl p-4">
              <p className="text-[#9EA7C2]">Interés medio (simulado)</p>
              <p className="font-mono-num text-2xl font-bold text-[#7BE0B2]">
                {summary.avgInterest}%
              </p>
            </div>
            <div className="cinema-card rounded-2xl p-4">
              <p className="text-[#9EA7C2]">Emoción media</p>
              <p className="font-mono-num text-2xl font-bold text-[#93C5FD]">
                {summary.avgEmotion}%
              </p>
            </div>
            <div className="cinema-card rounded-2xl p-4">
              <p className="text-[#9EA7C2]">Confusión media</p>
              <p className="font-mono-num text-2xl font-bold text-[#FDE6A8]">
                {summary.avgConfusion}%
              </p>
            </div>
            <div className="cinema-card rounded-2xl p-4">
              <p className="text-[#9EA7C2]">Aburrimiento medio</p>
              <p className="font-mono-num text-2xl font-bold text-rose-300">
                {summary.avgBoredom}%
              </p>
            </div>
          </div>

          <div className="cinema-card space-y-3 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-lg font-bold text-white">
                Curva de interés vs aburrimiento (simulación local)
              </h2>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="text-[#7BE0B2]">● Interés</span>
                <span className="text-rose-300">● Aburrimiento</span>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <svg
                viewBox="0 0 680 150"
                className="h-44 w-full min-w-[460px] rounded-xl bg-[#080B18]/85"
                role="img"
                aria-label="Curva simulada de interés y aburrimiento por cuadro"
              >
                <line x1="20" y1="75" x2="660" y2="75" stroke="rgba(255,255,255,0.08)" />
                <polyline
                  fill="none"
                  stroke="#7BE0B2"
                  strokeWidth="2.5"
                  points={svgPoints}
                />
                <polyline
                  fill="none"
                  stroke="#FDA4AF"
                  strokeWidth="2"
                  strokeDasharray="4 4"
                  points={boredomPoints}
                />
              </svg>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              {summary.strongestFrame && (
                <div className="rounded-xl border border-[#34A876]/30 bg-[#091817]/70 p-3.5">
                  <p className="font-semibold text-[#7BE0B2]">Momento más fuerte (simulado)</p>
                  <p className="text-white">
                    Cuadro #{summary.strongestFrame.order}: {summary.strongestFrame.title} (
                    {summary.strongestFrame.interest}% interés)
                  </p>
                </div>
              )}
              {summary.weakestFrame && (
                <div className="rounded-xl border border-rose-400/30 bg-[#1B0B12]/70 p-3.5">
                  <p className="font-semibold text-rose-200">Momento más flojo (simulado)</p>
                  <p className="text-white">
                    Cuadro #{summary.weakestFrame.order}: {summary.weakestFrame.title} (
                    {summary.weakestFrame.boredom}% aburrimiento)
                  </p>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* TAB 3: SUGGESTIONS WITH DANIEL APPROVAL -> PRODUCTION MANAGER */}
      {tab === 'sugerencias' && (
        <section className="space-y-3">
          {suggestions.length === 0 ? (
            <div className="cinema-card rounded-2xl p-6 text-center text-xs text-[#AEB7D1]">
              Sin alertas detectadas en esta simulación local.
            </div>
          ) : (
            suggestions.map((sug) => {
              const status = decisions[sug.id] || 'pendiente';
              return (
                <article
                  key={sug.id}
                  className="cinema-card flex flex-col gap-3 rounded-2xl p-5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#7DD3FC]">
                      Cuadro #{sug.frameOrder} · {sug.frameTitle}
                    </span>
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                        status === 'aprobada'
                          ? 'bg-[#34A876]/20 text-[#7BE0B2]'
                          : status === 'rechazada'
                            ? 'bg-rose-500/20 text-rose-200'
                            : 'bg-[#EAB44A]/20 text-[#FDE6A8]'
                      }`}
                    >
                      {status === 'aprobada'
                        ? 'Aprobada → en Production Manager'
                        : status === 'rechazada'
                          ? 'Rechazada'
                          : 'Pendiente de aprobación'}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-bold text-white">{sug.title}</h3>
                  <p className="text-[#AEB7D1]">{sug.detail}</p>
                  <p className="rounded-lg bg-[#080B18]/85 px-3 py-2 text-[11px] text-[#C4CCE2]">
                    <strong className="text-[#F7CC6B]">Corrección propuesta:</strong>{' '}
                    {sug.proposedFix}
                  </p>

                  <div className="flex flex-wrap items-center gap-2 border-t border-white/[0.08] pt-3">
                    <button
                      type="button"
                      onClick={() => handleDecision(sug, 'aprobada')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#34A876]/25 px-3.5 text-xs font-semibold text-[#D7F5E8] hover:bg-[#34A876]/35"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      Aprobar y crear tarea
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDecision(sug, 'rechazada')}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-200"
                    >
                      <XCircle className="h-4 w-4" />
                      Rechazar
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(sug.targetSection)}
                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/[0.12] bg-[#0B0E1E] px-3 text-xs text-[#C4CCE2]"
                    >
                      Ir al módulo
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </article>
              );
            })
          )}
        </section>
      )}

      {/* TAB 4: VISIBLE INTERNAL SELF-TESTS */}
      {tab === 'pruebas' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Pruebas internas de NEXO VIRTUAL SCREENING LAB
              </h2>
              <p className="text-xs text-[#9EA7C2]">
                Comprueba la etiqueta honesta de simulación local, la detección por cuadro y la
                conexión de tareas aprobadas hacia PRODUCTION MANAGER.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunSelfTests}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224]"
            >
              <FlaskConical className="h-4 w-4" />
              Ejecutar pruebas
            </button>
          </div>

          {selfTests && (
            <div className="space-y-2.5">
              {selfTests.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                    t.passed
                      ? 'border-[#34A876]/35 bg-[#091817]/75 text-[#D7F5E8]'
                      : 'border-rose-400/40 bg-[#1B0B12]/75 text-rose-200'
                  }`}
                >
                  {t.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  )}
                  <div className="space-y-0.5">
                    <p className="font-semibold text-white">{t.name}</p>
                    <p className="text-[11px] opacity-90">{t.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
