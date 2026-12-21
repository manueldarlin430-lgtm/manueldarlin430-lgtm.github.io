// Voz española real y gratuita para NEXO, sin pago, sin clave y sin registro.
//
// Problema que corrige: la narración dependía solo de speechSynthesis del
// navegador. Cuando el navegador no trae esa función o no tiene ninguna voz
// en español instalada, Solita quedaba muda o se leía con voz en inglés.
//
// Solución: se instala, antes de que arranque la app, una voz en español en
// línea (el lector gratuito de Google Translate, tl=es) con la misma
// interfaz que speechSynthesis. Así todas las pantallas que ya narran
// (diálogo del episodio, Audio/Voces, cine y el reproductor de video)
// suenan en español sin cambiar su código. Si no hay internet y el equipo
// sí tiene una voz española propia, se usa esa como respaldo.

type AnyWindow = Window & Record<string, any>;

const w = window as AnyWindow;
const nativeSynth: any = w.speechSynthesis || null;
const NativeUtterance: any = w.SpeechSynthesisUtterance || null;

const VOICES = [
  { name: 'Paulina — Español (México) en línea, gratis', lang: 'es-MX' },
  { name: 'Monica — Español (República Dominicana) en línea, gratis', lang: 'es-DO' },
  { name: 'Lucia — Español (España) en línea, gratis', lang: 'es-ES' },
  { name: 'Jorge — Español (España) en línea, gratis', lang: 'es-ES' },
  { name: 'Diego — Español (Estados Unidos) en línea, gratis', lang: 'es-US' },
  { name: 'Pablo — Español (México) en línea, gratis', lang: 'es-MX' },
].map((v, i) => ({
  ...v,
  voiceURI: `nexo-voz-es-${i}`,
  localService: false,
  default: i === 0,
}));

class NexoUtterance extends EventTarget {
  text: string;
  lang = 'es';
  voice: any = null;
  rate = 1;
  pitch = 1;
  volume = 1;
  onstart: ((e: any) => void) | null = null;
  onend: ((e: any) => void) | null = null;
  onerror: ((e: any) => void) | null = null;
  onpause: ((e: any) => void) | null = null;
  onresume: ((e: any) => void) | null = null;
  onmark: ((e: any) => void) | null = null;
  onboundary: ((e: any) => void) | null = null;
  constructor(text = '') {
    super();
    this.text = String(text);
  }
  fire(type: string, extra: Record<string, any> = {}) {
    const ev: any = new Event(type);
    Object.assign(ev, { utterance: this, charIndex: 0, elapsedTime: 0, ...extra });
    this.dispatchEvent(ev);
    const handler = (this as any)[`on${type}`];
    if (typeof handler === 'function') handler.call(this, ev);
  }
}

