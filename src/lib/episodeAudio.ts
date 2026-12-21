/**
 * Browser-only audio engine for NexoVerse Studio (Vista Video + Biblioteca de Voces):
 * 1. Gentle WebAudio ambient music: piano triste + violonchelo melancólico + campanas de agua
 *    with low-volume bed and mute control.
 * 2. Real Web Speech Synthesis (speechSynthesis) with distinct Spanish voices when available
 *    and honest fallback reporting if the browser has no Spanish voices installed.
 * Zero external audio files, zero API keys, zero billing.
 */

export interface CharacterVoiceProfile {
  key: string;
  label: string;
  pitch: number;
  rate: number;
  volume: number;
  preferGender: 'female' | 'male';
  badgeClass: string;
}

export const CHARACTER_VOICE_PROFILES: Record<string, CharacterVoiceProfile> = {
  narradora: {
    key: 'narradora',
    label: 'Narradora',
    pitch: 0.9,
    rate: 0.88,
    volume: 1.0,
    preferGender: 'female',
    badgeClass: 'border-violet-300/45 bg-violet-500/25 text-[#E9D5FF]',
  },
  elian: {
    key: 'elian',
    label: 'Elian',
    pitch: 0.84,
    rate: 0.98,
    volume: 0.96,
    preferGender: 'male',
    badgeClass: 'border-sky-300/45 bg-sky-500/25 text-[#BAE6FD]',
  },
  clara: {
    key: 'clara',
    label: 'Clara',
    pitch: 1.16,
    rate: 0.96,
    volume: 0.95,
    preferGender: 'female',
    badgeClass: 'border-[#EAB44A]/55 bg-[#EAB44A]/22 text-[#FDE6A8]',
  },
  noah: {
    key: 'noah',
    label: 'Noah',
    pitch: 0.78,
    rate: 1.06,
    volume: 0.93,
    preferGender: 'male',
    badgeClass: 'border-emerald-300/45 bg-emerald-500/20 text-[#A7F3D0]',
  },
  mateo: {
    key: 'mateo',
    label: 'Mateo',
    pitch: 1.05,
    rate: 1.03,
    volume: 0.94,
    preferGender: 'male',
    badgeClass: 'border-cyan-300/45 bg-cyan-500/20 text-[#CFFAFE]',
  },
  magistrado: {
    key: 'magistrado',
    label: 'Magistrado',
    pitch: 0.68,
    rate: 0.81,
    volume: 0.98,
    preferGender: 'male',
    badgeClass: 'border-rose-300/45 bg-rose-500/20 text-[#FECDD3]',
  },
};

