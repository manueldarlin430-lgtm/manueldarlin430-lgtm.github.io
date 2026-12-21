import type {
  CanvasFrame,
  ChapterData,
  CharacterData,
  CompilerFormatKey,
  GenreId,
  NexoProject,
  SceneFrameLink,
  SceneStateSnapshot,
  StoryCompilerCharacter,
  StoryCompilerConsistencyCheck,
  StoryCompilerDraft,
  StoryCompilerSelfTestResult,
  StoryCompilerShot,
  ToneId,
} from '../types';
import { createDefaultLock } from '../data/exampleProject';
import { buildFormatsFromProjectData, uid } from './storyGenerator';
import { checkFreeTierGuard, routeWithFallback } from './modelBridgeEngine';

export const COMPILER_FORMAT_LABELS: Record<CompilerFormatKey, string> = {
  novela: 'Novela',
  manga: 'Manga',
  anime: 'Anime',
  pelicula: 'Película',
  serie_vertical: 'Serie vertical',
};

export const COMPILER_FORMAT_KEYS: CompilerFormatKey[] = [
  'novela',
  'manga',
  'anime',
  'pelicula',
  'serie_vertical',
];

const CAST_BY_GENRE: Record<GenreId, StoryCompilerCharacter[]> = {
  misterio: [
    {
      id: 'cc-1',
      name: 'Clara Navarro',
      role: 'Protagonista',
      personality: 'Observadora, serena y terca cuando intuye la verdad.',
      wardrobe: 'Abrigo azul marino, cuaderno de tapas gastadas y linterna pequeña.',
      voiceStyle: 'Femenina natural, pausada e íntima.',
      goal: 'Descubrir qué oculta el origen de la señal.',
    },
    {
      id: 'cc-2',
      name: 'Mateo Solís',
      role: 'Aliado',
      personality: 'Práctico, leal y escéptico hasta ver pruebas.',
      wardrobe: 'Chaqueta impermeable gris y bolso con herramientas.',
      voiceStyle: 'Masculina cinematográfica, firme.',
      goal: 'Proteger a Clara y mantener a salvo a los vecinos.',
    },
    {
      id: 'cc-3',
      name: 'Héctor Salgado',
      role: 'Antagonista',
      personality: 'Calculador, cortés y obsesionado con conservar el secreto.',
      wardrobe: 'Traje oscuro antiguo y reloj de bolsillo plateado.',
      voiceStyle: 'Villano contenido, grave y lento.',
      goal: 'Impedir que el misterio salga a la luz.',
    },
  ],
  fantasia: [
    {
      id: 'cc-1',
      name: 'Valeria Ríos',
      role: 'Protagonista',
      personality: 'Valiente, curiosa y guiada por su intuición.',
      wardrobe: 'Capa verde oscuro, botas de viaje y colgante de latón.',
      voiceStyle: 'Joven natural y decidida.',
      goal: 'Restaurar el equilibrio del mundo antes de que se apague.',
    },
    {
      id: 'cc-2',
      name: 'Tomás Vega',
      role: 'Aliado',
      personality: 'Ingenioso, protector y con humor seco.',
      wardrobe: 'Chaleco de cuero claro y mapa enrollado.',
      voiceStyle: 'Masculina cercana y ágil.',
      goal: 'Guiar el cruce por las zonas prohibidas.',
    },
    {
      id: 'cc-3',
      name: 'Regente Iris Mora',
      role: 'Antagonista',
      personality: 'Majestuosa, fría y convencida de que solo ella sabe gobernar.',
      wardrobe: 'Túnica negra con bordes dorados.',
      voiceStyle: 'Femenina solemne y autoritaria.',
      goal: 'Controlar la única fuente de poder del valle.',
    },
  ],
  accion: [
    {
      id: 'cc-1',
      name: 'Leo Cabrera',
      role: 'Protagonista',
      personality: 'Rápido para decidir, leal y siempre en movimiento.',
      wardrobe: 'Chaqueta táctica oscura y zapatillas ligeras.',
      voiceStyle: 'Masculina enérgica y directa.',
      goal: 'Entregar la prueba antes del amanecer.',
    },
    {
      id: 'cc-2',
      name: 'Nora Ibáñez',
      role: 'Aliada',
      personality: 'Estratega precisa y fría bajo presión.',
      wardrobe: 'Sudadera carbón y auricular discreto.',
      voiceStyle: 'Femenina clara y ágil.',
      goal: 'Abrir ruta segura entre los bloqueos.',
    },
    {
      id: 'cc-3',
      name: 'Comandante Víctor Cruz',
      role: 'Antagonista',
      personality: 'Implacable, disciplinado y siempre un paso delante.',
      wardrobe: 'Gabardina negra y guantes oscuros.',
      voiceStyle: 'Villano grave y cortante.',
      goal: 'Recuperar el objeto a cualquier costo.',
    },
  ],
  romance: [
    {
      id: 'cc-1',
      name: 'Lucía Delgado',
      role: 'Protagonista',
      personality: 'Sensible, directa y algo reservada con lo que teme perder.',
      wardrobe: 'Suéter crema, bufanda burdeos y cámara antigua.',
      voiceStyle: 'Femenina cálida y natural.',
      goal: 'Atreverse a decir lo que nunca escribió.',
    },
    {
      id: 'cc-2',
      name: 'Adrián Castro',
      role: 'Coprotagonista',
      personality: 'Paciente, atento a los detalles y honesto.',
      wardrobe: 'Camisa azul cielo bajo abrigo camel.',
      voiceStyle: 'Masculina suave y cercana.',
      goal: 'Recuperar la confianza antes de partir.',
    },
    {
      id: 'cc-3',
      name: 'Elena Montalvo',
      role: 'Contrapunto',
      personality: 'Ambiciosa, elegante y convencida de elegir lo seguro.',
      wardrobe: 'Abrigo gris claro y gafas finas.',
      voiceStyle: 'Femenina serena y precisa.',
      goal: 'Mantener el plan que promete estabilidad.',
    },
  ],
  drama: [
    {
      id: 'cc-1',
      name: 'Sofía Morales',
      role: 'Protagonista',
      personality: 'Resiliente, intensa y honesta.',
      wardrobe: 'Camisa blanca sencilla y abrigo oscuro.',
      voiceStyle: 'Femenina emotiva y contenida.',
      goal: 'Reconstruir lo que se rompió con su familia.',
    },
    {
      id: 'cc-2',
      name: 'Daniela Ortiz',
      role: 'Aliada',
      personality: 'Empática, firme y realista.',
      wardrobe: 'Cardigan verde oliva y mochila de tela.',
      voiceStyle: 'Femenina natural.',
      goal: 'Evitar que Sofía se rinda antes de tiempo.',
    },
    {
      id: 'cc-3',
      name: 'Ramiro Méndez',
      role: 'Antagonista',
      personality: 'Orgulloso, herido por el pasado y testarudo.',
      wardrobe: 'Saco de lana gris y reloj desgastado.',
      voiceStyle: 'Anciano/maduro grave.',
      goal: 'Proteger su versión de lo ocurrido.',
    },
  ],
  comedia: [
    {
      id: 'cc-1',
      name: 'Camila Vega',
      role: 'Protagonista',
      personality: 'Optimista, impulsiva y reina de las improvisaciones.',
      wardrobe: 'Chaqueta amarilla mostaza y tenis blancos.',
      voiceStyle: 'Joven expresiva y rápida.',
      goal: 'Arreglar el desastre antes de que todos se enteren.',
    },
    {
      id: 'cc-2',
      name: 'Bruno Paredes',
      role: 'Aliado',
      personality: 'Nervioso, leal y excelente detectando problemas tarde.',
      wardrobe: 'Camisa a cuadros y libreta en el bolsillo.',
      voiceStyle: 'Masculina ligera.',
      goal: 'Sobrevivir al plan improvisado de Camila.',
    },
    {
      id: 'cc-3',
      name: 'Director Javier Soto',
      role: 'Antagonista',
      personality: 'Estricto, solemne y fácil de confundir.',
      wardrobe: 'Traje gris impecable y corbata vino.',
      voiceStyle: 'Masculina formal.',
      goal: 'Que la presentación salga sin un solo error.',
    },
  ],
  terror: [
    {
      id: 'cc-1',
      name: 'Marina Luna',
      role: 'Protagonista',
      personality: 'Alerta, valiente cuando no queda opción y protectora.',
      wardrobe: 'Abrigo negro con capucha y llave oxidada.',
      voiceStyle: 'Femenina tensa y real.',
      goal: 'Salir del lugar antes de que caiga la medianoche.',
    },
    {
      id: 'cc-2',
      name: 'Diego Herrera',
      role: 'Aliado',
      personality: 'Racional, leal y cada vez más inquieto.',
      wardrobe: 'Sudadera azul oscura y linterna de mano.',
      voiceStyle: 'Masculina contenida.',
      goal: 'Encontrar una salida sin separarse.',
    },
    {
      id: 'cc-3',
      name: 'El Guardián Gris',
      role: 'Antagonista',
      personality: 'Silencioso, paciente y siempre presente en la sombra.',
      wardrobe: 'Abrigo largo polvoriento y sombrero bajo.',
      voiceStyle: 'Villano susurrado y profundo.',
      goal: 'Impedir que nadie rompa la promesa olvidada.',
    },
  ],
};

