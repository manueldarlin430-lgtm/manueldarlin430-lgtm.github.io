// Efectos de sonido cinematograficos GRATIS, sintetizados con Web Audio.
// Sin archivos externos, sin pago y sin clave: funcionan en el navegador y
// se pueden mezclar/exportar a WAV para sincronizarlos con el video.

export interface SfxDef {
  id: string;
  name: string;
  emoji: string;
  category: string;
  duration: number;
  keywords: string[];
}

export const SFX_LIBRARY: SfxDef[] = [
  { id: 'pasos', name: 'Pasos caminando', emoji: '👣', category: 'Acción', duration: 1.6, keywords: ['pasos', 'camina', 'caminando', 'footsteps', 'walk'] },
  { id: 'correr', name: 'Correr', emoji: '🏃', category: 'Acción', duration: 2, keywords: ['corre', 'correr', 'corriendo', 'huye', 'huyendo', 'run', 'running'] },
  { id: 'golpe', name: 'Golpe / puñetazo', emoji: '👊', category: 'Acción', duration: 0.4, keywords: ['golpe', 'puñetazo', 'punetazo', 'punch', 'pega', 'impacto'] },
  { id: 'patada', name: 'Patada', emoji: '🦵', category: 'Acción', duration: 0.5, keywords: ['patada', 'kick'] },
  { id: 'bofetada', name: 'Bofetada', emoji: '🖐️', category: 'Acción', duration: 0.3, keywords: ['bofetada', 'cachetada', 'slap'] },
  { id: 'whoosh', name: 'Whoosh (aire)', emoji: '💨', category: 'Acción', duration: 0.7, keywords: ['whoosh', 'aire', 'pasa volando', 'swoosh'] },
  { id: 'salto', name: 'Salto', emoji: '🤸', category: 'Acción', duration: 0.6, keywords: ['salta', 'salto', 'saltando', 'jump'] },
  { id: 'aterrizaje', name: 'Aterrizaje / caída', emoji: '💥', category: 'Acción', duration: 0.6, keywords: ['aterriza', 'cae', 'caida', 'caída', 'land', 'fall'] },
  { id: 'cuerpo-cae', name: 'Cuerpo que cae', emoji: '🫠', category: 'Acción', duration: 0.9, keywords: ['se desploma', 'cuerpo cae', 'desmayo', 'collapse'] },
  { id: 'espada', name: 'Espada (corte)', emoji: '⚔️', category: 'Armas', duration: 0.7, keywords: ['espada', 'katana', 'corte', 'slash', 'sword'] },
  { id: 'espadas-chocan', name: 'Espadas que chocan', emoji: '🤺', category: 'Armas', duration: 0.8, keywords: ['chocan las espadas', 'duelo', 'clash', 'metal'] },
  { id: 'disparo', name: 'Disparo', emoji: '🔫', category: 'Armas', duration: 0.6, keywords: ['disparo', 'dispara', 'pistola', 'gunshot', 'shot'] },
  { id: 'explosion', name: 'Explosión', emoji: '🧨', category: 'Armas', duration: 2.2, keywords: ['explosion', 'explosión', 'explota', 'bomba', 'boom'] },
  { id: 'laser', name: 'Láser / energía', emoji: '🔫', category: 'Armas', duration: 0.6, keywords: ['laser', 'láser', 'rayo de energia', 'blaster'] },
  { id: 'magia', name: 'Magia / hechizo', emoji: '✨', category: 'Fantasía', duration: 1.4, keywords: ['magia', 'hechizo', 'encantamiento', 'magic', 'spell'] },
  { id: 'poder', name: 'Poder que despierta', emoji: '🌟', category: 'Fantasía', duration: 1.8, keywords: ['poder', 'transformacion', 'transformación', 'despierta', 'power up', 'aura'] },
  { id: 'portal', name: 'Portal', emoji: '🌀', category: 'Fantasía', duration: 2, keywords: ['portal', 'dimension', 'dimensión', 'teletransporte'] },
  { id: 'trueno', name: 'Trueno', emoji: '⛈️', category: 'Naturaleza', duration: 2.8, keywords: ['trueno', 'rayo', 'tormenta', 'thunder'] },
  { id: 'lluvia', name: 'Lluvia', emoji: '🌧️', category: 'Naturaleza', duration: 3, keywords: ['lluvia', 'llueve', 'rain'] },
  { id: 'viento', name: 'Viento', emoji: '🌬️', category: 'Naturaleza', duration: 3, keywords: ['viento', 'wind', 'brisa'] },
  { id: 'fuego', name: 'Fuego / llamas', emoji: '🔥', category: 'Naturaleza', duration: 2.5, keywords: ['fuego', 'llamas', 'arde', 'fire', 'flames'] },
  { id: 'agua', name: 'Agua / salpicadura', emoji: '💦', category: 'Naturaleza', duration: 1.2, keywords: ['agua', 'salpica', 'rio', 'río', 'mar', 'splash', 'olas'] },
  { id: 'latido', name: 'Latido de corazón', emoji: '💓', category: 'Tensión', duration: 1.6, keywords: ['latido', 'corazon', 'corazón', 'heartbeat'] },
  { id: 'respiracion', name: 'Respiración agitada', emoji: '😮‍💨', category: 'Tensión', duration: 2, keywords: ['respira', 'respiracion', 'respiración', 'jadea', 'breath'] },
  { id: 'suspense', name: 'Drone de suspense', emoji: '😨', category: 'Tensión', duration: 3, keywords: ['suspense', 'suspenso', 'tension', 'tensión', 'miedo', 'terror'] },
  { id: 'golpe-cine', name: 'Boom cinematográfico', emoji: '🎬', category: 'Cine', duration: 2.2, keywords: ['boom cinematografico', 'impacto cine', 'trailer', 'tráiler'] },
  { id: 'riser', name: 'Riser (subida de tensión)', emoji: '📈', category: 'Cine', duration: 2.5, keywords: ['riser', 'sube la tension', 'subida'] },
  { id: 'downer', name: 'Downer (caída de tensión)', emoji: '📉', category: 'Cine', duration: 2, keywords: ['downer', 'baja la tension'] },
  { id: 'platillo-reversa', name: 'Platillo en reversa', emoji: '🥁', category: 'Cine', duration: 2, keywords: ['platillo', 'cymbal', 'reversa'] },
  { id: 'tambor', name: 'Tambor de guerra', emoji: '🪘', category: 'Cine', duration: 1.6, keywords: ['tambor', 'tambores', 'drum'] },
  { id: 'campana', name: 'Campana', emoji: '🔔', category: 'Cine', duration: 2.5, keywords: ['campana', 'bell'] },
  { id: 'reloj', name: 'Reloj / tic-tac', emoji: '⏰', category: 'Cine', duration: 2, keywords: ['reloj', 'tic tac', 'tic-tac', 'clock'] },
  { id: 'puerta', name: 'Puerta que cruje', emoji: '🚪', category: 'Ambiente', duration: 1.4, keywords: ['puerta', 'door'] },
  { id: 'portazo', name: 'Portazo', emoji: '🚪', category: 'Ambiente', duration: 0.6, keywords: ['portazo', 'cierra de golpe'] },
  { id: 'toc-toc', name: 'Toc toc (llaman)', emoji: '✊', category: 'Ambiente', duration: 1, keywords: ['toc toc', 'llaman a la puerta', 'knock'] },
  { id: 'cristal', name: 'Cristal que se rompe', emoji: '🪟', category: 'Ambiente', duration: 1.2, keywords: ['cristal', 'vidrio', 'ventana se rompe', 'glass'] },
  { id: 'aplausos', name: 'Aplausos / multitud', emoji: '👏', category: 'Ambiente', duration: 2.5, keywords: ['aplausos', 'multitud', 'publico', 'público', 'crowd'] },
  { id: 'motor', name: 'Motor / carro', emoji: '🚗', category: 'Ambiente', duration: 2.5, keywords: ['motor', 'carro', 'coche', 'auto', 'engine'] },
  { id: 'bocina', name: 'Bocina', emoji: '📯', category: 'Ambiente', duration: 0.9, keywords: ['bocina', 'claxon', 'horn'] },
  { id: 'frenazo', name: 'Frenazo', emoji: '🛑', category: 'Ambiente', duration: 1.2, keywords: ['frena', 'frenazo', 'brake'] },
  { id: 'choque', name: 'Choque de carro', emoji: '💥', category: 'Ambiente', duration: 1.6, keywords: ['choque', 'accidente', 'crash'] },
  { id: 'alarma', name: 'Alarma / sirena', emoji: '🚨', category: 'Ambiente', duration: 2, keywords: ['alarma', 'sirena', 'alarm', 'siren'] },
  { id: 'telefono', name: 'Teléfono / notificación', emoji: '📱', category: 'Ambiente', duration: 1.2, keywords: ['telefono', 'teléfono', 'notificacion', 'notificación', 'mensaje', 'phone'] },
  { id: 'camara', name: 'Cámara (foto)', emoji: '📸', category: 'Ambiente', duration: 0.4, keywords: ['camara', 'cámara', 'foto', 'shutter'] },
  { id: 'teclas', name: 'Teclado escribiendo', emoji: '⌨️', category: 'Ambiente', duration: 1.6, keywords: ['teclado', 'escribe en la computadora', 'typing'] },
  { id: 'glitch', name: 'Glitch digital', emoji: '📺', category: 'Cine', duration: 0.9, keywords: ['glitch', 'error digital', 'estatica', 'estática'] },
  { id: 'exito', name: 'Éxito (sting)', emoji: '🏆', category: 'Cine', duration: 1.2, keywords: ['exito', 'éxito', 'victoria', 'gana', 'success'] },
  { id: 'fracaso', name: 'Fracaso (sting)', emoji: '📉', category: 'Cine', duration: 1.2, keywords: ['fracaso', 'pierde', 'derrota', 'fail'] },
];

