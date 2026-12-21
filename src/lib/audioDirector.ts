import {
  AudioDirectorSelfTestResult,
  FrameAudioPresetAssignment,
  NexoProject,
  SceneSfxPresetId,
  VoicePresetItem,
} from '../types';

export const VOICE_LIBRARY_PRESETS: VoicePresetItem[] = [
  {
    id: 'masculina_cine',
    label: 'Masculina cinematográfica narrativa',
    category: 'cinematografica',
    description: 'Voz grave, cálida y narrativa para protagonistas o escenas dramáticas.',
    preferGender: 'male',
    pitch: 0.88,
    rate: 0.94,
    volume: 0.93,
    naturalPriorityNote: 'Prioriza voces masculinas naturales en español sin efecto metálico.',
    sampleLine: 'Bajo el agua oscura, el faro volvió a latir después de cien años.',
  },
  {
    id: 'femenina_natural',
    label: 'Femenina natural',
    category: 'cinematografica',
    description: 'Tono claro, expresivo y cercano; evita rigidez artificial.',
    preferGender: 'female',
    pitch: 1.04,
    rate: 0.98,
    volume: 0.95,
    naturalPriorityNote: 'Prioriza voces femeninas neuronales/naturales instaladas en el sistema.',
    sampleLine: 'Iremos juntos, pero prométeme que no soltarás mi mano.',
  },
  {
    id: 'narrador_epico',
    label: 'Narrador épico',
    category: 'narracion',
    description: 'Cadencia firme, profunda y solemne para intros y cierres de capítulo.',
    preferGender: 'male',
    pitch: 0.8,
    rate: 0.86,
    volume: 1.0,
    naturalPriorityNote: 'Mantiene tono grave realista sin distorsión robótica.',
    sampleLine: 'En Aurelia, la ciudad sumergida, un recuerdo robado despertó al mar.',
  },
  {
    id: 'villano',
    label: 'Villano',
    category: 'personaje',
    description: 'Voz contenida, pausada y calculadora con matiz grave natural.',
    preferGender: 'male',
    pitch: 0.74,
    rate: 0.9,
    volume: 0.97,
    naturalPriorityNote: 'Tensión dramática mediante ritmo lento, sin trucos metálicos.',
    sampleLine: 'Nadie roba un recuerdo si antes no entrega el suyo.',
  },
  {
    id: 'joven',
    label: 'Joven',
    category: 'personaje',
    description: 'Ágil, fresca y directa para escenas de acción o descubrimiento.',
    preferGender: 'male',
    pitch: 1.09,
    rate: 1.06,
    volume: 0.91,
    naturalPriorityNote: 'Velocidad ligeramente ágil conservando articulación natural.',
    sampleLine: '¡Rápido, la marea de luz viene directo hacia nosotros!',
  },
  {
    id: 'anciano',
    label: 'Anciano',
    category: 'personaje',
    description: 'Voz serena, sabia y pausada para guardianes o mentores.',
    preferGender: 'male',
    pitch: 0.72,
    rate: 0.8,
    volume: 0.89,
    naturalPriorityNote: 'Ritmo tranquilo con timbre cálido natural.',
    sampleLine: 'Escucha el silencio del faro: guarda nombres que el mundo olvidó.',
  },
  {
    id: 'nina',
    label: 'Niña',
    category: 'personaje',
    description: 'Suave, curiosa y ligera; tono moderado para no sonar caricaturesca.',
    preferGender: 'female',
    pitch: 1.28,
    rate: 1.02,
    volume: 0.87,
    naturalPriorityNote: 'Ajuste sutil de tono para evitar sonido artificial agudo.',
    sampleLine: 'Mira cómo brillan las estrellas debajo de las olas.',
  },
  {
    id: 'robot',
    label: 'Robot',
    category: 'especial',
    description: 'Perfil sintético intencional únicamente para androides, IA o alarmas.',
    preferGender: 'neutral',
    pitch: 0.65,
    rate: 0.92,
    volume: 0.84,
    isRoboticIntentional: true,
    naturalPriorityNote: 'Único perfil con efecto mecánico/pausado intencional.',
    sampleLine: 'Registro de memoria verificado. Compuerta abisal desbloqueada.',
  },
  {
    id: 'anime',
    label: 'Anime',
    category: 'personaje',
    description: 'Interpretación viva y energética pensada para escenas dinámicas.',
    preferGender: 'female',
    pitch: 1.16,
    rate: 1.12,
    volume: 0.99,
    naturalPriorityNote: 'Mantiene naturalidad del sistema con ritmo expresivo.',
    sampleLine: '¡No voy a rendirme hasta recuperar el último recuerdo!',
  },
];

