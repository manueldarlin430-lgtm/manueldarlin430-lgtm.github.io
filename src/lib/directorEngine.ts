import {
  CanvasFrame,
  ChapterData,
  CharacterData,
  CommandExecutionMetrics,
  CommandModuleId,
  DirectorMessage,
  FormatId,
  FrameStatus,
  NexoProject,
  NavSection,
  ToneId,
} from '../types';
import {
  applyCharacterLockToPrompt,
  createDefaultLock,
} from '../data/exampleProject';
import {
  buildFormatsFromProjectData,
  buildFramesFromStory,
  buildPublishData,
  uid,
} from './storyGenerator';
import {
  findEffectsInCommand,
  getEffectById,
  StudioEffect,
} from '../data/effectsLibrary';
import {
  applyTeachingsToPrompt,
  createProjectSnapshot,
  getPreferredMusic,
  getPreferredVoice,
  isFeatureEnabled,
} from '../data/learningDefaults';
import { runQualityLabAudit } from './qualityLab';

export interface DirectorResult {
  updatedProject: NexoProject;
  message: DirectorMessage;
}

export interface FrameFieldEdit {
  field: 'music' | 'sfx' | 'voice' | 'subtitles';
  mode: 'set' | 'clear' | 'from_dialogue';
  value: string;
  shortLabel: string;
}

export interface FrameTargetScope {
  mode: 'all' | 'indices';
  frameNumbers: number[]; // 1-based order numbers
  label: string;
}

export type DirectorIntent =
  | {
      type: 'edit_frames';
      edits: FrameFieldEdit[];
      scope: FrameTargetScope;
    }
  | {
      type: 'apply_effects';
      mode: 'add' | 'remove' | 'clear_all';
      effectIds: string[];
      scope: FrameTargetScope;
    }
  | {
      type: 'add_frames';
      count: number;
      isChaseScene?: boolean;
    }
  | {
      type: 'add_character';
      isVillain: boolean;
    }
  | {
      type: 'add_chapter';
      chapterNumber: number;
    }
  | {
      type: 'full_series';
    }
  | {
      type: 'convert_format';
      format: FormatId;
      label: string;
    }
  | {
      type: 'status';
      status: FrameStatus;
      scope: FrameTargetScope;
    }
  | {
      type: 'tone';
      tone: ToneId;
      toneName: string;
    }
  | {
      type: 'publish';
    };

export interface DirectorPlanPreview {
  command: string;
  ambiguous: boolean;
  title: string;
  steps: string[];
  fieldLabel: string;
  valueLabel: string;
  frameScope: string;
  framesAdded: number;
  question?: string;
  suggestedOptions?: string[];
  intent?: DirectorIntent;
  selfReviewNotes: string[];
  selfReviewConflict?: boolean;
  commandModule?: CommandModuleId;
  moduleLabel?: string;
  whatWillNotChange?: string;
  requiresMassConfirm?: boolean;
  massConfirmReason?: string;
}

const COMMAND_MODULE_LABELS: Record<CommandModuleId, string> = {
  lienzo: 'NEXO INFINITY (Cuadros)',
  audio: 'NEXO AUDIO (Música, voz y sonido)',
  personajes: 'Personajes · Lock',
  historia: 'Capítulos e Historia',
  formatos: 'Formatos y Adaptaciones',
  universo: 'Universo y Memoria',
  publicar: 'Publicar',
  calidad: 'NEXO QUALITY LAB',
};

function classifyCommandRouter(
  project: NexoProject,
  intent?: DirectorIntent
): {
  commandModule: CommandModuleId;
  moduleLabel: string;
  whatWillNotChange: string;
  requiresMassConfirm: boolean;
  massConfirmReason?: string;
} {
  if (!intent) {
    return {
      commandModule: 'universo',
      moduleLabel: 'En espera de aclaración',
      whatWillNotChange: 'No se modificará ningún módulo, cuadro, personaje ni capítulo.',
      requiresMassConfirm: false,
    };
  }

  switch (intent.type) {
    case 'edit_frames': {
      const onlyAudio = intent.edits.every(
        (e) => e.field === 'music' || e.field === 'sfx' || e.field === 'voice'
      );
      const hasSubs = intent.edits.some((e) => e.field === 'subtitles');
      const commandModule: CommandModuleId = onlyAudio ? 'audio' : 'lienzo';
      const affected =
        intent.scope.mode === 'all' ? project.frames.length : intent.scope.frameNumbers.length;
      const isMass = intent.scope.mode === 'all' && project.frames.length >= 8;
      return {
        commandModule,
        moduleLabel: COMMAND_MODULE_LABELS[commandModule],
        whatWillNotChange: hasSubs
          ? 'No se agregan ni borran cuadros. Tampoco cambian personajes, capítulos, diálogos ni imágenes.'
          : 'No se agregan ni borran cuadros. Tampoco cambian diálogos, subtítulos, personajes, capítulos ni imágenes.',
        requiresMassConfirm: isMass,
        massConfirmReason: isMass
          ? `Esta orden editará ${affected} cuadros a la vez.`
          : undefined,
      };
    }
    case 'apply_effects': {
      const affected =
        intent.scope.mode === 'all' ? project.frames.length : intent.scope.frameNumbers.length;
      const isMass = intent.scope.mode === 'all' && project.frames.length >= 8;
      return {
        commandModule: 'lienzo',
        moduleLabel: 'Biblioteca de Efectos → NEXO INFINITY',
        whatWillNotChange: 'No se agregan ni borran cuadros, ni cambian diálogos, personajes ni capítulos.',
        requiresMassConfirm: isMass,
        massConfirmReason: isMass
          ? `Esta orden modificará los efectos visuales en ${affected} cuadros a la vez.`
          : undefined,
      };
    }
    case 'add_frames': {
      const isMass = intent.count >= 5;
      return {
        commandModule: 'lienzo',
        moduleLabel: COMMAND_MODULE_LABELS.lienzo,
        whatWillNotChange: 'No se borran ni alteran los cuadros existentes, ni se cambian tus personajes ni capítulos.',
        requiresMassConfirm: isMass,
        massConfirmReason: isMass
          ? `Se crearán exactamente ${intent.count} cuadros nuevos en NEXO INFINITY.`
          : undefined,
      };
    }
    case 'add_character':
      return {
        commandModule: 'personajes',
        moduleLabel: COMMAND_MODULE_LABELS.personajes,
        whatWillNotChange: 'No se borran personajes existentes ni se agregan cuadros ni capítulos.',
        requiresMassConfirm: false,
      };
    case 'add_chapter':
      return {
        commandModule: 'historia',
        moduleLabel: COMMAND_MODULE_LABELS.historia,
        whatWillNotChange: 'No se borran capítulos ni cuadros existentes. Solo se añade el nuevo capítulo y sus cuadros base.',
        requiresMassConfirm: true,
        massConfirmReason: 'Se añadirá un capítulo nuevo completo, cuadros base y una revisión en NEXO QUALITY LAB.',
      };
    case 'full_series':
      return {
        commandModule: 'historia',
        moduleLabel: 'Producción completa · Capítulos y Cuadros',
        whatWillNotChange: 'No se borra ningún cuadro ni personaje ya guardado en tu proyecto.',
        requiresMassConfirm: true,
        massConfirmReason: 'Operación masiva: expandirá capítulos, cuadros, formatos y revisión de calidad.',
      };
    case 'convert_format':
      return {
        commandModule: 'formatos',
        moduleLabel: COMMAND_MODULE_LABELS.formatos,
        whatWillNotChange: 'No se borran ni agregan cuadros, personajes ni capítulos.',
        requiresMassConfirm: true,
        massConfirmReason: `Se reescribirá la adaptación de «${intent.label}» a partir de tu historia actual.`,
      };
    case 'status': {
      const affected =
        intent.scope.mode === 'all' ? project.frames.length : intent.scope.frameNumbers.length;
      const isMass = intent.scope.mode === 'all' && project.frames.length >= 8;
      return {
        commandModule: 'lienzo',
        moduleLabel: COMMAND_MODULE_LABELS.lienzo,
        whatWillNotChange: 'Solo cambia el estado del cuadro. No se borran ni agregan cuadros, ni cambian diálogos ni audio.',
        requiresMassConfirm: isMass,
        massConfirmReason: isMass ? `Se cambiará el estado de ${affected} cuadros a la vez.` : undefined,
      };
    }
    case 'tone':
      return {
        commandModule: 'formatos',
        moduleLabel: COMMAND_MODULE_LABELS.formatos,
        whatWillNotChange: 'No se borran ni agregan cuadros, ni se alteran personajes ni capítulos.',
        requiresMassConfirm: true,
        massConfirmReason: 'Se actualizarán las 7 adaptaciones de texto con el nuevo tono.',
      };
    case 'publish':
      return {
        commandModule: 'publicar',
        moduleLabel: COMMAND_MODULE_LABELS.publicar,
        whatWillNotChange: 'No se modifican cuadros, audio, personajes, capítulos ni formatos.',
        requiresMassConfirm: false,
      };
  }
}

const MUSIC_PRESETS: { keys: string[]; shortLabel: string; label: string }[] = [
  { keys: ['triste', 'melanc', 'llor', 'nostalg', 'pena'], shortLabel: 'triste', label: 'Piano triste y violonchelo melancólico en tono menor' },
  { keys: ['epica', 'heroic', 'batalla', 'triunf', 'grandios'], shortLabel: 'épica', label: 'Orquesta épica con percusión grave y metales crecientes' },
  { keys: ['terror', 'miedo', 'oscur', 'suspenso', 'tenso', 'misteri'], shortLabel: 'suspenso', label: 'Drone grave de suspenso, disonancias suaves y silencios tensos' },
  { keys: ['roman', 'amor', 'tiern', 'dulce', 'enamor'], shortLabel: 'romántica', label: 'Cuerdas cálidas, arpa delicada y piano romántico' },
  { keys: ['alegre', 'comedia', 'divert', 'feliz', 'optimist', 'animad'], shortLabel: 'alegre', label: 'Cuerdas en pizzicato, ritmo ágil y percusión luminosa' },
  { keys: ['accion', 'persecu', 'rapid', 'intensa', 'electr'], shortLabel: 'acción', label: 'Percusión rápida cinematográfica y cuerdas rítmicas de persecución' },
  { keys: ['suave', 'tranquil', 'calma', 'paz', 'seren', 'relaj'], shortLabel: 'suave', label: 'Piano ambiental suave y cuerdas atmosféricas tranquilas' },
  { keys: ['dramatic', 'emocion', 'conmovedor'], shortLabel: 'dramática', label: 'Bandasonora dramática con cuerdas expresivas y piano profundo' },
  { keys: ['lluvia', 'nocturn', 'noche'], shortLabel: 'nocturna', label: 'Acordes lentos de piano nocturno con textura atmosférica de lluvia' },
];

