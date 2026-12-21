import { CanvasFrame, CharacterData, NexoProject } from '../types';
import { getHideAiLogoPreference } from './aiLogoPreference';

export const POLLINATIONS_BASE_URL = 'https://image.pollinations.ai/prompt/';
export const POLLINATIONS_REFERRER = 'manueldarlin430-lgtm.github.io';

export const POLLINATIONS_MIN_INTERVAL_SEC = 46;
export const POLLINATIONS_MAX_AUTO_RETRIES = 3;

export const POLLINATIONS_RATE_LIMIT_MESSAGE =
  'Pollinations gratis está ocupado/limitado: 1 imagen cada ~45 segundos. Espera la cuenta regresiva y reintento solo.';

export const POLLINATIONS_RATE_LIMIT_HONESTY_NOTE =
  'Gratis sin clave: aprox. 1 imagen cada 45 segundos; generar todas tarda unos minutos.';

export const POLLINATIONS_WATERMARK_NOTE =
  'Pollinations gratuito puede incluir su marca en la imagen; NexoVerse solicita nologo=true, pero quitarla depende del nivel/cuenta del proveedor.';

export const POLLINATIONS_HONESTY_NOTE =
  'Gratis sin clave: aprox. 1 imagen cada 45 segundos; generar todas tarda unos minutos. La consistencia se refuerza con ficha fija, estilo fijo y semilla fija; puede variar ligeramente entre cuadros.';

export const CHARACTER_CONSISTENCY_CLAUSE =
  'same character design in every frame, identical face, identical hairstyle, identical outfit and colors, do not redesign the character, no outfit change, no extra characters, ultra sharp, crisp focus, highly detailed, clean sharp lineart, detailed eyes, no blur, no soft focus';

export const WORLD_CONSISTENCY_CLAUSE =
  'same location design and same world in every frame';

const LAST_ATTEMPT_STORAGE_KEY = 'nexoverse_pollinations_last_at_v1';
const NEXT_ALLOWED_STORAGE_KEY = 'nexoverse_pollinations_next_allowed_v1';

let memoryLastAttemptAt = 0;
let memoryNextAllowedAt = 0;
const sessionVerifiedBlobUrls = new Map<string, string>();

export type PollinationsErrorKind =
  | 'rate_limit'
  | 'invalid_image'
  | 'network_cors'
  | 'timeout'
  | 'cancelled';

export class PollinationsError extends Error {
  kind: PollinationsErrorKind;
  status?: number;
  retryAfterSec?: number;

  constructor(
    kind: PollinationsErrorKind,
    message: string,
    options?: { status?: number; retryAfterSec?: number }
  ) {
    super(message);
    this.name = 'PollinationsError';
    this.kind = kind;
    this.status = options?.status;
    this.retryAfterSec = options?.retryAfterSec;
  }
}

export interface PollinationsDimensions {
  width: number;
  height: number;
  aspectLabel: '16:9' | '9:16' | '1:1';
}

export interface ConsistentPromptSections {
  styleLock: string;
  characterLock: string;
  worldLock: string;
  frameAction: string;
}

export interface ConsistentPromptBuild {
  finalPrompt: string;
  sections: ConsistentPromptSections;
}

export interface ValidatedPollinationsImage {
  blob: Blob;
  blobSize: number;
  contentType: string;
  width: number;
  height: number;
  objectUrl: string;
}

export interface GeneratedPollinationsResult {
  imageUrl: string;
  seed: number;
  attempt: number;
  finalPrompt: string;
  width: number;
  height: number;
  aspectLabel: '16:9' | '9:16' | '1:1';
  attemptsUsed: number;
  retried: boolean;
  blobSize: number;
  objectUrl: string;
}

export interface QueueRetryCallbacks {
  onCountdown?: (remainingSec: number, reason: 'spacing' | 'retry', attemptNum: number) => void;
  onAttemptStart?: (attemptNum: number, maxAttempts: number) => void;
  onAttemptFailed?: (attemptNum: number, maxAttempts: number, message: string, willRetry: boolean) => void;
  isCancelled?: () => boolean;
  signal?: AbortSignal;
}