export interface SceneSfxOption {
  id: SceneSfxPresetId;
  label: string;
  description: string;
  licenseNote: string;
}

export const SCENE_SFX_OPTIONS: SceneSfxOption[] = [
  {
    id: 'ambiente',
    label: 'Ambiente',
    description: 'Colchón profundo y cálido generado localmente con WebAudio.',
    licenseNote: 'Síntesis local gratuita (sin terceros)',
  },
  {
    id: 'tension',
    label: 'Tensión',
    description: 'Pulso grave cinematográfico suave para suspenso.',
    licenseNote: 'Síntesis local gratuita (sin terceros)',
  },
  {
    id: 'lluvia',
    label: 'Lluvia',
    description: 'Ruido filtrado delicado que simula lluvia constante.',
    licenseNote: 'Síntesis local gratuita (sin terceros)',
  },
  {
    id: 'mar',
    label: 'Mar',
    description: 'Oleaje lento con vaivén de marea en estéreo suave.',
    licenseNote: 'Síntesis local gratuita (sin terceros)',
  },
  {
    id: 'campana',
    label: 'Campana',
    description: 'Resonancia cristalina de campana de agua / faro.',
    licenseNote: 'Síntesis local gratuita (sin terceros)',
  },
];

const NATURAL_VOICE_KEYWORDS = [
  'natural',
  'neural',
  'online',
  'enhanced',
  'premium',
  'google',
  'microsoft',
  'paulina',
  'monica',
  'mónica',
  'elena',
  'sofia',
  'sofía',
  'dalia',
  'paloma',
  'lucia',
  'lucía',
  'jorge',
  'diego',
  'alvaro',
  'álvaro',
  'mateo',
  'carlos',
];

const ROBOTIC_VOICE_KEYWORDS = ['espeak', 'robot', 'compact', 'flite', 'festival', 'zarvox', 'trinoids', 'bells'];
const FEMALE_HINTS = ['paulina', 'monica', 'mónica', 'elena', 'sofia', 'sofía', 'sabina', 'laura', 'lucia', 'lucía', 'helena', 'carmen', 'valentina', 'paloma', 'camila', 'maria', 'maría', 'dalia', 'female'];
const MALE_HINTS = ['jorge', 'diego', 'pablo', 'carlos', 'raul', 'raúl', 'juan', 'andres', 'andrés', 'enrique', 'alvaro', 'álvaro', 'male', 'mateo', 'tomas', 'tomás', 'luis', 'emilio'];

export const CHARACTER_VOICE_STORAGE_KEY = 'nexoverse_character_voices_v1';

export interface StoredCharacterVoiceConfig {
  presetId: string;
  pitch: number;
  rate: number;
  volume: number;
  voiceURI?: string;
  speakerName?: string;
  updatedAt: string;
}

export function loadSavedCharacterVoices(): Record<string, StoredCharacterVoiceConfig> {
  if (typeof window === 'undefined' || !window.localStorage) return {};
  try {
    const raw = window.localStorage.getItem(CHARACTER_VOICE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, StoredCharacterVoiceConfig>) : {};
  } catch {
    return {};
  }
}

export function saveCharacterVoiceConfig(
  key: string,
  config: Omit<StoredCharacterVoiceConfig, 'updatedAt'> & { updatedAt?: string }
): Record<string, StoredCharacterVoiceConfig> {
  const current = loadSavedCharacterVoices();
  const next: Record<string, StoredCharacterVoiceConfig> = {
    ...current,
    [key]: {
      ...config,
      updatedAt: config.updatedAt || new Date().toISOString(),
    },
  };
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(CHARACTER_VOICE_STORAGE_KEY, JSON.stringify(next));
    }
  } catch {
    // ignore storage quota errors safely
  }
  return next;
}