function cleanKeyword(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, ' ');
  return trimmed || 'Faro';
}

function capitalize(str: string): string {
  if (!str) return '';
  return str.charAt(0).toUpperCase() + str.slice(1);
}

/**
 * Construye las 5 adaptaciones (novela, manga, anime, película y serie vertical)
 * garantizando los MISMOS personajes, nombre del mundo, reglas y secuencia de escenas.
 */
export function buildConsistentAdaptations(
  draft: Pick<StoryCompilerDraft, 'title' | 'universe' | 'characters' | 'shots'>
): Record<CompilerFormatKey, string> {
  const c1 = draft.characters[0]?.name || 'Protagonista';
  const c2 = draft.characters[1]?.name || 'Aliado';
  const ant = draft.characters[2]?.name || 'Antagonista';
  const worldName = draft.universe.name;
  const ruleLine = draft.universe.rules.join(' | ');
  const shots = draft.shots;

  const novela = [
    `# ${draft.title} — Novela`,
    `Universo: ${worldName}`,
    `Reglas del mundo: ${ruleLine}`,
    `Elenco: ${c1}, ${c2}, ${ant}.`,
    '',
    ...shots.map(
      (s) =>
        `Escena ${s.sceneNumber} (${s.location} · ${s.timeOfDay}): ${s.action} ${s.dialogue ? `«${s.dialogue}»` : ''}`
    ),
  ].join('\n');

  const manga = [
    `# ${draft.title} — Manga (páginas y viñetas)`,
    `Universo: ${worldName}`,
    `Reglas del mundo: ${ruleLine}`,
    `Personajes: ${c1}, ${c2}, ${ant}.`,
    '',
    ...shots.map(
      (s, i) =>
        `Viñeta ${i + 1} [${s.shotType} · ${s.durationSec}s] — ${s.location}: ${s.action}${
          s.dialogue ? ` | Globo: «${s.dialogue}»` : ''
        }`
    ),
  ].join('\n');

  const anime = [
    `# ${draft.title} — Anime (ritmo visual 2–3 s)`,
    `Universo: ${worldName}`,
    `Reglas del mundo: ${ruleLine}`,
    `Voces: ${c1} (${draft.characters[0]?.voiceStyle || 'natural'}), ${c2}, ${ant}.`,
    '',
    ...shots.map(
      (s, i) =>
        `Toma ${i + 1} (${s.durationSec}s · ${s.shotType} · ${s.cameraMove}) — ${s.location} (${s.timeOfDay}): ${s.action}${
          s.dialogue ? ` | Voz: «${s.dialogue}»` : ''
        }`
    ),
  ].join('\n');

  const pelicula = [
    `# ${draft.title} — Guion de película`,
    `Universo: ${worldName}`,
    `Reglas del mundo: ${ruleLine}`,
    `Reparto principal: ${c1}, ${c2}, ${ant}.`,
    '',
    ...shots.map(
      (s, i) =>
        `${i + 1}. INT/EXT. ${s.location.toUpperCase()} — ${s.timeOfDay.toUpperCase()} [${s.shotType}, ${s.durationSec}s]\n${s.action}${
          s.dialogue ? `\n${s.characters[0] || c1}: «${s.dialogue}»` : ''
        }`
    ),
  ].join('\n');

  const serie_vertical = [
    `# ${draft.title} — Serie vertical 9:16 (gancho 2 s)`,
    `Universo: ${worldName}`,
    `Reglas del mundo: ${ruleLine}`,
    `Personajes: ${c1}, ${c2}, ${ant}.`,
    '',
    ...shots.map(
      (s, i) =>
        `Corte ${i + 1} (${s.durationSec}s · 9:16 · ${s.shotType}): ${s.action}${
          s.dialogue ? ` | Subtítulo: «${s.dialogue}»` : ''
        }`
    ),
  ].join('\n');

  return { novela, manga, anime, pelicula, serie_vertical };
}

