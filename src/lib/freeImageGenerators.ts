// Generadores de imagen GRATUITOS, sin tarjeta, sin pago y sin clave personal.
// Todo corre desde el navegador (vista previa de AI Studio y sitio estatico).
// Proveedores: Hugging Face Spaces (Gradio), AI Horde (anonimo) y Pollinations.
// Honestidad: son servicios gratuitos de terceros; pueden dar cola, cuota o error.
// Aqui nunca se inventa una imagen ni un estado: si falla, se muestra el error real.

export type GeneratorKind = 'gradio' | 'horde' | 'pollinations' | 'craiyon';

export interface FreeGenerator {
  id: string;
  name: string;
  provider: string;
  kind: GeneratorKind;
  notes: string;
  seed: boolean;
  enabled: boolean;
  danbooru: boolean;
  width: number;
  height: number;
  steps?: number;
  cfg?: number;
  model?: string;
  base?: string;
  apiName?: string;
}

const HF_ANIMAGINE = 'https://asahina2k-animagine-xl-4-0.hf.space';
const HF_NOOBAI = 'https://gokaygokay-noobai-animagine-t-ponynai3.hf.space';

export const FREE_GENERATORS: FreeGenerator[] = [
  { id: 'hf-animagine-xl-4', name: 'Animagine XL 4.0', provider: 'Hugging Face', kind: 'gradio', notes: 'Anime profesional SDXL, etiquetas danbooru. Gratis sin cuenta; cuota ZeroGPU del proveedor.', seed: true, enabled: true, danbooru: true, width: 1024, height: 576, base: HF_ANIMAGINE, apiName: 'generate' },
  { id: 'hf-noobai-xl', name: 'NoobAI-XL v1.1', provider: 'Hugging Face', kind: 'gradio', notes: 'Anime SDXL de alta calidad, etiquetas danbooru. Gratis sin cuenta; cuota ZeroGPU.', seed: true, enabled: true, danbooru: true, width: 1024, height: 576, model: 'NoobAI-XL-v1.1', base: HF_NOOBAI, apiName: 'generate_image' },
  { id: 'hf-t-ponynai3', name: 'T-ponynai3', provider: 'Hugging Face', kind: 'gradio', notes: 'Anime SDXL estilo Pony/Illustrious. Gratis sin cuenta; cuota ZeroGPU.', seed: true, enabled: true, danbooru: true, width: 1024, height: 576, model: 'T-ponynai3', base: HF_NOOBAI, apiName: 'generate_image' },
  { id: 'hf-animagine-respaldo', name: 'Animagine XL 4.0 (respaldo)', provider: 'Hugging Face', kind: 'gradio', notes: 'Mismo modelo en otro espacio, por si el primero agota su cuota.', seed: true, enabled: true, danbooru: true, width: 1024, height: 576, model: 'Animagine XL 4.0', base: HF_NOOBAI, apiName: 'generate_image' },
  { id: 'hf-flux-schnell', name: 'FLUX.1 schnell', provider: 'Hugging Face', kind: 'gradio', notes: 'Modelo general muy bueno con prompt en lenguaje natural (pide estilo anime). Gratis sin cuenta; cuota ZeroGPU.', seed: true, enabled: true, danbooru: false, width: 1024, height: 576, base: 'https://black-forest-labs-flux-1-schnell.hf.space', apiName: 'infer' },
  { id: 'hf-z-image-turbo', name: 'Z-Image-Turbo', provider: 'Hugging Face', kind: 'gradio', notes: 'Modelo general rapido, prompt en lenguaje natural. Gratis sin cuenta; cuota ZeroGPU.', seed: true, enabled: true, danbooru: false, width: 1024, height: 576, base: 'https://mrfakename-z-image-turbo.hf.space', apiName: 'generate_image' },
  { id: 'horde-animagine-xl', name: 'Animagine XL', provider: 'AI Horde', kind: 'horde', notes: 'Red comunitaria gratuita, anonimo, con semilla. Cola anonima puede ser larga; con clave gratuita de AI Horde va mucho mas rapido.', seed: true, enabled: true, danbooru: true, width: 1024, height: 576, model: 'Animagine XL' },
  { id: 'horde-nova-anime-xl', name: 'Nova Anime XL', provider: 'AI Horde', kind: 'horde', notes: 'Anime SDXL en la red comunitaria gratuita, anonimo, con semilla.', seed: true, enabled: true, danbooru: true, width: 1024, height: 576, model: 'Nova Anime XL' },
  { id: 'horde-hassaku-xl', name: 'Hassaku XL', provider: 'AI Horde', kind: 'horde', notes: 'Anime SDXL en la red comunitaria gratuita, anonimo, con semilla.', seed: true, enabled: true, danbooru: true, width: 1024, height: 576, model: 'Hassaku XL' },
  { id: 'horde-anima-turbo', name: 'Anima-Turbo v1.1', provider: 'AI Horde', kind: 'horde', notes: 'Anime rapido (pocos pasos) en la red comunitaria gratuita, anonimo.', seed: true, enabled: true, danbooru: true, width: 1024, height: 576, steps: 10, cfg: 2, model: 'Anima-Turbo-v1.1' },
  { id: 'horde-anything', name: 'Anything Diffusion', provider: 'AI Horde', kind: 'horde', notes: 'Anime clasico SD1.5, anonimo, con semilla.', seed: true, enabled: true, danbooru: true, width: 768, height: 512, model: 'Anything Diffusion' },
  { id: 'horde-counterfeit', name: 'Counterfeit', provider: 'AI Horde', kind: 'horde', notes: 'Anime SD1.5 estilo ilustracion, anonimo, con semilla.', seed: true, enabled: true, danbooru: true, width: 768, height: 512, model: 'Counterfeit' },
  { id: 'horde-meinamix', name: 'MeinaMix', provider: 'AI Horde', kind: 'horde', notes: 'Anime SD1.5, anonimo, con semilla.', seed: true, enabled: true, danbooru: true, width: 768, height: 512, model: 'MeinaMix' },
  { id: 'pollinations-flux', name: 'Pollinations Flux', provider: 'Pollinations', kind: 'pollinations', notes: 'Gratis sin clave, con semilla. Limite anonimo del proveedor (puede decir ocupado/limite).', seed: true, enabled: true, danbooru: false, width: 1024, height: 576, model: 'flux' },
  { id: 'pollinations-turbo', name: 'Pollinations Turbo', provider: 'Pollinations', kind: 'pollinations', notes: 'Gratis sin clave, mas rapido, con semilla. Limite anonimo del proveedor.', seed: true, enabled: true, danbooru: false, width: 1024, height: 576, model: 'turbo' },   { id: 'craiyon', name: 'Craiyon', provider: 'Craiyon', kind: 'craiyon', notes: 'Gratis sin clave. Calidad menor, sin semilla; respaldo cuando los demas agotan cuota.', seed: false, enabled: false, danbooru: false, width: 1024, height: 1024 },
];