function readStoredNumber(key: string): number {
  if (typeof window === 'undefined') return 0;
  try {
    const raw = window.localStorage.getItem(key);
    const num = Number(raw);
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

function writeStoredNumber(key: string, val: number): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, String(Math.floor(val)));
  } catch {
    // Ignore storage quota/privacy failures
  }
}

export function getLastPollinationsAttemptAt(): number {
  return Math.max(memoryLastAttemptAt, readStoredNumber(LAST_ATTEMPT_STORAGE_KEY));
}

export function getNextPollinationsAllowedAt(): number {
  const storedNext = Math.max(memoryNextAllowedAt, readStoredNumber(NEXT_ALLOWED_STORAGE_KEY));
  const lastAt = getLastPollinationsAttemptAt();
  const minFromLast = lastAt > 0 ? lastAt + POLLINATIONS_MIN_INTERVAL_SEC * 1000 : 0;
  return Math.max(storedNext, minFromLast);
}

/**
 * Registra la hora de la última solicitud a Pollinations y garantiza al menos 46 s de espera.
 */
export function recordPollinationsAttemptAt(ts = Date.now(), minWaitSec = POLLINATIONS_MIN_INTERVAL_SEC): void {
  const safeTs = Math.floor(ts);
  const safeWait = Math.max(POLLINATIONS_MIN_INTERVAL_SEC, Math.ceil(minWaitSec));
  const nextAllowed = safeTs + safeWait * 1000;
  memoryLastAttemptAt = safeTs;
  memoryNextAllowedAt = nextAllowed;
  writeStoredNumber(LAST_ATTEMPT_STORAGE_KEY, safeTs);
  writeStoredNumber(NEXT_ALLOWED_STORAGE_KEY, nextAllowed);
}

/**
 * Solo para pruebas automatizadas: limpia los tiempos de espera en memoria.
 */