export interface SfxCue {
  uid: string;
  sfxId: string;
  time: number;
  label: string;
}

type Ctx = BaseAudioContext;

function noiseBuffer(ctx: Ctx, seconds: number): AudioBuffer {
  const buffer = ctx.createBuffer(1, Math.max(1, Math.floor(ctx.sampleRate * seconds)), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

function gainEnv(ctx: Ctx, dest: AudioNode, at: number, peak: number, dur: number, attack = 0.005): GainNode {
  const g = ctx.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), at + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  g.connect(dest);
  return g;
}

function noise(ctx: Ctx, dest: AudioNode, at: number, dur: number, peak: number, filterType: BiquadFilterType, freqFrom: number, freqTo?: number, q = 0.8) {
  const src = ctx.createBufferSource();
  src.buffer = noiseBuffer(ctx, dur + 0.1);
  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.Q.value = q;
  filter.frequency.setValueAtTime(freqFrom, at);
  if (freqTo) filter.frequency.exponentialRampToValueAtTime(Math.max(30, freqTo), at + dur);
  src.connect(filter);
  filter.connect(gainEnv(ctx, dest, at, peak, dur));
  src.start(at);
  src.stop(at + dur + 0.1);
}

function tone(ctx: Ctx, dest: AudioNode, at: number, dur: number, peak: number, type: OscillatorType, freqFrom: number, freqTo?: number) {
  const osc = ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freqFrom, at);
  if (freqTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqTo), at + dur);
  osc.connect(gainEnv(ctx, dest, at, peak, dur));
  osc.start(at);
  osc.stop(at + dur + 0.05);
}