export const CRAIYON_ENTRY = { id: 'craiyon', name: 'Craiyon', provider: 'Craiyon', kind: 'craiyon' as const, notes: 'Gratis sin clave. Calidad menor, sin semilla; respaldo cuando los demas agotan cuota.', seed: false, enabled: false, danbooru: false, width: 1024, height: 1024 }; // Probados con la escena del eclipse el 2026-12-21: estos funcionaron y van primero en Automático. const PROVEN_FIRST = ['hf-noobai-xl', 'hf-flux-schnell', 'hf-z-image-turbo', 'pollinations-flux', 'pollinations-turbo']; FREE_GENERATORS.sort((a, b) => {   const ia = PROVEN_FIRST.indexOf(a.id);   const ib = PROVEN_FIRST.indexOf(b.id);   return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib); });  export const ECLIPSE_TAGS =
  export const ECLIPSE_TAGS = '1girl, 1boy, original characters, standing on a rooftop, watching a total solar eclipse, glowing corona ring, dramatic twilight sky, coastal city below, wind, cinematic composition';
export const ECLIPSE_EN =
  'Professional anime key visual: two original anime characters standing on a rooftop watching a total solar eclipse with a glowing corona ring over a coastal city at twilight, cinematic composition, highly detailed';
export const ANIME_NEGATIVE =
  'lowres, bad anatomy, bad hands, extra fingers, missing fingers, worst quality, low quality, blurry, watermark, text, logo';