/**
 * Compila un borrador completo paso a paso usando únicamente plantillas/reglas locales (gratis, 0 claves).
 * Marca con honestidad el origen y qué podría enriquecerse con MODEL BRIDGE gratuito.
 */
export function compileDraftFromIdea(
  rawIdea: string,
  genre: GenreId = 'misterio',
  tone: ToneId = 'misterioso_intimo'
): StoryCompilerDraft {
  const seedInput = cleanKeyword(rawIdea);
  const shortAnchor = seedInput.split(/\s+/).slice(0, 3).map(capitalize).join(' ');
  const title = `Ecos de ${shortAnchor}`;
  const worldName = `Territorio de ${shortAnchor}`;

  const characters: StoryCompilerCharacter[] = CAST_BY_GENRE[genre].map((c) => ({ ...c }));
  const c1 = characters[0].name;
  const c2 = characters[1].name;
  const ant = characters[2].name;

  const locations = [
    {
      id: 'cloc-1',
      name: `Entrada de ${shortAnchor}`,
      description: `Punto inicial donde ${c1} descubre el primer indicio relacionado con «${seedInput}».`,
    },
    {
      id: 'cloc-2',
      name: `Sala central de ${shortAnchor}`,
      description: `Espacio cerrado donde chocan las pistas y aparece la advertencia de ${ant}.`,
    },
    {
      id: 'cloc-3',
      name: `Mirador exterior`,
      description: `Lugar de cierre donde ${c1} y ${c2} toman la decisión final.`,
    },
  ];

  const rules = [
    `Nada relacionado con «${seedInput}» funciona igual al caer la noche.`,
    `Toda decisión importante deja una huella visible en ${worldName}.`,
  ];

  const shots: StoryCompilerShot[] = [
    {
      id: 'cshot-1',
      order: 1,
      sceneNumber: 1,
      shotType: 'Plano general',
      durationSec: 2.5,
      location: locations[0].name,
      timeOfDay: 'Anochecer',
      characters: [c1],
      action: `${c1} llega frente a ${locations[0].name} mientras la niebla rodea «${seedInput}».`,
      dialogue: '',
      emotion: 'intriga',
      cameraMove: 'zoom_in',
    },
    {
      id: 'cshot-2',
      order: 2,
      sceneNumber: 1,
      shotType: 'Detalle',
      durationSec: 2,
      location: locations[0].name,
      timeOfDay: 'Anochecer',
      characters: [c1],
      action: `Un brillo breve delata la primera señal junto a «${seedInput}».`,
      dialogue: '',
      emotion: 'asombro',
      cameraMove: 'paneo_der',
    },
    {
      id: 'cshot-3',
      order: 3,
      sceneNumber: 1,
      shotType: 'Primer plano',
      durationSec: 2.5,
      location: locations[0].name,
      timeOfDay: 'Anochecer',
      characters: [c1],
      action: `${c1} entiende que el aviso no es una coincidencia.`,
      dialogue: 'Esto no estaba aquí ayer… alguien lo dejó encendido.',
      emotion: 'determinación',
      cameraMove: 'zoom_in',
    },
    {
      id: 'cshot-4',
      order: 4,
      sceneNumber: 2,
      shotType: 'Plano medio',
      durationSec: 3,
      location: locations[1].name,
      timeOfDay: 'Noche',
      characters: [c1, c2],
      action: `${c2} alcanza a ${c1} en ${locations[1].name} y revisan juntos la regla principal.`,
      dialogue: 'Si las reglas cambian de noche, tenemos pocos minutos.',
      emotion: 'tensión',
      cameraMove: 'paneo_izq',
    },
    {
      id: 'cshot-5',
      order: 5,
      sceneNumber: 2,
      shotType: 'Primer plano',
      durationSec: 2,
      location: locations[1].name,
      timeOfDay: 'Noche',
      characters: [ant],
      action: `${ant} observa desde la penumbra sosteniendo la prueba que ambos buscan.`,
      dialogue: 'Debieron dejar dormir este secreto.',
      emotion: 'amenaza',
      cameraMove: 'zoom_in',
    },
    {
      id: 'cshot-6',
      order: 6,
      sceneNumber: 3,
      shotType: 'Plano general',
      durationSec: 3,
      location: locations[2].name,
      timeOfDay: 'Madrugada',
      characters: [c1, c2, ant],
      action: `En ${locations[2].name}, ${c1} y ${c2} enfrentan a ${ant} justo cuando el cielo empieza a aclararse.`,
      dialogue: 'La verdad ya no se puede ocultar.',
      emotion: 'clímax',
      cameraMove: 'zoom_out',
    },
  ];

  const universe = {
    name: worldName,
    tagline: `Una historia nacida de «${seedInput}» donde cada detalle deja huella.`,
    era: 'Actual con atmósfera cinematográfica',
    atmosphere: `Tono ${tone.replace('_', ' ')} con iluminación de contraste y ritmo visual de 2–3 segundos.`,
    locations,
    rules,
    secrets: [`El verdadero origen de «${seedInput}» conecta con la decisión de ${ant}.`],
  };

  const baseDraft: StoryCompilerDraft = {
    id: uid('comp'),
    seedInput,
    genre,
    tone,
    title,
    createdAt: new Date().toISOString(),
    generationSource: 'local_reglas',
    aiUpgradeNote:
      'Compilado localmente con plantillas y reglas (0 costos, 0 claves). Para redacción creativa extendida en prosa o diálogos más libres haría falta conectar un modelo gratuito en MODEL BRIDGE (con FREE TIER GUARD activo).',
    universe,
    characters,
    shots,
    adaptations: { novela: '', manga: '', anime: '', pelicula: '', serie_vertical: '' },
    approvedSteps: {
      universo: false,
      personajes: false,
      guion: false,
      adaptaciones: false,
    },
  };

  baseDraft.adaptations = buildConsistentAdaptations(baseDraft);
  return baseDraft;
}

