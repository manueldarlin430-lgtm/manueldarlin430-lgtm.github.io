import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  BookOpenText,
  CheckCircle2,
  Clapperboard,
  Film,
  FlaskConical,
  Headphones,
  Mic2,
  Music,
  Pause,
  Play,
  RefreshCw,
  ShieldCheck,
  Square,
  Upload,
  Volume2,
  VolumeX,
  Waves,
  X,
} from 'lucide-react';
import {
  AUDIO_HONESTY_NOTE,
  AudioDirectorSelfTestResult,
  NavSection,
  NexoProject,
  SceneSfxPresetId,
  VoicePresetItem,
} from '../types';
import {
  checkSpanishSpeechSupport,
  getAllSystemVoices,
  getSpanishVoices,
  getVoiceProfileForSpeaker,
  normalizeSpeakerKey,
  pickVoiceWithHonestFallback,
  SpokenLineReport,
  UnderwaterMusicEngine,
} from '../lib/episodeAudio';
import {
  SCENE_SFX_OPTIONS,
  SceneSfxEngine,
  VOICE_LIBRARY_PRESETS,
  assignAudioToFrame,
  assignVoicePresetToCharacter,
  evaluateVoiceAvailability,
  getVoicePresetById,
  loadSavedCharacterVoices,
  runAudioDirectorSelfTests,
  saveCharacterVoiceConfig,
} from '../lib/audioDirector';
import {
  getCleanSubtitleLine,
  getSpeakerFromFrame,
} from '../data/verticalEpisode';

type AudioTab = 'voces' | 'escenas' | 'musica_sfx' | 'pruebas';

interface NexoAudioViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onNavigate?: (section: NavSection) => void;
}

const MUSIC_MOODS = [
  { id: 'triste', label: 'Piano triste y violonchelo', detail: 'Tono menor suave para misterio, nostalgia o agua.' },
  { id: 'suspenso', label: 'Suspenso cinematográfico', detail: 'Drone grave tenso con pausas largas.' },
  { id: 'epica', label: 'Épica de aventura', detail: 'Cuerdas firmes y percusión creciente.' },
  { id: 'romantica', label: 'Íntima y romántica', detail: 'Piano cálido y arpa delicada.' },
];

