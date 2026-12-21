import {
  LearnedLesson,
  LessonRuleType,
  NexoProject,
  ProjectSnapshot,
  TeachingCategory,
  TeachingPreference,
  UpdateFeatureFlag,
  UpdateProposal,
} from '../types';
import { uid } from '../lib/storyGenerator';

export const TEACHING_CATEGORIES: {
  id: TeachingCategory;
  label: string;
  hint: string;
  placeholderTitle: string;
  placeholderContent: string;
}[] = [
  {
    id: 'imagen',
    label: 'Descripción de imagen',
    hint: 'Cómo quieres que se vean tus escenas y prompts.',
    placeholderTitle: 'Ej: Iluminación cinematográfica',
    placeholderContent: 'Ej: Luz de faroles ámbar, sombras profundas, lluvia fina reflejada en piedra mojada, sin texto.',
  },
  {
    id: 'estilo',
    label: 'Estilo que me gusta',
    hint: 'Estética visual o narrativa preferida.',
    placeholderTitle: 'Ej: Anime oscuro elegante',
    placeholderContent: 'Ej: Estilo anime cinematográfico con colores azul profundo, violeta y acentos dorados.',
  },
  {
    id: 'voz',
    label: 'Voz preferida',
    hint: 'Tono o ritmo de las voces en tus cuadros.',
    placeholderTitle: 'Ej: Narrador cercano',
    placeholderContent: 'Ej: Voz grave, pausada, cálida y con mucha emoción en los silencios.',
  },
  {
    id: 'musica',
    label: 'Música preferida',
    hint: 'Ambiente sonoro favorito para tus historias.',
    placeholderTitle: 'Ej: Piano y violonchelo',
    placeholderContent: 'Ej: Piano melancólico acompañado de violonchelo suave en momentos clave.',
  },
  {
    id: 'regla',
    label: 'Regla preferida',
    hint: 'Instrucciones que NEXO debe respetar siempre.',
    placeholderTitle: 'Ej: Final con suspenso',
    placeholderContent: 'Ej: Termina cada capítulo o episodio dejando una pregunta abierta para el siguiente.',
  },
  {
    id: 'no_gusta',
    label: 'No me gusta',
    hint: 'Cosas que quieres evitar en tus planes y escenas.',
    placeholderTitle: 'Ej: Evitar humor fuera de tono',
    placeholderContent: 'Ej: No usar chistes infantiles ni música alegre en escenas tristes.',
  },
];

export const APP_CHANGELOG: {
  version: string;
  title: string;
  details: string[];
}[] = [
  {
    version: '1.6',
    title: 'Aprendizaje NEXO, Enséñale a NEXO y Actualizaciones',
    details: [
      'Registro editable de errores y lecciones aprendidas con botones «Bien hecho» y «Corregir» en NEXO MIND.',
      'Pantalla «Enséñale a NEXO» para guardar estilos, imágenes, voces, músicas, reglas y cosas que no te gustan.',
      'Auto-revisión antes de ejecutar cada plan de NEXO MIND avisando si alguna lección aplica o choca.',
      'Panel «Actualizaciones» con propuestas activables y copias de seguridad restaurables por proyecto.',
    ],
  },
  {
    version: '1.5',
    title: 'Biblioteca de Efectos (63 efectos gratis)',
    details: [
      '8 categorías integradas con vista previa animada local, buscador, filtros y favoritos.',
      'Aplicar a un cuadro, varios o todos, visible en Vista Video y registrado en Memoria del Universo.',
    ],
  },
  {
    version: '1.4',
    title: 'NEXO MIND corregido con plan previo',
    details: [
      'Órdenes de música, sonido, voz y subtítulos solo editan ese campo en cuadros existentes.',
      'Cantidad exacta al crear cuadros (nunca 10 por defecto) y preguntas claras ante órdenes ambiguas.',
    ],
  },
  {
    version: '1.3',
    title: 'Diseño oscuro cinematográfico azul, violeta y dorado',
    details: [
      'Portada de «El Último Recuerdo», líneas luminosas en NEXO INFINITY y Vista Video tipo sala de cine.',
      'Navegación cómoda en computadora, tablet y teléfono Android.',
    ],
  },
  {
    version: '1.2',
    title: 'Módulos completos del universo',
    details: [
      'NEXO CHARACTER LOCK, Memoria del Universo, NEXO FLOW y proyecto de ejemplo «El Último Recuerdo».',
    ],
  },
  {
    version: '1.0',
    title: 'Lanzamiento inicial de NexoVerse Studio',
    details: [
      '7 formatos narrativos, guardado automático sin conexión, exportación y guía para instalar como PWA.',
    ],
  },
];