export function resetPollinationsCooldownForTests(): void {
  memoryLastAttemptAt = 0;
  memoryNextAllowedAt = 0;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(LAST_ATTEMPT_STORAGE_KEY);
      window.localStorage.removeItem(NEXT_ALLOWED_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

export function getPollinationsCooldownRemainingSec(now = Date.now()): number {
  const nextAllowed = getNextPollinationsAllowedAt();
  if (nextAllowed <= now) return 0;
  return Math.ceil((nextAllowed - now) / 1000);
}

export function getSessionVerifiedImageUrl(remoteUrl?: string): string | undefined {
  if (!remoteUrl) return undefined;
  return sessionVerifiedBlobUrls.get(remoteUrl) || remoteUrl;
}

export function cacheSessionVerifiedImage(remoteUrl: string, objectUrl: string): void {
  if (!remoteUrl || !objectUrl) return;
  sessionVerifiedBlobUrls.set(remoteUrl, objectUrl);
}

function hashProjectId(id: string): number {
  let h = 42;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  return (h % 90000) + 100;
}

/**
 * Semilla fija por proyecto: si ya existe se conserva; si no, se crea una vez.
 * Para «El Último Recuerdo» usamos 42 por defecto como base estable.
 */
export function getProjectBaseSeed(project: NexoProject): number {
  if (
    typeof project.pollinationsBaseSeed === 'number' &&
    Number.isFinite(project.pollinationsBaseSeed) &&
    project.pollinationsBaseSeed > 0
  ) {
    return Math.floor(project.pollinationsBaseSeed);
  }
  const lowerTitle = (project.title || '').toLowerCase();
  if (lowerTitle.includes('ultimo recuerdo') || lowerTitle.includes('último recuerdo')) {
    return 42;
  }
  return hashProjectId(project.id || project.title || 'nexoverse');
}

export function getFrameAspect(frame: CanvasFrame): '16:9' | '9:16' | '1:1' {
  if (frame.imageAspect === '9:16' || frame.imageAspect === '1:1' || frame.imageAspect === '16:9') {
    return frame.imageAspect;
  }
  if (frame.isVertical) return '9:16';
  return '16:9';
}

export function getFrameDimensions(frame: CanvasFrame): PollinationsDimensions {
  const aspect = getFrameAspect(frame);
  if (aspect === '9:16') return { width: 720, height: 1280, aspectLabel: '9:16' };
  if (aspect === '1:1') return { width: 1024, height: 1024, aspectLabel: '1:1' };
  return { width: 1280, height: 720, aspectLabel: '16:9' };
}

function cleanText(val?: string, maxLen = 220): string {
  if (!val) return '';
  const collapsed = val.replace(/\s+/g, ' ').trim();
  return collapsed.length > maxLen ? `${collapsed.slice(0, maxLen).trim()}...` : collapsed;
}

function formatCharacterMasterLock(char: CharacterData): string {
  const ms = char.masterSheet?.fields;
  const lk = char.lock;
  const parts: string[] = [`${char.name}`];
  const age = cleanText(char.age || lk?.age, 40);
  if (age) parts.push(`age ${age}`);
  const face = cleanText(ms?.face || lk?.face || char.appearance, 140);
  if (face) parts.push(`face: ${face}`);
  const hair = cleanText(ms?.hair || lk?.hair, 100);
  if (hair) parts.push(`hair: ${hair}`);
  const eyes = cleanText(ms?.eyes, 60);
  if (eyes) parts.push(`eyes: ${eyes}`);
  const clothing = cleanText(ms?.clothing || lk?.clothing, 140);
  if (clothing) parts.push(`outfit: ${clothing}`);
  const colors = cleanText(lk?.colors, 80);
  if (colors) parts.push(`colors: ${colors}`);
  const traits = cleanText(lk?.fixedTraits, 100);
  if (traits) parts.push(`fixed traits: ${traits}`);
  const cues = `${char.role || ''} ${lk?.voice || ''} ${char.appearance || ''} ${clothing} ${hair}`.toLowerCase(); const esFemenino = /femenin|heroina|heroína|falda|vestido|blusa|chica|mujer|melena|cabello largo|pelo largo/.test(cues); parts.unshift(esFemenino ? '1girl, female character, young woman' : '1boy, MALE PROTAGONIST, young man, masculine face, short hair, flat chest, NOT a girl, NOT feminine'); return parts.join(', ');
}

function stripDuplicateLocksFromAction(rawPrompt: string): string {
  if (!rawPrompt) return '';
  return rawPrompt
    .replace(/\[?CHARACTER LOCK[^\]]*\]?:?[^.\n]*\.?/gi, '')
    .replace(/NEXO CHARACTER LOCK[^.]*\.?/gi, '')
    .replace(/same character design in every frame[^.]*\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Construye el prompt final en el orden estricto:
 * a) STYLE LOCK fijo del proyecto
 * b) CHARACTER LOCK de cada personaje asignado al cuadro (+ frase fija en inglés)
 * c) WORLD LOCK del escenario del proyecto (+ frase fija en inglés)
 * d) Acción / pose / encuadre de ESTE cuadro
 */