function thump(ctx: Ctx, dest: AudioNode, at: number, peak: number, from = 120, dur = 0.25) {
  tone(ctx, dest, at, dur, peak, 'sine', from, 38);
  noise(ctx, dest, at, Math.min(dur, 0.18), peak * 0.5, 'lowpass', 500, 120);
}

function step(ctx: Ctx, dest: AudioNode, at: number, peak: number) {
  noise(ctx, dest, at, 0.12, peak, 'lowpass', 700, 180);
  tone(ctx, dest, at, 0.1, peak * 0.6, 'sine', 95, 55);
}

export function playSfx(ctx: Ctx, dest: AudioNode, id: string, at: number, volume = 1) {
  const v = volume;
  switch (id) {
    case 'pasos': for (let i = 0; i < 4; i++) step(ctx, dest, at + i * 0.42, 0.5 * v); break;
    case 'correr': for (let i = 0; i < 9; i++) step(ctx, dest, at + i * 0.23, 0.65 * v); noise(ctx, dest, at, 2, 0.08 * v, 'bandpass', 900, 1400, 0.6); break;
    case 'golpe': thump(ctx, dest, at, 0.9 * v, 170, 0.3); noise(ctx, dest, at, 0.15, 0.5 * v, 'bandpass', 900, 300, 1); break;
    case 'patada': noise(ctx, dest, at, 0.25, 0.35 * v, 'bandpass', 500, 2600, 2); thump(ctx, dest, at + 0.18, 0.95 * v, 150, 0.35); break;
    case 'bofetada': noise(ctx, dest, at, 0.12, 0.8 * v, 'bandpass', 1800, 700, 1.2); break;
    case 'whoosh': noise(ctx, dest, at, 0.7, 0.55 * v, 'bandpass', 350, 2800, 2.5); noise(ctx, dest, at + 0.3, 0.4, 0.4 * v, 'bandpass', 2800, 400, 2.5); break;
    case 'salto': tone(ctx, dest, at, 0.45, 0.3 * v, 'sine', 280, 880); noise(ctx, dest, at, 0.4, 0.2 * v, 'bandpass', 600, 2000, 2); break;
    case 'aterrizaje': thump(ctx, dest, at, 1 * v, 130, 0.45); noise(ctx, dest, at, 0.3, 0.4 * v, 'lowpass', 900, 150); break;
    case 'cuerpo-cae': thump(ctx, dest, at, 0.9 * v, 110, 0.5); thump(ctx, dest, at + 0.35, 0.6 * v, 90, 0.4); noise(ctx, dest, at, 0.8, 0.25 * v, 'lowpass', 600, 120); break;
    case 'espada': noise(ctx, dest, at, 0.45, 0.4 * v, 'highpass', 2500, 6000); tone(ctx, dest, at, 0.5, 0.18 * v, 'triangle', 3400, 5200); break;
    case 'espadas-chocan': tone(ctx, dest, at, 0.8, 0.35 * v, 'square', 2600, 2400); tone(ctx, dest, at, 0.7, 0.25 * v, 'triangle', 3900, 3600); noise(ctx, dest, at, 0.2, 0.4 * v, 'highpass', 3000); break;
    case 'disparo': noise(ctx, dest, at, 0.35, 1 * v, 'highpass', 900, 300); thump(ctx, dest, at, 0.8 * v, 200, 0.25); break;
    case 'explosion': noise(ctx, dest, at, 2.2, 1 * v, 'lowpass', 3500, 60); tone(ctx, dest, at, 2, 0.9 * v, 'sine', 90, 28); break;
    case 'laser': tone(ctx, dest, at, 0.5, 0.4 * v, 'sawtooth', 1800, 220); break;
    case 'magia': [880, 1174, 1568, 2093, 2637].forEach((f, i) => tone(ctx, dest, at + i * 0.13, 0.7, 0.28 * v, 'sine', f)); noise(ctx, dest, at, 1.2, 0.1 * v, 'highpass', 5000); break;
    case 'poder': tone(ctx, dest, at, 1.8, 0.4 * v, 'sawtooth', 80, 640); tone(ctx, dest, at, 1.8, 0.3 * v, 'sine', 160, 1280); noise(ctx, dest, at, 1.8, 0.18 * v, 'bandpass', 400, 3600, 2); break;
    case 'portal': tone(ctx, dest, at, 2, 0.35 * v, 'sine', 1200, 180); tone(ctx, dest, at, 2, 0.3 * v, 'triangle', 600, 2400); noise(ctx, dest, at, 2, 0.2 * v, 'bandpass', 300, 3000, 3); break;
    case 'trueno': noise(ctx, dest, at, 0.4, 0.8 * v, 'lowpass', 4000, 300); noise(ctx, dest, at + 0.25, 2.5, 0.85 * v, 'lowpass', 900, 55); break;
    case 'lluvia': noise(ctx, dest, at, 3, 0.32 * v, 'lowpass', 5200, 4200); noise(ctx, dest, at, 3, 0.18 * v, 'highpass', 2500); break;
    case 'viento': noise(ctx, dest, at, 3, 0.45 * v, 'bandpass', 300, 1100, 1.2); noise(ctx, dest, at + 1.2, 1.8, 0.35 * v, 'bandpass', 1100, 350, 1.2); break;
    case 'fuego': noise(ctx, dest, at, 2.5, 0.5 * v, 'lowpass', 1600, 900); for (let i = 0; i < 14; i++) noise(ctx, dest, at + Math.random() * 2.2, 0.05, 0.3 * v, 'bandpass', 1800 + Math.random() * 2000, 900, 3); break;
    case 'agua': noise(ctx, dest, at, 1.1, 0.55 * v, 'bandpass', 700, 2400, 0.8); noise(ctx, dest, at + 0.4, 0.8, 0.4 * v, 'lowpass', 3000, 800); break;
    case 'latido': [0, 0.28, 0.85, 1.13].forEach((t, i) => thump(ctx, dest, at + t, (i % 2 ? 0.55 : 0.85) * v, 75, 0.22)); break;
    case 'respiracion': noise(ctx, dest, at, 0.8, 0.4 * v, 'bandpass', 700, 1200, 1); noise(ctx, dest, at + 1, 0.9, 0.45 * v, 'bandpass', 1200, 600, 1); break;
    case 'suspense': tone(ctx, dest, at, 3, 0.4 * v, 'sawtooth', 55, 58); tone(ctx, dest, at, 3, 0.3 * v, 'sine', 110, 116); noise(ctx, dest, at, 3, 0.1 * v, 'lowpass', 300); break;
    case 'golpe-cine': thump(ctx, dest, at, 1.1 * v, 100, 1.6); noise(ctx, dest, at, 2, 0.6 * v, 'lowpass', 2500, 50); tone(ctx, dest, at, 2.2, 0.5 * v, 'sine', 55, 30); break;
    case 'riser': tone(ctx, dest, at, 2.5, 0.35 * v, 'sawtooth', 120, 1400); noise(ctx, dest, at, 2.5, 0.25 * v, 'bandpass', 300, 5000, 2); break;
    case 'downer': tone(ctx, dest, at, 2, 0.4 * v, 'sawtooth', 1200, 90); noise(ctx, dest, at, 2, 0.3 * v, 'lowpass', 5000, 200); break;
    case 'platillo-reversa': noise(ctx, dest, at, 2, 0.12 * v, 'highpass', 6000, 9000); noise(ctx, dest, at + 1.4, 0.6, 0.5 * v, 'highpass', 7000); break;
    case 'tambor': [0, 0.45, 0.9, 1.12].forEach((t) => thump(ctx, dest, at + t, 0.9 * v, 95, 0.35)); break;
    case 'campana': [660, 990, 1320, 1980].forEach((f, i) => tone(ctx, dest, at, 2.4, (0.4 - i * 0.08) * v, 'sine', f)); break;
    case 'reloj': for (let i = 0; i < 6; i++) noise(ctx, dest, at + i * 0.34, 0.04, 0.5 * v, 'bandpass', i % 2 ? 2200 : 3000, undefined, 6); break;
    case 'puerta': tone(ctx, dest, at, 1.1, 0.22 * v, 'sawtooth', 180, 320); noise(ctx, dest, at + 1.1, 0.15, 0.4 * v, 'lowpass', 800, 200); break;
    case 'portazo': thump(ctx, dest, at, 1 * v, 140, 0.4); noise(ctx, dest, at, 0.25, 0.6 * v, 'lowpass', 1800, 250); break;
    case 'toc-toc': [0, 0.32, 0.75].forEach((t) => thump(ctx, dest, at + t, 0.7 * v, 180, 0.14)); break;
    case 'cristal': noise(ctx, dest, at, 0.5, 0.6 * v, 'highpass', 3500); for (let i = 0; i < 10; i++) tone(ctx, dest, at + Math.random() * 0.9, 0.35, 0.2 * v, 'sine', 2800 + Math.random() * 3200); break;
    case 'aplausos': for (let i = 0; i < 60; i++) noise(ctx, dest, at + Math.random() * 2.2, 0.05, 0.28 * v, 'bandpass', 1200 + Math.random() * 1200, undefined, 2); break;
    case 'motor': tone(ctx, dest, at, 2.5, 0.4 * v, 'sawtooth', 55, 165); noise(ctx, dest, at, 2.5, 0.25 * v, 'lowpass', 500, 1200); break;
    case 'bocina': tone(ctx, dest, at, 0.8, 0.45 * v, 'square', 370); tone(ctx, dest, at, 0.8, 0.35 * v, 'square', 466); break;
    case 'frenazo': tone(ctx, dest, at, 1.1, 0.3 * v, 'sine', 2400, 900); noise(ctx, dest, at, 1.1, 0.25 * v, 'bandpass', 3000, 1200, 4); break;
    case 'choque': noise(ctx, dest, at, 1.2, 0.9 * v, 'lowpass', 4000, 120); thump(ctx, dest, at, 1 * v, 120, 0.7); for (let i = 0; i < 8; i++) tone(ctx, dest, at + 0.2 + Math.random() * 0.9, 0.3, 0.15 * v, 'sine', 2400 + Math.random() * 2600); break;
    case 'alarma': for (let i = 0; i < 4; i++) tone(ctx, dest, at + i * 0.5, 0.45, 0.35 * v, 'sine', i % 2 ? 660 : 880); break;
    case 'telefono': [0, 0.22].forEach((t) => { tone(ctx, dest, at + t, 0.18, 0.35 * v, 'sine', 1046); tone(ctx, dest, at + t, 0.18, 0.25 * v, 'sine', 1568); }); break;
    case 'camara': noise(ctx, dest, at, 0.05, 0.6 * v, 'highpass', 2000); noise(ctx, dest, at + 0.12, 0.06, 0.7 * v, 'bandpass', 2500, undefined, 2); break;
    case 'teclas': for (let i = 0; i < 18; i++) noise(ctx, dest, at + i * 0.09 + Math.random() * 0.03, 0.035, 0.4 * v, 'bandpass', 1800 + Math.random() * 1400, undefined, 3); break;
    case 'glitch': for (let i = 0; i < 12; i++) tone(ctx, dest, at + i * 0.07, 0.06, 0.3 * v, 'square', 200 + Math.random() * 2400); noise(ctx, dest, at, 0.85, 0.2 * v, 'highpass', 1500); break;
    case 'exito': [523, 659, 784, 1046].forEach((f, i) => tone(ctx, dest, at + i * 0.14, 0.7, 0.35 * v, 'triangle', f)); break;
    case 'fracaso': [392, 370, 349, 311].forEach((f, i) => tone(ctx, dest, at + i * 0.22, 0.6, 0.35 * v, 'triangle', f)); break;
    default: thump(ctx, dest, at, 0.6 * v);
  }
}