const QUALITY_TAGS = 'masterpiece, best quality, newest, absurdres';

export interface GenOutcome {
  url: string;
  generatorId: string;
  ms: number;
  note?: string;
}

export interface TestRecord {
  ok: boolean;
  ms: number;
  at: string;
  error?: string;
  url?: string;
}

const TESTS_KEY = 'nexoverse-free-gen-tests-v1';

export function loadTests(): Record<string, TestRecord> {
  try {
    const raw = localStorage.getItem(TESTS_KEY);
    return raw ? (JSON.parse(raw) as Record<string, TestRecord>) : {};
  } catch {
    return {};
  }
}

export function saveTest(id: string, rec: TestRecord): Record<string, TestRecord> {
  const all = loadTests();
  all[id] = rec;
  try {
    localStorage.setItem(TESTS_KEY, JSON.stringify(all));
  } catch {
    // almacenamiento lleno: el resultado igual se muestra en pantalla
  }
  return all;
}

// Activo para el modo Automatico: habilitado en codigo y sin una ultima prueba fallida.
export function isActive(gen: FreeGenerator, tests: Record<string, TestRecord>): boolean {
  if (!gen.enabled) return false;
  const t = tests[gen.id];
  return !t || t.ok;
}

function buildPrompt(gen: FreeGenerator, prompt: string): string {
  const p = prompt.trim();
  if (gen.danbooru && !p.toLowerCase().includes('masterpiece')) return p + ', ' + QUALITY_TAGS;
  return p;
}

function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    const t = setTimeout(resolve, ms);
    signal?.addEventListener('abort', () => { clearTimeout(t); reject(new Error('Cancelado por el usuario')); }, { once: true });
  });
}

function withTimeout(signal: AbortSignal | undefined, ms: number): AbortSignal {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(new Error('Tiempo de espera agotado')), ms);
  signal?.addEventListener('abort', () => { clearTimeout(t); ctrl.abort(new Error('Cancelado por el usuario')); }, { once: true });
  ctrl.signal.addEventListener('abort', () => clearTimeout(t), { once: true });
  return ctrl.signal;
}

async function errorText(res: Response): Promise<string> {
  try {
    const txt = await res.text();
    const clean = txt.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
    return clean.slice(0, 300) || res.statusText;
  } catch {
    return res.statusText;
  }
}

// ---------- Pollinations ----------
async function genPollinations(gen: FreeGenerator, prompt: string, seed: number, onProgress: (m: string) => void, signal?: AbortSignal): Promise<string> {
  const url =
    'https://image.pollinations.ai/prompt/' + encodeURIComponent(prompt) +
    '?model=' + (gen.model ?? 'flux') + '&width=' + gen.width + '&height=' + gen.height +
    '&seed=' + seed + '&nologo=true&referrer=manueldarlin430-lgtm.github.io';
  onProgress('Pidiendo imagen a Pollinations (' + (gen.model ?? 'flux') + ')...');
  const res = await fetch(url, { signal: withTimeout(signal, 180000) });
  const type = res.headers.get('content-type') ?? '';
  if (!res.ok || !type.startsWith('image/')) {
    throw new Error('Pollinations respondio ' + res.status + ': ' + (await errorText(res)));
  }
  const blob = await res.blob();
  if (blob.size < 3000) throw new Error('Pollinations devolvio una imagen demasiado pequena (' + blob.size + ' bytes)');
  return URL.createObjectURL(blob);
}

