import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Music,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { CanvasFrame } from '../types';
import { formatDuration } from '../lib/storyGenerator';
import { StoryboardVisual } from './StoryboardVisual';
import {
  EffectLayerRenderer,
  getTextEffectClass,
  resolveActiveEffects,
} from './EffectLayerRenderer';
import {
  UnderwaterMusicEngine,
  checkSpanishSpeechSupport,
  getAllSystemVoices,
  getVoiceProfileForSpeaker,
  normalizeSpeakerKey,
  pickVoiceWithHonestFallback,
  SpokenLineReport,
} from '../lib/episodeAudio';
import {
  getVoicePresetById,
  loadSavedCharacterVoices,
} from '../lib/audioDirector';
import {
  getCleanSubtitleLine,
  getSpeakerFromFrame,
} from '../data/verticalEpisode';

interface VideoPlayerModalProps {
  open: boolean;
  frames: CanvasFrame[];
  projectTitle: string;
  musicStyle: string;
  initialAspectMode?: '16:9' | '9:16';
  autoStartAudio?: boolean;
  episodeTitle?: string;
  onClose: () => void;
}

export function VideoPlayerModal({
  open,
  frames,
  projectTitle,
  musicStyle,
  initialAspectMode = '16:9',
  autoStartAudio = false,
  episodeTitle,
  onClose,
}: VideoPlayerModalProps) {
  const [index, setIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedInFrame, setElapsedInFrame] = useState(0);
  const [aspectMode, setAspectMode] = useState<'16:9' | '9:16'>(initialAspectMode);
  const [ambientOn, setAmbientOn] = useState(false);
  const [ambientMuted, setAmbientMuted] = useState(false);
  const [voiceOn, setVoiceOn] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [lastSpokenReport, setLastSpokenReport] = useState<SpokenLineReport | null>(null);
  const [voicesVersion, setVoicesVersion] = useState(0);

  const musicEngineRef = useRef<UnderwaterMusicEngine | null>(null);

  const totalDuration = useMemo(
    () => frames.reduce((acc, f) => acc + Math.max(1, Number(f.durationSec) || 5), 0),
    [frames]
  );

  const elapsedBeforeCurrent = useMemo(() => {
    let sum = 0;
    for (let i = 0; i < index; i++) {
      sum += Math.max(1, Number(frames[i]?.durationSec) || 5);
    }
    return sum;
  }, [frames, index]);

  const currentFrame = frames[index];
  const currentDuration = Math.max(1, Number(currentFrame?.durationSec) || 5);

  const stopMusic = () => {
    musicEngineRef.current?.stop();
    musicEngineRef.current = null;
  };

  const startMusic = (): boolean => {
    if (!musicEngineRef.current) {
      musicEngineRef.current = new UnderwaterMusicEngine();
    }
    musicEngineRef.current.setMuted(ambientMuted);
    return musicEngineRef.current.start(0.05);
  };

  const stopSpeech = () => {
    try {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // ignore
    }
  };

  const resolveSavedVoiceForSpeaker = (speakerName: string) => {
    const baseProfile = getVoiceProfileForSpeaker(speakerName);
    const savedMap = loadSavedCharacterVoices();
    const norm = normalizeSpeakerKey(speakerName);
    const match =
      savedMap[`speaker:${norm}`] ||
      Object.values(savedMap).find((cfg) => {
        if (!cfg?.speakerName) return false;
        const cn = normalizeSpeakerKey(cfg.speakerName);
        return cn === norm || norm.includes(cn) || cn.includes(norm);
      });
    const preset = getVoicePresetById(match?.presetId);
    return {
      pitch: match?.pitch ?? preset?.pitch ?? baseProfile.pitch,
      rate: match?.rate ?? preset?.rate ?? baseProfile.rate,
      volume: match?.volume ?? preset?.volume ?? baseProfile.volume,
      preferGender: preset?.preferGender ?? baseProfile.preferGender,
      preferredVoiceURI: match?.voiceURI,
      badgeClass: baseProfile.badgeClass,
    };
  };

  // Track async voice loading in Chrome / Android / Safari
  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const handleVoicesChanged = () => setVoicesVersion((v) => v + 1);
    window.speechSynthesis.addEventListener?.('voiceschanged', handleVoicesChanged);
    const timer = window.setTimeout(() => setVoicesVersion((v) => v + 1), 350);
    return () => {
      window.clearTimeout(timer);
      window.speechSynthesis.removeEventListener?.('voiceschanged', handleVoicesChanged);
    };
  }, []);

  // Reset / initialize on open
  useEffect(() => {
    if (!open) {
      setIndex(0);
      setElapsedInFrame(0);
      setIsPlaying(false);
      setAmbientOn(false);
      setAmbientMuted(false);
      setVoiceOn(false);
      setSpeechNotice(null);
      setLastSpokenReport(null);
      stopMusic();
      stopSpeech();
      return;
    }

    setIndex(0);
    setElapsedInFrame(0);
    setAspectMode(initialAspectMode);
    setIsPlaying(true);
    setSpeechNotice(null);
    setAmbientMuted(false);

    if (autoStartAudio) {
      const musicStarted = startMusic();
      setAmbientOn(musicStarted);
      setVoiceOn(true);
      const support = checkSpanishSpeechSupport();
      if (!support.supported) {
        setSpeechNotice(
          'Tu navegador no admite síntesis de voz. Se muestran los subtítulos grandes y la música ambiente sin simular voz.'
        );
      } else if (!support.hasSpanishVoice) {
        window.setTimeout(() => {
          const checkAgain = checkSpanishSpeechSupport();
          if (!checkAgain.hasSpanishVoice) {
            setSpeechNotice(
              checkAgain.hasAnyVoice
                ? 'No detectamos una voz en español instalada en este navegador. Se usará la mejor voz disponible del sistema como respaldo junto con los subtítulos grandes.'
                : 'No detectamos voces instaladas todavía en este navegador. Se muestran los subtítulos grandes y la música ambiente sin simular voz.'
            );
          }
        }, 700);
      }
    } else {
      setAmbientOn(false);
      setVoiceOn(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialAspectMode, autoStartAudio]);

  const toggleAmbient = () => {
    if (!ambientOn) {
      const ok = startMusic();
      setAmbientOn(ok);
      setAmbientMuted(false);
      return;
    }
    const nextMuted = !ambientMuted;
    setAmbientMuted(nextMuted);
    musicEngineRef.current?.setMuted(nextMuted);
  };

  const toggleVoice = () => {
    const next = !voiceOn;
    setVoiceOn(next);
    if (!next) {
      stopSpeech();
      setSpeechNotice(null);
      setLastSpokenReport(null);
      return;
    }
    const support = checkSpanishSpeechSupport();
    if (!support.supported) {
      setSpeechNotice(
        'Tu navegador no admite síntesis de voz. Se muestran los subtítulos grandes sin simular voz.'
      );
    } else if (!support.hasSpanishVoice && !support.hasAnyVoice) {
      setSpeechNotice(
        'No detectamos voces instaladas en este navegador. Se muestran los subtítulos grandes sin simular voz.'
      );
    } else if (!support.hasSpanishVoice) {
      setSpeechNotice(
        'No detectamos voces en español; se usará la voz disponible del sistema como respaldo.'
      );
    } else {
      setSpeechNotice(null);
    }
  };

  // Distinct character voice synthesis synchronized per frame using saved localStorage profiles
  useEffect(() => {
    if (!open || !voiceOn || !isPlaying || !currentFrame) {
      stopSpeech();
      return;
    }

    const support = checkSpanishSpeechSupport();
    if (!support.supported) {
      setSpeechNotice(
        'Tu navegador no admite síntesis de voz. Se muestran los subtítulos grandes sin simular voz.'
      );
      return;
    }

    const allVoices = getAllSystemVoices();
    if (allVoices.length === 0) {
      setSpeechNotice(
        'Aún no hay voces detectadas en este navegador. Se muestran los subtítulos grandes y la música ambiente sin simular voz.'
      );
      return;
    }

    const speaker = getSpeakerFromFrame(currentFrame) || currentFrame.speaker || 'Narradora';
    const spokenText = getCleanSubtitleLine(currentFrame) || currentFrame.title;
    if (!spokenText) return;

    const saved = resolveSavedVoiceForSpeaker(speaker);
    const picked = pickVoiceWithHonestFallback(
      { key: speaker, preferGender: saved.preferGender },
      saved.preferredVoiceURI,
      allVoices
    );

    if (picked.usedFallbackNonSpanish) {
      setSpeechNotice(
        `No hay voces en español instaladas; usando voz real de respaldo «${picked.voiceName}» (${picked.voiceLang}).`
      );
    } else {
      setSpeechNotice(null);
    }

    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(spokenText);
      if (picked.voice) {
        utter.voice = picked.voice;
        utter.lang = picked.voice.lang || 'es-ES';
      } else {
        utter.lang = 'es-ES';
      }
      utter.pitch = saved.pitch;
      utter.rate = saved.rate;
      utter.volume = Math.max(0, Math.min(1, saved.volume));
      setLastSpokenReport({
        speaker,
        voiceName: picked.voiceName,
        voiceLang: picked.voiceLang,
        pitch: saved.pitch,
        rate: saved.rate,
        volume: Math.max(0, Math.min(1, saved.volume)),
        usedFallbackNonSpanish: picked.usedFallbackNonSpanish,
        text: spokenText,
      });
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeechNotice(
        'No fue posible reproducir la voz del navegador en este momento. Se muestran los subtítulos grandes.'
      );
    }

    return () => stopSpeech();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, voiceOn, isPlaying, index, voicesVersion]);

  // Playback timer
  useEffect(() => {
    if (!open || !isPlaying || !currentFrame) return;
    const stepMs = 100;
    const timer = window.setInterval(() => {
      setElapsedInFrame((prev) => {
        const next = prev + stepMs / 1000;
        if (next >= currentDuration) {
          if (index < frames.length - 1) {
            setIndex((i) => i + 1);
            return 0;
          }
          setIsPlaying(false);
          stopSpeech();
          return currentDuration;
        }
        return next;
      });
    }, stepMs);
    return () => window.clearInterval(timer);
  }, [open, isPlaying, index, frames.length, currentDuration, currentFrame]);

  useEffect(() => {
    return () => {
      stopMusic();
      stopSpeech();
    };
  }, []);

  if (!open || !currentFrame) return null;

  const overallElapsed = Math.min(totalDuration, elapsedBeforeCurrent + elapsedInFrame);
  const progressPct = totalDuration > 0 ? (overallElapsed / totalDuration) * 100 : 0;
  const speakerName = getSpeakerFromFrame(currentFrame) || currentFrame.speaker || '';
  const speakerProfile = getVoiceProfileForSpeaker(speakerName);
  const subtitleText = getCleanSubtitleLine(currentFrame);

  if (typeof document === 'undefined') return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[110] flex flex-col bg-[#080B18]/98 backdrop-blur-xl"
      style={{
        backgroundImage:
          'radial-gradient(ellipse 70% 50% at 50% 42%, rgba(124, 92, 255, 0.18), transparent 72%)',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Sala de cine Vista Video"
    >
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-4 border-b border-violet-300/[0.14] bg-[#070914]/80 px-4 py-3 sm:px-6">
        <div className="min-w-0">
          <h2 className="truncate font-display text-base font-semibold text-white">
            {episodeTitle ? `${episodeTitle} · ${projectTitle}` : `Sala de cine · ${projectTitle}`}
          </h2>
          <p className="font-mono-num text-xs text-[#AEB7D1]">
            Cuadro {index + 1} de {frames.length} · {currentFrame.sequence} · Total{' '}
            {formatDuration(totalDuration)}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-xl border border-violet-300/[0.16] bg-[#0F1224] p-0.5">
            <button
              type="button"
              onClick={() => setAspectMode('16:9')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                aspectMode === '16:9' ? 'btn-gold' : 'text-[#AEB7D1]'
              }`}
            >
              16:9
            </button>
            <button
              type="button"
              onClick={() => setAspectMode('9:16')}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                aspectMode === '9:16' ? 'btn-gold' : 'text-[#AEB7D1]'
              }`}
            >
              9:16
            </button>
          </div>
          <button
            type="button"
            onClick={() => {
              stopMusic();
              stopSpeech();
              onClose();
            }}
            aria-label="Cerrar reproductor"
            className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl bg-white/[0.08] text-white transition-colors hover:bg-white/[0.16]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Honest voice fallback warning if Spanish voice unavailable */}
      {speechNotice && (
        <div className="flex items-center justify-center gap-2 border-b border-[#EAB44A]/35 bg-[#231908]/90 px-4 py-2 text-center text-xs text-[#FDE6A8]">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#F7CC6B]" />
          <span>{speechNotice}</span>
        </div>
      )}

      {/* Cinema Screen Stage */}
      <div className="flex flex-1 min-h-0 items-center justify-center overflow-hidden p-2 sm:p-5">
        {(() => {
          const activeFx = resolveActiveEffects(currentFrame.effects || []);
          const motionClass = isPlaying ? activeFx.cameraClass || 'animate-ken-burns' : '';
          const transClass = activeFx.transitionClass || '';
          const isBigTitleIntro = activeFx.textStyle === 'titulo_grande';
          const isComicCenter = activeFx.textStyle === 'comic';

          return (
            <div
              className={`cinema-screen-halo relative overflow-hidden rounded-2xl bg-[#18213D] ${
                aspectMode === '9:16'
                  ? 'h-full min-h-[300px] max-h-[72vh] aspect-[9/16]'
                  : 'h-full max-h-[70vh] min-h-[240px] w-full max-w-5xl'
              }`}
            >
              <div key={`tr-${currentFrame.id}-${index}`} className={`h-full w-full ${transClass}`}>
                <div
                  className={`h-full w-full ${motionClass}`}
                  style={{ filter: activeFx.filterCss }}
                >
                  <StoryboardVisual
                    imageUrl={currentFrame.imageUrl}
                    alt={currentFrame.title}
                    order={currentFrame.order}
                    shotType={currentFrame.shotType}
                    paletteIndex={currentFrame.paletteIndex}
                    aspectClass="h-full w-full"
                  />
                </div>
              </div>

              <EffectLayerRenderer effectIds={currentFrame.effects || []} />

              {isBigTitleIntro && (
                <div className="pointer-events-none absolute inset-x-0 top-14 flex flex-col items-center px-5 text-center sm:top-16">
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#FDE6A8]/90 drop-shadow">
                    {projectTitle}
                  </span>
                  <p className="fx-txt-titulo-grande mt-1 text-xl leading-tight drop-shadow-xl sm:text-3xl">
                    {episodeTitle || currentFrame.sequence}
                  </p>
                </div>
              )}

              {isComicCenter && subtitleText && (
                <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center">
                  <p
                    className={`${getTextEffectClass(activeFx.textStyle)} leading-tight drop-shadow-xl`}
                  >
                    {subtitleText}
                  </p>
                </div>
              )}

              {/* Large Highlighted Subtitles + Speaker Badge + Exact Voice Used */}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#060914]/82 via-[#060914]/38 to-transparent px-4 pb-4 pt-10 sm:px-7">
                {speakerName && (
                  <div className="mb-1.5 flex justify-center">
                    <span
                      className={`inline-flex items-center rounded-lg border px-3 py-0.5 text-xs font-bold tracking-wide shadow-md backdrop-blur-sm ${speakerProfile.badgeClass}`}
                    >
                      {speakerName}
                    </span>
                  </div>
                )}

                {!isComicCenter && (
                  <div className="mx-auto max-w-3xl rounded-xl border border-[#EAB44A]/45 bg-[#080B18]/72 px-4 py-2.5 shadow-lg backdrop-blur-sm">
                    <p
                      className={`text-center font-display font-bold leading-snug text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] ${
                        aspectMode === '9:16' ? 'text-lg sm:text-xl' : 'text-lg sm:text-2xl'
                      } ${
                        activeFx.textStyle && activeFx.textStyle !== 'titulo_grande'
                          ? getTextEffectClass(activeFx.textStyle)
                          : ''
                      }`}
                    >
                      «{subtitleText}»
                    </p>
                  </div>
                )}

                <div className="mt-2.5 flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 text-[11px] text-[#D1D5DB]">
                  <span>{currentFrame.title}</span>
                  {lastSpokenReport && voiceOn && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#7BE0B2]">
                        Voz: {lastSpokenReport.voiceName} ({lastSpokenReport.voiceLang})
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Top subtle music & active effects readout */}
              <div className="pointer-events-none absolute left-3 right-3 top-3 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <div className="flex items-center gap-1.5 rounded-lg bg-black/65 px-2.5 py-1 text-[11px] text-[#F4F1EA] backdrop-blur-sm">
                    <Music className="h-3.5 w-3.5 shrink-0 text-[#E5A93B]" />
                    <span className="max-w-[160px] truncate sm:max-w-xs">
                      {ambientMuted ? 'Música silenciada' : currentFrame.music || musicStyle}
                    </span>
                  </div>
                  {activeFx.all.length > 0 && aspectMode === '16:9' && (
                    <div className="hidden rounded-lg bg-black/65 px-2.5 py-1 text-[11px] text-[#C4B5FD] backdrop-blur-sm sm:block">
                      {activeFx.all
                        .map((e) => e.name)
                        .slice(0, 3)
                        .join(' · ')}
                      {activeFx.all.length > 3 ? ` +${activeFx.all.length - 3}` : ''}
                    </div>
                  )}
                </div>
                <span className="font-mono-num rounded-lg bg-black/65 px-2.5 py-1 text-[11px] text-[#E5A93B] backdrop-blur-sm">
                  {formatDuration(elapsedInFrame)} / {formatDuration(currentDuration)}
                </span>
              </div>
            </div>
          );
        })()}
      </div>

      {/* Cinema Console Controls */}
      <div className="border-t border-violet-300/[0.14] bg-gradient-to-b from-[#0A0D1D] to-[#060812] px-4 py-3.5 sm:px-6">
        <div className="mx-auto max-w-5xl space-y-3">
          {/* Timeline Scrubber */}
          <div className="flex items-center gap-3">
            <span className="font-mono-num w-11 text-right text-xs text-[#AEB7D1]">
              {formatDuration(overallElapsed)}
            </span>
            <div className="flex flex-1 items-center gap-1.5">
              {frames.map((fr, i) => {
                const dur = Math.max(1, Number(fr.durationSec) || 5);
                const active = i === index;
                const done = i < index;
                return (
                  <button
                    key={fr.id}
                    type="button"
                    aria-label={`Ir al cuadro ${i + 1}`}
                    onClick={() => {
                      setIndex(i);
                      setElapsedInFrame(0);
                    }}
                    style={{ flexGrow: dur }}
                    className={`h-2.5 rounded-full transition-all ${
                      active
                        ? 'luminous-line shadow-[0_0_12px_rgba(234,180,74,0.65)]'
                        : done
                          ? 'bg-gradient-to-r from-violet-500/70 to-[#EAB44A]/65'
                          : 'bg-white/[0.12] hover:bg-violet-300/35'
                    }`}
                  />
                );
              })}
            </div>
            <span className="font-mono-num w-11 text-xs text-[#AEB7D1]">
              {formatDuration(totalDuration)}
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  stopSpeech();
                  setIndex(0);
                  setElapsedInFrame(0);
                  setIsPlaying(true);
                }}
                aria-label="Reiniciar episodio"
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-violet-300/[0.16] bg-[#0F1224] px-3 text-xs font-medium text-[#ECEFF6] transition-all hover:border-[#EAB44A]/50 hover:bg-violet-500/15 active:scale-95"
              >
                <RotateCcw className="h-4 w-4" />
                <span className="hidden sm:inline">Reiniciar</span>
              </button>
              <button
                type="button"
                disabled={index === 0}
                onClick={() => {
                  setIndex((i) => Math.max(0, i - 1));
                  setElapsedInFrame(0);
                }}
                aria-label="Cuadro anterior"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-violet-300/[0.16] bg-[#0F1224] text-[#ECEFF6] transition-all hover:border-[#EAB44A]/50 active:scale-95 disabled:opacity-30"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (index === frames.length - 1 && elapsedInFrame >= currentDuration) {
                    setIndex(0);
                    setElapsedInFrame(0);
                  }
                  setIsPlaying((p) => !p);
                }}
                className="btn-gold flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                {isPlaying ? 'Pausar' : 'Reproducir'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsPlaying(false);
                  stopSpeech();
                  setLastSpokenReport(null);
                }}
                className="flex min-h-[44px] items-center gap-1.5 rounded-xl border border-violet-300/[0.16] bg-[#0F1224] px-3 text-xs font-medium text-[#FCA5A5] transition-all hover:border-[#FCA5A5]/50 active:scale-95"
              >
                <Square className="h-3.5 w-3.5" />
                Detener diálogo
              </button>
              <button
                type="button"
                disabled={index === frames.length - 1}
                onClick={() => {
                  setIndex((i) => Math.min(frames.length - 1, i + 1));
                  setElapsedInFrame(0);
                }}
                aria-label="Siguiente cuadro"
                className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-violet-300/[0.16] bg-[#0F1224] text-[#ECEFF6] transition-all hover:border-[#EAB44A]/50 active:scale-95 disabled:opacity-30"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleAmbient}
                className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-all active:scale-95 ${
                  ambientOn && !ambientMuted
                    ? 'border-[#EAB44A]/60 bg-gradient-to-r from-[#EAB44A]/20 to-violet-500/20 text-[#FBE1A0]'
                    : 'border-violet-300/[0.16] bg-[#0F1224] text-[#C4CCE2] hover:border-violet-300/35'
                }`}
              >
                {ambientOn && !ambientMuted ? (
                  <Volume2 className="h-4 w-4 text-[#F7CC6B]" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                {!ambientOn
                  ? 'Activar música suave'
                  : ambientMuted
                    ? 'Música silenciada'
                    : 'Silenciar música'}
              </button>
              <button
                type="button"
                onClick={toggleVoice}
                className={`flex min-h-[42px] items-center gap-2 rounded-xl border px-3.5 text-xs font-medium transition-all active:scale-95 ${
                  voiceOn
                    ? 'border-[#EAB44A]/60 bg-gradient-to-r from-[#EAB44A]/20 to-violet-500/20 text-[#FBE1A0]'
                    : 'border-violet-300/[0.16] bg-[#0F1224] text-[#C4CCE2] hover:border-violet-300/35'
                }`}
              >
                {voiceOn ? (
                  <Volume2 className="h-4 w-4 text-[#F7CC6B]" />
                ) : (
                  <VolumeX className="h-4 w-4" />
                )}
                {voiceOn ? 'Voces activas' : 'Activar voces'}
              </button>
            </div>
          </div>

          <p className="text-[11px] text-[#9EA7C2]">
            Progreso <span className="font-mono-num text-[#F7CC6B]">{Math.round(progressPct)}%</span> ·
            Reproductor real en el navegador: cuadros animados, voces Web Speech por personaje y
            música WebAudio a volumen bajo (no es video IA).
          </p>
        </div>
      </div>
    </div>,
    document.body
  );
}