function parseTime(line: string): number | null {
  const m = line.match(/(?:\[(\d{1,2}):(\d{2})(?:\.(\d))?\]|(\d{1,2}):(\d{2})|(\d+(?:\.\d+)?)\s*s\b)/);
  if (!m) return null;
  if (m[1]) return Number(m[1]) * 60 + Number(m[2]) + Number(m[3] || 0) / 10;
  if (m[4]) return Number(m[4]) * 60 + Number(m[5]);
  return Number(m[6]);
}

// Detecta acciones en el guion (espanol/ingles) y crea la lista sincronizada.
export function detectCues(script: string): SfxCue[] {
  const cues: SfxCue[] = [];
  let cursor = 0;
  const lines = script.split('\n').map((l) => l.trim()).filter(Boolean);
  for (const line of lines) {
    const explicit = parseTime(line);
    const lineTime = explicit ?? cursor;
    const lower = ' ' + line.toLowerCase() + ' ';
    const hits: Array<{ index: number; sfx: SfxDef }> = [];
    for (const sfx of SFX_LIBRARY) {
      let best = -1;
      for (const kw of sfx.keywords) {
        const idx = lower.indexOf(kw);
        if (idx >= 0 && (best < 0 || idx < best)) best = idx;
      }
      if (best >= 0) hits.push({ index: best, sfx });
    }
    hits.sort((a, b) => a.index - b.index);
    // Evita duplicados obvios (correr ya incluye pasos; explosion ya es boom).
    const ids = hits.map((h) => h.sfx.id);
    const filtered = hits.filter((h) => {
      if (h.sfx.id === 'pasos' && ids.includes('correr')) return false;
      if (h.sfx.id === 'golpe' && (ids.includes('patada') || ids.includes('bofetada'))) return false;
      return true;
    });
    filtered.forEach((hit, i) => {
      cues.push({
        uid: Math.random().toString(36).slice(2, 9),
        sfxId: hit.sfx.id,
        time: Math.round((lineTime + i * 0.8) * 10) / 10,
        label: line.slice(0, 90),
      });
    });
    cursor = lineTime + Math.max(2, filtered.length * 1.2);
  }
  return cues.sort((a, b) => a.time - b.time);
}