const SFX_PRESETS: { keys: string[]; shortLabel: string; label: string }[] = [
  { keys: ['lluvia', 'tormenta', 'trueno'], shortLabel: 'lluvia y tormenta', label: 'Lluvia constante sobre piedra, gotas cercanas y truenos lejanos' },
  { keys: ['viento', 'brisa', 'aire'], shortLabel: 'viento', label: 'Viento suave cruzando calles y murmullo de aire frío' },
  { keys: ['silencio', 'calma'], shortLabel: 'silencio íntimo', label: 'Silencio íntimo con ambiente mínimo de sala' },
  { keys: ['pasos', 'correr', 'persecu', 'carrera'], shortLabel: 'pasos y persecución', label: 'Pasos veloces, jadeo contenido y golpes secos' },
  { keys: ['mar', 'agua', 'ola', 'rio'], shortLabel: 'agua y olas', label: 'Olas suaves, goteo lejano y resonancia de agua' },
  { keys: ['reloj', 'tic'], shortLabel: 'reloj', label: 'Tic-tac constante de reloj mecánico con eco ligero' },
  { keys: ['fuego', 'fogata', 'llama'], shortLabel: 'fuego', label: 'Crepitar suave de fuego y brasas cálidas' },
  { keys: ['ciudad', 'trafico', 'gente'], shortLabel: 'ciudad nocturna', label: 'Murmullo lejano de ciudad nocturna y ecos urbanos' },
  { keys: ['terror', 'miedo', 'suspenso', 'crujid'], shortLabel: 'suspenso', label: 'Crujidos lejanos, latido acelerado y aire frío' },
];

const VOICE_PRESETS: { keys: string[]; label: string }[] = [
  { keys: ['grave', 'profund', 'ronc'], label: 'Grave, pausada y cinematográfica' },
  { keys: ['suave', 'dulce', 'tiern', 'calid'], label: 'Suave, cálida e íntima' },
  { keys: ['femenin', 'mujer', 'chica'], label: 'Femenina emotiva y expresiva' },
  { keys: ['masculin', 'hombre', 'chico'], label: 'Masculina firme y cercana' },
  { keys: ['dramatic', 'intensa', 'emocion'], label: 'Dramática y cargada de emoción' },
  { keys: ['triste', 'melanc', 'nostalg'], label: 'Triste, contenida y melancólica' },
  { keys: ['misteri', 'susurr', 'baja', 'secret'], label: 'Susurrada y misteriosa' },
  { keys: ['energic', 'rapid', 'alegre', 'joven'], label: 'Joven, ágil y enérgica' },
  { keys: ['epica', 'heroic', 'fuerte', 'decidid'], label: 'Fuerte, decidida y épica' },
  { keys: ['narrador', 'documental', 'seren'], label: 'Narrador sereno y claro' },
];

const SPANISH_NUMBERS: Record<string, number> = {
  un: 1,
  uno: 1,
  una: 1,
  dos: 2,
  tres: 3,
  cuatro: 4,
  cinco: 5,
  seis: 6,
  siete: 7,
  ocho: 8,
  nueve: 9,
  diez: 10,
  once: 11,
  doce: 12,
  trece: 13,
  catorce: 14,
  quince: 15,
  dieciseis: 16,
  diecisiete: 17,
  dieciocho: 18,
  diecinueve: 19,
  veinte: 20,
  veinticinco: 25,
  treinta: 30,
  cuarenta: 40,
  cincuenta: 50,
};

export const DIRECTOR_QUICK_COMMANDS: string[] = [
  'Ponle música triste a todos los cuadros',
  'Ponle lluvia a todos los cuadros',
  'Aplica el filtro cine',
  'Quita los subtítulos',
  'Cambia la voz a grave y serena',
  'Créame 20 cuadros de esta escena',
  'Agrega un villano',
  'Haz el capítulo 2',
  'Convierte esto en manga',
  'Marca todos los cuadros como listos',
];