export function NexoAudioView({ project, onUpdateProject, onNavigate }: NexoAudioViewProps) {
  const [tab, setTab] = useState<AudioTab>('voces');
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [musicMuted, setMusicMuted] = useState(false);
  const [playingSfxId, setPlayingSfxId] = useState<SceneSfxPresetId | null>(null);
  const [selectedMood, setSelectedMood] = useState(project.universe.musicStyle || MUSIC_MOODS[0].label);
  const [importedAudioUrl, setImportedAudioUrl] = useState<string | null>(null);
  const [importedAudioName, setImportedAudioName] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [speechTick, setSpeechTick] = useState(0);
  const [showDeviceGuide, setShowDeviceGuide] = useState(false);

  // Voice preview controls (shared editable phrase + pitch/rate/volume)
  const [sampleText, setSampleText] = useState(
    'Bajo el agua oscura, el faro despertó para devolvernos el último recuerdo.'
  );
  const [pitch, setPitch] = useState(1.0);
  const [rate, setRate] = useState(0.96);
  const [volume, setVolume] = useState(0.95);
  const [assignCharId, setAssignCharId] = useState(project.characters[0]?.id || '');

  // Stored voice overrides (localStorage)
  const [savedVoicesMap, setSavedVoicesMap] = useState(() => loadSavedCharacterVoices());
  const [lastUsedByKey, setLastUsedByKey] = useState<Record<string, SpokenLineReport>>({});

  // Sequential episode dialogue playback state
  const [seqPlaying, setSeqPlaying] = useState(false);
  const [seqPaused, setSeqPaused] = useState(false);
  const [seqIndex, setSeqIndex] = useState<number>(-1);
  const [seqActiveReport, setSeqActiveReport] = useState<SpokenLineReport | null>(null);
  const seqCancelRef = useRef(false);
  const seqPausedRef = useRef(false);

  // Per-scene assignment selector
  const [selectedFrameId, setSelectedFrameId] = useState(project.frames[0]?.id || '');
  const [selfTests, setSelfTests] = useState<AudioDirectorSelfTestResult[] | null>(null);

  const musicRef = useRef<UnderwaterMusicEngine | null>(null);
  const sfxRef = useRef<SceneSfxEngine | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const onVoicesChanged = () => setSpeechTick((t) => t + 1);
    window.speechSynthesis.addEventListener?.('voiceschanged', onVoicesChanged);
    // Some browsers populate voices asynchronously shortly after mount
    const t = window.setTimeout(() => setSpeechTick((v) => v + 1), 350);
    return () => {
      window.clearTimeout(t);
      window.speechSynthesis.removeEventListener?.('voiceschanged', onVoicesChanged);
      seqCancelRef.current = true;
      window.speechSynthesis.cancel();
      musicRef.current?.stop();
      musicRef.current = null;
      sfxRef.current?.stop();
      sfxRef.current = null;
      if (importedAudioUrl) URL.revokeObjectURL(importedAudioUrl);
    };
  }, [importedAudioUrl]);

  const allSystemVoices = useMemo(() => {
    void speechTick;
    return getAllSystemVoices();
  }, [speechTick]);

  const speechSupport = useMemo(() => {
    void speechTick;
    return checkSpanishSpeechSupport();
  }, [speechTick]);

  const spanishVoices = useMemo(() => {
    void speechTick;
    return getSpanishVoices();
  }, [speechTick]);

  const sortedFrames = useMemo(
    () => [...project.frames].sort((a, b) => a.order - b.order),
    [project.frames]
  );

  // Prefer the 1-minute vertical episode lines if present, otherwise frames with dialogue
  const episodeLines = useMemo(() => {
    const vertical = sortedFrames.filter((f) => f.id.startsWith('ep-v1-'));
    const source = vertical.length > 0 ? vertical : sortedFrames;
    return source
      .map((frame) => {
        const speaker = getSpeakerFromFrame(frame) || frame.speaker || 'Narradora';
        const text = getCleanSubtitleLine(frame) || frame.dialogue || frame.subtitles || '';
        return { frame, speaker, text: text.trim() };
      })
      .filter((item) => item.text.length > 0);
  }, [sortedFrames]);

  const activeFrame = sortedFrames.find((f) => f.id === selectedFrameId) || sortedFrames[0];
  const activeFrameAudio = activeFrame ? project.frameAudioPresets?.[activeFrame.id] || {} : {};

  const stopSequentialDialogue = () => {
    seqCancelRef.current = true;
    seqPausedRef.current = false;
    setSeqPlaying(false);
    setSeqPaused(false);
    setSeqIndex(-1);
    setSeqActiveReport(null);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore
      }
    }
  };

  const stopAllAudio = () => {
    stopSequentialDialogue();
    musicRef.current?.stop();
    musicRef.current = null;
    setMusicPlaying(false);
    sfxRef.current?.stop();
    sfxRef.current = null;
    setPlayingSfxId(null);
  };

  const resolveParamsForSpeaker = (speakerName: string, frameId?: string) => {
    const norm = normalizeSpeakerKey(speakerName);
    const matchedChar = project.characters.find((c) => {
      const cn = normalizeSpeakerKey(c.name);
      return cn === norm || norm.includes(cn) || cn.includes(norm);
    });
    const baseProfile = getVoiceProfileForSpeaker(speakerName);
    const framePresetId = frameId ? project.frameAudioPresets?.[frameId]?.voicePresetId : undefined;
    const framePreset = getVoicePresetById(framePresetId);

    const localCharCfg = matchedChar ? savedVoicesMap[matchedChar.id] : undefined;
    const localSpeakerCfg = savedVoicesMap[`speaker:${norm}`];
    const projCharCfg = matchedChar ? project.characterVoiceSettings?.[matchedChar.id] : undefined;

    const chosenPresetId =
      framePreset?.id || localCharCfg?.presetId || localSpeakerCfg?.presetId || projCharCfg?.presetId;
    const chosenPreset = getVoicePresetById(chosenPresetId);

    const finalPitch =
      localCharCfg?.pitch ??
      localSpeakerCfg?.pitch ??
      projCharCfg?.pitch ??
      chosenPreset?.pitch ??
      baseProfile.pitch;
    const finalRate =
      localCharCfg?.rate ??
      localSpeakerCfg?.rate ??
      projCharCfg?.rate ??
      chosenPreset?.rate ??
      baseProfile.rate;
    const finalVolume =
      localCharCfg?.volume ??
      localSpeakerCfg?.volume ??
      projCharCfg?.volume ??
      chosenPreset?.volume ??
      baseProfile.volume;
    const preferredVoiceURI = localCharCfg?.voiceURI || localSpeakerCfg?.voiceURI;
    const preferGender = chosenPreset?.preferGender ?? baseProfile.preferGender;

    return {
      key: matchedChar?.id || baseProfile.key,
      label: matchedChar?.name || speakerName || baseProfile.label,
      presetLabel: chosenPreset?.label,
      preferGender,
      pitch: finalPitch,
      rate: finalRate,
      volume: finalVolume,
      preferredVoiceURI,
      badgeClass: baseProfile.badgeClass,
    };
  };

  const speakWithPreset = (
    key: string,
    label: string,
    preferGender: 'female' | 'male' | 'neutral',
    usePitch: number,
    useRate: number,
    useVolume: number,
    textOverride?: string,
    preferredVoiceURI?: string
  ) => {
    stopSequentialDialogue();
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setNotice(
        `«${label}» está guardado como perfil preparado (este navegador no admite Web Speech / speechSynthesis).`
      );
      return;
    }

    const picked = pickVoiceWithHonestFallback(
      { key: label || key, preferGender },
      preferredVoiceURI,
      allSystemVoices
    );

    if (!picked.voice && allSystemVoices.length === 0) {
      setNotice(
        `«${label}» está guardado como perfil preparado: este navegador no reportó voces instaladas todavía. Pulsa «Actualizar voces» o revisa el idioma del sistema.`
      );
      return;
    }

    const text = (textOverride ?? sampleText).trim() || `Prueba de voz para ${label}.`;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      if (picked.voice) {
        utter.voice = picked.voice;
        utter.lang = picked.voice.lang || 'es-ES';
      } else {
        utter.lang = 'es-ES';
      }
      utter.pitch = usePitch;
      utter.rate = useRate;
      utter.volume = Math.max(0, Math.min(1, useVolume));

      const report: SpokenLineReport = {
        speaker: label,
        voiceName: picked.voiceName,
        voiceLang: picked.voiceLang,
        pitch: usePitch,
        rate: useRate,
        volume: Math.max(0, Math.min(1, useVolume)),
        usedFallbackNonSpanish: picked.usedFallbackNonSpanish,
        text,
      };
      setLastUsedByKey((prev) => ({ ...prev, [key]: report }));
      window.speechSynthesis.speak(utter);

      const fallbackTag = picked.usedFallbackNonSpanish
        ? ' [Aviso honesto: no hay voz en español instalada; se usó respaldo del sistema]'
        : '';
      setNotice(
        `Escuchando «${label}» con voz real «${report.voiceName}» (${report.voiceLang}) · Tono ${usePitch.toFixed(2)} · Vel. ${useRate.toFixed(2)}x · Vol. ${Math.round(report.volume * 100)}%.${fallbackTag}`
      );
    } catch {
      setNotice(`No se pudo iniciar la reproducción de «${label}» en este navegador.`);
    }
  };

  const ensureBgMusicForDialogue = () => {
    if (!musicRef.current) {
      const eng = new UnderwaterMusicEngine();
      eng.setMuted(musicMuted);
      const started = eng.start(0.05);
      if (started) {
        musicRef.current = eng;
        setMusicPlaying(true);
      }
    } else {
      musicRef.current.setMuted(musicMuted);
      musicRef.current.setVolume(0.05);
    }
  };

  const toggleMusicMute = () => {
    const nextMuted = !musicMuted;
    setMusicMuted(nextMuted);
    musicRef.current?.setMuted(nextMuted);
  };

  const toggleSequentialPause = () => {
    if (!seqPlaying || typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    if (seqPaused) {
      seqPausedRef.current = false;
      setSeqPaused(false);
      try {
        window.speechSynthesis.resume();
      } catch {
        // ignore
      }
    } else {
      seqPausedRef.current = true;
      setSeqPaused(true);
      try {
        window.speechSynthesis.pause();
      } catch {
        // ignore
      }
    }
  };

  const playSequentialDialogue = (startAt = 0) => {
    if (episodeLines.length === 0) {
      setNotice('No hay líneas de diálogo disponibles para reproducir.');
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setNotice('Este navegador no admite Web Speech / speechSynthesis.');
      return;
    }

    stopSequentialDialogue();
    ensureBgMusicForDialogue();
    seqCancelRef.current = false;
    seqPausedRef.current = false;
    setSeqPlaying(true);
    setSeqPaused(false);

    const speakStep = (idx: number) => {
      if (seqCancelRef.current || idx >= episodeLines.length) {
        setSeqPlaying(false);
        setSeqPaused(false);
        if (!seqCancelRef.current) {
          setSeqIndex(-1);
          setSeqActiveReport(null);
          setNotice('Reproducción secuencial del episodio completada.');
        }
        return;
      }

      const item = episodeLines[idx];
      const params = resolveParamsForSpeaker(item.speaker, item.frame.id);
      const picked = pickVoiceWithHonestFallback(
        { key: item.speaker, preferGender: params.preferGender },
        params.preferredVoiceURI,
        getAllSystemVoices()
      );

      const report: SpokenLineReport = {
        speaker: item.speaker,
        voiceName: picked.voiceName,
        voiceLang: picked.voiceLang,
        pitch: params.pitch,
        rate: params.rate,
        volume: Math.max(0, Math.min(1, params.volume)),
        usedFallbackNonSpanish: picked.usedFallbackNonSpanish,
        text: item.text,
      };

      setSeqIndex(idx);
      setSeqActiveReport(report);
      setLastUsedByKey((prev) => ({ ...prev, [params.key]: report }));

      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(item.text);
        if (picked.voice) {
          utter.voice = picked.voice;
          utter.lang = picked.voice.lang || 'es-ES';
        } else {
          utter.lang = 'es-ES';
        }
        utter.pitch = report.pitch;
        utter.rate = report.rate;
        utter.volume = report.volume;

        let advanced = false;
        const advance = () => {
          if (advanced || seqCancelRef.current) return;
          advanced = true;
          window.setTimeout(() => speakStep(idx + 1), 220);
        };

        utter.onend = advance;
        utter.onerror = () => advance();
        window.speechSynthesis.speak(utter);
      } catch {
        setSeqPlaying(false);
        setNotice('No se pudo continuar la secuencia de voz en este navegador.');
      }
    };

    speakStep(startAt);
  };

  const handleAssignPresetToChar = (preset: VoicePresetItem, charId: string) => {
    const char = project.characters.find((c) => c.id === charId);
    if (!char) return;
    const prevCfg = savedVoicesMap[char.id];
    onUpdateProject((p) =>
      assignVoicePresetToCharacter(p, char.id, preset.id, {
        pitch: preset.pitch,
        rate: preset.rate,
        volume: preset.volume,
        voiceURI: prevCfg?.voiceURI,
      })
    );
    setSavedVoicesMap(loadSavedCharacterVoices());
    setNotice(
      `Perfil «${preset.label}» asignado y guardado en localStorage para ${char.name}. No se alteró ningún cuadro ni diálogo.`
    );
  };

  const handleAssignSystemVoiceToChar = (charId: string, voiceURI: string) => {
    const char = project.characters.find((c) => c.id === charId);
    if (!char) return;
    const existing = savedVoicesMap[charId];
    const projExisting = project.characterVoiceSettings?.[charId];
    const baseProfile = getVoiceProfileForSpeaker(char.name);
    const presetId = existing?.presetId || projExisting?.presetId || 'masculina_cine';
    const nextCfg = {
      presetId,
      pitch: existing?.pitch ?? projExisting?.pitch ?? baseProfile.pitch,
      rate: existing?.rate ?? projExisting?.rate ?? baseProfile.rate,
      volume: existing?.volume ?? projExisting?.volume ?? baseProfile.volume,
      voiceURI: voiceURI || undefined,
      speakerName: char.name,
    };
    saveCharacterVoiceConfig(charId, nextCfg);
    saveCharacterVoiceConfig(`speaker:${normalizeSpeakerKey(char.name)}`, nextCfg);
    setSavedVoicesMap(loadSavedCharacterVoices());
    const found = allSystemVoices.find((v) => v.voiceURI === voiceURI);
    setNotice(
      found
        ? `Voz del sistema «${found.name}» (${found.lang}) guardada para ${char.name}.`
        : `${char.name} volvió a selección automática de voz en español.`
    );
  };

  const toggleMusicPreview = () => {
    if (musicPlaying) {
      musicRef.current?.stop();
      musicRef.current = null;
      setMusicPlaying(false);
    } else {
      const eng = new UnderwaterMusicEngine();
      eng.setMuted(musicMuted);
      const started = eng.start(0.06);
      if (started) {
        musicRef.current = eng;
        setMusicPlaying(true);
      } else {
        setNotice('Este navegador no permitió iniciar el motor WebAudio.');
      }
    }
  };

  const toggleSfxPreview = (sfxId: SceneSfxPresetId) => {
    if (playingSfxId === sfxId) {
      sfxRef.current?.stop();
      sfxRef.current = null;
      setPlayingSfxId(null);
      return;
    }
    const eng = sfxRef.current || new SceneSfxEngine();
    sfxRef.current = eng;
    const ok = eng.start(sfxId, volume);
    if (ok) {
      setPlayingSfxId(sfxId);
      const label = SCENE_SFX_OPTIONS.find((s) => s.id === sfxId)?.label || sfxId;
      setNotice(`Escuchando efecto local «${label}» (WebAudio gratuito).`);
    } else {
      setNotice('Este navegador no permitió iniciar el sintetizador de efectos WebAudio.');
    }
  };

  const applyMusicToProject = (moodLabel: string) => {
    setSelectedMood(moodLabel);
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      universe: { ...p.universe, musicStyle: moodLabel },
    }));
    setNotice(`Guardé «${moodLabel}» como estilo musical principal en Universo. No modifiqué ni agregué cuadros.`);
  };

  const handleAssignFrameAudio = (patch: { voicePresetId?: string; musicMood?: string; sfxId?: SceneSfxPresetId }) => {
    if (!activeFrame) return;
    onUpdateProject((p) => assignAudioToFrame(p, activeFrame.id, patch));
    setNotice(
      `Audio actualizado solo para el cuadro #${activeFrame.order}. Sus diálogos, subtítulos y prompt visual siguen intactos.`
    );
  };

  const handleImportAudio = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (importedAudioUrl) URL.revokeObjectURL(importedAudioUrl);
    const url = URL.createObjectURL(file);
    setImportedAudioUrl(url);
    setImportedAudioName(file.name);
    setNotice(`Audio «${file.name}» cargado localmente en tu navegador (no se sube a ningún servidor).`);
    e.target.value = '';
  };

  const handleRunTests = () => {
    const res = runAudioDirectorSelfTests(project, spanishVoices, speechSupport.supported);
    setSelfTests(res);
    setNotice(`Pruebas internas de Audio Director: ${res.filter((r) => r.passed).length}/${res.length} correctas.`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 left-10 h-44 w-44 rounded-full bg-[#EAB44A]/14 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F7CC6B]">
              <Headphones className="h-4 w-4" />
              Actualización 6 · Biblioteca de Voces y Audio por Escena
            </span>
            <button
              type="button"
              onClick={stopAllAudio}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Square className="h-3.5 w-3.5 text-[#FCA5A5]" />
              Detener todo
            </button>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO AUDIO DIRECTOR
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Biblioteca de voces reales y gratuitas del navegador (Web Speech / speechSynthesis) con
            perfiles diferenciados guardados por personaje, subtítulos sincronizados y música suave
            para «{project.title}» sin pagos, sin claves y sin alterar diálogos ni cuadros.
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-violet-300/[0.18] bg-[#080B18]/80 px-3.5 py-2.5 text-xs text-[#C4CCE2]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
            <span>
              {AUDIO_HONESTY_NOTE} Priorizamos siempre las voces más naturales de tu dispositivo y
              evitamos efectos robóticos salvo en el perfil «Robot».
            </span>
          </div>

          {onNavigate && (
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('cinema')}
                className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              >
                <Clapperboard className="h-3.5 w-3.5 text-[#93C5FD]" />
                NEXO CINEMA
              </button>
              <button
                type="button"
                onClick={() => onNavigate('biblia')}
                className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              >
                <BookOpenText className="h-3.5 w-3.5 text-[#F7CC6B]" />
                PRODUCTION BIBLE
              </button>
              <button
                type="button"
                onClick={() => onNavigate('lienzo')}
                className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              >
                <Film className="h-3.5 w-3.5 text-[#C4B5FD]" />
                NEXO INFINITY
              </button>
              <button
                type="button"
                onClick={() => onNavigate('calidad')}
                className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              >
                <ShieldCheck className="h-3.5 w-3.5 text-[#7BE0B2]" />
                QUALITY LAB
              </button>
              <button
                type="button"
                onClick={() => onNavigate('produccion')}
                className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
              >
                PRODUCTION MANAGER
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Honest Browser Support Bar */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Voces en español en este navegador</p>
          <p className={`mt-1 text-lg font-bold ${speechSupport.hasSpanishVoice ? 'text-[#7BE0B2]' : 'text-[#FDE6A8]'}`}>
            {speechSupport.hasSpanishVoice
              ? `${speechSupport.spanishVoiceCount} en español (${speechSupport.totalVoiceCount} totales)`
              : speechSupport.supported
                ? `Sin voces ES (${speechSupport.totalVoiceCount} del sistema)`
                : 'No disponible'}
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Perfiles en Biblioteca</p>
          <p className="font-mono-num mt-1 text-lg font-bold text-[#F7CC6B]">
            {VOICE_LIBRARY_PRESETS.length} + {project.characters.length} personajes
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Música y SFX locales</p>
          <p className="mt-1 text-lg font-bold text-[#C4B5FD]">WebAudio gratuito</p>
        </div>
      </div>

      {/* Honest notice if no Spanish voices installed */}
      {speechSupport.supported && !speechSupport.hasSpanishVoice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#EAB44A]/45 bg-[#261B09]/90 p-3.5 text-xs text-[#FDE6A8]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F7CC6B]" />
          <span>
            <strong>Aviso honesto:</strong> este navegador no tiene voces en español instaladas
            ahora mismo.{' '}
            {allSystemVoices.length > 0
              ? `Se usarán las ${allSystemVoices.length} voces disponibles del sistema como respaldo para que puedas escuchar los diálogos.`
              : 'No se detectaron voces del sistema todavía; prueba actualizar la lista o usar Chrome/Edge/Safari con voces instaladas.'}
          </span>
        </div>
      )}

      {notice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 p-3.5 text-sm text-[#D7F5E8]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
            <X className="h-4 w-4 text-[#7BE0B2]" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            { id: 'voces', label: 'Biblioteca de Voces', icon: Mic2 },
            { id: 'escenas', label: 'Audio por escena', icon: Film },
            { id: 'musica_sfx', label: 'Música y efectos', icon: Waves },
            { id: 'pruebas', label: 'Pruebas internas', icon: FlaskConical },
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

      {/* TAB 1: BIBLIOTECA DE VOCES */}
      {tab === 'voces' && (
        <div className="space-y-6">
          {/* PANEL: PRUEBA DE VOCES DEL SISTEMA */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Prueba de voces del sistema
                </h2>
                <p className="text-xs text-[#AEB7D1]">
                  Voces REALES detectadas por este navegador (nombre e idioma exactos).
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowDeviceGuide(true);
                    setSpeechTick((v) => v + 1);
                    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
                      const voices = getAllSystemVoices();
                      const picked = pickVoiceWithHonestFallback(
                        { key: 'prueba', preferGender: 'female' },
                        undefined,
                        voices
                      );
                      try {
                        window.speechSynthesis.cancel();
                        const u = new SpeechSynthesisUtterance(
                          sampleText.trim() || 'Hola, esta es la prueba de voz de NexoVerse Studio.'
                        );
                        if (picked.voice) {
                          u.voice = picked.voice;
                          u.lang = picked.voice.lang || 'es-ES';
                        } else {
                          u.lang = 'es-ES';
                        }
                        u.volume = Math.max(0.2, volume);
                        window.speechSynthesis.speak(u);
                        setNotice(
                          voices.length > 0
                            ? `Prueba enviada a tu dispositivo usando «${picked.voiceName}» (${picked.voiceLang}). Si no escuchas nada, revisa el volumen o abre en Chrome/Edge.`
                            : 'Este navegador permite Web Speech pero aún no reportó voces instaladas. Sigue las instrucciones de abajo.'
                        );
                      } catch {
                        setNotice('No se pudo reproducir la prueba en este navegador. Abre la app en Chrome o Edge.');
                      }
                    } else {
                      setNotice(
                        'Este navegador no admite Web Speech / speechSynthesis. Sigue los pasos de abajo para probar las voces en Chrome o Edge.'
                      );
                    }
                  }}
                  className="btn-gold inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                >
                  <Volume2 className="h-3.5 w-3.5" />
                  Probar voz en mi dispositivo
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSpeechTick((v) => v + 1);
                    setNotice(
                      `Lista actualizada: ${getAllSystemVoices().length} voces detectadas (${getSpanishVoices().length} en español).`
                    );
                  }}
                  className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Actualizar voces
                </button>
              </div>
            </div>

            {(showDeviceGuide || !speechSupport.supported || allSystemVoices.length === 0) && (
              <div className="space-y-1.5 rounded-xl border border-[#38BDF8]/35 bg-[#0A1728]/90 p-3.5 text-xs text-[#E0F2FE]">
                <p className="font-semibold text-[#7DD3FC]">
                  Cómo probar la voz real en tu dispositivo (gratis, sin claves):
                </p>
                <ol className="list-decimal space-y-1 pl-5 text-[#BAE6FD]">
                  <li>
                    Si estás dentro de una vista previa integrada, abre el enlace de la app en{' '}
                    <strong>Chrome</strong> o <strong>Edge</strong> en tu teléfono o PC.
                  </li>
                  <li>Sube el volumen multimedia de tu dispositivo (no el de llamadas).</li>
                  <li>
                    Toca <strong>«Actualizar voces»</strong> para listar las voces reales instaladas
                    y luego pulsa <strong>«Escuchar voz»</strong> en cualquier personaje.
                  </li>
                </ol>
              </div>
            )}

            {allSystemVoices.length === 0 ? (
              <p className="rounded-xl border border-[#EAB44A]/35 bg-[#080B18] p-3 text-xs text-[#FDE6A8]">
                {!speechSupport.supported
                  ? 'Este navegador no admite Web Speech / speechSynthesis. El aviso es honesto: no se simula voz aquí; al abrir en Chrome o Edge verás tus voces reales.'
                  : 'No se detectaron voces del sistema todavía en este navegador. Prueba «Actualizar voces» o abre en Chrome/Edge con voces instaladas.'}
              </p>
            ) : (
              <div className="max-h-48 overflow-y-auto rounded-xl border border-violet-300/[0.16] bg-[#080B18]/90 p-3">
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {allSystemVoices.map((v) => {
                    const isEs = Boolean(v.lang && v.lang.toLowerCase().startsWith('es'));
                    return (
                      <div
                        key={`${v.voiceURI}-${v.name}`}
                        className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[11px] ${
                          isEs
                            ? 'border-[#34A876]/40 bg-[#34A876]/10 text-[#D7F5E8]'
                            : 'border-white/[0.08] bg-[#0E1226] text-[#C4CCE2]'
                        }`}
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-white">{v.name}</p>
                          <p className="text-[10px] opacity-80">
                            {v.lang || 'sin idioma'} · {v.localService ? 'Local' : 'Red'}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            speakWithPreset(
                              `sys:${v.voiceURI}`,
                              v.name,
                              'neutral',
                              1.0,
                              0.96,
                              volume,
                              sampleText,
                              v.voiceURI
                            )
                          }
                          className="shrink-0 rounded-md border border-[#EAB44A]/45 bg-[#EAB44A]/15 px-2 py-1 text-[10px] font-semibold text-[#FDE6A8] hover:bg-[#EAB44A]/25"
                        >
                          Escuchar
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {Object.keys(lastUsedByKey).length > 0 && (
              <div className="space-y-2 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-3.5 text-xs">
                <p className="font-semibold text-[#F7CC6B]">
                  Última voz real usada en cada prueba:
                </p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {Object.values(lastUsedByKey).map((rep) => (
                    <div
                      key={`${rep.speaker}-${rep.voiceName}`}
                      className="rounded-lg border border-white/[0.08] bg-[#0E1226] px-3 py-2 text-[11px] text-[#C4CCE2]"
                    >
                      <p className="font-bold text-white">{rep.speaker}</p>
                      <p>
                        Voz: <span className="text-[#7BE0B2]">{rep.voiceName}</span> ({rep.voiceLang})
                      </p>
                      <p className="text-[#9EA7C2]">
                        Tono {rep.pitch.toFixed(2)} · Vel. {rep.rate.toFixed(2)}x · Vol.{' '}
                        {Math.round(rep.volume * 100)}%
                        {rep.usedFallbackNonSpanish ? ' · Respaldo no-ES' : ''}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* SEQUENTIAL EPISODE DIALOGUE PLAYER WITH SUBTITLES & LOW MUSIC */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-white">
                  Reproducir diálogos del episodio en secuencia
                </h2>
                <p className="text-xs text-[#AEB7D1]">
                  Cada personaje habla con su voz guardada, subtítulos resaltados y música suave de
                  fondo con botón para silenciar.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {!seqPlaying ? (
                  <button
                    type="button"
                    onClick={() => playSequentialDialogue(0)}
                    className="btn-gold inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                  >
                    <Play className="h-4 w-4" />
                    Reproducir diálogo
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={toggleSequentialPause}
                      className="btn-gold inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                    >
                      {seqPaused ? <Play className="h-4 w-4" /> : <Pause className="h-4 w-4" />}
                      {seqPaused ? 'Reanudar' : 'Pausar'}
                    </button>
                    <button
                      type="button"
                      onClick={stopSequentialDialogue}
                      className="btn-violet inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                    >
                      <Square className="h-3.5 w-3.5 text-[#FCA5A5]" />
                      Detener diálogo
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={toggleMusicMute}
                  className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold ${
                    musicMuted
                      ? 'border-white/[0.15] bg-[#0B0E1E] text-[#AEB7D1]'
                      : 'border-[#EAB44A]/55 bg-[#EAB44A]/15 text-[#FDE6A8]'
                  }`}
                >
                  {musicMuted ? <VolumeX className="h-4 w-4" /> : <Music className="h-4 w-4" />}
                  {musicMuted ? 'Música silenciada' : 'Silenciar música'}
                </button>
              </div>
            </div>

            {seqActiveReport && (
              <div className="rounded-xl border border-[#EAB44A]/45 bg-[#120F07] px-4 py-3 text-xs">
                <p className="font-semibold text-[#F7CC6B]">
                  Hablando ahora: {seqActiveReport.speaker} · Voz real: {seqActiveReport.voiceName} ({seqActiveReport.voiceLang})
                </p>
                <p className="mt-1 text-base font-semibold text-white">«{seqActiveReport.text}»</p>
              </div>
            )}

            <div className="max-h-60 space-y-1.5 overflow-y-auto rounded-xl border border-violet-300/[0.16] bg-[#080B18]/85 p-3">
              {episodeLines.map((item, idx) => {
                const isActive = idx === seqIndex;
                return (
                  <button
                    key={item.frame.id}
                    type="button"
                    onClick={() => playSequentialDialogue(idx)}
                    className={`flex w-full items-start gap-3 rounded-lg border px-3 py-2 text-left text-xs transition-all ${
                      isActive
                        ? 'border-[#EAB44A]/70 bg-[#EAB44A]/18 text-white shadow-[0_0_16px_rgba(234,180,74,0.18)]'
                        : 'border-white/[0.06] bg-[#0C1022] text-[#C4CCE2] hover:border-violet-300/35'
                    }`}
                  >
                    <span className="font-mono-num mt-0.5 shrink-0 text-[10px] text-[#9EA7C2]">
                      #{item.frame.order}
                    </span>
                    <div className="min-w-0 flex-1">
                      <span className="font-bold text-[#FDE6A8]">{item.speaker}:</span>{' '}
                      <span className={isActive ? 'font-semibold text-white' : ''}>
                        {item.text}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Shared Test Controls */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              Controles de prueba en vivo
            </h2>
            <input
              type="text"
              value={sampleText}
              onChange={(e) => setSampleText(e.target.value)}
              placeholder="Escribe una frase de prueba..."
              className="min-h-[46px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white placeholder-[#7E88AD]"
            />
            <div className="grid gap-4 sm:grid-cols-4">
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#D6DDF0]">Tono ({pitch.toFixed(2)})</span>
                <input
                  type="range"
                  min="0.6"
                  max="1.4"
                  step="0.02"
                  value={pitch}
                  onChange={(e) => setPitch(Number(e.target.value))}
                  className="w-full accent-[#EAB44A]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#D6DDF0]">Velocidad ({rate.toFixed(2)}x)</span>
                <input
                  type="range"
                  min="0.7"
                  max="1.3"
                  step="0.02"
                  value={rate}
                  onChange={(e) => setRate(Number(e.target.value))}
                  className="w-full accent-[#7BE0B2]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#D6DDF0]">Volumen ({Math.round(volume * 100)}%)</span>
                <input
                  type="range"
                  min="0.1"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full accent-[#C4B5FD]"
                />
              </label>
              <label className="space-y-1 text-xs">
                <span className="font-semibold text-[#D6DDF0]">Asignar perfil a:</span>
                <select
                  value={assignCharId}
                  onChange={(e) => setAssignCharId(e.target.value)}
                  className="min-h-[40px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white"
                >
                  {project.characters.map((c) => (
                    <option key={c.id} value={c.id} className="bg-[#080B18]">
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          </section>

          {/* Real project characters */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-white">
              Voces de los {project.characters.length} personajes reales (guardadas en localStorage)
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {project.characters.map((char) => {
                const profile = getVoiceProfileForSpeaker(char.name);
                const localCfg = savedVoicesMap[char.id];
                const saved = project.characterVoiceSettings?.[char.id];
                const assignedPreset = getVoicePresetById(localCfg?.presetId || saved?.presetId);
                const activePitch = localCfg?.pitch ?? saved?.pitch ?? assignedPreset?.pitch ?? profile.pitch;
                const activeRate = localCfg?.rate ?? saved?.rate ?? assignedPreset?.rate ?? profile.rate;
                const activeVol = localCfg?.volume ?? saved?.volume ?? assignedPreset?.volume ?? volume;
                const avail = evaluateVoiceAvailability(
                  {
                    preferGender: assignedPreset?.preferGender ?? profile.preferGender,
                    isRoboticIntentional: assignedPreset?.isRoboticIntentional,
                  },
                  spanishVoices,
                  speechSupport.supported,
                  allSystemVoices,
                  localCfg?.voiceURI
                );
                const lastUsed = lastUsedByKey[char.id];
                return (
                  <div
                    key={char.id}
                    className="space-y-2.5 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-4 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-base font-bold text-white">{char.name}</p>
                        <p className="text-[#9EA7C2]">
                          {assignedPreset ? `Perfil asignado: ${assignedPreset.label}` : char.lock?.voice || char.role}
                        </p>
                      </div>
                      <span
                        className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                          avail.playableNow
                            ? 'border-[#34A876]/45 bg-[#34A876]/14 text-[#7BE0B2]'
                            : 'border-[#EAB44A]/45 bg-[#EAB44A]/14 text-[#FDE6A8]'
                        }`}
                      >
                        {avail.statusLabel}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#AEB7D1]">
                      Calidad: <strong className="text-white">{avail.qualityLabel}</strong>
                      {avail.matchedVoiceName
                        ? ` · Voz: ${avail.matchedVoiceName} (${avail.matchedVoiceLang})`
                        : ''}
                    </p>
                    <p className="text-[11px] text-[#7E88AD]">
                      Tono {activePitch.toFixed(2)} · Vel. {activeRate.toFixed(2)}x · Vol.{' '}
                      {Math.round(activeVol * 100)}%
                    </p>
                    {allSystemVoices.length > 0 && (
                      <label className="block space-y-1 text-[11px]">
                        <span className="text-[#9EA7C2]">Voz del sistema para {char.name}:</span>
                        <select
                          value={localCfg?.voiceURI || ''}
                          onChange={(e) => handleAssignSystemVoiceToChar(char.id, e.target.value)}
                          className="min-h-[36px] w-full rounded-lg border border-violet-300/[0.18] bg-[#0E1226] px-2.5 text-[11px] text-white"
                        >
                          <option value="">Automática (mejor voz disponible)</option>
                          {allSystemVoices.map((v) => (
                            <option key={v.voiceURI} value={v.voiceURI} className="bg-[#0E1226]">
                              {v.name} ({v.lang})
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                    {lastUsed && (
                      <p className="rounded-lg bg-[#0E1226] px-2.5 py-1.5 text-[10px] text-[#7BE0B2]">
                        Última prueba: {lastUsed.voiceName} ({lastUsed.voiceLang})
                      </p>
                    )}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          speakWithPreset(
                            char.id,
                            char.name,
                            assignedPreset?.preferGender ?? profile.preferGender,
                            activePitch,
                            activeRate,
                            activeVol,
                            sampleText,
                            localCfg?.voiceURI
                          )
                        }
                        className="btn-gold inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Escuchar voz
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 9 Reusable Presets */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-white">
              9 perfiles reutilizables de voz
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {VOICE_LIBRARY_PRESETS.map((preset) => {
                const avail = evaluateVoiceAvailability(
                  preset,
                  spanishVoices,
                  speechSupport.supported,
                  allSystemVoices
                );
                return (
                  <div
                    key={preset.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/85 p-4 text-xs"
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-white">{preset.label}</h3>
                        <span
                          className={`shrink-0 rounded-md border px-2 py-0.5 text-[10px] font-semibold ${
                            avail.playableNow
                              ? 'border-[#34A876]/45 bg-[#34A876]/14 text-[#7BE0B2]'
                              : 'border-[#EAB44A]/45 bg-[#EAB44A]/14 text-[#FDE6A8]'
                          }`}
                        >
                          {avail.statusLabel}
                        </span>
                      </div>
                      <p className="leading-relaxed text-[#C4CCE2]">{preset.description}</p>
                      <p className="text-[11px] text-[#9EA7C2]">
                        Calidad: <strong className="text-white">{avail.qualityLabel}</strong>
                        {preset.isRoboticIntentional ? ' · Efecto robótico intencional' : ''}
                      </p>
                      <p className="text-[11px] text-[#7E88AD]">
                        Tono {preset.pitch.toFixed(2)} · Vel. {preset.rate.toFixed(2)}x · Vol.{' '}
                        {Math.round(preset.volume * 100)}%
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setPitch(preset.pitch);
                          setRate(preset.rate);
                          setVolume(preset.volume);
                          speakWithPreset(
                            `preset:${preset.id}`,
                            preset.label,
                            preset.preferGender,
                            preset.pitch,
                            preset.rate,
                            preset.volume,
                            sampleText || preset.sampleLine
                          );
                        }}
                        className="btn-gold inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Escuchar voz
                      </button>
                      <button
                        type="button"
                        onClick={() => handleAssignPresetToChar(preset, assignCharId)}
                        className="btn-violet inline-flex min-h-[40px] flex-1 items-center justify-center rounded-xl px-3 text-xs font-semibold"
                      >
                        Asignar
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* TAB 2: AUDIO POR ESCENA / CUADRO */}
      {tab === 'escenas' && (
        <section className="cinema-card space-y-5 rounded-2xl p-5 sm:p-6">
          <div>
            <h2 className="font-display text-xl font-semibold text-white">
              Asignar voz, música y efecto por cuadro
            </h2>
            <p className="mt-1 text-xs text-[#AEB7D1]">
              Solo actualiza la pista de audio del cuadro seleccionado. Nunca altera sus diálogos,
              subtítulos, prompt visual ni agrega o borra cuadros.
            </p>
          </div>

          <label className="block space-y-1.5 text-xs">
            <span className="font-semibold text-[#F7CC6B]">Selecciona un cuadro o escena</span>
            <select
              value={activeFrame?.id || ''}
              onChange={(e) => setSelectedFrameId(e.target.value)}
              className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
            >
              {sortedFrames.map((f) => (
                <option key={f.id} value={f.id} className="bg-[#080B18]">
                  #{f.order} · {f.sequence} — {f.title} ({f.speaker || 'Sin hablante'})
                </option>
              ))}
            </select>
          </label>

          {activeFrame && (
            <div className="space-y-4 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-4">
              <div className="space-y-1 text-xs">
                <p className="text-sm font-bold text-white">
                  Cuadro #{activeFrame.order}: {activeFrame.title}
                </p>
                <p className="text-[#AEB7D1]">
                  Diálogo intacto:{' '}
                  <span className="text-[#E5E7EB]">
                    «{activeFrame.dialogue || activeFrame.subtitles || 'Sin diálogo'}»
                  </span>
                </p>
              </div>

              <div className="grid gap-3 text-xs md:grid-cols-3">
                <label className="space-y-1">
                  <span className="font-semibold text-[#D6DDF0]">Perfil de voz</span>
                  <select
                    value={activeFrameAudio.voicePresetId || ''}
                    onChange={(e) => handleAssignFrameAudio({ voicePresetId: e.target.value })}
                    className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#0E1226] px-3 text-xs text-white"
                  >
                    <option value="">Usar voz del personaje</option>
                    {VOICE_LIBRARY_PRESETS.map((v) => (
                      <option key={v.id} value={v.id} className="bg-[#0E1226]">
                        {v.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#D6DDF0]">Música de fondo</span>
                  <select
                    value={activeFrameAudio.musicMood || activeFrame.music || ''}
                    onChange={(e) => handleAssignFrameAudio({ musicMood: e.target.value })}
                    className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#0E1226] px-3 text-xs text-white"
                  >
                    {MUSIC_MOODS.map((m) => (
                      <option key={m.id} value={m.label} className="bg-[#0E1226]">
                        {m.label}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="font-semibold text-[#D6DDF0]">Efecto de sonido</span>
                  <select
                    value={activeFrameAudio.sfxId || ''}
                    onChange={(e) =>
                      handleAssignFrameAudio({ sfxId: e.target.value as SceneSfxPresetId })
                    }
                    className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#0E1226] px-3 text-xs text-white"
                  >
                    <option value="">Sin cambio</option>
                    {SCENE_SFX_OPTIONS.map((s) => (
                      <option key={s.id} value={s.id} className="bg-[#0E1226]">
                        {s.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
          )}
        </section>
      )}

      {/* TAB 3: MÚSICA, EFECTOS LOCALES & AUDIO PROPIO */}
      {tab === 'musica_sfx' && (
        <div className="space-y-6">
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-white">
                  <Music className="h-5 w-5 text-[#F7CC6B]" />
                  Música ambiental generada localmente
                </h2>
                <p className="text-xs text-[#9EA7C2]">
                  Estilo activo en el universo:{' '}
                  <strong className="text-[#E4DCFF]">{project.universe.musicStyle}</strong>
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={toggleMusicPreview}
                  className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
                >
                  {musicPlaying ? <Square className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                  {musicPlaying ? 'Detener música' : 'Escuchar piano + violonchelo'}
                </button>
                <button
                  type="button"
                  onClick={toggleMusicMute}
                  className="btn-violet inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
                >
                  {musicMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
                  {musicMuted ? 'Activar música' : 'Silenciar'}
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {MUSIC_MOODS.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => applyMusicToProject(m.label)}
                  className={`rounded-xl border p-4 text-left transition-all ${
                    selectedMood === m.label || project.universe.musicStyle === m.label
                      ? 'border-[#EAB44A]/60 bg-[#EAB44A]/14 text-white'
                      : 'border-violet-300/[0.14] bg-[#0B0E1E] text-[#D6DDF0] hover:border-violet-300/[0.35]'
                  }`}
                >
                  <p className="text-sm font-semibold">{m.label}</p>
                  <p className="mt-1 text-xs text-[#9EA7C2]">{m.detail}</p>
                </button>
              ))}
            </div>
          </section>

          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-white">
              <Waves className="h-5 w-5 text-[#7BE0B2]" />
              Efectos de sonido por escena (WebAudio local)
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {SCENE_SFX_OPTIONS.map((sfx) => {
                const isPlaying = playingSfxId === sfx.id;
                return (
                  <div
                    key={sfx.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-4 text-xs"
                  >
                    <div className="space-y-1">
                      <p className="text-sm font-bold text-white">{sfx.label}</p>
                      <p className="text-[#C4CCE2]">{sfx.description}</p>
                      <p className="text-[11px] text-[#7BE0B2]">{sfx.licenseNote}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleSfxPreview(sfx.id)}
                      className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold ${
                        isPlaying ? 'btn-gold' : 'btn-violet'
                      }`}
                    >
                      {isPlaying ? <Square className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                      {isPlaying ? 'Detener' : 'Escuchar'}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-white">
                Importar audio propio (solo en este dispositivo)
              </h2>
              <p className="text-xs text-[#9EA7C2]">
                Carga un archivo .mp3, .wav, .ogg o .m4a para escucharlo y revisarlo junto a tus
                escenas.
              </p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={handleImportAudio}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="btn-violet inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              <Upload className="h-4 w-4 text-[#F7CC6B]" />
              Elegir archivo de audio
            </button>
            {importedAudioUrl && (
              <div className="space-y-2 rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-4">
                <p className="text-xs font-semibold text-[#F7CC6B]">{importedAudioName}</p>
                <audio controls src={importedAudioUrl} className="w-full" />
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: PRUEBAS INTERNAS VISIBLES */}
      {tab === 'pruebas' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-semibold text-white">
                Pruebas internas de NEXO AUDIO DIRECTOR
              </h2>
              <p className="mt-1 text-xs text-[#AEB7D1]">
                Se ejecutan sobre una copia aislada: nunca alteran los diálogos ni los{' '}
                {project.frames.length} cuadros reales.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunTests}
              className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
            >
              <FlaskConical className="h-4 w-4" />
              Ejecutar las 4 pruebas
            </button>
          </div>
          {selfTests && (
            <div className="grid gap-3 sm:grid-cols-2">
              {selfTests.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-xl border p-4 text-xs ${
                    t.passed
                      ? 'border-[#34A876]/45 bg-[#34A876]/12 text-[#D7F5E8]'
                      : 'border-[#E05263]/55 bg-[#E05263]/14 text-[#FECACA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-white">{t.name}</span>
                    <span className="font-semibold">{t.passed ? 'PASÓ' : 'FALLÓ'}</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed">{t.detail}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