// ---------- Hugging Face Spaces (Gradio) ----------
function gradioData(gen: FreeGenerator, prompt: string, seed: number): unknown[] {
  if (gen.id === 'hf-animagine-xl-4') {
    return [prompt, ANIME_NEGATIVE, seed, 1216, 832, 5, 28, 'Euler a', '1216 x 832', '(None)', false, 0.55, 1.5, true];
  }
  if (gen.id === 'hf-flux-schnell') {
    return [prompt, seed, false, gen.width, gen.height, 4];
  }
  if (gen.id === 'hf-z-image-turbo') {
    return [prompt, gen.height, gen.width, 9, seed, false];
  }
  return [gen.model, prompt, ANIME_NEGATIVE, gen.height, gen.width, 28, 6, 1, false, seed, 'Euler a', 2, false, false, false, true, true, true, true, null];
}

function findImageUrl(node: unknown, base: string): string | null {
  if (typeof node === 'string') {
    if (/^https?:\/\//.test(node) && /\.(png|jpe?g|webp)(\?|$)/i.test(node)) return node;
    if (node.includes('/file=') || node.startsWith('/tmp/')) return base + '/file=' + node.replace(/^.*\/file=/, '');
    return null;
  }
  if (Array.isArray(node)) {
    for (const item of node) { const found = findImageUrl(item, base); if (found) return found; }
    return null;
  }
  if (node && typeof node === 'object') {
    const obj = node as Record<string, unknown>;
    if (typeof obj.url === 'string' && obj.url) {
      const u = obj.url.startsWith('http') ? obj.url : base + obj.url;
      if (/\.(png|jpe?g|webp)(\?|$)/i.test(u) || u.includes('/file=')) return u;
    }
    if (typeof obj.path === 'string' && /\.(png|jpe?g|webp)$/i.test(obj.path)) return base + '/file=' + obj.path;
    for (const value of Object.values(obj)) { const found = findImageUrl(value, base); if (found) return found; }
  }
  return null;
}

function parseSse(text: string, base: string): string {
  let event = '';
  for (const line of text.split('\n')) {
    if (line.startsWith('event:')) event = line.slice(6).trim();
    else if (line.startsWith('data:')) {
      const data = line.slice(5).trim();
      if (event === 'error') throw new Error('El espacio devolvio error: ' + data.slice(0, 300));
      if (event === 'complete') {
        let parsed: unknown = null;
        try { parsed = JSON.parse(data); } catch { parsed = data; }
        const url = findImageUrl(parsed, base);
        if (url) return url;
        throw new Error('El espacio termino pero no devolvio imagen: ' + data.slice(0, 300));
      }
    }
  }
  throw new Error('El espacio no completo la generacion (sin evento complete). Respuesta: ' + text.slice(0, 200));
}

async function genGradio(gen: FreeGenerator, prompt: string, seed: number, onProgress: (m: string) => void, signal?: AbortSignal): Promise<string> {
  const base = gen.base ?? '';
  const apiName = gen.apiName ?? 'generate';
  const data = gradioData(gen, prompt, seed);
  onProgress('Enviando a ' + gen.name + ' (Hugging Face)...');
  // Gradio nuevo monta la API en /gradio_api; Gradio anterior, en la raiz.
  const callPrefixes = ['/gradio_api/call/', '/call/'];
  const queuePrefixes = ['/gradio_api/queue/', '/queue/'];
  let streamUrl = '';
  let lastError = '';
  for (const prefix of callPrefixes) {
    const res = await fetch(base + prefix + apiName, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ data }),
      signal: withTimeout(signal, 60000),
    });
    if (res.ok) {
      const json = (await res.json()) as { event_id?: string };
      if (!json.event_id) throw new Error('Hugging Face no devolvio event_id');
      streamUrl = base + prefix + apiName + '/' + json.event_id;
      break;
    }
    lastError = 'Hugging Face respondio ' + res.status + ': ' + (await errorText(res));
    if (res.status !== 404) throw new Error(lastError);
  }
  if (!streamUrl) {
    for (const prefix of queuePrefixes) {
      const res = await fetch(base + prefix + 'join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data, api_name: apiName }),
        signal: withTimeout(signal, 60000),
      });
      if (res.ok) {
        const json = (await res.json()) as { event_id?: string };
        if (!json.event_id) throw new Error('Hugging Face no devolvio event_id');
        streamUrl = base + prefix + 'data?event_id=' + json.event_id;
        break;
      }
      lastError = 'Hugging Face respondio ' + res.status + ': ' + (await errorText(res));
      if (res.status !== 404) throw new Error(lastError);
    }
  }
  if (!streamUrl) throw new Error(lastError || 'Hugging Face no acepto la peticion');
  onProgress('Generando en ' + gen.name + ' (puede tardar 1-3 min si hay cola)...');
  const stream = await fetch(streamUrl, { signal: withTimeout(signal, 360000) });
  if (!stream.ok) throw new Error('Hugging Face (resultado) respondio ' + stream.status + ': ' + (await errorText(stream)));
  return parseSse(await stream.text(), base);
}