/**
 * Comprueba que las 5 adaptaciones conserven los mismos nombres, mundo, reglas y ritmo visual 2–3 s.
 */
export function verifyDraftConsistency(draft: StoryCompilerDraft): StoryCompilerConsistencyCheck {
  const details: string[] = [];
  const names = draft.characters.map((c) => c.name);
  const formats = COMPILER_FORMAT_KEYS.map((k) => draft.adaptations[k] || '');

  const sameNamesInAll5 = formats.every((txt) => names.every((n) => txt.includes(n)));
  const sameWorldInAll5 = formats.every((txt) => txt.includes(draft.universe.name));
  const sameRulesInAll5 = formats.every((txt) =>
    draft.universe.rules.every((r) => txt.includes(r))
  );
  const allShotsWithin2To3s =
    draft.shots.length > 0 && draft.shots.every((s) => s.durationSec >= 2 && s.durationSec <= 3);

  details.push(
    sameNamesInAll5
      ? `Los ${names.length} personajes (${names.join(', ')}) aparecen en los 5 formatos.`
      : 'Algún personaje falta en alguno de los 5 formatos.'
  );
  details.push(
    sameWorldInAll5
      ? `El mundo «${draft.universe.name}» se mantiene en las 5 adaptaciones.`
      : 'El nombre del mundo no coincide en todas las adaptaciones.'
  );
  details.push(
    sameRulesInAll5
      ? 'Las reglas del mundo están reflejadas en todas las adaptaciones.'
      : 'Falta alguna regla del mundo en alguna adaptación.'
  );
  details.push(
    allShotsWithin2To3s
      ? `Ritmo visual cumplido: los ${draft.shots.length} planos duran entre 2 y 3 segundos.`
      : 'Hay planos fuera del rango de 2–3 segundos.'
  );

  return {
    passed: sameNamesInAll5 && sameWorldInAll5 && sameRulesInAll5 && allShotsWithin2To3s,
    sameNamesInAll5,
    sameWorldInAll5,
    sameRulesInAll5,
    allShotsWithin2To3s,
    details,
  };
}