export function pickBestNaturalVoice(
  preset: Pick<VoicePresetItem, 'preferGender' | 'isRoboticIntentional'>,
  voices: SpeechSynthesisVoice[],
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (!voices || voices.length === 0) return null;

  if (preferredVoiceURI) {
    const exact = voices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact) return exact;
  }

  const scored = voices.map((v) => {
    const name = (v.name || '').toLowerCase();
    let score = 50;
    if (v.lang && v.lang.toLowerCase().startsWith('es')) score += 40;
    if (NATURAL_VOICE_KEYWORDS.some((k) => name.includes(k))) score += 28;
    if (!preset.isRoboticIntentional && ROBOTIC_VOICE_KEYWORDS.some((k) => name.includes(k))) {
      score -= 40;
    }
    if (preset.preferGender === 'female' && FEMALE_HINTS.some((h) => name.includes(h))) score += 16;
    if (preset.preferGender === 'male' && MALE_HINTS.some((h) => name.includes(h))) score += 16;
    if (v.localService) score += 4;
    return { voice: v, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0]?.voice || voices[0];
}

export interface VoiceAvailabilityReport {
  playableNow: boolean;
  statusLabel: 'Suena en este navegador' | 'Perfil preparado';
  qualityLabel: 'Natural alta' | 'Buena' | 'Media (sistema)' | 'Respaldo no-ES' | 'Perfil preparado';
  qualityScore: number;
  matchedVoiceName: string | null;
  matchedVoiceLang: string | null;
  usedFallbackNonSpanish: boolean;
}

export function evaluateVoiceAvailability(
  preset: Pick<VoicePresetItem, 'preferGender' | 'isRoboticIntentional'>,
  spanishVoices: SpeechSynthesisVoice[],
  speechSupported: boolean,
  allVoices?: SpeechSynthesisVoice[],
  preferredVoiceURI?: string
): VoiceAvailabilityReport {
  if (!speechSupported) {
    return {
      playableNow: false,
      statusLabel: 'Perfil preparado',
      qualityLabel: 'Perfil preparado',
      qualityScore: 0,
      matchedVoiceName: null,
      matchedVoiceLang: null,
      usedFallbackNonSpanish: false,
    };
  }

  const pool = spanishVoices.length > 0 ? spanishVoices : allVoices || [];
  if (pool.length === 0) {
    return {
      playableNow: false,
      statusLabel: 'Perfil preparado',
      qualityLabel: 'Perfil preparado',
      qualityScore: 0,
      matchedVoiceName: null,
      matchedVoiceLang: null,
      usedFallbackNonSpanish: false,
    };
  }

  const chosen = pickBestNaturalVoice(
    preset,
    allVoices && preferredVoiceURI ? allVoices : pool,
    preferredVoiceURI
  );
  const chosenIsSpanish = Boolean(chosen?.lang && chosen.lang.toLowerCase().startsWith('es'));
  const nameLow = (chosen?.name || '').toLowerCase();
  const isNatural = NATURAL_VOICE_KEYWORDS.some((k) => nameLow.includes(k));
  const isRoboticSys = ROBOTIC_VOICE_KEYWORDS.some((k) => nameLow.includes(k));

  let qualityLabel: VoiceAvailabilityReport['qualityLabel'] = chosenIsSpanish ? 'Buena' : 'Respaldo no-ES';
  let qualityScore = chosenIsSpanish ? 76 : 55;

  if (!chosenIsSpanish) {
    qualityLabel = 'Respaldo no-ES';
    qualityScore = 55;
  } else if (isNatural && !isRoboticSys) {
    qualityLabel = 'Natural alta';
    qualityScore = preset.isRoboticIntentional ? 72 : 90;
  } else if (isRoboticSys && !preset.isRoboticIntentional) {
    qualityLabel = 'Media (sistema)';
    qualityScore = 45;
  }

  return {
    playableNow: true,
    statusLabel: 'Suena en este navegador',
    qualityLabel,
    qualityScore,
    matchedVoiceName: chosen?.name || null,
    matchedVoiceLang: chosen?.lang || null,
    usedFallbackNonSpanish: !chosenIsSpanish,
  };
}

export function getVoicePresetById(id?: string): VoicePresetItem | undefined {
  if (!id) return undefined;
  return VOICE_LIBRARY_PRESETS.find((p) => p.id === id);
}

export function assignVoicePresetToCharacter(
  project: NexoProject,
  characterId: string,
  presetId: string,
  overrides?: { pitch?: number; rate?: number; volume?: number; voiceURI?: string },
  persistLocal = true
): NexoProject {
  const preset = getVoicePresetById(presetId);
  if (!preset) return project;
  const char = project.characters.find((c) => c.id === characterId);
  const savedConfig = {
    presetId: preset.id,
    pitch: overrides?.pitch ?? preset.pitch,
    rate: overrides?.rate ?? preset.rate,
    volume: overrides?.volume ?? preset.volume,
    voiceURI: overrides?.voiceURI,
    speakerName: char?.name,
  };
  if (persistLocal) {
    saveCharacterVoiceConfig(characterId, savedConfig);
    if (char?.name) {
      const norm = char.name
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .trim();
      if (norm) saveCharacterVoiceConfig(`speaker:${norm}`, savedConfig);
    }
  }
  // Strictly non-destructive: does NOT modify frames, dialogues, or image prompts
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    characterVoiceSettings: {
      ...(project.characterVoiceSettings || {}),
      [characterId]: {
        presetId: preset.id,
        pitch: savedConfig.pitch,
        rate: savedConfig.rate,
        volume: savedConfig.volume,
      },
    },
  };
}