// ---------- AI Horde (anonimo o con clave gratuita del usuario) ----------
async function genHorde(gen: FreeGenerator, prompt: string, seed: number, onProgress: (m: string) => void, signal?: AbortSignal): Promise<string> {
  const userKey = (localStorage.getItem('nexoverse-horde-key') || '').trim();
  const apiKey = userKey || '0000000000';
  const attempts: Array<{ width: number; height: number; steps: number }> = [
    { width: gen.width, height: gen.height, steps: gen.steps ?? 28 },
    { width: 576, height: 384, steps: 20 },
    { width: 512, height: 384, steps: 16 },
  ];
  let lastError = '';
  for (const attempt of attempts) {
    onProgress('Pidiendo a AI Horde: ' + gen.model + ' ' + attempt.width + 'x' + attempt.height + ', ' + attempt.steps + ' pasos...');
    const res = await fetch('https://aihorde.net/api/v2/generate/async', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: apiKey,
        'Client-Agent': 'NexoVerseStudio:1.0:manueldarlin430-lgtm.github.io',
      },
      body: JSON.stringify({
        prompt: prompt + ' ### ' + ANIME_NEGATIVE,
        params: {
          sampler_name: 'k_euler_a',
          cfg_scale: gen.cfg ?? 7,
          steps: attempt.steps,
          width: attempt.width,
          height: attempt.height,
          seed: String(seed),
          n: 1,
          tiling: false,
          hires_fix: false,
          clip_skip: 2,
          karras: true,
        },
        nsfw: false,
        censor_nsfw: true,
        trusted_workers: false,
        models: [gen.model],
        r2: true,
        shared: false,
        replacement_filter: true,
        slow_workers: true,
      }),
      signal: withTimeout(signal, 60000),
    });
    if (!res.ok) {
      lastError = 'AI Horde respondio ' + res.status + ': ' + (await errorText(res));
      onProgress(lastError + ' Reintentando mas pequeno...');
      continue;
    }
    const created = (await res.json()) as { id?: string };
    if (!created.id) throw new Error('AI Horde no devolvio id de trabajo');
    const id = created.id;
    const deadline = Date.now() + 360000;
    for (;;) {
      if (Date.now() > deadline) {
        fetch('https://aihorde.net/api/v2/generate/status/' + id, { method: 'DELETE' }).catch(() => undefined);
        throw new Error('AI Horde tardo mas de 6 minutos (cola larga)');
      }
      await sleep(5000, signal);
      const checkRes = await fetch('https://aihorde.net/api/v2/generate/check/' + id, { signal: withTimeout(signal, 30000) });
      if (!checkRes.ok) throw new Error('AI Horde (check) respondio ' + checkRes.status + ': ' + (await errorText(checkRes)));
      const check = (await checkRes.json()) as { done?: boolean; faulted?: boolean; is_possible?: boolean; queue_position?: number; wait_time?: number };
      if (check.faulted) throw new Error('AI Horde marco el trabajo como fallido');
      if (check.is_possible === false) throw new Error('Sin trabajadores para ' + gen.model + ' ahora mismo en AI Horde');
      if (check.done) break;
      onProgress('AI Horde ' + gen.model + ': en cola (posicion ' + (check.queue_position ?? '?') + ', espera aprox. ' + (check.wait_time ?? '?') + ' s)...');
      if (!userKey && (check.wait_time ?? 0) > 900) {
        fetch('https://aihorde.net/api/v2/generate/status/' + id, { method: 'DELETE' }).catch(() => undefined);
        throw new Error('Cola anonima de AI Horde demasiado larga ahora (espera aprox. ' + Math.round((check.wait_time ?? 0) / 60) + ' min). Con una clave gratuita de aihorde.net va mucho mas rapido.');
      }
    }
    const statusRes = await fetch('https://aihorde.net/api/v2/generate/status/' + id, { signal: withTimeout(signal, 60000) });
    if (!statusRes.ok) throw new Error('AI Horde (status) respondio ' + statusRes.status + ': ' + (await errorText(statusRes)));
    const status = (await statusRes.json()) as { generations?: Array<{ img?: string; censored?: boolean }> };
    const img = status.generations?.[0]?.img;
    if (!img) throw new Error('AI Horde termino sin imagen');
    if (status.generations?.[0]?.censored) throw new Error('AI Horde censuro el resultado');
    return img.startsWith('http') ? img : 'data:image/webp;base64,' + img;
  }
  throw new Error(lastError || 'AI Horde rechazo la peticion');
}