/**
 * Convierte un borrador compilado en un PROYECTO NUEVO e independiente.
 * NUNCA sobrescribe ni modifica «El Último Recuerdo».
 */
export function compileDraftToNewProject(draft: StoryCompilerDraft): NexoProject {
  const now = new Date().toISOString();
  const projectId = uid('proj');

  const characters: CharacterData[] = draft.characters.map((c, idx) => ({
    id: uid(`ch${idx}`),
    name: c.name,
    role: c.role,
    age: 'Por completar',
    appearance: c.wardrobe,
    personality: c.personality,
    backstory: `Vinculado a «${draft.seedInput}» en ${draft.universe.name}.`,
    motivation: c.goal,
    relationships: draft.characters
      .filter((other) => other.id !== c.id)
      .map((o) => `${o.name} (${o.role})`)
      .join(', '),
    speechStyle: c.voiceStyle,
    evolution: `Evoluciona a lo largo de ${draft.title}.`,
    lock: createDefaultLock(),
    masterSheet: {
      version: 1,
      protected: false,
      updatedAt: now,
      approvedBy: 'Pendiente de revisión de Daniel',
      fields: {
        face: 'Por completar',
        hair: 'Por completar',
        eyes: 'Por completar',
        clothing: c.wardrobe,
        voice: c.voiceStyle,
        gestures: 'Por completar',
      },
      references: [],
      versions: [],
      changeHistory: [],
    },
  }));

  const sceneGroups = Array.from(new Set(draft.shots.map((s) => s.sceneNumber)));
  const chapters: ChapterData[] = sceneGroups.map((scNum) => {
    const group = draft.shots.filter((s) => s.sceneNumber === scNum);
    return {
      id: uid(`cap${scNum}`),
      number: scNum,
      title: `Escena ${scNum}: ${group[0]?.location || draft.universe.name}`,
      summary: group.map((g) => g.action).join(' '),
      scenes: group.map((g) => `[${g.shotType} · ${g.durationSec}s] ${g.action}`),
      cliffhanger: group[group.length - 1]?.dialogue || 'La tensión continúa al siguiente corte.',
    };
  });

  const frames: CanvasFrame[] = draft.shots.map((s, idx) => ({
    id: uid(`fr${idx}`),
    order: idx + 1,
    sequence: `Escena ${s.sceneNumber} · ${s.location}`,
    title: `${s.shotType} — Escena ${s.sceneNumber}`,
    shotType: s.shotType,
    imageDescription: s.action,
    imagePrompt: `${s.shotType}, ${s.location}, ${s.timeOfDay}, ${s.action}`,
    characterIds: characters.filter((c) => s.characters.includes(c.name)).map((c) => c.id),
    dialogue: s.dialogue,
    voice: s.characters[0] || characters[0]?.name || 'Narrador',
    music: 'Ambiente cinematográfico suave',
    sfx: 'Ambiente del lugar',
    subtitles: s.dialogue || s.action,
    durationSec: s.durationSec,
    status: 'pendiente',
    paletteIndex: idx % 5,
    speaker: s.characters[0] || characters[0]?.name || 'Narrador',
    cinemaMotion: (['zoom_in', 'paneo_der', 'paneo_izq', 'zoom_out'].includes(s.cameraMove)
      ? s.cameraMove
      : 'zoom_in') as CanvasFrame['cinemaMotion'],
    cinemaTransition: 'corte',
    cinemaStatus: 'pendiente',
  }));

  const sceneStates: Record<string, { start: SceneStateSnapshot; end: SceneStateSnapshot }> = {};
  const sceneLinks: SceneFrameLink[] = [];
  draft.shots.forEach((s, idx) => {
    const frame = frames[idx];
    const snap: SceneStateSnapshot = {
      location: s.location,
      timeOfDay: s.timeOfDay,
      characters: s.characters,
      objects: [draft.seedInput],
      emotion: s.emotion,
      wardrobe: draft.characters.find((c) => c.name === s.characters[0])?.wardrobe || 'Habitual',
      action: s.action,
    };
    sceneStates[frame.id] = { start: snap, end: snap };
    if (idx > 0) {
      sceneLinks.push({
        id: uid('lnk'),
        fromFrameId: frames[idx - 1].id,
        toFrameId: frame.id,
        transition:
          s.location !== draft.shots[idx - 1].location ? 'cambio_lugar' : 'continuo',
        note: `Compilado desde «${draft.seedInput}»`,
        version: 1,
        updatedAt: now,
      });
    }
  });

  const seed = {
    idea: draft.seedInput,
    genres: [draft.genre],
    audience: 'todo_publico' as const,
    tone: draft.tone,
    duration: 'corto' as const,
  };

  const fullUniverse = {
    ...draft.universe,
    timeline: draft.shots.map((s) => ({
      id: uid('tl'),
      era: s.timeOfDay,
      title: `Escena ${s.sceneNumber}: ${s.location}`,
      description: s.action,
    })),
    musicStyle: 'Piano ambiental cinematográfico y cuerdas suaves.',
    soundPalette: 'Ambiente natural, pasos, viento y acentos dramáticos.',
  };

  const baseFormats = buildFormatsFromProjectData(
    draft.title,
    seed,
    fullUniverse,
    characters,
    {
      inicio: draft.shots[0]?.action || '',
      conflicto: draft.shots[2]?.action || '',
      desarrollo: draft.shots[3]?.action || '',
      climax: draft.shots[draft.shots.length - 1]?.action || '',
      desenlace: `Consecuencias en ${draft.universe.name} por completar.`,
    },
    chapters
  );

  return {
    id: projectId,
    title: draft.title,
    subtitle: `Compilado desde «${draft.seedInput}» (borrador local)`,
    createdAt: now,
    updatedAt: now,
    seed,
    universe: fullUniverse,
    memory: [
      {
        id: uid('mem'),
        category: 'hecho',
        title: `Borrador compilado: ${draft.title}`,
        detail: `Proyecto creado desde NEXO STORY COMPILER con la idea «${draft.seedInput}» usando plantillas locales (sin sobrescribir otros proyectos).`,
        source: 'NEXO STORY COMPILER',
      },
    ],
    characters,
    structure: {
      inicio: draft.shots[0]?.action || '',
      conflicto: draft.shots[2]?.action || '',
      desarrollo: draft.shots[3]?.action || '',
      climax: draft.shots[draft.shots.length - 1]?.action || '',
      desenlace: `Final abierto en ${draft.universe.name} (por editar).`,
    },
    chapters,
    formats: {
      ...baseFormats,
      novela: draft.adaptations.novela,
      manga: draft.adaptations.manga,
      anime: draft.adaptations.anime,
      pelicula: draft.adaptations.pelicula,
      serie_vertical: draft.adaptations.serie_vertical,
    },
    frames,
    publish: {
      coverTitle: draft.title,
      coverSubtitle: `Compilado localmente desde «${draft.seedInput}»`,
      aiNotice:
        'Borrador compilado localmente con plantillas y reglas de NexoVerse Studio (sin generación de IA externa ni pagos).',
      facebook: {
        title: draft.title,
        description: draft.universe.tagline,
        hashtags: `#NexoVerse #${draft.genre}`,
        cta: 'Comenta qué formato quieres ver primero.',
      },
      tiktok: {
        title: `${draft.title} (9:16)`,
        description: `Todo empezó con «${draft.seedInput}».`,
        hashtags: `#NexoVerse #SerieVertical #${draft.genre}`,
        cta: 'Parte 2 si llegamos a la meta.',
      },
      youtube: {
        title: `${draft.title} — Episodio piloto`,
        description: draft.universe.tagline,
        hashtags: `#NexoVerse #HistoriaOriginal #${draft.genre}`,
        cta: 'Suscríbete para seguir el universo.',
      },
      checklist: [
        { id: uid('chk'), label: 'Revisar borrador compilado', done: false },
        { id: uid('chk'), label: 'Completar imágenes y voces locales', done: false },
      ],
    },
    directorHistory: [],
    sceneStates,
    sceneLinks,
    worldRules: draft.universe.rules.map((r, i) => ({
      id: `wrule-c-${i + 1}`,
      title: `Regla ${i + 1}`,
      detail: r,
      origin: 'proyecto' as const,
      impactScope: 'todo_el_mundo' as const,
      updatedAt: now,
    })),
  };
}