function clean(text: string): string {
  return String(text || '')
    .replace(/[*_#>`~]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

// El lector gratuito acepta textos cortos: se parte por frases y comas.
function chunks(text: string): string[] {
  const out: string[] = [];
  for (const sentence of clean(text).split(/(?<=[.!?…])\s+/)) {
    let rest = sentence.trim();
    while (rest.length > 170) {
      let cut = rest.lastIndexOf(',', 170);
      if (cut < 60) cut = rest.lastIndexOf(' ', 170);
      if (cut < 60) cut = 170;
      out.push(rest.slice(0, cut + 1).trim());
      rest = rest.slice(cut + 1).trim();
    }
    if (rest) out.push(rest);
  }
  return out.filter(Boolean);
}

const HOSTS = ['https://translate.google.com'];

class NexoSynth extends EventTarget {
  onvoiceschanged: ((e: any) => void) | null = null;
  private queue: NexoUtterance[] = [];
  private current: NexoUtterance | null = null;
  private audio: HTMLAudioElement | null = null;
  private generation = 0;
  paused = false;

  get speaking() { return !!this.current; }
  get pending() { return this.queue.length > 0; }

  getVoices() { return VOICES.slice(); }

  speak(utterance: any) {
    if (!utterance) return;
    const u: NexoUtterance = utterance instanceof NexoUtterance
      ? utterance
      : Object.assign(new NexoUtterance(utterance.text || ''), utterance);
    this.queue.push(u);
    void this.pump();
  }

  cancel() {
    this.generation += 1;
    this.queue = [];
    this.current = null;
    this.paused = false;
    if (this.audio) { this.audio.pause(); this.audio.removeAttribute('src'); this.audio = null; }
    try { nativeSynth?.cancel(); } catch { /* sin voz propia */ }
  }

  pause() {
    this.paused = true;
    this.audio?.pause();
    this.current?.fire('pause');
  }

  resume() {
    this.paused = false;
    if (this.audio && this.current) void this.audio.play().catch(() => {});
    this.current?.fire('resume');
    void this.pump();
  }

  private async pump() {
    if (this.current || this.paused) return;
    const u = this.queue.shift();
    if (!u) return;
    this.current = u;
    const gen = this.generation;
    const parts = chunks(u.text);
    if (!parts.length) { this.finish(u, gen, 'end'); return; }
    u.fire('start');
    for (const part of parts) {
      if (gen !== this.generation) return;
      const ok = await this.playPart(u, part, gen);
      if (gen !== this.generation) return;
      if (!ok) {
        if (this.speakNative(u)) return;
        this.finish(u, gen, 'error', { error: 'network' });
        return;
      }
    }
    this.finish(u, gen, 'end');
  }

  private finish(u: NexoUtterance, gen: number, type: string, extra: Record<string, any> = {}) {
    if (gen !== this.generation) return;
    this.current = null;
    this.audio = null;
    u.fire(type, extra);
    void this.pump();
  }

  private playPart(u: NexoUtterance, part: string, gen: number): Promise<boolean> {
    return new Promise((resolve) => {
      let host = 0;
      const attempt = () => {
        if (gen !== this.generation) { resolve(false); return; }
        const audio = ((window as any).__nexoAudio ||= new Audio()) as HTMLAudioElement; audio.pause();
        this.audio = audio;
        audio.preload = 'auto'; audio.referrerPolicy = 'no-referrer';
        audio.muted = false; audio.volume = 1;
        const rate = Math.min(1.6, Math.max(0.65, (u.rate || 1) * (0.8 + 0.2 * (u.pitch || 1))));
        audio.playbackRate = rate;
        (audio as any).preservesPitch = false;
        (audio as any).webkitPreservesPitch = false;
        audio.src = `${HOSTS[host]}/translate_tts?ie=UTF-8&tl=es&client=tw-ob&q=${encodeURIComponent(part)}`;
        let settled = false;
        const done = (ok: boolean) => { if (!settled) { settled = true; resolve(ok); } };
        audio.onended = () => done(true);
        audio.onerror = () => {
          if (host < HOSTS.length - 1) { host += 1; attempt(); } else done(false);
        };
        audio.play().catch(() => {
          if (host < HOSTS.length - 1) { host += 1; attempt(); } else done(false);
        });
      };
      attempt();
    });
  }

  // Respaldo sin internet: solo si el equipo tiene voz española propia.
  private speakNative(u: NexoUtterance): boolean {
    try {
      if (!nativeSynth || !NativeUtterance) return false;
      const es = (nativeSynth.getVoices() || []).find((v: any) => /^es([-_]|$)/i.test(v.lang || ''));
      if (!es) return false;
      const gen = this.generation;
      const n = new NativeUtterance(u.text);
      n.voice = es; n.lang = es.lang; n.rate = u.rate; n.pitch = u.pitch; n.volume = 1;
      n.onend = () => this.finish(u, gen, 'end');
      n.onerror = () => this.finish(u, gen, 'error', { error: 'synthesis-failed' });
      nativeSynth.speak(n);
      return true;
    } catch { return false; }
  }
}

const synth = new NexoSynth();
try {
  Object.defineProperty(window, 'speechSynthesis', { value: synth, configurable: true });
  Object.defineProperty(window, 'SpeechSynthesisUtterance', { value: NexoUtterance, configurable: true });
} catch {
  (w as any).speechSynthesis = synth;
  (w as any).SpeechSynthesisUtterance = NexoUtterance;
}
w.__nexoSpanishVoice = { provider: 'Voz española en línea, gratis, sin clave', lang: 'es', voices: VOICES.map((v) => v.name) };

for (const delay of [0, 300, 1200]) {
  setTimeout(() => {
    const ev = new Event('voiceschanged');
    synth.dispatchEvent(ev);
    synth.onvoiceschanged?.(ev);
  }, delay);
}

const desbloquearAudio = () => { try { const a = ((window as any).__nexoAudio ||= new Audio()) as HTMLAudioElement; a.muted = true; a.volume = 1; a.src = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA='; void a.play().then(() => { a.pause(); a.muted = false; a.removeAttribute('src'); }).catch(() => { a.muted = false; }); } catch { /* sin audio */ } }; window.addEventListener('pointerdown', desbloquearAudio, { once: true }); window.addEventListener('touchend', desbloquearAudio, { once: true }); window.addEventListener('keydown', desbloquearAudio, { once: true }); export {};