export function createDefaultLessons(): LearnedLesson[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'lesson-default-music',
      createdAt: now,
      originalCommand: 'Ponle música triste a todos los cuadros',
      mistake: 'Agregar cuadros nuevos cuando la orden solo pedía cambiar música, sonido, voz o subtítulos.',
      correction: 'Cuando pida música, sonido, voz o subtítulos, modifica solo ese campo y nunca agregues cuadros nuevos.',
      ruleType: 'no_add_frames_on_music',
      triggerKeyword: 'música',
      active: true,
    },
    {
      id: 'lesson-default-count',
      createdAt: now,
      originalCommand: 'Agrega cuadros nuevos',
      mistake: 'Asumir 10 cuadros por defecto si no se indicaba cantidad.',
      correction: 'Si pido crear cuadros sin indicar la cantidad exacta, pregunta cuántos antes de agregar.',
      ruleType: 'always_ask_count',
      triggerKeyword: 'cuadros',
      active: true,
    },
  ];
}

export function createDefaultUpdateProposals(): UpdateProposal[] {
  return [
    {
      id: 'upd-strict-review',
      title: 'Auto-revisión estricta antes de ejecutar',
      area: 'automatización',
      description: 'NEXO MIND compara cada plan con tus lecciones y cosas que no te gustan antes de aplicar cambios.',
      benefit: 'Evita repetir errores y te avisa al instante si algo choca con tus gustos.',
      status: 'accepted',
      featureFlag: 'strict_self_review',
      activatedNote: 'Activa ahora mismo en NEXO MIND.',
    },
    {
      id: 'upd-auto-style',
      title: 'Aplicar tus estilos visuales a cada cuadro nuevo',
      area: 'módulo',
      description: 'Inyecta automáticamente tus descripciones de imagen y estilo enseñados en «Enséñale a NEXO» dentro de los prompts de nuevos cuadros.',
      benefit: 'Ahorra tiempo y mantiene el mismo estilo en toda tu historia.',
      status: 'accepted',
      featureFlag: 'auto_apply_style_to_prompts',
      activatedNote: 'Activa al crear cuadros nuevos en NEXO MIND.',
    },
    {
      id: 'upd-auto-music',
      title: 'Música y voz preferida en cuadros nuevos',
      area: 'efectos',
      description: 'Cuando agregas cuadros nuevos, usa automáticamente tu música y voz favoritas guardadas en «Enséñale a NEXO».',
      benefit: 'Todos tus nuevos episodios nacen con tu firma sonora.',
      status: 'pending',
      featureFlag: 'auto_music_from_preferences',
      activatedNote: 'Se activa en cuanto la aceptes.',
    },
    {
      id: 'upd-auto-snapshot',
      title: 'Copia automática antes de cambios grandes de NEXO MIND',
      area: 'automatización',
      description: 'Guarda una versión restaurable del proyecto justo antes de ejecutar cualquier plan de NEXO MIND.',
      benefit: 'Puedes volver atrás en un toque si el resultado no te convenció.',
      status: 'accepted',
      featureFlag: 'auto_snapshot_before_mind',
      activatedNote: 'Activa en el Historial de versiones del proyecto.',
    },
    {
      id: 'upd-director-tips',
      title: 'Recordatorios inteligentes de tus lecciones en NEXO MIND',
      area: 'módulo',
      description: 'Muestra un resumen discreto con cuántas lecciones y gustos están activos mientras escribes órdenes.',
      benefit: 'Siempre sabes qué está aplicando NEXO dentro de tu proyecto.',
      status: 'accepted',
      featureFlag: 'show_director_tips',
      activatedNote: 'Visible ahora en NEXO MIND.',
    },
    {
      id: 'upd-manga-panel-pdf',
      title: 'Maquetador futuro de páginas de manga y cómic con viñetas',
      area: 'formatos',
      description: 'Propuesta futura para acomodar cuadros en páginas tipo manga/cómic con globos de diálogo exportables.',
      benefit: 'Facilitará imprimir o compartir capítulos ilustrados.',
      status: 'pending',
      activatedNote: 'Se guarda como actualización deseada para próximas versiones.',
    },
  ];
}