export function buildConsistentPollinationsPrompt(
  project: NexoProject,
  frame: CanvasFrame
): ConsistentPromptBuild {
  // a) STYLE LOCK
  const bible = project.productionBibleStyle;
  const styleParts: string[] = [];
  if (bible?.palette) styleParts.push(`color palette: ${cleanText(bible.palette, 120)}`);
  if (bible?.cameraStyle) styleParts.push(`camera finish: ${cleanText(bible.cameraStyle, 100)}`);
  if (bible?.lightingMood) styleParts.push(`lighting mood: ${cleanText(bible.lightingMood, 100)}`);
  if (bible?.notes) styleParts.push(`visual finish: ${cleanText(bible.notes, 90)}`);
  if (project.seed?.tone) styleParts.push(`tone: ${cleanText(project.seed.tone.replace(/_/g, ' '), 70)}`);
  if (project.seed?.genres?.length) {
    styleParts.push(`genre visual language: ${project.seed.genres.slice(0, 3).join(', ')}`);
  }
  if (styleParts.length === 0) {
    styleParts.push(
      'cinematic anime realism illustration, cohesive color palette, dramatic soft lighting, sharp details'
    );
  }
  const styleLock = `STYLE LOCK: ${styleParts.join(', ')}.`;

  // b) CHARACTER LOCK
  const assignedIds = Array.isArray(frame.characterIds) ? frame.characterIds : [];
  const assignedChars = project.characters.filter((c) => assignedIds.includes(c.id));
  const characterLock =
    assignedChars.length > 0
      ? `CHARACTER LOCK: ${assignedChars.map(formatCharacterMasterLock).join(' | ')}. ${CHARACTER_CONSISTENCY_CLAUSE}.`
      : `CHARACTER LOCK: no specific main character assigned; keep consistent art style. ${CHARACTER_CONSISTENCY_CLAUSE}.`;

  // c) WORLD LOCK
  const uni = project.universe;
  const primaryLocations = (uni?.locations || [])
    .slice(0, 2)
    .map((loc) => `${loc.name}${loc.description ? ` (${cleanText(loc.description, 80)})` : ''}`);
  const worldParts: string[] = [];
  if (uni?.name) worldParts.push(`world: ${cleanText(uni.name, 70)}`);
  if (uni?.era) worldParts.push(`era: ${cleanText(uni.era, 70)}`);
  if (uni?.atmosphere) worldParts.push(`atmosphere: ${cleanText(uni.atmosphere, 110)}`);
  if (primaryLocations.length > 0) {
    worldParts.push(`architecture/setting: ${primaryLocations.join('; ')}`);
  }
  const worldLock = `WORLD LOCK: ${worldParts.join(', ') || 'consistent fictional cinematic setting'}. ${WORLD_CONSISTENCY_CLAUSE}.`;

  // d) Acción / pose / encuadre de ESTE cuadro (solo al final)
  const rawAction =
    stripDuplicateLocksFromAction(frame.imagePrompt) ||
    cleanText(frame.imageDescription, 220) ||
    cleanText(frame.title, 120);
  const actionParts: string[] = [];
  if (frame.shotType) actionParts.push(cleanText(frame.shotType, 70));
  if (rawAction) actionParts.push(cleanText(rawAction, 260));
  const frameAction = `SCENE ACTION: ${actionParts.join(', ') || 'establishing cinematic shot'}.`;

  let finalPrompt = `${styleLock} ${characterLock} ${worldLock} ${frameAction}`;
  if (finalPrompt.length > 1650) {
    const budgetForAction = Math.max(
      120,
      1650 - (styleLock.length + characterLock.length + worldLock.length + 16)
    );
    const trimmedAction = `${frameAction.slice(0, budgetForAction).trim()}.`;
    finalPrompt = `${styleLock} ${characterLock} ${worldLock} ${trimmedAction}`;
  }

  return {
    finalPrompt,
    sections: {
      styleLock,
      characterLock,
      worldLock,
      frameAction,
    },
  };
}

/**
 * Construye la URL pública gratuita de Pollinations sin clave.
 * - Según la preferencia «Ocultar logo de IA», envía `nologo=true` o `nologo=false`.
 * - Nota honesta: en el nivel gratuito anónimo Pollinations puede seguir incluyendo su
 *   marca visible en la imagen; quitarla depende del nivel o cuenta del proveedor.
 */
export function buildPollinationsUrl(
  finalPrompt: string,
  width: number,
  height: number,
  seed: number,
  hideAiLogo?: boolean
): string {
  const safeSeed = Math.max(1, Math.floor(seed));
  const useNoLogo = typeof hideAiLogo === 'boolean' ? hideAiLogo : getHideAiLogoPreference();
  return `${POLLINATIONS_BASE_URL}${encodeURIComponent(finalPrompt)}?width=${Math.floor(width)}&height=${Math.floor(height)}&seed=${safeSeed}&nologo=${useNoLogo ? 'true' : 'false'}&referrer=${encodeURIComponent(POLLINATIONS_REFERRER)}`;
}

function parseRetryAfterSec(headerVal: string | null): number | undefined {
  if (!headerVal) return undefined;
  const numeric = Number(headerVal.trim());
  if (Number.isFinite(numeric) && numeric > 0) {
    return Math.ceil(numeric);
  }
  const dateMs = Date.parse(headerVal);
  if (Number.isFinite(dateMs)) {
    const diffSec = Math.ceil((dateMs - Date.now()) / 1000);
    return diffSec > 0 ? diffSec : undefined;
  }
  return undefined;
}