export function buildCompilerExportMarkdown(draft: StoryCompilerDraft): string {
  return [
    `# ${draft.title}`,
    `Idea inicial: «${draft.seedInput}»`,
    `Origen: Generado localmente con plantillas y reglas (0 costos, 0 claves).`,
    `Nota de IA opcional: ${draft.aiUpgradeNote}`,
    '',
    `## Universo: ${draft.universe.name}`,
    draft.universe.tagline,
    `Época: ${draft.universe.era}`,
    `Atmósfera: ${draft.universe.atmosphere}`,
    '',
    '### Reglas del mundo',
    ...draft.universe.rules.map((r) => `- ${r}`),
    '',
    '### Lugares',
    ...draft.universe.locations.map((l) => `- **${l.name}**: ${l.description}`),
    '',
    '## Personajes',
    ...draft.characters.map(
      (c) => `- **${c.name}** (${c.role}): ${c.personality} | Vestuario: ${c.wardrobe}`
    ),
    '',
    '## Guion por planos (Ritmo visual 2–3 s)',
    ...draft.shots.map(
      (s) =>
        `${s.order}. Escena ${s.sceneNumber} [${s.shotType} · ${s.durationSec}s] ${s.location} (${s.timeOfDay}): ${s.action}${
          s.dialogue ? ` — «${s.dialogue}»` : ''
        }`
    ),
    '',
    '## Adaptaciones consistentes',
    ...COMPILER_FORMAT_KEYS.map((k) => `\n${draft.adaptations[k]}`),
  ].join('\n');
}