export function isFeatureEnabled(project: NexoProject, flag: UpdateFeatureFlag): boolean {
  const proposals = project.updateProposals || createDefaultUpdateProposals();
  return proposals.some((p) => p.featureFlag === flag && p.status === 'accepted');
}

function stripAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

export function inferLessonRuleType(
  mistake: string,
  correction: string
): { ruleType: LessonRuleType; triggerKeyword?: string } {
  const norm = stripAccents(`${mistake} ${correction}`);

  if (
    (norm.includes('musica') || norm.includes('sonido') || norm.includes('voz') || norm.includes('subtitulo')) &&
    (norm.includes('no agreg') || norm.includes('no cre') || norm.includes('nunca agreg') || norm.includes('solo cambi'))
  ) {
    return { ruleType: 'no_add_frames_on_music', triggerKeyword: 'música' };
  }

  if (norm.includes('cantidad') || norm.includes('cuantos') || norm.includes('no 10') || norm.includes('nunca 10')) {
    return { ruleType: 'always_ask_count', triggerKeyword: 'cuadros' };
  }

  const avoidMatch = norm.match(/(?:no uses|no pongas|evita|no quiero|sin usar|no agregues)\s+(?:el\s+|la\s+|los\s+|las\s+)?([a-z0-9]{3,20})/);
  if (avoidMatch) {
    return { ruleType: 'avoid_phrase', triggerKeyword: avoidMatch[1] };
  }

  const prefMatch = norm.match(/(?:siempre usa|prefiero|usa siempre|pon siempre)\s+(?:el\s+|la\s+|los\s+|las\s+)?([a-z0-9]{3,20})/);
  if (prefMatch) {
    return { ruleType: 'prefer_effect', triggerKeyword: prefMatch[1] };
  }

  return { ruleType: 'custom' };
}

export function applyTeachingsToPrompt(
  prompt: string,
  teachings: TeachingPreference[] = []
): string {
  const styleItems = teachings.filter(
    (t) => t.active && (t.category === 'imagen' || t.category === 'estilo') && t.content.trim()
  );
  if (styleItems.length === 0) return prompt;
  const cleanBase = prompt.replace(/\s*\[NEXO ESTILO:[^\]]*\]/gi, '').trim();
  const snippet = styleItems
    .slice(0, 2)
    .map((t) => t.content.trim())
    .join('; ');
  return `${cleanBase} [NEXO ESTILO: ${snippet}]`;
}

export function getPreferredMusic(teachings: TeachingPreference[] = []): string | null {
  const found = teachings.find((t) => t.active && t.category === 'musica' && t.content.trim());
  return found ? found.content.trim() : null;
}

export function getPreferredVoice(teachings: TeachingPreference[] = []): string | null {
  const found = teachings.find((t) => t.active && t.category === 'voz' && t.content.trim());
  return found ? found.content.trim() : null;
}

export function createProjectSnapshot(
  project: NexoProject,
  label: string,
  reason: string
): ProjectSnapshot {
  const { snapshots: _omit, ...rest } = project;
  const cloned = JSON.parse(JSON.stringify(rest)) as Omit<NexoProject, 'snapshots'>;
  return {
    id: uid('snap'),
    createdAt: new Date().toISOString(),
    label: label.trim() || `Copia ${new Date().toLocaleDateString('es-ES')}`,
    reason,
    frameCount: cloned.frames?.length || 0,
    chapterCount: cloned.chapters?.length || 0,
    characterCount: cloned.characters?.length || 0,
    data: cloned,
  };
}