async function genCraiyon(prompt: string, onProgress: (m: string) => void, signal?: AbortSignal): Promise<string> {   onProgress('Pidiendo imagen a Craiyon...');   const res = await fetch('https://api.craiyon.com/v3', {     method: 'POST',     headers: { 'Content-Type': 'application/json' },     body: JSON.stringify({ prompt, version: '35', token: null, model: 'art', negative_prompt: ANIME_NEGATIVE }),     signal: withTimeout(signal, 180000),   });   if (!res.ok) throw new Error('Craiyon respondio ' + res.status + ': ' + (await errorText(res)));   const json = (await res.json()) as { images?: string[] };   const img = json.images?.[0];   if (!img) throw new Error('Craiyon termino sin imagen');   return img.startsWith('http') || img.startsWith('data:') ? img : 'data:image/jpeg;base64,' + img; }  export async function generateWithGenerator(   onProgress('Pidiendo imagen a Craiyon...');   const res = await fetch('https://api.craiyon.com/v3', {     method: 'POST',     headers: { 'Content-Type': 'application/json' },     body: JSON.stringify({ prompt, version: '35', token: null, model: 'art', negative_prompt: ANIME_NEGATIVE }),     signal: withTimeout(signal, 180000),   });   if (!res.ok) throw new Error('Craiyon respondio ' + res.status + ': ' + (await errorText(res)));   const json = (await res.json()) as { images?: string[] };   const img = json.images?.[0];   if (!img) throw new Error('Craiyon termino sin imagen');   return img.startsWith('http') || img.startsWith('data:') ? img : 'data:image/jpeg;base64,' + img; }  export async function generateWithGenerator(
  gen: FreeGenerator,
  prompt: string,
  seed: number,
  onProgress: (m: string) => void = () => undefined,
  signal?: AbortSignal,
): Promise<GenOutcome> {
  const started = Date.now();
  const finalPrompt = buildPrompt(gen, prompt);
  let url: string;
  if (gen.kind === 'gradio') url = await genGradio(gen, finalPrompt, seed, onProgress, signal);
  else if (gen.kind === 'horde') url = await genHorde(gen, finalPrompt, seed, onProgress, signal);
  else if (gen.kind === 'craiyon') url = await genCraiyon(finalPrompt, onProgress, signal);   else url = await genPollinations(gen, finalPrompt, seed, onProgress, signal);
  return { url, generatorId: gen.id, ms: Date.now() - started };
}

export function eclipsePromptFor(gen: FreeGenerator): string {
  return gen.danbooru ? ECLIPSE_TAGS : ECLIPSE_EN;
}