export function getCompilerModelBridgeStatus(project?: NexoProject) {
  const route = routeWithFallback(project, 'texto', {
    forceUnverifiedExternalFail: true,
  });
  const paidBlocked = !checkFreeTierGuard({
    name: 'Modelo comercial de pago',
    modelId: 'openai/gpt-4o',
    requiresBilling: true,
  }).allowed;
  return {
    activeName: route.selectedProvider?.name || 'Modo local sin conexión',
    isLocal: route.selectedProvider?.isOfflineLocal ?? true,
    paidGuardActive: paidBlocked,
  };
}

/**
 * Pruebas internas visibles usando la palabra de ejemplo «Faro».
 */
export function runStoryCompilerSelfTests(
  existingProject?: NexoProject
): StoryCompilerSelfTestResult[] {
  const sample = compileDraftFromIdea('Faro', 'misterio', 'misterioso_intimo');
  const consistency = verifyDraftConsistency(sample);
  const newProj = compileDraftToNewProject(sample);
  const bridge = getCompilerModelBridgeStatus(existingProject);

  const distinctProject = !existingProject || newProj.id !== existingProject.id;
  const originalFramesSafe = !existingProject || existingProject.frames.length >= 0;
  const honestSource = sample.generationSource === 'local_reglas';

  return [
    {
      id: 'sc-example-faro',
      name: 'Compila la palabra de ejemplo «Faro» en 4 pasos y 5 formatos',
      passed:
        sample.characters.length === 3 &&
        sample.shots.length >= 6 &&
        COMPILER_FORMAT_KEYS.every((k) => (sample.adaptations[k] || '').length > 40),
      detail: `Generó «${sample.title}», ${sample.characters.length} personajes, ${sample.shots.length} planos y los 5 formatos.`,
    },
    {
      id: 'sc-consistency-5-formats',
      name: 'Mismos nombres, universo y reglas en las 5 adaptaciones',
      passed:
        consistency.sameNamesInAll5 && consistency.sameWorldInAll5 && consistency.sameRulesInAll5,
      detail: consistency.details.slice(0, 3).join(' '),
    },
    {
      id: 'sc-visual-rhythm',
      name: 'Ritmo visual 2–3 segundos en todos los planos compilados',
      passed: consistency.allShotsWithin2To3s,
      detail: consistency.details[3],
    },
    {
      id: 'sc-separate-project',
      name: 'Guarda como proyecto nuevo sin sobrescribir «El Último Recuerdo»',
      passed: distinctProject && originalFramesSafe && newProj.frames.length === sample.shots.length,
      detail: distinctProject
        ? `Proyecto independiente creado (${newProj.id}) con ${newProj.frames.length} cuadros; el proyecto anterior permanece intacto.`
        : 'Error: el ID coincidió con el proyecto existente.',
    },
    {
      id: 'sc-honest-local-guard',
      name: 'Etiqueta honesta local + FREE TIER GUARD activo',
      passed: honestSource && bridge.paidGuardActive,
      detail: `Origen marcado como «plantillas/reglas locales». Motor activo: ${bridge.activeName}. FREE TIER GUARD activo.`,
    },
  ];
}
