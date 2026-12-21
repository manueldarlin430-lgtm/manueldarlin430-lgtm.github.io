import { CanvasFrame, CharacterData, NexoProject } from '../types';

export const POLLINATIONS_BASE_URL = 'https://image.pollinations.ai/prompt/';

export const POLLINATIONS_HONESTY_NOTE =
  'Imágenes generadas gratis con Pollinations. La consistencia se refuerza con ficha fija, estilo fijo y semilla fija; puede variar ligeramente entre cuadros.';

export const CHARACTER_CONSISTENCY_CLAUSE =
  'same character design in every frame, identical face, identical hairstyle, identical outfit and colors, do not redesign the character, no outfit change, no extra characters';

export const WORLD_CONSISTENCY_CLAUSE =
  'same location design and same world in every frame';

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

export interface GeneratedPollinationsResult {
  imageUrl: string;
  seed: number;
  attempt: number;
  finalPrompt: string;
  width: number;
  height: number;
  aspectLabel: '16:9' | '9:16' | '1:1';
  retried: boolean;
}

function hashProjectId(id: string): number {
  let h = 42;
  for (let i = 0; i < id.length; i++) {
    h = (h * 31 + id.charCodeAt(i)) >>> 0;
  }
  const normalized = (h % 90000) + 100;
  return normalized;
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
  if (aspect === '9:16') return { width: 576, height: 1024, aspectLabel: '9:16' };
  if (aspect === '1:1') return { width: 1024, height: 1024, aspectLabel: '1:1' };
  return { width: 1024, height: 576, aspectLabel: '16:9' };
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
  return parts.join(', ');
}

function stripDuplicateLocksFromAction(rawPrompt: string): string {
  if (!rawPrompt) return '';
  // Remove previously injected lock blocks so the ordered prompt stays concise & clean
  return rawPrompt
    .replace(/\[?CHARACTER LOCK[^\]]*\]?:?[^.\n]*\.?/gi, '')
    .replace(/NEXO CHARACTER LOCK[^.]*\.?/gi, '')
    .replace(/same character design in every frame[^.]*\.?/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Construye el prompt final en el orden estricto pedido por Daniel:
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
  if (project.seed?.genres?.length) styleParts.push(`genre visual language: ${project.seed.genres.slice(0, 3).join(', ')}`);
  if (styleParts.length === 0) {
    styleParts.push('cinematic anime realism illustration, cohesive color palette, dramatic soft lighting, sharp details');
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
  const primaryLocations = (uni?.locations || []).slice(0, 2).map((loc) => `${loc.name}${loc.description ? ` (${cleanText(loc.description, 80)})` : ''}`);
  const worldParts: string[] = [];
  if (uni?.name) worldParts.push(`world: ${cleanText(uni.name, 70)}`);
  if (uni?.era) worldParts.push(`era: ${cleanText(uni.era, 70)}`);
  if (uni?.atmosphere) worldParts.push(`atmosphere: ${cleanText(uni.atmosphere, 110)}`);
  if (primaryLocations.length > 0) worldParts.push(`architecture/setting: ${primaryLocations.join('; ')}`);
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

  // Keep total URL length comfortably under CDN limits while preserving all 4 blocks
  let finalPrompt = `${styleLock} ${characterLock} ${worldLock} ${frameAction}`;
  if (finalPrompt.length > 1650) {
    const budgetForAction = Math.max(120, 1650 - (styleLock.length + characterLock.length + worldLock.length + 16));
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

export function buildPollinationsUrl(
  finalPrompt: string,
  width: number,
  height: number,
  seed: number
): string {
  const safeSeed = Math.max(1, Math.floor(seed));
  return `${POLLINATIONS_BASE_URL}${encodeURIComponent(finalPrompt)}?width=${Math.floor(width)}&height=${Math.floor(height)}&seed=${safeSeed}&nologo=true`;
}

/**
 * Precarga la imagen real con new Image() antes de guardarla en el cuadro.
 * No simula nada: solo resuelve si la imagen cargó de verdad desde Pollinations.
 */
export function preloadPollinationsImage(url: string, timeoutMs = 45000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || typeof Image === 'undefined') {
      reject(new Error('No hay soporte de imagen del navegador en este entorno.'));
      return;
    }

    const img = new Image();
    let settled = false;

    const timer = window.setTimeout(() => {
      if (!settled) {
        settled = true;
        img.onload = null;
        img.onerror = null;
        img.src = '';
        reject(new Error('Tiempo de espera agotado al descargar la imagen desde Pollinations.'));
      }
    }, timeoutMs);

    img.referrerPolicy = 'no-referrer';
    img.onload = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        if (img.naturalWidth > 0) {
          resolve();
        } else {
          reject(new Error('La imagen recibida no tiene contenido válido.'));
        }
      }
    };
    img.onerror = () => {
      if (!settled) {
        settled = true;
        window.clearTimeout(timer);
        reject(new Error('Pollinations no respondió o bloqueó la carga de la imagen.'));
      }
    };
    img.src = url;
  });
}

/**
 * Genera la imagen real de un cuadro con Pollinations sin clave.
 * Si falla, reintenta UNA vez automáticamente antes de mostrar el error honesto.
 */
export async function generateFrameImageWithRetry(
  project: NexoProject,
  frame: CanvasFrame,
  options: { isRegenerate: boolean; timeoutMs?: number }
): Promise<GeneratedPollinationsResult> {
  const baseSeed = getProjectBaseSeed(project);
  const nextAttempt = options.isRegenerate
    ? (frame.imageAttempt || 0) + 1
    : frame.imageAttempt || 0;
  const seed = baseSeed + nextAttempt;
  const { width, height, aspectLabel } = getFrameDimensions(frame);
  const { finalPrompt } = buildConsistentPollinationsPrompt(project, frame);
  const imageUrl = buildPollinationsUrl(finalPrompt, width, height, seed);
  const timeoutMs = options.timeoutMs ?? 45000;

  try {
    await preloadPollinationsImage(imageUrl, timeoutMs);
    return {
      imageUrl,
      seed,
      attempt: nextAttempt,
      finalPrompt,
      width,
      height,
      aspectLabel,
      retried: false,
    };
  } catch {
    // Reintento automático UNA vez antes de reportar error
    await new Promise((r) => window.setTimeout(r, 900));
    await preloadPollinationsImage(imageUrl, timeoutMs);
    return {
      imageUrl,
      seed,
      attempt: nextAttempt,
      finalPrompt,
      width,
      height,
      aspectLabel,
      retried: true,
    };
  }
}

export function buildPollinationsTestThumbnailUrl(seed = 42): string {
  const testPrompt =
    'cinematic anime realism, glowing golden lighthouse under twilight ocean clouds, soft blue mist, crisp details';
  return buildPollinationsUrl(testPrompt, 512, 288, seed);
}