function decodeBlobToImageDimensions(objectUrl: string, timeoutMs = 15000): Promise<{ width: number; height: number }> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      reject(new PollinationsError('invalid_image', 'No hay soporte de imagen del navegador en este entorno.'));
      return;
    }
    const img = new Image();
    let settled = false;
    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        img.onload = null;
        img.onerror = null;
        reject(new PollinationsError('invalid_image', 'No se pudo decodificar la imagen recibida.'));
      }
    }, timeoutMs);

    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          resolve({ width: img.naturalWidth, height: img.naturalHeight });
        } else {
          reject(new PollinationsError('invalid_image', 'La imagen recibida no tiene dimensiones válidas.'));
        }
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        reject(new PollinationsError('invalid_image', 'Los datos recibidos no corresponden a una imagen válida.'));
      }
    };
    img.src = objectUrl;
  });
}

/**
 * Descarga y valida la imagen real con fetch() antes de permitir guardarla.
 * Revisa estado HTTP (bloquea 429/5xx/error), content-type image/*, tamaño mínimo y decodificación real.
 * Si falla por red/CORS/429/aviso inválido, lanza PollinationsError sin guardar nada.
 */
export async function fetchAndValidatePollinationsImage(
  url: string,
  options?: {
    timeoutMs?: number;
    expectedWidth?: number;
    expectedHeight?: number;
    minBytes?: number;
    signal?: AbortSignal;
    keepObjectUrl?: boolean;
  }
): Promise<ValidatedPollinationsImage> {
  if (typeof fetch === 'undefined') {
    throw new PollinationsError('network_cors', 'Este entorno no admite fetch() para validar la imagen.');
  }

  const timeoutMs = options?.timeoutMs ?? 60000;
  const minBytes = options?.minBytes ?? 2500;
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      throw new PollinationsError('cancelled', 'Generación detenida por el usuario.');
    }
    options.signal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  let response: Response;
  try {
    response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      referrerPolicy: 'no-referrer',
      signal: controller.signal,
    });
  } catch (err) {
    clearTimeout(timeoutId);
    options?.signal?.removeEventListener('abort', onExternalAbort);
    if (options?.signal?.aborted) {
      throw new PollinationsError('cancelled', 'Generación detenida por el usuario.');
    }
    if (timedOut) {
      throw new PollinationsError(
        'timeout',
        'Tiempo de espera agotado al descargar la imagen desde Pollinations. No se guardó ningún aviso.'
      );
    }
    const detail = err instanceof Error ? err.message : 'Error de red o CORS';
    throw new PollinationsError(
      'network_cors',
      `No se pudo verificar la respuesta de Pollinations por red o CORS (${detail}). No se guardó nada en el cuadro.`
    );
  }

  clearTimeout(timeoutId);
  options?.signal?.removeEventListener('abort', onExternalAbort);

  const retryAfterSec = parseRetryAfterSec(response.headers.get('retry-after'));

  // Cualquier respuesta HTTP no exitosa (ej. 429, 502, 503) se rechaza antes de leer/guardar
  if (!response.ok) {
    const isBusyOrLimit =
      response.status === 429 ||
      response.status === 503 ||
      response.status === 502 ||
      response.status === 504 ||
      response.status === 408;
    const waitSec = Math.max(POLLINATIONS_MIN_INTERVAL_SEC, retryAfterSec || POLLINATIONS_MIN_INTERVAL_SEC);
    recordPollinationsAttemptAt(Date.now(), waitSec);
    if (isBusyOrLimit) {
      throw new PollinationsError('rate_limit', POLLINATIONS_RATE_LIMIT_MESSAGE, {
        status: response.status,
        retryAfterSec: waitSec,
      });
    }
    throw new PollinationsError(
      'rate_limit',
      `Pollinations respondió con error HTTP ${response.status}. ${POLLINATIONS_RATE_LIMIT_MESSAGE}`,
      { status: response.status, retryAfterSec: waitSec }
    );
  }

  // Verificar cabecera Content-Type: debe ser imagen real
  const contentType = (response.headers.get('content-type') || '').toLowerCase();
  if (!contentType.startsWith('image/')) {
    const waitSec = Math.max(POLLINATIONS_MIN_INTERVAL_SEC, retryAfterSec || POLLINATIONS_MIN_INTERVAL_SEC);
    recordPollinationsAttemptAt(Date.now(), waitSec);
    throw new PollinationsError('rate_limit', POLLINATIONS_RATE_LIMIT_MESSAGE, {
      status: response.status,
      retryAfterSec: waitSec,
    });
  }

  const blob = await response.blob();
  const effectiveType = (blob.type || contentType).toLowerCase();
  if (!effectiveType.startsWith('image/') || blob.size < minBytes) {
    const waitSec = Math.max(POLLINATIONS_MIN_INTERVAL_SEC, retryAfterSec || POLLINATIONS_MIN_INTERVAL_SEC);
    recordPollinationsAttemptAt(Date.now(), waitSec);
    throw new PollinationsError('invalid_image', POLLINATIONS_RATE_LIMIT_MESSAGE, {
      status: response.status,
      retryAfterSec: waitSec,
    });
  }

  const canCreateObjectUrl = typeof URL !== 'undefined' && typeof URL.createObjectURL === 'function';
  if (!canCreateObjectUrl || typeof window === 'undefined' || typeof Image === 'undefined') {
    recordPollinationsAttemptAt(Date.now(), POLLINATIONS_MIN_INTERVAL_SEC);
    return {
      blob,
      blobSize: blob.size,
      contentType: effectiveType,
      width: options?.expectedWidth || 0,
      height: options?.expectedHeight || 0,
      objectUrl: '',
    };
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const dims = await decodeBlobToImageDimensions(objectUrl);
    const minW = options?.expectedWidth ? Math.min(200, Math.floor(options.expectedWidth * 0.4)) : 120;
    const minH = options?.expectedHeight ? Math.min(120, Math.floor(options.expectedHeight * 0.4)) : 90;
    if (dims.width < minW || dims.height < minH) {
      URL.revokeObjectURL(objectUrl);
      recordPollinationsAttemptAt(Date.now(), POLLINATIONS_MIN_INTERVAL_SEC);
      throw new PollinationsError(
        'invalid_image',
        `La imagen recibida es demasiado pequeña (${dims.width}×${dims.height}). No se guardó en el cuadro.`
      );
    }

    // Éxito real: registrar hora para respetar los ~46 s antes de la siguiente petición
    recordPollinationsAttemptAt(Date.now(), POLLINATIONS_MIN_INTERVAL_SEC);

    if (options?.keepObjectUrl !== false) {
      cacheSessionVerifiedImage(url, objectUrl);
    } else {
      URL.revokeObjectURL(objectUrl);
    }

    return {
      blob,
      blobSize: blob.size,
      contentType: effectiveType,
      width: dims.width,
      height: dims.height,
      objectUrl: options?.keepObjectUrl !== false ? objectUrl : '',
    };
  } catch (err) {
    URL.revokeObjectURL(objectUrl);
    throw err;
  }
}