function encodeWav(buffer: AudioBuffer): Blob {
  const channels = Math.min(2, buffer.numberOfChannels);
  const sampleRate = buffer.sampleRate;
  const length = buffer.length * channels * 2 + 44;
  const out = new ArrayBuffer(length);
  const view = new DataView(out);
  const writeStr = (offset: number, s: string) => { for (let i = 0; i < s.length; i++) view.setUint8(offset + i, s.charCodeAt(i)); };
  writeStr(0, 'RIFF'); view.setUint32(4, length - 8, true); writeStr(8, 'WAVEfmt ');
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true); view.setUint32(28, sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true); view.setUint16(34, 16, true);
  writeStr(36, 'data'); view.setUint32(40, length - 44, true);
  const channelData: Float32Array[] = [];
  for (let c = 0; c < channels; c++) channelData.push(buffer.getChannelData(c));
  let offset = 44;
  for (let i = 0; i < buffer.length; i++) {
    for (let c = 0; c < channels; c++) {
      const sample = Math.max(-1, Math.min(1, channelData[c][i]));
      view.setInt16(offset, sample * 0x7fff, true);
      offset += 2;
    }
  }
  return new Blob([out], { type: 'audio/wav' });
}

// Mezcla todos los efectos en su tiempo y devuelve un WAV listo para el editor de video.
export async function renderCuesToWav(cues: SfxCue[], volume = 1): Promise<Blob> {
  const last = cues.reduce((max, cue) => {
    const def = SFX_LIBRARY.find((s) => s.id === cue.sfxId);
    return Math.max(max, cue.time + (def?.duration ?? 1));
  }, 1);
  const duration = last + 0.5;
  const ctx = new OfflineAudioContext(2, Math.ceil(44100 * duration), 44100);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  master.connect(comp);
  comp.connect(ctx.destination);
  for (const cue of cues) playSfx(ctx, master, cue.sfxId, cue.time, volume);
  const rendered = await ctx.startRendering();
  return encodeWav(rendered);
}