export function isWebSpeechAvailable(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function normalizeSpeakerKey(speaker: string): string {
  return (speaker || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function getVoiceProfileForSpeaker(speaker: string): CharacterVoiceProfile {
  const norm = normalizeSpeakerKey(speaker);

  if (norm.includes('clara')) return CHARACTER_VOICE_PROFILES.clara;
  if (norm.includes('mateo')) return CHARACTER_VOICE_PROFILES.mateo;
  if (norm.includes('magistrado') || norm.includes('alcazar') || norm.includes('sergio')) {
    return CHARACTER_VOICE_PROFILES.magistrado;
  }
  if (norm.includes('elian')) return CHARACTER_VOICE_PROFILES.elian;
  if (norm.includes('noah')) return CHARACTER_VOICE_PROFILES.noah;
  if (norm.includes('narrad') || norm.includes('voz en off')) return CHARACTER_VOICE_PROFILES.narradora;

  return {
    key: norm || 'voz',
    label: speaker || 'Voz',
    pitch: 0.96,
    rate: 0.95,
    volume: 0.92,
    preferGender: 'female',
    badgeClass: 'border-violet-300/35 bg-violet-500/20 text-[#E4DCFF]',
  };
}

export function getAllSystemVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  try {
    return window.speechSynthesis.getVoices() || [];
  } catch {
    return [];
  }
}

export function getSpanishVoices(): SpeechSynthesisVoice[] {
  return getAllSystemVoices().filter(
    (v) => v.lang && v.lang.toLowerCase().startsWith('es')
  );
}

const FEMALE_HINTS = [
  'paulina',
  'monica',
  'mónica',
  'elena',
  'sofia',
  'sofía',
  'sabina',
  'laura',
  'lucia',
  'lucía',
  'helena',
  'carmen',
  'valentina',
  'paloma',
  'camila',
  'maria',
  'maría',
  'dalia',
  'female',
  'woman',
  'samantha',
  'victoria',
  'zira',
];

const MALE_HINTS = [
  'jorge',
  'diego',
  'pablo',
  'carlos',
  'raul',
  'raúl',
  'juan',
  'andres',
  'andrés',
  'enrique',
  'alvaro',
  'álvaro',
  'male',
  'mateo',
  'tomas',
  'tomás',
  'luis',
  'emilio',
  'david',
  'daniel',
  'alex',
];

const NATURAL_HINTS = ['natural', 'neural', 'online', 'enhanced', 'premium', 'google', 'microsoft'];

function hashKey(key: string): number {
  let h = 0;
  for (let i = 0; i < key.length; i++) {
    h = (h * 31 + key.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function pickVoiceForCharacter(
  profile: Pick<CharacterVoiceProfile, 'key' | 'preferGender'> | { key: string; preferGender: 'female' | 'male' | 'neutral' },
  spanishVoices: SpeechSynthesisVoice[],
  preferredVoiceURI?: string
): SpeechSynthesisVoice | null {
  if (spanishVoices.length === 0) return null;

  if (preferredVoiceURI) {
    const exact = spanishVoices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact) return exact;
  }

  if (spanishVoices.length === 1) return spanishVoices[0];

  const keyNorm = normalizeSpeakerKey(profile.key);
  const hints =
    profile.preferGender === 'female'
      ? FEMALE_HINTS
      : profile.preferGender === 'male'
        ? MALE_HINTS
        : [];

  const ranked = spanishVoices
    .map((v, idx) => {
      const name = (v.name || '').toLowerCase();
      let score = 50;
      if (NATURAL_HINTS.some((n) => name.includes(n))) score += 20;
      if (hints.length > 0 && hints.some((h) => name.includes(h))) score += 24;
      if (v.localService) score += 3;
      return { v, idx, score };
    })
    .sort((a, b) => b.score - a.score);

  const topScore = ranked[0]?.score ?? 0;
  const topCandidates = ranked.filter((r) => r.score >= topScore - 10).map((r) => r.v);

  // Spread characters across distinct matching Spanish voices so no two characters sound identical
  if (keyNorm.includes('narrad')) return topCandidates[0];
  if (keyNorm.includes('elian')) return topCandidates[Math.min(1, topCandidates.length - 1)] || ranked[0].v;
  if (keyNorm.includes('clara')) {
    return topCandidates[Math.min(2, topCandidates.length - 1)] || topCandidates[0];
  }
  if (keyNorm.includes('noah')) return topCandidates[topCandidates.length - 1] || ranked[ranked.length - 1].v;

  const spreadIdx = hashKey(keyNorm || 'voz') % topCandidates.length;
  return topCandidates[spreadIdx] || ranked[0].v;
}

export interface ChosenVoiceDetails {
  voice: SpeechSynthesisVoice | null;
  voiceName: string;
  voiceLang: string;
  usedFallbackNonSpanish: boolean;
}

export function pickVoiceWithHonestFallback(
  profile: { key: string; preferGender: 'female' | 'male' | 'neutral' },
  preferredVoiceURI?: string,
  voicesInput?: SpeechSynthesisVoice[]
): ChosenVoiceDetails {
  const allVoices = voicesInput ?? getAllSystemVoices();
  const esVoices = allVoices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('es'));

  // 1. Honor explicit user selection across ALL system voices if it still exists
  if (preferredVoiceURI) {
    const exact = allVoices.find((v) => v.voiceURI === preferredVoiceURI);
    if (exact) {
      const isEs = Boolean(exact.lang && exact.lang.toLowerCase().startsWith('es'));
      return {
        voice: exact,
        voiceName: exact.name,
        voiceLang: exact.lang || 'desconocido',
        usedFallbackNonSpanish: !isEs,
      };
    }
  }

  // 2. Prefer distinct Spanish voice when available
  if (esVoices.length > 0) {
    const chosen = pickVoiceForCharacter(profile, esVoices);
    if (chosen) {
      return {
        voice: chosen,
        voiceName: chosen.name,
        voiceLang: chosen.lang || 'es',
        usedFallbackNonSpanish: false,
      };
    }
  }

  // 3. Honest fallback: if 0 Spanish voices exist, use best available system voice
  if (allVoices.length > 0) {
    const chosen = pickVoiceForCharacter(profile, allVoices);
    const finalVoice = chosen || allVoices[0];
    return {
      voice: finalVoice,
      voiceName: finalVoice.name,
      voiceLang: finalVoice.lang || 'desconocido',
      usedFallbackNonSpanish: true,
    };
  }

  return {
    voice: null,
    voiceName: 'Voz predeterminada del navegador',
    voiceLang: 'es-ES',
    usedFallbackNonSpanish: true,
  };
}

export interface SpeechSupportInfo {
  supported: boolean;
  hasSpanishVoice: boolean;
  hasAnyVoice: boolean;
  spanishVoiceCount: number;
  totalVoiceCount: number;
}

export function checkSpanishSpeechSupport(): SpeechSupportInfo {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return {
      supported: false,
      hasSpanishVoice: false,
      hasAnyVoice: false,
      spanishVoiceCount: 0,
      totalVoiceCount: 0,
    };
  }
  const allVoices = getAllSystemVoices();
  const esVoices = allVoices.filter((v) => v.lang && v.lang.toLowerCase().startsWith('es'));
  return {
    supported: true,
    hasSpanishVoice: esVoices.length > 0,
    hasAnyVoice: allVoices.length > 0,
    spanishVoiceCount: esVoices.length,
    totalVoiceCount: allVoices.length,
  };
}

export interface SpokenLineReport {
  speaker: string;
  voiceName: string;
  voiceLang: string;
  pitch: number;
  rate: number;
  volume: number;
  usedFallbackNonSpanish: boolean;
  text: string;
}

/**
 * Generates gentle, melancholic underwater background music in real time via WebAudio:
 * - Warm cello drone chord progression (Dm -> Bb -> F -> C)
 * - Soft melancholic piano arpeggio
 * - Shimmering underwater glass/water bell notes
 * Designed to stay subtle under character dialogue with instant mute toggle.
 */
export class UnderwaterMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private chordTimer: number | null = null;
  private noteStep = 0;
  private running = false;
  private muted = false;
  private baseVolume = 0.055; // low volume under speech

  private readonly chords: number[][] = [
    [146.83, 220.0, 261.63, 329.63],
    [116.54, 174.61, 220.0, 293.66],
    [174.61, 220.0, 261.63, 349.23],
    [130.81, 196.0, 261.63, 293.66],
  ];

  private readonly bellNotes: number[] = [587.33, 698.46, 880.0, 659.25, 523.25, 783.99];

  public start(initialVolume = 0.055): boolean {
    this.baseVolume = Math.max(0.01, Math.min(0.25, initialVolume));
    if (this.running) {
      this.applyGain();
      return true;
    }
    try {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return false;

      const ctx = new Ctx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      const master = ctx.createGain();
      const target = this.muted ? 0.0001 : this.baseVolume;
      master.gain.setValueAtTime(0.0001, ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(target, ctx.currentTime + 1.1);
      master.connect(ctx.destination);

      this.ctx = ctx;
      this.masterGain = master;
      this.running = true;
      this.noteStep = 0;

      this.triggerBeat();

      this.chordTimer = window.setInterval(() => {
        if (this.running) this.triggerBeat();
      }, 1500);

      return true;
    } catch {
      this.stop();
      return false;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyGain();
  }

  public setVolume(vol: number): void {
    this.baseVolume = Math.max(0.005, Math.min(0.25, vol));
    this.applyGain();
  }

  private applyGain(): void {
    if (!this.ctx || !this.masterGain) return;
    try {
      const now = this.ctx.currentTime;
      const target = this.muted ? 0.0001 : this.baseVolume;
      this.masterGain.gain.cancelScheduledValues(now);
      this.masterGain.gain.setValueAtTime(Math.max(0.0001, this.masterGain.gain.value), now);
      this.masterGain.gain.exponentialRampToValueAtTime(target, now + 0.18);
    } catch {
      // ignore gain transition errors
    }
  }

  private triggerBeat(): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const now = ctx.currentTime;
    const chordIdx = Math.floor(this.noteStep / 4) % this.chords.length;
    const beatInChord = this.noteStep % 4;
    const chord = this.chords[chordIdx];

    if (beatInChord === 0) {
      this.playCelloNote(chord[0] / 2, now, 6.2, 0.42);
      this.playCelloNote(chord[1] / 2, now, 6.0, 0.22);
    }

    const pianoFreq = chord[beatInChord % chord.length];
    this.playPianoNote(pianoFreq, now, 2.8, 0.26);

    if (beatInChord === 0 || beatInChord === 2) {
      const bellFreq = this.bellNotes[(this.noteStep + chordIdx) % this.bellNotes.length];
      this.playWaterBell(bellFreq, now + 0.18, 3.2, 0.085);
    }

    this.noteStep += 1;
  }

  private playCelloNote(freq: number, startTime: number, duration: number, peak: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(340, startTime);
    filter.Q.setValueAtTime(1.1, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 1.1);
    gain.gain.linearRampToValueAtTime(peak * 0.7, startTime + duration - 1.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  private playPianoNote(freq: number, startTime: number, duration: number, peak: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, startTime);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, startTime);
    filter.frequency.exponentialRampToValueAtTime(380, startTime + duration);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    sub.connect(filter);
    filter.connect(gain);
    gain.connect(master);

    osc.start(startTime);
    sub.start(startTime);
    osc.stop(startTime + duration + 0.05);
    sub.stop(startTime + duration + 0.05);
  }

  private playWaterBell(freq: number, startTime: number, duration: number, peak: number): void {
    const ctx = this.ctx;
    const master = this.masterGain;
    if (!ctx || !master) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq * 1.01, startTime);
    osc.frequency.exponentialRampToValueAtTime(freq, startTime + 0.25);

    const shimmer = ctx.createOscillator();
    shimmer.type = 'sine';
    shimmer.frequency.setValueAtTime(freq * 2, startTime);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peak, startTime + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    const shimmerGain = ctx.createGain();
    shimmerGain.gain.setValueAtTime(0.25, startTime);

    osc.connect(gain);
    shimmer.connect(shimmerGain);
    shimmerGain.connect(gain);
    gain.connect(master);

    osc.start(startTime);
    shimmer.start(startTime);
    osc.stop(startTime + duration + 0.05);
    shimmer.stop(startTime + duration + 0.05);
  }

  public stop(): void {
    this.running = false;
    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }
    try {
      if (this.ctx) {
        void this.ctx.close();
      }
    } catch {
      // ignore
    }
    this.ctx = null;
    this.masterGain = null;
  }
}