export async function waitForPollinationsCooldown(
  onTick?: (remainingSec: number) => void,
  isCancelled?: () => boolean
): Promise<boolean> {
  while (true) {
    if (isCancelled?.()) return false;
    const remaining = getPollinationsCooldownRemainingSec();
    if (remaining <= 0) {
      onTick?.(0);
      return true;
    }
    onTick?.(remaining);
    await new Promise((resolve) => {
      setTimeout(resolve, Math.min(1000, remaining * 1000));
    });
  }
}

/**
 * Genera la imagen real de un cuadro respetando:
 * - Espaciamiento mínimo de 46 s desde la última petición.
 * - Validación HTTP y de imagen real con fetch() antes de guardar.
 * - Hasta 3 intentos automáticos con la MISMA semilla y el mismo prompt.
 * - Solo si isRegenerate=true («Otra versión») incrementa imageAttempt.
 */
export async function generateFrameImageWithRetry(
  project: NexoProject,
  frame: CanvasFrame,
  options: {
    isRegenerate: boolean;
    timeoutMs?: number;
    maxAttempts?: number;
    hideAiLogo?: boolean;
  } & QueueRetryCallbacks
): Promise<GeneratedPollinationsResult> {
  const baseSeed = getProjectBaseSeed(project);
  const nextAttempt = options.isRegenerate
    ? (frame.imageAttempt || 0) + 1
    : frame.imageAttempt || 0;
  const seed = baseSeed + nextAttempt;
  const { width, height, aspectLabel } = getFrameDimensions(frame);
  const { finalPrompt } = buildConsistentPollinationsPrompt(project, frame);
  const hideLogo =
    typeof options.hideAiLogo === 'boolean' ? options.hideAiLogo : getHideAiLogoPreference();
  const imageUrl = buildPollinationsUrl(finalPrompt, width, height, seed, hideLogo);
  const timeoutMs = options.timeoutMs ?? 60000;
  const maxAttempts = options.maxAttempts ?? POLLINATIONS_MAX_AUTO_RETRIES;

  // Esperar espaciamiento inicial si se llamó en cola / antes de los 46 s
  const ready = await waitForPollinationsCooldown(
    (sec) => options.onCountdown?.(sec, 'spacing', 1),
    options.isCancelled
  );
  if (!ready) {
    throw new PollinationsError('cancelled', 'Generación detenida por el usuario.');
  }

  let lastError: Error = new PollinationsError('rate_limit', POLLINATIONS_RATE_LIMIT_MESSAGE);

  for (let attemptNum = 1; attemptNum <= maxAttempts; attemptNum++) {
    if (options.isCancelled?.()) {
      throw new PollinationsError('cancelled', 'Generación detenida por el usuario.');
    }

    options.onAttemptStart?.(attemptNum, maxAttempts);

    try {
      const validated = await fetchAndValidatePollinationsImage(imageUrl, {
        timeoutMs,
        expectedWidth: width,
        expectedHeight: height,
        signal: options.signal,
        keepObjectUrl: true,
      });

      return {
        imageUrl,
        seed,
        attempt: nextAttempt,
        finalPrompt,
        width: validated.width || width,
        height: validated.height || height,
        aspectLabel,
        attemptsUsed: attemptNum,
        retried: attemptNum > 1,
        blobSize: validated.blobSize,
        objectUrl: validated.objectUrl,
      };
    } catch (err) {
      if (err instanceof PollinationsError && err.kind === 'cancelled') {
        throw err;
      }

      const typedErr =
        err instanceof PollinationsError
          ? err
          : new PollinationsError(
              'network_cors',
              err instanceof Error ? err.message : 'No se pudo cargar la imagen desde Pollinations.'
            );
      lastError = typedErr;

      // Si fetch() falló por red/CORS, informamos el error real de inmediato y ofrecemos Reintentar
      if (typedErr.kind === 'network_cors') {
        options.onAttemptFailed?.(attemptNum, maxAttempts, typedErr.message, false);
        throw typedErr;
      }

      const willRetry = attemptNum < maxAttempts;
      options.onAttemptFailed?.(attemptNum, maxAttempts, typedErr.message, willRetry);

      if (!willRetry) {
        throw typedErr;
      }

      // Asegurar espera mínima de 46 s antes del siguiente reintento con la MISMA semilla y prompt
      const minWait = Math.max(POLLINATIONS_MIN_INTERVAL_SEC, typedErr.retryAfterSec || POLLINATIONS_MIN_INTERVAL_SEC);
      if (getPollinationsCooldownRemainingSec() < minWait) {
        recordPollinationsAttemptAt(Date.now(), minWait);
      }

      const waitedOk = await waitForPollinationsCooldown(
        (sec) => options.onCountdown?.(sec, 'retry', attemptNum + 1),
        options.isCancelled
      );
      if (!waitedOk) {
        throw new PollinationsError('cancelled', 'Generación detenida por el usuario.');
      }
    }
  }

  throw lastError;
}

export function buildPollinationsTestThumbnailUrl(seed = 42, hideAiLogo?: boolean): string {
  const testPrompt =
    'cinematic anime realism, glowing golden lighthouse under twilight ocean clouds, soft blue mist, crisp details';
  return buildPollinationsUrl(testPrompt, 512, 288, seed, hideAiLogo);
}