export function assignAudioToFrame(
  project: NexoProject,
  frameId: string,
  patch: FrameAudioPresetAssignment
): NexoProject {
  const prev = project.frameAudioPresets?.[frameId] || {};
  const merged: FrameAudioPresetAssignment = { ...prev, ...patch };
  const sfxOption = SCENE_SFX_OPTIONS.find((s) => s.id === merged.sfxId);
  // Strictly preserves dialogue, subtitles, imagePrompt, and frame count
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    frameAudioPresets: {
      ...(project.frameAudioPresets || {}),
      [frameId]: merged,
    },
    frames: project.frames.map((f) => {
      if (f.id !== frameId) return f;
      return {
        ...f,
        music: merged.musicMood ?? f.music,
        sfx: sfxOption ? sfxOption.label : f.sfx,
      };
    }),
  };
}

/**
 * Local WebAudio synthesizer for scene SFX (ambiente, tensión, lluvia, mar, campana).
 * Zero external audio files, zero API calls, offline-ready.
 */
export class SceneSfxEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private running = false;

  public start(sfxId: SceneSfxPresetId, volume = 0.6): boolean {
    this.stop();
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return false;
      const ctx = new Ctx();
      if (ctx.state === 'suspended') void ctx.resume();
      const master = ctx.createGain();
      master.gain.value = Math.max(0.02, Math.min(0.45, volume * 0.35));
      master.connect(ctx.destination);
      this.ctx = ctx;
      this.running = true;

      if (sfxId === 'ambiente') {
        const osc1 = ctx.createOscillator();
        const osc2 = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        osc1.type = 'sine';
        osc2.type = 'triangle';
        osc1.frequency.value = 110;
        osc2.frequency.value = 164.8;
        filter.type = 'lowpass';
        filter.frequency.value = 320;
        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(master);
        osc1.start();
        osc2.start();
      } else if (sfxId === 'tension') {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.value = 65.4;
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 190;
        gain.gain.value = 0.45;
        osc.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        osc.start();
        const pulse = () => {
          if (!this.running || !this.ctx) return;
          const now = this.ctx.currentTime;
          gain.gain.cancelScheduledValues(now);
          gain.gain.setValueAtTime(0.25, now);
          gain.gain.exponentialRampToValueAtTime(0.75, now + 0.35);
          gain.gain.exponentialRampToValueAtTime(0.25, now + 1.2);
        };
        pulse();
        this.timer = window.setInterval(pulse, 1400);
      } else if (sfxId === 'lluvia' || sfxId === 'mar') {
        const bufSize = ctx.sampleRate * 2;
        const buffer = ctx.createBuffer(1, bufSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufSize; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        noise.loop = true;

        const filter = ctx.createBiquadFilter();
        filter.type = sfxId === 'lluvia' ? 'bandpass' : 'lowpass';
        filter.frequency.value = sfxId === 'lluvia' ? 1400 : 420;
        filter.Q.value = sfxId === 'lluvia' ? 0.6 : 1.0;

        const gain = ctx.createGain();
        gain.gain.value = sfxId === 'lluvia' ? 0.32 : 0.45;

        noise.connect(filter);
        filter.connect(gain);
        gain.connect(master);
        noise.start();

        if (sfxId === 'mar') {
          const swell = () => {
            if (!this.running || !this.ctx) return;
            const now = this.ctx.currentTime;
            gain.gain.cancelScheduledValues(now);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.linearRampToValueAtTime(0.68, now + 2.2);
            gain.gain.linearRampToValueAtTime(0.18, now + 4.8);
          };
          swell();
          this.timer = window.setInterval(swell, 5000);
        }
      } else if (sfxId === 'campana') {
        const ring = () => {
          if (!this.running || !this.ctx) return;
          const now = this.ctx.currentTime;
          const osc = this.ctx.createOscillator();
          const over = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sine';
          over.type = 'sine';
          osc.frequency.value = 523.25;
          over.frequency.value = 1046.5;
          gain.gain.setValueAtTime(0.001, now);
          gain.gain.linearRampToValueAtTime(0.6, now + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
          osc.connect(gain);
          over.connect(gain);
          gain.connect(master);
          osc.start(now);
          over.start(now);
          osc.stop(now + 3.3);
          over.stop(now + 3.3);
        };
        ring();
        this.timer = window.setInterval(ring, 3800);
      }
      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  public stop(): void {
    this.running = false;
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    try {
      if (this.ctx) void this.ctx.close();
    } catch {
      // ignore
    }
    this.ctx = null;
  }
}

export function runAudioDirectorSelfTests(
  baseProject: NexoProject,
  spanishVoices: SpeechSynthesisVoice[],
  speechSupported: boolean
): AudioDirectorSelfTestResult[] {
  const clone: NexoProject = JSON.parse(JSON.stringify(baseProject));
  const results: AudioDirectorSelfTestResult[] = [];

  // Test 1: 9 reusable presets + real characters
  const requiredIds = [
    'masculina_cine',
    'femenina_natural',
    'narrador_epico',
    'villano',
    'joven',
    'anciano',
    'nina',
    'robot',
    'anime',
  ];
  const hasAll9 = requiredIds.every((id) => VOICE_LIBRARY_PRESETS.some((p) => p.id === id));
  results.push({
    id: 'aud-test-presets',
    name: 'Biblioteca de 9 voces + personajes reales',
    passed: hasAll9 && clone.characters.length > 0,
    detail: hasAll9
      ? `OK: los 9 perfiles reutilizables están cargados junto a los ${clone.characters.length} personajes reales.`
      : 'Error: faltan perfiles en la biblioteca de voces.',
  });

  // Test 2: Honest voice status labeling
  const sampleReport = evaluateVoiceAvailability(VOICE_LIBRARY_PRESETS[0], spanishVoices, speechSupported);
  const honestOk =
    (sampleReport.playableNow && sampleReport.statusLabel === 'Suena en este navegador') ||
    (!sampleReport.playableNow && sampleReport.statusLabel === 'Perfil preparado');
  results.push({
    id: 'aud-test-honesty',
    name: 'Etiquetado honesto de reproducción',
    passed: honestOk,
    detail: `OK: este entorno reporta «${sampleReport.statusLabel}» (${sampleReport.qualityLabel}).`,
  });

  // Test 3: Assign audio without altering dialogues, prompts, or frame count
  const targetFrame = clone.frames[0];
  const targetChar = clone.characters[0];
  let unchangedOk = true;
  if (targetFrame && targetChar) {
    const origDialogue = targetFrame.dialogue;
    const origPrompt = targetFrame.imagePrompt;
    const origCount = clone.frames.length;
    const updated1 = assignVoicePresetToCharacter(clone, targetChar.id, 'masculina_cine', undefined, false);
    const updated2 = assignAudioToFrame(updated1, targetFrame.id, {
      voicePresetId: 'narrador_epico',
      musicMood: 'Suspenso cinematográfico',
      sfxId: 'mar',
    });
    const fAfter = updated2.frames.find((f) => f.id === targetFrame.id);
    unchangedOk =
      updated2.frames.length === origCount &&
      fAfter?.dialogue === origDialogue &&
      fAfter?.imagePrompt === origPrompt;
  }
  results.push({
    id: 'aud-test-safe-assign',
    name: 'Asignación sin alterar cuadros ni diálogos',
    passed: unchangedOk,
    detail: unchangedOk
      ? `OK: al asignar voz, música y SFX, los ${clone.frames.length} cuadros, sus diálogos y sus prompts quedaron intactos.`
      : 'Error: la asignación de audio modificó contenido protegido de un cuadro.',
  });

  // Test 4: 5 scene SFX options available
  const sfxIds: SceneSfxPresetId[] = ['ambiente', 'tension', 'lluvia', 'mar', 'campana'];
  const allSfx = sfxIds.every((id) => SCENE_SFX_OPTIONS.some((s) => s.id === id));
  results.push({
    id: 'aud-test-sfx',
    name: 'Efectos por escena (ambiente, tensión, lluvia, mar, campana)',
    passed: allSfx,
    detail: allSfx
      ? 'OK: los 5 efectos de sonido locales están listos para asignar y preescuchar.'
      : 'Error: falta algún efecto de sonido de escena.',
  });

  return results;
}