function stripAccents(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function hasAny(norm: string, terms: string[]): boolean {
  return terms.some((t) => norm.includes(t));
}

function hasWord(norm: string, words: string[]): boolean {
  return words.some((w) => new RegExp(`(?:^|[^a-z0-9])${w}(?:$|[^a-z0-9])`).test(norm));
}

function extractExactCountForCreation(norm: string): number | null {
  // Prefer explicit count right before a creation noun (e.g. "20 cuadros", "cinco escenas")
  const digitNoun = norm.match(/\b(\d{1,3})\s*(?:cuadro|escena|imagen|vineta|toma|plano)/);
  if (digitNoun) {
    const n = parseInt(digitNoun[1], 10);
    if (!Number.isNaN(n) && n >= 1) return Math.min(50, n);
  }

  // Spanish number word right before a creation noun (e.g. "un cuadro", "cinco escenas")
  const wordRegex = /\b(un|uno|una|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce|trece|catorce|quince|dieciseis|diecisiete|dieciocho|diecinueve|veinte|veinticinco|treinta|cuarenta|cincuenta)\s+(?:nuev[oa]s?\s+)?(?:cuadro|escena|imagen|vineta|toma|plano)/;
  const wordNoun = norm.match(wordRegex);
  if (wordNoun && SPANISH_NUMBERS[wordNoun[1]]) {
    return SPANISH_NUMBERS[wordNoun[1]];
  }

  // Fallback: standalone digit if command doesn't mention "cuadro N" (reference)
  if (!/\b(?:cuadro|escena)\s+#?\d+/.test(norm)) {
    const anyDigit = norm.match(/\b(\d{1,3})\b/);
    if (anyDigit) {
      const n = parseInt(anyDigit[1], 10);
      if (!Number.isNaN(n) && n >= 1) return Math.min(50, n);
    }
  }

  return null;
}

function extractTargetScope(
  norm: string,
  totalFrames: number
): { scope: FrameTargetScope; invalidNumbers?: number[] } {
  // Range: "cuadros 1 al 5" or "cuadros 2-4" or "del 1 al 3"
  const rangeMatch = norm.match(/\b(?:cuadros?|del?)\s+#?(\d{1,3})\s*(?:al|a|hasta|-)\s*#?(\d{1,3})\b/);
  if (rangeMatch) {
    const a = parseInt(rangeMatch[1], 10);
    const b = parseInt(rangeMatch[2], 10);
    const start = Math.max(1, Math.min(a, b));
    const end = Math.max(a, b);
    const valid: number[] = [];
    const invalid: number[] = [];
    for (let i = start; i <= end; i++) {
      if (i <= totalFrames) valid.push(i);
      else invalid.push(i);
    }
    if (valid.length === 0) {
      return { scope: { mode: 'indices', frameNumbers: [], label: `cuadros ${start}–${end}` }, invalidNumbers: invalid };
    }
    return {
      scope: {
        mode: 'indices',
        frameNumbers: valid,
        label: valid.length === 1 ? `el cuadro #${valid[0]}` : `los cuadros #${valid[0]}–#${valid[valid.length - 1]} (${valid.length} cuadros)`,
      },
      invalidNumbers: invalid.length > 0 ? invalid : undefined,
    };
  }

  // Single frame: "al cuadro 3", "en el cuadro 2", "del cuadro 4", "cuadro #2"
  const singleMatch = norm.match(/\b(?:cuadro|toma)\s+#?(\d{1,3})\b/);
  if (singleMatch) {
    const n = parseInt(singleMatch[1], 10);
    if (n < 1 || n > totalFrames) {
      return { scope: { mode: 'indices', frameNumbers: [], label: `el cuadro #${n}` }, invalidNumbers: [n] };
    }
    return {
      scope: {
        mode: 'indices',
        frameNumbers: [n],
        label: `el cuadro #${n} (1 cuadro)`,
      },
    };
  }

  return {
    scope: {
      mode: 'all',
      frameNumbers: [],
      label: totalFrames === 1 ? 'el único cuadro existente (1 cuadro)' : `los ${totalFrames} cuadros`,
    },
  };
}

function isRemovalCommandForTerm(norm: string, termPatterns: string[]): boolean {
  const joined = termPatterns.join('|');
  // "quita los subtitulos", "quita todos los subtitulos", "sin musica", "borra la voz", "elimina efectos"
  const re = new RegExp(
    `(?:quit|borr|elimin|apag|desactiv|remuev|sac|sin)\\w*\\s+(?:(?:el|la|los|las|todos?|todas?|ningun[oa]?|de)\\s+)*(?:${joined})`
  );
  return re.test(norm);
}

function extractCustomValueAfterKeyword(raw: string, keywordRegex: RegExp): string | null {
  const norm = stripAccents(raw);
  const match = norm.match(keywordRegex);
  if (!match || match.index === undefined) return null;
  const startIdx = match.index + match[0].length;
  let fragment = raw.slice(startIdx).trim();
  // Trim trailing scope clauses like "a todos los cuadros", "en todos", "en el cuadro 2", "y quita ..."
  fragment = fragment.replace(
    /\s+(?:a\s+todos?\s+(?:los\s+)?cuadros?|en\s+todos?\s+(?:los\s+)?cuadros?|en\s+el\s+cuadro\s+#?\d+|al?\s+cuadro\s+#?\d+|en\s+los\s+cuadros?.*|y\s+(?:quita|borra|elimina|cambia|pon|agrega|añade)\b.*)$/i,
    ''
  );
  fragment = fragment.replace(/^[:\s]+|[.,;!?]+$/g, '').trim();
  // Strip leading prepositions "a ", "de ", "con ", "por "
  fragment = fragment.replace(/^(?:a|de|con|por|como|que\s+digan?)\s+/i, '').trim();
  if (!fragment || /^(?:todos?|todas?|los|las|el|la|este|esta|cuadros?|escenas?)$/i.test(stripAccents(fragment))) {
    return null;
  }
  return fragment.slice(0, 90);
}

function applyScope(frame: CanvasFrame, scope: FrameTargetScope): boolean {
  if (scope.mode === 'all') return true;
  return scope.frameNumbers.includes(frame.order);
}

function formatFieldLabel(edits: FrameFieldEdit[]): string {
  const names: Record<FrameFieldEdit['field'], string> = {
    music: 'Música',
    sfx: 'Sonido / Efectos (SFX)',
    voice: 'Voz',
    subtitles: 'Subtítulos',
  };
  return edits.map((e) => names[e.field]).join(', ');
}

function formatEditValueSummary(edits: FrameFieldEdit[]): string {
  return edits
    .map((e) => {
      if (e.mode === 'clear') return `Quitar ${e.shortLabel}`;
      if (e.mode === 'from_dialogue') return 'Generar desde los diálogos';
      return e.shortLabel !== e.value ? `${e.shortLabel} (${e.value})` : e.value;
    })
    .join(' · ');
}

function describeEditActionSentence(edit: FrameFieldEdit): string {
  if (edit.field === 'music') {
    return edit.mode === 'clear'
      ? 'Quité la música'
      : `Cambié la música a ${edit.shortLabel}`;
  }
  if (edit.field === 'sfx') {
    return edit.mode === 'clear'
      ? 'Quité los efectos de sonido'
      : `Cambié el sonido/efectos a «${edit.shortLabel}»`;
  }
  if (edit.field === 'voice') {
    return edit.mode === 'clear'
      ? 'Quité la voz'
      : `Cambié la voz a «${edit.shortLabel}»`;
  }
  return edit.mode === 'clear'
    ? 'Quité los subtítulos'
    : edit.mode === 'from_dialogue'
      ? 'Activé los subtítulos desde los diálogos'
      : `Cambié los subtítulos a «${edit.shortLabel}»`;
}

const SELF_REVIEW_STOPWORDS = new Set([
  'para', 'como', 'esta', 'este', 'esto', 'pero', 'solo', 'unos', 'unas', 'todos', 'todas',
  'usar', 'poner', 'pone', 'ponle', 'quita', 'evita', 'evitar', 'nunca', 'siempre', 'muy',
  'mas', 'menos', 'sin', 'con', 'del', 'las', 'los', 'que', 'por', 'una', 'uno', 'donde',
  'cuando', 'quiere', 'quiero', 'hacer', 'haz', 'cuadro', 'cuadros', 'escena', 'escenas',
  'historia', 'proyecto', 'gustan', 'gusta', 'prefiero', 'estilo', 'imagen', 'chistes',
]);

function extractKeywords(text: string): string[] {
  return Array.from(
    new Set(
      stripAccents(text)
        .split(/[^a-z0-9]+/)
        .filter((w) => w.length >= 4 && !SELF_REVIEW_STOPWORDS.has(w))
    )
  );
}

type RawPlanPreview = Omit<DirectorPlanPreview, 'selfReviewNotes' | 'selfReviewConflict'> & {
  selfReviewNotes?: string[];
};

function runSelfReview(
  project: NexoProject,
  rawCommand: string,
  draft: RawPlanPreview
): DirectorPlanPreview {
  const notes: string[] = [];
  let hasConflict = false;
  const lessons = (project.lessons || []).filter((l) => l.active);
  const teachings = (project.teachings || []).filter((t) => t.active);
  const strict = isFeatureEnabled(project, 'strict_self_review');
  const normCmd = stripAccents(rawCommand);
  const normCheck = stripAccents(`${rawCommand} ${draft.title} ${draft.valueLabel} ${draft.fieldLabel}`);

  // 1. Check learned lessons (always checked so mistakes never repeat)
  for (const lesson of lessons) {
    if (lesson.ruleType === 'no_add_frames_on_music') {
      const touchesAudioOrSubs =
        draft.intent?.type === 'edit_frames' ||
        hasAny(normCmd, ['musica', 'sonido', 'voz', 'subtitulo', 'sfx']);
      if (touchesAudioOrSubs) {
        if (draft.framesAdded > 0) {
          hasConflict = true;
          notes.push(
            `Conflicto con tu lección «${lesson.correction}»: este plan iba a agregar cuadros. Se detuvo para revisión.`
          );
        } else {
          notes.push(
            'Auto-revisión OK · Lección aplicada: no agregar cuadros al cambiar música, sonido, voz o subtítulos.'
          );
        }
      }
    } else if (lesson.ruleType === 'always_ask_count') {
      if (draft.ambiguous && hasAny(normCmd, ['cuadro', 'escena', 'imagen'])) {
        notes.push(
          'Auto-revisión OK · Lección aplicada: te pregunto la cantidad exacta antes de agregar cuadros.'
        );
      }
    } else if (lesson.ruleType === 'avoid_phrase' && lesson.triggerKeyword) {
      const kw = stripAccents(lesson.triggerKeyword);
      if (kw.length >= 3 && normCheck.includes(kw)) {
        hasConflict = true;
        notes.push(
          `Choca con tu lección aprendida: «${lesson.correction}» (detecté «${lesson.triggerKeyword}»).`
        );
      }
    } else if (lesson.ruleType === 'prefer_effect' && lesson.triggerKeyword) {
      if (
        draft.intent?.type === 'add_frames' ||
        draft.intent?.type === 'add_chapter' ||
        draft.intent?.type === 'full_series'
      ) {
        notes.push(
          `Recordatorio de tu lección: «${lesson.correction}» (preferencia: ${lesson.triggerKeyword}).`
        );
      }
    } else if (lesson.ruleType === 'custom' && strict) {
      const refText = `${lesson.triggerKeyword || ''} ${lesson.originalCommand || ''}`.trim();
      const kws = extractKeywords(refText);
      const matched = kws.some((k) => normCmd.includes(k));
      if (matched) {
        notes.push(`Lección activa relacionada: «${lesson.correction}».`);
      }
    }
  }

  // 2. Check «No me gusta» teachings against the command & planned value
  if (strict) {
    const dislikes = teachings.filter((t) => t.category === 'no_gusta');
    for (const d of dislikes) {
      const kws = extractKeywords(`${d.title} ${d.content}`);
      const hit = kws.find((k) => normCheck.includes(k));
      if (hit) {
        hasConflict = true;
        notes.push(
          `Choca con «No me gusta: ${d.title}» (${d.content}). Coincidencia detectada: «${hit}».`
        );
      }
    }
  }

  // 3. Positive notes for creation / update flags
  const createsFrames =
    draft.intent?.type === 'add_frames' ||
    draft.intent?.type === 'add_chapter' ||
    draft.intent?.type === 'full_series';

  if (createsFrames) {
    const hasVisualTeaching = teachings.some(
      (t) => (t.category === 'imagen' || t.category === 'estilo') && t.content.trim()
    );
    if (hasVisualTeaching && isFeatureEnabled(project, 'auto_apply_style_to_prompts')) {
      notes.push('Se aplicará automáticamente tu estilo e imagen enseñados en «Enséñale a NEXO» a los prompts nuevos.');
    }

    const hasAudioTeaching = teachings.some(
      (t) => (t.category === 'musica' || t.category === 'voz') && t.content.trim()
    );
    if (hasAudioTeaching && isFeatureEnabled(project, 'auto_music_from_preferences')) {
      notes.push('Se usará tu música y voz preferidas de «Enséñale a NEXO» en los cuadros nuevos.');
    }

    const rulesCount = teachings.filter((t) => t.category === 'regla').length;
    if (rulesCount > 0 && strict) {
      notes.push(`Revisadas ${rulesCount} regla${rulesCount === 1 ? '' : 's'} preferida${rulesCount === 1 ? '' : 's'} de «Enséñale a NEXO».`);
    }
  }

  if (!draft.ambiguous && isFeatureEnabled(project, 'auto_snapshot_before_mind')) {
    notes.push('Se guardará una copia restaurable del proyecto antes de ejecutar este plan.');
  }

  return {
    ...draft,
    selfReviewNotes: notes,
    selfReviewConflict: hasConflict,
  };
}

/**
 * Parses a Spanish NEXO MIND command and produces an exact preview plan BEFORE mutating anything.
 * Never defaults to adding 10 frames. Asks for clarification whenever a command is ambiguous.
 * Runs self-review against saved lessons and preferences before returning.
 */
export function planDirectorCommand(project: NexoProject, rawCommand: string): DirectorPlanPreview {
  const draft = buildRawPlanPreview(project, rawCommand);
  const reviewed = runSelfReview(project, rawCommand, draft);
  const routing = classifyCommandRouter(project, reviewed.intent);
  return {
    ...reviewed,
    ...routing,
  };
}

function buildRawPlanPreview(project: NexoProject, rawCommand: string): RawPlanPreview {
  const command = rawCommand.trim();
  const norm = stripAccents(command);
  const totalFrames = project.frames.length;

  if (!command) {
    return {
      command: '',
      ambiguous: true,
      title: 'Escribe una orden clara',
      steps: ['Esperando tu instrucción en español'],
      fieldLabel: 'Ninguno',
      valueLabel: 'Sin cambios',
      frameScope: '0 cuadros',
      framesAdded: 0,
      selfReviewNotes: [],
      question: '¿Qué te gustaría hacer con tu proyecto?',
      suggestedOptions: [
        'Ponle música triste a todos los cuadros',
        'Quita los subtítulos',
        'Agregar 1 cuadro',
        'Haz el capítulo 2',
      ],
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 0: Biblioteca de Efectos (add / remove / clear_all)
  // NEVER adds frames. Guards against hijacking music/tone/format conversions.
  // ------------------------------------------------------------------
  const isClearAllEffects =
    /(?:quit|borr|elimin|limpi)\w*\s+(?:todos?\s+)?(?:los\s+)?efectos\b/.test(norm) &&
    !hasAny(norm, ['sonido', 'sfx', 'suspenso', 'lluvia', 'viento']);

  if (isClearAllEffects) {
    if (totalFrames === 0) {
      return {
        command,
        ambiguous: true,
        title: 'No hay cuadros para quitar efectos',
        steps: ['No se modificó ni agregó ningún cuadro'],
        fieldLabel: 'Efectos',
        valueLabel: 'Quitar todos',
        frameScope: '0 cuadros existentes',
        framesAdded: 0,
        question: 'Todavía no hay cuadros en NEXO INFINITY.',
        suggestedOptions: ['Agregar 1 cuadro'],
      };
    }
    const { scope } = extractTargetScope(norm, totalFrames);
    return {
      command,
      ambiguous: false,
      title: 'Quitar todos los efectos',
      steps: [
        'Vaciar únicamente la lista de efectos aplicados',
        `Alcance: ${scope.label}`,
        'No se agregará ni borrará ningún cuadro',
      ],
      fieldLabel: 'Efectos (Biblioteca)',
      valueLabel: 'Quitar todos los efectos',
      frameScope: scope.label,
      framesAdded: 0,
      intent: {
        type: 'apply_effects',
        mode: 'clear_all',
        effectIds: [],
        scope,
      },
    };
  }

  const mentionsAudioKeywords = hasAny(norm, ['musica', 'cancion', 'melodia', 'banda sonora', 'soundtrack', 'sonido', 'ruido', 'voz', 'voces', 'narrador', 'narracion', 'doblaje']);
  const mentionsConvertFormat = hasAny(norm, ['convierte', 'convertir', 'adapta', 'adaptar', 'pasa esto a', 'en formato']);
  const mentionsToneWord = norm.includes('tono');
  const mentionsPlainSfx = hasAny(norm, ['efectos de sonido', 'efecto de sonido', 'sfx', 'efectos de suspenso', 'efectos de lluvia', 'efectos de viento']);

  if (!mentionsAudioKeywords && !mentionsConvertFormat && !mentionsToneWord && !mentionsPlainSfx) {
    const isRemovalFx = /(?:quit|borr|elimin|desactiv|remuev|sac|sin)\w*\s+/.test(norm);
    const matchedEffects = findEffectsInCommand(command, false);
    const hasExplicitFxCue = hasAny(norm, ['filtro', 'efecto', 'efectos', 'transicion', 'movimiento', 'particula', 'particulas', 'karaoke', 'fuego', 'neon', 'titulo grande', 'comic', 'aura', 'lluvia', 'nieve', 'chispas', 'petalos', 'polvo dorado', 'burbujas', 'luciernagas', 'ceniza', 'glitch', 'iris', 'barrido', 'destello', 'fundido', 'orbita', 'dron', 'temblor', 'paneo', 'amanecer', 'tormenta', 'niebla', 'bajo el agua', 'eclipse', 'hora dorada', 'lagrimas', 'sonrisa', 'velocidad anime', 'brillo en ojos', 'silueta']);

    if (matchedEffects.length > 0 && (hasExplicitFxCue || isRemovalFx || !hasAny(norm, ['crea', 'agrega un ', 'haz el capitulo', 'marca ']))) {
      // Avoid catching bare "pelicula" / "anime" / "comic" when user means story creation
      const names = matchedEffects.map((e) => e.name).join(', ');
      if (totalFrames === 0) {
        return {
          command,
          ambiguous: true,
          title: 'No hay cuadros para aplicar efectos',
          steps: ['No se agregó ningún cuadro automáticamente'],
          fieldLabel: 'Efectos (Biblioteca)',
          valueLabel: names,
          frameScope: '0 cuadros existentes',
          framesAdded: 0,
          question: 'Todavía no hay cuadros en NEXO INFINITY. ¿Quieres agregar cuadros primero?',
          suggestedOptions: ['Agregar 1 cuadro', 'Agregar 3 cuadros'],
        };
      }
      const { scope, invalidNumbers } = extractTargetScope(norm, totalFrames);
      if (scope.mode === 'indices' && scope.frameNumbers.length === 0) {
        return {
          command,
          ambiguous: true,
          title: 'Número de cuadro fuera de rango',
          steps: [`Tus cuadros actuales van del #1 al #${totalFrames}`, 'No se cambió ni agregó ningún cuadro'],
          fieldLabel: 'Efectos (Biblioteca)',
          valueLabel: names,
          frameScope: `No existe (${invalidNumbers?.join(', ')})`,
          framesAdded: 0,
          question: `Actualmente tienes cuadros del #1 al #${totalFrames}. ¿A cuáles quieres aplicar «${names}»?`,
          suggestedOptions: [
            command.replace(/\b(?:al|en\s+el|del)\s+cuadro\s+#?\d+/i, 'a todos los cuadros').trim(),
          ],
        };
      }

      const mode = isRemovalFx ? 'remove' : 'add';
      return {
        command,
        ambiguous: false,
        title: mode === 'remove' ? `Quitar efecto: ${names}` : `Aplicar efecto: ${names}`,
        steps: [
          mode === 'remove'
            ? `Quitar únicamente: ${names}`
            : `Agregar desde Biblioteca de Efectos: ${names}`,
          `Alcance: ${scope.label}`,
          'Registrar el cambio en Memoria del Universo',
          'No se agregará ningún cuadro nuevo',
        ],
        fieldLabel: 'Efectos (Biblioteca)',
        valueLabel: mode === 'remove' ? `Quitar ${names}` : names,
        frameScope: scope.label,
        framesAdded: 0,
        intent: {
          type: 'apply_effects',
          mode,
          effectIds: matchedEffects.map((e) => e.id),
          scope,
        },
      };
    }
  }

  // ------------------------------------------------------------------
  // PRIORITY 1: Field edits on EXISTING frames (music, sound/sfx, voice, subtitles)
  // NEVER adds frames even if the command mentions "cuadros" or "escenas".
  // ------------------------------------------------------------------
  const mentionsMusic = hasAny(norm, ['musica', 'cancion', 'melodia', 'banda sonora', 'bandasonora', 'soundtrack']);
  const mentionsSfx = hasAny(norm, ['sonido', 'efecto', 'sfx', 'ambiente sonoro', 'ruido']);
  const mentionsVoice = hasWord(norm, ['voz', 'voces', 'narrador', 'narracion', 'doblaje']);
  const mentionsSubtitles = hasAny(norm, ['subtitulo', 'subtitulos', 'leyenda', 'leyendas', 'texto en pantalla']);

  if (mentionsMusic || mentionsSfx || mentionsVoice || mentionsSubtitles) {
    const edits: FrameFieldEdit[] = [];
    let clarificationQuestion: string | null = null;
    let clarificationOptions: string[] = [];

    if (mentionsMusic) {
      if (isRemovalCommandForTerm(norm, ['musica', 'cancion', 'melodia', 'banda sonora', 'bandasonora', 'soundtrack'])) {
        edits.push({ field: 'music', mode: 'clear', value: '', shortLabel: 'música' });
      } else {
        const preset = MUSIC_PRESETS.find((p) => p.keys.some((k) => norm.includes(k)));
        if (preset) {
          edits.push({ field: 'music', mode: 'set', value: preset.label, shortLabel: preset.shortLabel });
        } else {
          const custom = extractCustomValueAfterKeyword(command, /\b(?:musica|cancion|melodia|banda sonora|bandasonora|soundtrack)\b/);
          if (custom) {
            edits.push({ field: 'music', mode: 'set', value: custom, shortLabel: custom });
          } else {
            clarificationQuestion = `¿Qué tipo de música quieres poner en ${totalFrames === 1 ? 'tu cuadro' : `los ${totalFrames} cuadros`}? No agregaré cuadros nuevos.`;
            clarificationOptions = [
              'Ponle música triste a todos los cuadros',
              'Ponle música épica a todos los cuadros',
              'Ponle música de suspenso a todos los cuadros',
              'Ponle música romántica a todos los cuadros',
              'Quita la música de todos los cuadros',
            ];
          }
        }
      }
    }

    if (mentionsSfx && !clarificationQuestion) {
      if (isRemovalCommandForTerm(norm, ['sonidos?', 'efectos?', 'sfx', 'ambiente sonoro', 'ruidos?'])) {
        edits.push({ field: 'sfx', mode: 'clear', value: '', shortLabel: 'efectos de sonido' });
      } else {
        const preset = SFX_PRESETS.find((p) => p.keys.some((k) => norm.includes(k)));
        if (preset) {
          edits.push({ field: 'sfx', mode: 'set', value: preset.label, shortLabel: preset.shortLabel });
        } else {
          const custom = extractCustomValueAfterKeyword(command, /\b(?:efectos?(?:\s+de\s+sonido)?|sonidos?|sfx|ambiente sonoro|ruidos?)\b/);
          if (custom) {
            edits.push({ field: 'sfx', mode: 'set', value: custom, shortLabel: custom });
          } else {
            clarificationQuestion = `¿Qué sonido o efectos quieres usar en ${totalFrames === 1 ? 'tu cuadro' : `los ${totalFrames} cuadros`}? No agregaré cuadros nuevos.`;
            clarificationOptions = [
              'Ponle sonido de lluvia a todos los cuadros',
              'Ponle sonido de viento a todos los cuadros',
              'Ponle efectos de suspenso a todos los cuadros',
              'Quita los efectos de sonido',
            ];
          }
        }
      }
    }

    if (mentionsVoice && !clarificationQuestion) {
      if (isRemovalCommandForTerm(norm, ['voz', 'voces', 'narrador', 'narracion', 'doblaje'])) {
        edits.push({ field: 'voice', mode: 'clear', value: '', shortLabel: 'voz' });
      } else {
        const preset = VOICE_PRESETS.find((p) => p.keys.some((k) => norm.includes(k)));
        if (preset) {
          edits.push({ field: 'voice', mode: 'set', value: preset.label, shortLabel: preset.label });
        } else {
          const custom = extractCustomValueAfterKeyword(command, /\b(?:voz|voces|narrador|narracion|doblaje)\b/);
          if (custom) {
            edits.push({ field: 'voice', mode: 'set', value: custom, shortLabel: custom });
          } else {
            clarificationQuestion = `¿Qué estilo de voz quieres aplicar en ${totalFrames === 1 ? 'tu cuadro' : `los ${totalFrames} cuadros`}? No agregaré cuadros nuevos.`;
            clarificationOptions = [
              'Cambia la voz a grave y serena',
              'Cambia la voz a femenina emotiva',
              'Cambia la voz a dramática',
              'Quita la voz de todos los cuadros',
            ];
          }
        }
      }
    }

    if (mentionsSubtitles && !clarificationQuestion) {
      if (isRemovalCommandForTerm(norm, ['subtitulos?', 'leyendas?', 'texto en pantalla'])) {
        edits.push({ field: 'subtitles', mode: 'clear', value: '', shortLabel: 'subtítulos' });
      } else if (hasAny(norm, ['dialogo', 'dialogos', 'activar', 'activa', 'restaura', 'restaurar', 'genera', 'generar', 'ponle subtitulos', 'pon subtitulos', 'agrega subtitulos', 'anade subtitulos', 'con subtitulos'])) {
        edits.push({ field: 'subtitles', mode: 'from_dialogue', value: 'Texto tomado del diálogo de cada cuadro', shortLabel: 'desde diálogos' });
      } else {
        const custom = extractCustomValueAfterKeyword(command, /\b(?:subtitulos?|leyendas?|texto en pantalla)\b/);
        if (custom) {
          edits.push({ field: 'subtitles', mode: 'set', value: custom, shortLabel: custom });
        } else {
          clarificationQuestion = `¿Qué quieres hacer con los subtítulos de ${totalFrames === 1 ? 'tu cuadro' : `los ${totalFrames} cuadros`}? No agregaré cuadros nuevos.`;
          clarificationOptions = [
            'Quita los subtítulos',
            'Pon subtítulos desde los diálogos',
          ];
        }
      }
    }

    if (clarificationQuestion) {
      const mentionedFields: FrameFieldEdit[] = [];
      if (mentionsMusic) mentionedFields.push({ field: 'music', mode: 'set', value: '', shortLabel: '' });
      if (mentionsSfx) mentionedFields.push({ field: 'sfx', mode: 'set', value: '', shortLabel: '' });
      if (mentionsVoice) mentionedFields.push({ field: 'voice', mode: 'set', value: '', shortLabel: '' });
      if (mentionsSubtitles) mentionedFields.push({ field: 'subtitles', mode: 'set', value: '', shortLabel: '' });
      return {
        command,
        ambiguous: true,
        title: 'Necesito un detalle antes de cambiar los cuadros',
        steps: ['Esperando tu confirmación sobre el valor exacto', 'No se agregó ni modificó ningún cuadro'],
        fieldLabel: formatFieldLabel(mentionedFields),
        valueLabel: 'Por definir',
        frameScope: totalFrames === 0 ? '0 cuadros disponibles' : `Todos los ${totalFrames} cuadros existentes`,
        framesAdded: 0,
        question: clarificationQuestion,
        suggestedOptions: clarificationOptions,
      };
    }

    if (totalFrames === 0) {
      return {
        command,
        ambiguous: true,
        title: 'No hay cuadros existentes para editar',
        steps: ['Revisar cuadros en NEXO INFINITY', 'No se agregará ningún cuadro automáticamente'],
        fieldLabel: formatFieldLabel(edits),
        valueLabel: formatEditValueSummary(edits),
        frameScope: '0 cuadros existentes',
        framesAdded: 0,
        question: 'Todavía no hay cuadros en NEXO INFINITY. ¿Quieres agregar cuadros primero?',
        suggestedOptions: ['Agregar 1 cuadro', 'Agregar 3 cuadros'],
      };
    }

    const { scope, invalidNumbers } = extractTargetScope(norm, totalFrames);
    if (scope.mode === 'indices' && scope.frameNumbers.length === 0) {
      return {
        command,
        ambiguous: true,
        title: 'Número de cuadro fuera de rango',
        steps: [`Tus cuadros actuales van del #1 al #${totalFrames}`, 'No se cambió ni agregó ningún cuadro'],
        fieldLabel: formatFieldLabel(edits),
        valueLabel: formatEditValueSummary(edits),
        frameScope: `No existe (${invalidNumbers?.join(', ')})`,
        framesAdded: 0,
        question: `Actualmente tienes cuadros del #1 al #${totalFrames}. ¿A cuáles quieres aplicar el cambio?`,
        suggestedOptions: [
          command.replace(/\b(?:al|en\s+el|del)\s+cuadro\s+#?\d+/i, 'a todos los cuadros').trim() || 'Ponle música triste a todos los cuadros',
        ],
      };
    }

    const fieldLabel = formatFieldLabel(edits);
    const valueLabel = formatEditValueSummary(edits);
    const steps = [
      `Modificar únicamente el campo: ${fieldLabel}`,
      `Aplicar cambio exacto: ${valueLabel}`,
      `Alcance: ${scope.label} (los demás campos quedan intactos)`,
      'No se agregará ningún cuadro nuevo',
    ];
    if (invalidNumbers && invalidNumbers.length > 0) {
      steps.push(`Nota: los cuadros #${invalidNumbers.join(', #')} no existen y se omitirán`);
    }

    return {
      command,
      ambiguous: false,
      title: `Editar solo ${fieldLabel.toLowerCase()}`,
      steps,
      fieldLabel,
      valueLabel,
      frameScope: scope.label,
      framesAdded: 0,
      intent: {
        type: 'edit_frames',
        edits,
        scope,
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 2: Frame status updates (never adds frames)
  // ------------------------------------------------------------------
  if (hasAny(norm, ['marca ', 'marcar ', 'pon todos', 'cambia el estado', 'estado a ', 'como listo', 'como listas', 'como aprobad', 'como pendiente'])) {
    const status: FrameStatus = norm.includes('aprob')
      ? 'aprobada'
      : norm.includes('pendiente')
        ? 'pendiente'
        : 'lista';
    const { scope } = extractTargetScope(norm, totalFrames);
    if (totalFrames === 0) {
      return {
        command,
        ambiguous: true,
        title: 'No hay cuadros para cambiar de estado',
        steps: ['Revisar cuadros existentes', 'No se agregó ningún cuadro'],
        fieldLabel: 'Estado',
        valueLabel: status,
        frameScope: '0 cuadros existentes',
        framesAdded: 0,
        question: 'Aún no hay cuadros en NEXO INFINITY. ¿Quieres agregar uno primero?',
        suggestedOptions: ['Agregar 1 cuadro'],
      };
    }
    return {
      command,
      ambiguous: false,
      title: 'Cambiar estado de los cuadros',
      steps: [
        `Modificar únicamente el campo: Estado → «${status}»`,
        `Aplicar en ${scope.label}`,
        'No se agregará ningún cuadro nuevo',
      ],
      fieldLabel: 'Estado',
      valueLabel: `«${status}»`,
      frameScope: scope.label,
      framesAdded: 0,
      intent: {
        type: 'status',
        status,
        scope,
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 3: Add Villain / Character
  // ------------------------------------------------------------------
  if (
    hasAny(norm, ['villano', 'antagonista', 'enemigo']) ||
    (hasAny(norm, ['agrega', 'anade', 'crea', 'suma', 'nuevo']) && norm.includes('personaje'))
  ) {
    const isVillain = hasAny(norm, ['villano', 'antagonista', 'enemigo']);
    return {
      command,
      ambiguous: false,
      title: isVillain ? 'Agregar un villano con Character Lock' : 'Agregar un personaje con Character Lock',
      steps: [
        `Crear identidad y rol (${isVillain ? 'Villano / Rival' : 'Aliado clave'})`,
        'Generar ficha fija bloqueada en NEXO CHARACTER LOCK',
        'Registrar relación en Memoria del Universo',
        'Sincronizar los 7 formatos narrativos (no se agregan cuadros)',
      ],
      fieldLabel: 'Personajes y Memoria del Universo',
      valueLabel: isVillain ? '1 villano nuevo' : '1 personaje aliado nuevo',
      frameScope: 'No modifica ni agrega cuadros en NEXO INFINITY',
      framesAdded: 0,
      intent: {
        type: 'add_character',
        isVillain,
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 4: Chase / Action scene (explicit creation)
  // ------------------------------------------------------------------
  const hasCreationVerb = hasAny(norm, [
    'crea',
    'crear',
    'agrega',
    'agregar',
    'anade',
    'anadir',
    'genera',
    'generar',
    'haz',
    'hacer',
    'dame',
    'necesito',
    'quiero',
    'suma',
    'sumar',
    'mete',
    'armame',
    'arma ',
    'adiciona',
  ]);

  if (hasCreationVerb && hasAny(norm, ['persecucion', 'pelea', 'batalla'])) {
    const explicitCount = extractExactCountForCreation(norm);
    const count = explicitCount ?? 4;
    return {
      command,
      ambiguous: false,
      title: `Agregar escena de acción (${count} cuadros)`,
      steps: [
        `Crear exactamente ${count} cuadro${count === 1 ? '' : 's'} conectado${count === 1 ? '' : 's'} de persecución`,
        'Aplicar NEXO CHARACTER LOCK a los personajes presentes',
        'Asignar música y efectos de persecución a esos cuadros nuevos',
        'Registrar la escena en Memoria del Universo',
      ],
      fieldLabel: 'Nuevos cuadros de persecución',
      valueLabel: `${count} cuadro${count === 1 ? '' : 's'} nuevo${count === 1 ? '' : 's'}`,
      frameScope: `Se añaden después del cuadro #${totalFrames} (no modifica los existentes)`,
      framesAdded: count,
      intent: {
        type: 'add_frames',
        count,
        isChaseScene: true,
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 5: Full Series
  // ------------------------------------------------------------------
  if (hasAny(norm, ['serie completa', 'todos los episodios', 'temporada completa', 'haz la serie', 'crea la serie'])) {
    const chaptersToAdd = Math.max(0, 4 - project.chapters.length);
    const framesToAdd = chaptersToAdd * 4;
    return {
      command,
      ambiguous: false,
      title: chaptersToAdd > 0 ? `Completar serie (${chaptersToAdd} capítulos y ${framesToAdd} cuadros)` : 'Sincronizar serie existente',
      steps:
        chaptersToAdd > 0
          ? [
              `Agregar ${chaptersToAdd} capítulo(s) hasta completar 4 episodios`,
              `Agregar exactamente ${framesToAdd} cuadros nuevos (4 por cada capítulo nuevo)`,
              'Actualizar Memoria del Universo, los 7 formatos y publicación',
            ]
          : [
              'Tu serie ya tiene 4 o más capítulos',
              'Sincronizar Memoria del Universo, 7 formatos y publicación',
              'No se agregará ningún cuadro nuevo',
            ],
      fieldLabel: 'Capítulos, Memoria, Formatos y Cuadros',
      valueLabel: chaptersToAdd > 0 ? `+${chaptersToAdd} capítulo(s), +${framesToAdd} cuadros` : 'Solo sincronización',
      frameScope: chaptersToAdd > 0 ? 'Conserva intactos los cuadros existentes' : 'No modifica ni agrega cuadros',
      framesAdded: framesToAdd,
      intent: {
        type: 'full_series',
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 6: Create / Add frames, scenes, or images (EXACT count only, NEVER 10 by default)
  // ------------------------------------------------------------------
  const mentionsFrameNoun = hasAny(norm, ['cuadro', 'escena', 'imagen', 'vineta', 'toma', 'plano']);
  if (hasCreationVerb && mentionsFrameNoun) {
    const exactCount = extractExactCountForCreation(norm);
    if (exactCount === null) {
      return {
        command,
        ambiguous: true,
        title: '¿Cuántos cuadros quieres agregar?',
        steps: [
          'No dijiste una cantidad exacta (nunca agrego 10 por defecto)',
          'Elige cuántos cuadros agregar o escribe un número exacto',
        ],
        fieldLabel: 'Nuevos cuadros en NEXO INFINITY',
        valueLabel: 'Cantidad sin especificar',
        frameScope: `Actualmente tienes ${totalFrames} cuadros`,
        framesAdded: 0,
        question: 'No indicaste la cantidad de cuadros. ¿Cuántos cuadros nuevos quieres agregar?',
        suggestedOptions: [
          'Agregar 1 cuadro',
          'Agregar 3 cuadros',
          'Agregar 5 cuadros',
          'Agregar 10 cuadros',
        ],
      };
    }

    return {
      command,
      ambiguous: false,
      title: `Agregar exactamente ${exactCount} cuadro${exactCount === 1 ? '' : 's'} nuevo${exactCount === 1 ? '' : 's'}`,
      steps: [
        `Crear exactamente ${exactCount} cuadro${exactCount === 1 ? '' : 's'} conectado${exactCount === 1 ? '' : 's'}`,
        'Insertar prompts con NEXO CHARACTER LOCK en cada toma nueva',
        'Asignar diálogos, voz, música, efectos y subtítulos a cada cuadro nuevo',
        `Añadir al final de NEXO INFINITY (los ${totalFrames} cuadros existentes quedan intactos)`,
      ],
      fieldLabel: 'Nuevos cuadros en NEXO INFINITY',
      valueLabel: `${exactCount} cuadro${exactCount === 1 ? '' : 's'} nuevo${exactCount === 1 ? '' : 's'}`,
      frameScope: `Total pasará de ${totalFrames} a ${totalFrames + exactCount}`,
      framesAdded: exactCount,
      intent: {
        type: 'add_frames',
        count: exactCount,
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 7: Next Chapter / Episode
  // ------------------------------------------------------------------
  if (hasAny(norm, ['capitulo', 'episodio'])) {
    const digitMatch = norm.match(/\b(?:capitulo|episodio)\s+#?(\d{1,3})\b/);
    const requestedNum = digitMatch ? parseInt(digitMatch[1], 10) : project.chapters.length + 1;
    const n = Math.max(project.chapters.length + 1, requestedNum);
    return {
      command,
      ambiguous: false,
      title: `Crear Capítulo ${n} y 4 cuadros nuevos`,
      steps: [
        `Redactar resumen, escenas y final con suspenso del Capítulo ${n}`,
        `Agregar exactamente 4 cuadros conectados en NEXO INFINITY para el Capítulo ${n}`,
        'Guardar el nuevo hecho en Memoria del Universo',
      ],
      fieldLabel: 'Capítulos y NEXO INFINITY',
      valueLabel: `Capítulo ${n} (+4 cuadros)`,
      frameScope: `Conserva los ${totalFrames} cuadros existentes y suma 4 al final`,
      framesAdded: 4,
      intent: {
        type: 'add_chapter',
        chapterNumber: n,
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 8: Convert format
  // ------------------------------------------------------------------
  if (
    hasAny(norm, ['manga', 'anime', 'novela', 'comic', 'pelicula', 'vertical', 'audiolibro'])
  ) {
    let chosen: FormatId = 'manga';
    let label = 'Manga';
    if (norm.includes('anime')) { chosen = 'anime'; label = 'Anime'; }
    else if (norm.includes('novela')) { chosen = 'novela'; label = 'Novela'; }
    else if (norm.includes('comic')) { chosen = 'comic'; label = 'Cómic'; }
    else if (norm.includes('pelicula')) { chosen = 'pelicula'; label = 'Película corta'; }
    else if (norm.includes('vertical')) { chosen = 'serie_vertical'; label = 'Serie vertical'; }
    else if (norm.includes('audiolibro')) { chosen = 'audiolibro'; label = 'Audiolibro'; }
    return {
      command,
      ambiguous: false,
      title: `Adaptar historia a ${label}`,
      steps: [
        'Leer universo, personajes con CHARACTER LOCK y capítulos actuales',
        `Adaptar la historia al lenguaje propio de ${label}`,
        'Sincronizar el resto de formatos (no se agregan cuadros)',
      ],
      fieldLabel: 'Estudio de Formatos',
      valueLabel: label,
      frameScope: 'No modifica ni agrega cuadros en NEXO INFINITY',
      framesAdded: 0,
      intent: {
        type: 'convert_format',
        format: chosen,
        label,
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 9: Change narrative tone
  // ------------------------------------------------------------------
  if (norm.includes('tono')) {
    let newTone: ToneId = 'oscuro_cinematografico';
    let toneName = 'oscuro cinematográfico';
    if (hasAny(norm, ['terror', 'suspenso', 'tenso'])) {
      newTone = 'tenso_suspenso'; toneName = 'tenso y de suspenso';
    } else if (hasAny(norm, ['tiern', 'nostalg', 'roman'])) {
      newTone = 'tierno_nostalgico'; toneName = 'tierno y nostálgico';
    } else if (hasAny(norm, ['epico', 'accion'])) {
      newTone = 'epico_emocionante'; toneName = 'épico y emocionante';
    } else if (hasAny(norm, ['divert', 'comedia', 'ligero'])) {
      newTone = 'ligero_divertido'; toneName = 'ligero y divertido';
    } else if (!hasAny(norm, ['oscuro', 'cinematograf'])) {
      return {
        command,
        ambiguous: true,
        title: '¿Qué tono narrativo quieres usar?',
        steps: ['Esperando el tono exacto', 'No se modificó ni agregó ningún cuadro'],
        fieldLabel: 'Tono narrativo',
        valueLabel: 'Por definir',
        frameScope: 'No agrega cuadros',
        framesAdded: 0,
        question: '¿A qué tono quieres cambiar la historia?',
        suggestedOptions: [
          'Cambia el tono a tenso y de suspenso',
          'Cambia el tono a tierno y nostálgico',
          'Cambia el tono a épico y emocionante',
          'Cambia el tono a ligero y divertido',
        ],
      };
    }

    return {
      command,
      ambiguous: false,
      title: `Cambiar tono a «${toneName}»`,
      steps: [
        `Actualizar tono del proyecto a «${toneName}»`,
        'Regenerar adaptaciones de los 7 formatos',
        'No se agregará ningún cuadro nuevo',
      ],
      fieldLabel: 'Tono narrativo y Formatos',
      valueLabel: toneName,
      frameScope: 'No modifica ni agrega cuadros en NEXO INFINITY',
      framesAdded: 0,
      intent: {
        type: 'tone',
        tone: newTone,
        toneName,
      },
    };
  }

  // ------------------------------------------------------------------
  // PRIORITY 10: Publish texts
  // ------------------------------------------------------------------
  if (hasAny(norm, ['tiktok', 'youtube', 'facebook', 'publicar', 'hashtag', 'redes'])) {
    return {
      command,
      ambiguous: false,
      title: 'Actualizar textos para publicar',
      steps: [
        'Generar títulos y descripciones para Facebook, TikTok y YouTube',
        'Mantener el aviso obligatorio de contenido generado con IA',
        'No se agregará ningún cuadro nuevo',
      ],
      fieldLabel: 'Textos de publicación',
      valueLabel: 'Facebook, TikTok y YouTube',
      frameScope: 'No modifica ni agrega cuadros en NEXO INFINITY',
      framesAdded: 0,
      intent: {
        type: 'publish',
      },
    };
  }

  // ------------------------------------------------------------------
  // AMBIGUOUS FALLBACK: Ask instead of guessing or adding frames!
  // ------------------------------------------------------------------
  return {
    command,
    ambiguous: true,
    title: 'Necesito aclarar tu orden',
    steps: [
      'No ejecuté cambios para evitar modificar o agregar cuadros por error',
      'Elige una acción exacta o reformula tu orden en español simple',
    ],
    fieldLabel: 'Sin cambios',
    valueLabel: 'Esperando aclaración',
    frameScope: `Tus ${totalFrames} cuadros permanecen intactos`,
    framesAdded: 0,
    question: `No entendí con certeza qué cambio exacto quieres hacer con «${command}». ¿Qué prefieres hacer?`,
    suggestedOptions: [
      'Ponle música triste a todos los cuadros',
      'Quita los subtítulos',
      'Cambia la voz a grave y serena',
      'Agregar 1 cuadro',
      'Haz el capítulo 2',
    ],
  };
}

export function executeDirectorCommand(
  project: NexoProject,
  rawCommand: string,
  providedIntent?: DirectorIntent
): DirectorResult {
  const preview = providedIntent ? null : planDirectorCommand(project, rawCommand);
  const intent = providedIntent ?? preview?.intent;
  const command = rawCommand.trim();
  const now = new Date().toISOString();

  // Safety guard: never mutate on ambiguous commands!
  if (!intent) {
    const message: DirectorMessage = {
      id: uid('dir'),
      timestamp: now,
      command,
      plan: preview?.steps || ['Orden ambigua detectada'],
      summary: preview?.question || 'No realicé cambios porque la orden necesita aclaración. No agregué cuadros nuevos.',
      actions: ['Ningún campo fue modificado', 'No agregué cuadros nuevos'],
    };
    return {
      updatedProject: project,
      message,
    };
  }

  const autoSnapshotEnabled = isFeatureEnabled(project, 'auto_snapshot_before_mind');
  const nextSnapshots = [...(project.snapshots || [])];
  if (autoSnapshotEnabled) {
    const snap = createProjectSnapshot(
      project,
      `Antes de: ${command.slice(0, 38)}`,
      'Copia automática antes de NEXO MIND'
    );
    nextSnapshots.unshift(snap);
  }
  const cappedSnapshots = nextSnapshots.slice(0, 15);

  const beforeCounts = {
    frames: project.frames.length,
    characters: project.characters.length,
    chapters: project.chapters.length,
    memory: (project.memory || []).length,
  };
  const routerInfo = classifyCommandRouter(project, intent);

  const updated: NexoProject = {
    ...project,
    updatedAt: now,
    universe: {
      ...project.universe,
      locations: [...project.universe.locations],
      rules: [...project.universe.rules],
      secrets: [...project.universe.secrets],
      timeline: [...project.universe.timeline],
    },
    memory: [...(project.memory || [])],
    characters: [...project.characters],
    chapters: [...project.chapters],
    frames: [...project.frames],
    formats: { ...project.formats },
    publish: { ...project.publish },
    directorHistory: [...project.directorHistory],
    lessons: [...(project.lessons || [])],
    teachings: [...(project.teachings || [])],
    updateProposals: [...(project.updateProposals || [])],
    snapshots: cappedSnapshots,
  };

  const applyStyleEnabled = isFeatureEnabled(updated, 'auto_apply_style_to_prompts');
  const applyAudioEnabled = isFeatureEnabled(updated, 'auto_music_from_preferences');
  const preferredMusic = applyAudioEnabled ? getPreferredMusic(updated.teachings) : null;
  const preferredVoice = applyAudioEnabled ? getPreferredVoice(updated.teachings) : null;

  const personalizeNewFrames = (list: CanvasFrame[]): CanvasFrame[] =>
    list.map((fr) => ({
      ...fr,
      imagePrompt: applyStyleEnabled
        ? applyTeachingsToPrompt(fr.imagePrompt, updated.teachings)
        : fr.imagePrompt,
      music: preferredMusic || fr.music,
      voice: preferredVoice || fr.voice,
    }));

  const plan: string[] = [];
  const actions: string[] = [];
  let summary = '';
  let targetSection: NavSection | undefined;
  let targetFormat: FormatId | undefined;

  if (intent.type === 'apply_effects') {
    const { mode, effectIds, scope } = intent;
    let affectedCount = 0;
    const fxObjs = effectIds
      .map((id) => getEffectById(id))
      .filter((e): e is StudioEffect => Boolean(e));
    const fxNames = fxObjs.map((e) => e.name).join(', ');

    updated.frames = updated.frames.map((frame) => {
      if (!applyScope(frame, scope)) return frame;
      affectedCount += 1;
      const current = Array.isArray(frame.effects) ? frame.effects : [];
      if (mode === 'clear_all') {
        return { ...frame, effects: [] };
      }
      if (mode === 'remove') {
        return { ...frame, effects: current.filter((id) => !effectIds.includes(id)) };
      }
      const next = [...current];
      for (const eff of fxObjs) {
        if (!next.includes(eff.id)) next.push(eff.id);
      }
      return { ...frame, effects: next };
    });

    const scopeText =
      scope.mode === 'all'
        ? affectedCount === 1
          ? 'el cuadro existente (1 cuadro)'
          : `los ${affectedCount} cuadros`
        : scope.label;

    const actionSentence =
      mode === 'clear_all'
        ? `Quité todos los efectos en ${scopeText}`
        : mode === 'remove'
          ? `Quité «${fxNames}» en ${scopeText}`
          : `Apliqué «${fxNames}» en ${scopeText}`;

    updated.memory.unshift({
      id: uid('mem'),
      category: 'decision',
      title:
        mode === 'clear_all'
          ? 'Efectos eliminados'
          : mode === 'remove'
            ? `Efecto quitado: ${fxNames}`
            : `Efecto aplicado: ${fxNames}`,
      detail: `${actionSentence} mediante NEXO MIND (Biblioteca de Efectos). No se agregaron cuadros nuevos.`,
      source: 'NEXO MIND',
    });

    plan.push(
      mode === 'clear_all'
        ? 'Vaciar efectos aplicados'
        : `${mode === 'remove' ? 'Quitar' : 'Aplicar'} «${fxNames}»`,
      `Alcance: ${scopeText}`,
      'Guardar registro en Memoria del Universo',
      'Confirmar que no se agregaron cuadros nuevos'
    );
    actions.push(actionSentence);
    actions.push('Guardado en Memoria del Universo');
    actions.push('No agregué cuadros nuevos');
    summary = `${actionSentence} y lo guardé en Memoria del Universo. No agregué cuadros nuevos.`;
    targetSection = 'lienzo';
  } else if (intent.type === 'edit_frames') {
    const { edits, scope } = intent;
    let affectedCount = 0;

    updated.frames = updated.frames.map((frame) => {
      if (!applyScope(frame, scope)) return frame;
      affectedCount += 1;
      const next = { ...frame };
      for (const edit of edits) {
        if (edit.field === 'music') {
          next.music = edit.mode === 'clear' ? '' : edit.value;
        } else if (edit.field === 'sfx') {
          next.sfx = edit.mode === 'clear' ? '' : edit.value;
        } else if (edit.field === 'voice') {
          next.voice = edit.mode === 'clear' ? '' : edit.value;
        } else if (edit.field === 'subtitles') {
          if (edit.mode === 'clear') next.subtitles = '';
          else if (edit.mode === 'from_dialogue') next.subtitles = frame.dialogue || frame.title;
          else next.subtitles = edit.value;
        }
      }
      return next;
    });

    // Update universe default music style ONLY if all frames got a music update
    const musicEdit = edits.find((e) => e.field === 'music');
    if (musicEdit && scope.mode === 'all') {
      updated.universe.musicStyle = musicEdit.mode === 'clear' ? 'Sin música' : musicEdit.value;
    }

    const scopeText =
      scope.mode === 'all'
        ? affectedCount === 1
          ? 'el cuadro existente (1 cuadro)'
          : `los ${affectedCount} cuadros`
        : scope.label;

    const sentences = edits
      .map((e, i) => {
        const s = describeEditActionSentence(e);
        return i === 0 ? s : s.charAt(0).toLowerCase() + s.slice(1);
      })
      .join(' y ');
    plan.push(
      `Modificar únicamente: ${formatFieldLabel(edits)}`,
      `Aplicar en ${scopeText}`,
      'Confirmar que no se agregaron cuadros nuevos'
    );
    edits.forEach((edit) => {
      actions.push(`${describeEditActionSentence(edit)} en ${scopeText}`);
    });
    actions.push('No agregué cuadros nuevos');
    summary = `${sentences} en ${scopeText}. No agregué cuadros nuevos.`;
    targetSection = 'lienzo';
  } else if (intent.type === 'status') {
    let affectedCount = 0;
    updated.frames = updated.frames.map((frame) => {
      if (!applyScope(frame, intent.scope)) return frame;
      affectedCount += 1;
      return { ...frame, status: intent.status };
    });
    const scopeText =
      intent.scope.mode === 'all' ? `los ${affectedCount} cuadros` : intent.scope.label;
    plan.push(
      `Cambiar únicamente el campo Estado a «${intent.status}»`,
      `Aplicar en ${scopeText}`,
      'Confirmar que no se agregaron cuadros nuevos'
    );
    actions.push(`Estado cambiado a «${intent.status}» en ${scopeText}`);
    actions.push('No agregué cuadros nuevos');
    summary = `Cambié el estado a «${intent.status}» en ${scopeText}. No agregué cuadros nuevos.`;
    targetSection = 'produccion';
  } else if (intent.type === 'add_character') {
    const isVillain = intent.isVillain;
    plan.push(
      `Definir identidad y rol (${isVillain ? 'villano' : 'aliado'})`,
      'Crear ficha fija bloqueada en NEXO CHARACTER LOCK',
      'Registrar relación en Memoria del Universo',
      'Sincronizar los 7 formatos narrativos'
    );
    const villainPool = ['Nicolás Sombras', 'Camila Vane', 'Inspector Damián Reyes', 'Renata Mendoza', 'Julián Corvo'];
    const allyPool = ['Elena Mora', 'Samuel Duarte', 'Inés Salgado', 'Lucas Herrera'];
    const pool = isVillain ? villainPool : allyPool;
    const chosenName =
      pool.find((n) => !updated.characters.some((c) => c.name === n)) ||
      (isVillain ? `Rival #${updated.characters.length + 1}` : `Aliado #${updated.characters.length + 1}`);

    const newChar: CharacterData = isVillain
      ? {
          id: uid('char'),
          name: chosenName,
          role: 'Villano secundario / Rival',
          age: '38 años',
          appearance: 'Abrigo oscuro impecable, voz serena, mirada fría y objeto personal llamativo.',
          personality: 'Astuto, paciente y peligroso; siempre ofrece un trato con un precio oculto.',
          backstory: `Llegó a ${updated.universe.name} buscando controlar el secreto principal.`,
          motivation: 'Apropiarse de la verdad antes de que todos descubran su verdadera identidad.',
          relationships: `Obstáculo directo para ${updated.characters[0]?.name || 'la protagonista'}.`,
          speechStyle: 'Elegante, cortante y con doble intención.',
          evolution: 'Aumenta la presión en cada episodio hasta un giro inesperado.',
          lock: createDefaultLock({
            age: '38 años',
            face: 'Mirada fría intensa, pómulos marcados, gesto contenido',
            hair: 'Cabello negro corto y perfectamente peinado',
            clothing: 'Abrigo oscuro de cuello alto con guantes finos',
            colors: 'Negro carbón, plata oscura y acento carmesí sutil',
            voice: 'Grave, pausada y calculadora',
            fixedTraits: 'Anillo o insignia metálica oscura en la mano derecha',
          }),
        }
      : {
          id: uid('char'),
          name: chosenName,
          role: 'Aliado clave',
          age: '25 años',
          appearance: 'Ropa práctica de viaje, energía cercana y un cuaderno con anotaciones secretas.',
          personality: 'Leal, ingenioso y observador.',
          backstory: `Conoce los rincones ocultos de ${updated.universe.name}.`,
          motivation: 'Ayudar a resolver el conflicto sin que inocentes salgan heridos.',
          relationships: `Apoya directamente a ${updated.characters[0]?.name || 'la protagonista'}.`,
          speechStyle: 'Cercano, ágil y optimista.',
          evolution: 'Pasa de testigo cauteloso a pieza clave en el clímax.',
          lock: createDefaultLock({
            age: '25 años',
            face: 'Expresión cálida y mirada despierta',
            hair: 'Cabello castaño medio algo despeinado',
            clothing: 'Chaqueta ligera utilitaria sobre camisa oscura',
            colors: 'Verde oliva apagado, gris piedra y crema',
            voice: 'Cercana, ágil y honesta',
            fixedTraits: 'Cuaderno de cuero gastado bajo el brazo',
          }),
        };

    updated.characters.push(newChar);
    updated.memory.unshift({
      id: uid('mem'),
      category: 'relacion',
      title: `Nuevo personaje: ${newChar.name}`,
      detail: `${newChar.role}. ${newChar.relationships}`,
      source: 'NEXO MIND',
    });
    updated.formats = buildFormatsFromProjectData(
      updated.title,
      updated.seed,
      updated.universe,
      updated.characters,
      updated.structure,
      updated.chapters
    );
    actions.push(`Personaje agregado: ${newChar.name} (${newChar.role})`);
    actions.push('Ficha NEXO CHARACTER LOCK creada y bloqueada automáticamente');
    actions.push('Relación guardada en Memoria del Universo');
    actions.push('No agregué cuadros nuevos');
    summary = `Creé a ${newChar.name} (${newChar.role}) con rasgos fijos bloqueados en NEXO CHARACTER LOCK y lo integré en Memoria del Universo y los 7 formatos. No agregué cuadros nuevos.`;
    targetSection = 'personajes';
  } else if (intent.type === 'add_frames') {
    const count = Math.max(1, Math.min(50, intent.count));
    const startOrder = updated.frames.length + 1;

    if (intent.isChaseScene) {
      const seq = 'Escena · Persecución';
      const c1 = updated.characters[0];
      const c2 = updated.characters[1];
      const loc = updated.universe.locations[2]?.name || updated.universe.name;
      const idsBoth = [c1?.id, c2?.id].filter((x): x is string => Boolean(x));

      const templates: Omit<CanvasFrame, 'id' | 'order'>[] = [
        {
          sequence: seq,
          title: 'La alerta súbita',
          shotType: 'Primer plano rápido',
          imageDescription: `${c1?.name || 'Protagonista'} gira al oír pasos cruzando ${loc}.`,
          imagePrompt: applyCharacterLockToPrompt(`Dynamic cinematic close-up, tense night pursuit start in ${loc}, wet stone reflections, rim lighting, no text`, c1 ? [c1.id] : [], updated.characters),
          characterIds: c1 ? [c1.id] : [],
          dialogue: `${c2?.name || 'Aliado'}: "¡Corre ahora, nos descubrieron!"`,
          voice: c2?.lock?.voice || 'Urgente y agitado',
          music: 'Percusión rápida de persecución',
          sfx: 'Pasos veloces y golpe seco',
          subtitles: '¡Corre ahora, nos descubrieron!',
          durationSec: 4,
          status: 'pendiente',
          paletteIndex: 0,
        },
        {
          sequence: seq,
          title: 'Carrera entre sombras',
          shotType: 'Plano secuencia lateral',
          imageDescription: 'Corren por un callejón estrecho mientras los faroles dibujan estelas de luz.',
          imagePrompt: applyCharacterLockToPrompt('Action tracking wide shot running through narrow foggy stone alley at night, amber lanterns streaking with motion blur, no text', idsBoth, updated.characters),
          characterIds: idsBoth,
          dialogue: `${c1?.name || 'Protagonista'}: "¡Por el puente antes de que cierren!"`,
          voice: c1?.lock?.voice || 'Sin aliento',
          music: 'Cuerdas aceleradas y tambores',
          sfx: 'Salpicaduras y respiración agitada',
          subtitles: '¡Por el puente antes de que cierren!',
          durationSec: 5,
          status: 'pendiente',
          paletteIndex: 1,
        },
        {
          sequence: seq,
          title: 'El callejón sin salida',
          shotType: 'Plano contrapicado',
          imageDescription: 'Un muro alto iluminado por una sola lámpara bloquea el paso.',
          imagePrompt: applyCharacterLockToPrompt('Dramatic low angle shot of wet stone dead-end archway with advancing shadows in warm fog, suspense cinema still, no text', idsBoth, updated.characters),
          characterIds: idsBoth,
          dialogue: `${c2?.name || 'Aliado'}: "Solo queda saltar… ¿confías en mí?"`,
          voice: c2?.lock?.voice || 'Decidido',
          music: 'Corte breve a silencio + pulso grave',
          sfx: 'Viento fuerte y ecos metálicos',
          subtitles: 'Solo queda saltar… ¿confías en mí?',
          durationSec: 5,
          status: 'pendiente',
          paletteIndex: 2,
        },
        {
          sequence: seq,
          title: 'El escape al límite',
          shotType: 'Plano abierto de suspenso',
          imageDescription: 'Se ocultan bajo el arco mientras los perseguidores cruzan la niebla.',
          imagePrompt: applyCharacterLockToPrompt('Moody high angle cinematic shot hiding beneath stone archway overlooking pursuers with warm lanterns passing in thick mist, no text', idsBoth, updated.characters),
          characterIds: idsBoth,
          dialogue: 'Narrador: "Ganaron un minuto… pero perdieron una pista."',
          voice: 'Narrador · tenso',
          music: 'Descenso tenso con cuerdas bajas',
          sfx: 'Respiración contenida',
          subtitles: 'Ganaron un minuto… pero perdieron una pista.',
          durationSec: 6,
          status: 'pendiente',
          paletteIndex: 3,
        },
      ];

      const newFrames: CanvasFrame[] = [];
      for (let i = 0; i < count; i++) {
        const t = templates[i % templates.length];
        newFrames.push({
          ...t,
          id: uid('fr'),
          order: startOrder + i,
          title: i < templates.length ? t.title : `${t.title} · Parte ${Math.floor(i / templates.length) + 1}`,
        });
      }

      updated.frames.push(...personalizeNewFrames(newFrames));
      updated.memory.unshift({
        id: uid('mem'),
        category: 'hecho',
        title: `Persecución en ${loc}`,
        detail: `Se crearon ${count} cuadros conectados de persecución.`,
        source: 'NEXO MIND',
      });
      plan.push(
        `Crear exactamente ${count} cuadro${count === 1 ? '' : 's'} de persecución`,
        'Aplicar NEXO CHARACTER LOCK a los personajes presentes',
        'Registrar la escena en Memoria del Universo'
      );
      actions.push(`${count} cuadro${count === 1 ? '' : 's'} de persecución agregado${count === 1 ? '' : 's'} en NEXO INFINITY`);
      actions.push('Los cuadros existentes no fueron modificados');
      summary = `Agregué exactamente ${count} cuadro${count === 1 ? '' : 's'} nuevo${count === 1 ? '' : 's'} de persecución en NEXO INFINITY (total actual: ${updated.frames.length}). No modifiqué los cuadros existentes.`;
      targetSection = 'lienzo';
    } else {
      const activeChapter = updated.chapters[updated.chapters.length - 1] || {
        id: 'ch-temp',
        number: 1,
        title: 'Escena extendida',
        summary: updated.structure.desarrollo,
        scenes: [updated.structure.desarrollo],
        cliffhanger: 'La escena termina dejando una pregunta abierta.',
      };
      const newFrames = buildFramesFromStory(
        updated.title,
        updated.seed,
        updated.universe,
        updated.characters,
        updated.structure,
        activeChapter,
        count,
        startOrder,
        `Secuencia NEXO MIND (${count} ${count === 1 ? 'cuadro' : 'cuadros'})`
      );
      updated.frames.push(...personalizeNewFrames(newFrames));
      plan.push(
        `Crear exactamente ${count} cuadro${count === 1 ? '' : 's'} conectado${count === 1 ? '' : 's'}`,
        'Insertar prompts con NEXO CHARACTER LOCK en cada toma nueva',
        'Añadir al final de NEXO INFINITY sin modificar los existentes'
      );
      actions.push(`${count} cuadro${count === 1 ? '' : 's'} nuevo${count === 1 ? '' : 's'} agregado${count === 1 ? '' : 's'} en NEXO INFINITY`);
      actions.push('Los cuadros existentes no fueron modificados');
      summary = `Agregué exactamente ${count} cuadro${count === 1 ? '' : 's'} nuevo${count === 1 ? '' : 's'} en NEXO INFINITY (total actual: ${updated.frames.length}). No modifiqué los cuadros existentes.`;
      targetSection = 'lienzo';
    }
  } else if (intent.type === 'full_series') {
    plan.push(
      'Completar arcos hasta al menos 4 episodios con suspenso',
      'Crear 4 cuadros conectados por cada episodio nuevo',
      'Actualizar Memoria del Universo, 7 formatos y publicación'
    );
    const targetChapters = Math.max(updated.chapters.length, 4);
    const addedChapters: number[] = [];
    for (let i = updated.chapters.length; i < targetChapters; i++) {
      const n = i + 1;
      addedChapters.push(n);
      const titles = ['Ecos en la sombra', 'El secreto partido', 'La traición del alba', 'El último latido'];
      const newCh: ChapterData = {
        id: uid('ch'),
        number: n,
        title: titles[(n - 2) % titles.length] || `Episodio ${n}`,
        summary: `El conflicto en ${updated.universe.name} escala mientras ${updated.characters[0]?.name || 'la protagonista'} descubre el costo real de recordar.`,
        scenes: [
          `Gancho rápido retomando el final del episodio ${n - 1}.`,
          `Escena clave en ${updated.universe.locations[i % Math.max(1, updated.universe.locations.length)]?.name || updated.universe.name}.`,
          'Revelación emocional y giro final.',
        ],
        cliffhanger:
          n === targetChapters
            ? 'La temporada cierra con el triunfo aparente, pero una nueva puerta se abre en la última escena.'
            : 'Un aliado sorprende cambiando de postura justo antes del corte final.',
      };
      updated.chapters.push(newCh);
      const extraFrames = buildFramesFromStory(
        updated.title,
        updated.seed,
        updated.universe,
        updated.characters,
        updated.structure,
        newCh,
        4,
        updated.frames.length + 1,
        `Episodio ${n}`
      );
      updated.frames.push(...personalizeNewFrames(extraFrames));
      updated.memory.unshift({
        id: uid('mem'),
        category: 'decision',
        title: `Giro de Episodio ${n}: ${newCh.title}`,
        detail: newCh.cliffhanger,
        source: 'NEXO MIND',
      });
    }
    updated.formats = buildFormatsFromProjectData(
      updated.title,
      updated.seed,
      updated.universe,
      updated.characters,
      updated.structure,
      updated.chapters
    );
    updated.publish = buildPublishData(updated.title, updated.subtitle, updated.seed.genres, updated.chapters[0]?.cliffhanger || '');
    const addedFramesCount = addedChapters.length * 4;
    actions.push(`${addedChapters.length} capítulo(s) nuevos creados (total: ${updated.chapters.length})`);
    actions.push(addedFramesCount > 0 ? `${addedFramesCount} cuadros nuevos agregados en NEXO INFINITY` : 'No agregué cuadros nuevos');
    actions.push('Memoria del Universo, 7 formatos y publicación sincronizados');
    summary = addedChapters.length
      ? `Completé la serie creando los episodios ${addedChapters.join(', ')} y agregando ${addedFramesCount} cuadros nuevos en NEXO INFINITY (total: ${updated.frames.length}).`
      : 'Tu serie ya contaba con 4+ episodios; sincronicé Memoria del Universo, formatos y publicación. No agregué cuadros nuevos.';
    targetSection = 'historia';
  } else if (intent.type === 'add_chapter') {
    const n = intent.chapterNumber;
    plan.push(
      `Redactar resumen, escenas y final con suspenso del Capítulo ${n}`,
      `Crear 4 cuadros conectados en NEXO INFINITY para el Capítulo ${n}`,
      'Guardar nuevo hecho en Memoria del Universo'
    );
    const newCh: ChapterData = {
      id: uid('ch'),
      number: n,
      title: n === 2 ? 'La puerta prohibida' : n === 3 ? 'La promesa rota' : `Capítulo ${n}: Nuevos ecos`,
      summary: `Después del episodio anterior, ${updated.characters[0]?.name || 'la protagonista'} avanza hacia el corazón del secreto en ${updated.universe.name}.`,
      scenes: [
        'Inicio directo retomando el suspenso previo.',
        `Conversación decisiva en ${updated.universe.locations[n % Math.max(1, updated.universe.locations.length)]?.name || updated.universe.name}.`,
        'Obstáculo inesperado y decisión arriesgada.',
      ],
      cliffhanger: 'Justo al abrir el acceso principal, alguien desde adentro los esperaba por su nombre.',
    };
    updated.chapters.push(newCh);
    const extraFrames = buildFramesFromStory(
      updated.title,
      updated.seed,
      updated.universe,
      updated.characters,
      updated.structure,
      newCh,
      4,
      updated.frames.length + 1,
      `Capítulo ${n}`
    );
    updated.frames.push(...personalizeNewFrames(extraFrames));
    updated.memory.unshift({
      id: uid('mem'),
      category: 'hecho',
      title: `Capítulo ${n}: ${newCh.title}`,
      detail: newCh.cliffhanger,
      source: 'NEXO MIND',
    });
    actions.push(`Capítulo ${n} «${newCh.title}» creado`);
    actions.push('4 cuadros nuevos agregados en NEXO INFINITY');
    summary = `Creé el Capítulo ${n} («${newCh.title}»), agregué 4 cuadros nuevos en NEXO INFINITY (total: ${updated.frames.length}) y actualicé Memoria del Universo.`;
    targetSection = 'historia';
  } else if (intent.type === 'convert_format') {
    plan.push(
      'Leer universo, personajes con CHARACTER LOCK y capítulos actuales',
      `Adaptar la historia al lenguaje propio de ${intent.label}`,
      'Sincronizar el resto de formatos'
    );
    updated.formats = buildFormatsFromProjectData(
      updated.title,
      updated.seed,
      updated.universe,
      updated.characters,
      updated.structure,
      updated.chapters
    );
    actions.push(`Formato ${intent.label} regenerado con coherencia total`);
    actions.push('No agregué cuadros nuevos');
    summary = `Adapté tu historia al formato ${intent.label} respetando tus personajes y universo actual. No agregué cuadros nuevos.`;
    targetSection = 'formatos';
    targetFormat = intent.format;
  } else if (intent.type === 'tone') {
    plan.push(`Cambiar tono narrativo a «${intent.toneName}»`, 'Reescribir adaptaciones de los 7 formatos');
    updated.seed = { ...updated.seed, tone: intent.tone };
    updated.subtitle = `Una historia con tono ${intent.toneName}.`;
    updated.formats = buildFormatsFromProjectData(updated.title, updated.seed, updated.universe, updated.characters, updated.structure, updated.chapters);
    actions.push(`Tono cambiado a «${intent.toneName}»`);
    actions.push('No agregué cuadros nuevos');
    summary = `Cambié el tono a «${intent.toneName}» y regeneré las adaptaciones de los 7 formatos. No agregué cuadros nuevos.`;
    targetSection = 'formatos';
  } else if (intent.type === 'publish') {
    plan.push('Generar títulos y descripciones por red social', 'Mantener aviso obligatorio de contenido generado con IA');
    updated.publish = buildPublishData(updated.title, updated.subtitle, updated.seed.genres, updated.chapters[0]?.cliffhanger || updated.structure.climax);
    actions.push('Textos actualizados para Facebook, TikTok y YouTube');
    actions.push('No agregué cuadros nuevos');
    summary = 'Actualicé las publicaciones listas para copiar con hashtags y aviso de transparencia IA. No agregué cuadros nuevos.';
    targetSection = 'publicar';
  }

  const isLargeOrder =
    intent.type === 'full_series' ||
    intent.type === 'add_chapter' ||
    intent.type === 'convert_format' ||
    (intent.type === 'add_frames' && intent.count >= 4);

  if (isLargeOrder && updated.qualityTotalEnabled !== false) {
    const qRes = runQualityLabAudit(updated, {
      autoFix: true,
      triggeredBy: `NEXO MIND · «${command.slice(0, 42)}»`,
    });
    updated.frames = qRes.updatedProject.frames;
    updated.qualityReport = qRes.report;
    actions.push(
      `NEXO QUALITY LAB revisó la entrega: ${qRes.report.overallScore}/100 (${qRes.report.autoFixedCount} corregido(s), ${qRes.report.pendingCount} pendiente(s))`
    );
    summary += ` Revisé la calidad escena por escena (${qRes.report.overallScore}/100). Revisa y pulsa «Aprobar entrega» en NEXO QUALITY LAB antes de darla por lista.`;
    targetSection = 'calidad';
  }

  if (autoSnapshotEnabled) {
    actions.push('Copia automática guardada en el historial de versiones');
  }

  const metrics: CommandExecutionMetrics = {
    module: routerInfo.commandModule,
    moduleLabel: routerInfo.moduleLabel,
    beforeFrames: beforeCounts.frames,
    afterFrames: updated.frames.length,
    beforeCharacters: beforeCounts.characters,
    afterCharacters: updated.characters.length,
    beforeChapters: beforeCounts.chapters,
    afterChapters: updated.chapters.length,
    beforeMemory: beforeCounts.memory,
    afterMemory: (updated.memory || []).length,
    modifiedFieldsSummary: preview?.fieldLabel || routerInfo.moduleLabel,
    untouchedModules: routerInfo.whatWillNotChange,
  };

  actions.push(
    `Comprobación real: cuadros ${metrics.beforeFrames} → ${metrics.afterFrames}, personajes ${metrics.beforeCharacters} → ${metrics.afterCharacters}, capítulos ${metrics.beforeChapters} → ${metrics.afterChapters}`
  );

  const message: DirectorMessage = {
    id: uid('dir'),
    timestamp: now,
    command,
    plan,
    summary,
    actions,
    targetSection,
    targetFormat,
    metrics,
  };
  updated.directorHistory = [message, ...updated.directorHistory];

  return { updatedProject: updated, message };
}
