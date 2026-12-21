import {
  AudienceId,
  CanvasFrame,
  ChapterData,
  CharacterData,
  FormatId,
  GenreId,
  MemoryFact,
  NexoProject,
  StorySeedInput,
  StoryStructure,
  ToneId,
  UniverseData,
} from '../types';
import { applyCharacterLockToPrompt, createDefaultLock } from '../data/exampleProject';

export function uid(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

const GENRE_LABELS: Record<GenreId, string> = {
  misterio: 'misterio',
  fantasia: 'fantasía',
  romance: 'romance',
  accion: 'acción',
  drama: 'drama',
  comedia: 'comedia',
  terror: 'terror',
};

const TONE_LABELS: Record<ToneId, string> = {
  oscuro_cinematografico: 'oscuro y cinematográfico',
  epico_emocionante: 'épico y emocionante',
  misterioso_intimo: 'misterioso e íntimo',
  tenso_suspenso: 'tenso y de suspenso',
  tierno_nostalgico: 'tierno y nostálgico',
  ligero_divertido: 'ligero y divertido',
};

const AUDIENCE_LABELS: Record<AudienceId, string> = {
  infantil: 'infantil',
  juvenil: 'juvenil',
  adulto_joven: 'adulto joven',
  adulto: 'adulto',
  todo_publico: 'todo público',
};

const MUSIC_BY_GENRE: Record<GenreId, string> = {
  misterio: 'Piano íntimo, cuerdas tensas en tono menor y pulso suave de reloj.',
  fantasia: 'Arpa etérea, violonchelo cálido y coros lejanos cinematográficos.',
  romance: 'Piano melancólico, cuerdas suaves y guitarra acústica delicada.',
  accion: 'Percusión rápida cinematográfica, metales graves y ritmo creciente.',
  drama: 'Cuerdas emotivas lentas y piano minimalista lleno de espacio.',
  comedia: 'Cuerdas en pizzicato, ritmo ágil y percusión ligera juguetona.',
  terror: 'Drones graves atmosféricos, silencios incómodos y disonancias sutiles.',
};

function cleanIdea(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.length >= 12) return trimmed;
  return 'Un viajero solitario encuentra una llave antigua que abre una puerta imposible entre su ciudad y un mundo oculto lleno de secretos.';
}

function deriveTitle(idea: string, genres: GenreId[]): string {
  const words = idea
    .replace(/[.,;:!?¿¡"()]/g, '')
    .split(/\s+/)
    .filter((w) => w.length > 3 && !['para', 'como', 'sobre', 'entre', 'donde', 'cuando', 'tiene', 'tienen', 'quiere', 'porque', 'pero', 'esta', 'este', 'unos', 'unas'].includes(w.toLowerCase()));

  const key = words.slice(0, 3).map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
  if (key.length >= 2) {
    if (genres.includes('misterio')) return `El Secreto de ${key[0]} y ${key[1]}`;
    if (genres.includes('fantasia')) return `Crónicas de ${key[0]} ${key[1]}`;
    if (genres.includes('romance')) return `Bajo la Luz de ${key[0]}`;
    if (genres.includes('terror')) return `Sombras de ${key[0]}`;
    if (genres.includes('accion')) return `Límite: ${key[0]} ${key[1]}`;
    return `Ecos de ${key[0]}`;
  }
  if (genres.includes('fantasia')) return 'El Umbral de las Luces';
  if (genres.includes('terror')) return 'La Casa que Escucha';
  if (genres.includes('romance')) return 'Dos Estaciones Después';
  return 'El Último Indicio';
}

function pickWorldName(genres: GenreId[]): string {
  if (genres.includes('fantasia')) return 'Valle de Solis';
  if (genres.includes('terror')) return 'Pueblo de Piedra Gris';
  if (genres.includes('accion')) return 'Distrito del Puerto Norte';
  if (genres.includes('romance')) return 'Mirador de la Costa';
  if (genres.includes('comedia')) return 'Barrio del Reloj Alegre';
  return 'Ciudad de Bruma Alta';
}

function pickNames(genres: GenreId[]): { p1: string; p2: string; ant: string } {
  if (genres.includes('fantasia')) {
    return { p1: 'Valeria Ríos', p2: 'Tomás Navarro', ant: 'Regente Héctor Salazar' };
  }
  if (genres.includes('terror')) {
    return { p1: 'Sofía Herrera', p2: 'Diego Morales', ant: 'El Custodio de la Niebla' };
  }
  if (genres.includes('romance')) {
    return { p1: 'Lucía Delgado', p2: 'Adrián Castro', ant: 'Elena Montalvo' };
  }
  if (genres.includes('comedia')) {
    return { p1: 'Camila Vega', p2: 'Bruno Paredes', ant: 'Director Ramiro Soto' };
  }
  return { p1: 'Marta León', p2: 'Gabriel Ortiz', ant: 'Comandante Víctor Cruz' };
}

export function buildFormatsFromProjectData(
  title: string,
  seed: StorySeedInput,
  universe: UniverseData,
  characters: CharacterData[],
  structure: StoryStructure,
  chapters: ChapterData[]
): Record<FormatId, string> {
  const c1 = characters[0]?.name || 'Protagonista';
  const c2 = characters[1]?.name || 'Aliado';
  const ant = characters[2]?.name || 'Antagonista';
  const loc1 = universe.locations[0]?.name || universe.name;
  const loc2 = universe.locations[1]?.name || universe.name;
  const ch1 = chapters[0] || {
    number: 1,
    title: 'El comienzo',
    summary: structure.inicio,
    scenes: [structure.inicio, structure.conflicto],
    cliffhanger: 'Algo inesperado cambia el rumbo de la noche.',
  };
  const genreText = seed.genres.map((g) => GENRE_LABELS[g]).join(', ') || 'aventura';
  const toneText = TONE_LABELS[seed.tone];

  return {
    novela: `Capítulo ${ch1.number} — ${ch1.title}

La atmósfera en ${universe.name} era ${toneText}. ${universe.era} Desde ${loc1}, ${c1} observó las primeras señales de aquello que cambiaría su vida para siempre.

${seed.idea}

Cada detalle encajaba con inquietante precisión. Según las reglas del mundo, ${universe.rules[0] || 'nada ocurre por azar'}.

—No deberías seguir investigando sin conocer el precio —advirtió ${c2}, saliendo desde la sombra de ${loc2}.

${c1} sostuvo su mirada. ${structure.conflicto}

Al final del capítulo salió a la luz una verdad inevitable: ${ch1.cliffhanger}`,

    manga: `MANGA — "${title}" · Capítulo ${ch1.number}: "${ch1.title}"
Estilo visual: Alto contraste en blanco y negro, tramas cinematográficas (${genreText}).

PÁGINA 1
• Viñeta 1 (Panorámica): ${loc1} bajo la atmósfera de ${universe.name}.
  Narración: "${universe.tagline}"
• Viñeta 2 (Plano medio): ${c1} detecta la pista clave [CHARACTER LOCK aplicado].
  SFX: "SHHH..."
• Viñeta 3 (Primer plano ojos): Reacción intensa al descubrimiento.
  ${c1} (pensando): "Si esto es real, nada volverá a ser igual."

PÁGINA 2
• Viñeta 1 (Acción diagonal): Entrada veloz de ${c2} en ${loc2}.
  SFX: "¡CRACK!"
• Viñeta 2 (Duelo de miradas): ${c1} y ${c2} discuten sin bajar la guardia.
  ${c2}: "No hay tiempo para dudar. ${ant} está cerca."
• Viñeta 3 (Doble altura de suspenso):
  ${ch1.cliffhanger}
  SFX: "¡D O O O M!"`,

    anime: `ANIME — "${title}" · Episodio ${ch1.number}: "${ch1.title}"
Tono: ${toneText} | Público: ${AUDIENCE_LABELS[seed.audience]}

ESCENA 01 — EXT. ${loc1.toUpperCase()} — NOCHE (0:00 - 0:20)
• Cámara: Paneo lento horizontal estableciendo ${universe.name}.
• Música: ${universe.musicStyle}
• SFX: ${universe.soundPalette}

ESCENA 02 — INT. ${loc2.toUpperCase()} — CONTINUO (0:20 - 0:50)
• Cámara: Acercamiento al rostro de ${c1} manteniendo rasgos de CHARACTER LOCK.
• Voz de ${c1}: "${structure.inicio}"

ESCENA 03 — CIERRE DEL EPISODIO (0:50 - 1:25)
• Cámara: Plano secuencia ágil hacia la salida.
• Voz de ${c2}: "Si ${ant} se entera antes que nosotros, no habrá vuelta atrás."
• Corte a negro: ${ch1.cliffhanger}`,

    pelicula: `GUION DE PELÍCULA CORTA — "${title.toUpperCase()}"

1. EXT. ${loc1.toUpperCase()} — ATARDECER
Ambiente: ${universe.atmosphere}.
${c1} recorre ${universe.name} buscando respuestas.

2. INT. ${loc2.toUpperCase()} — NOCHE
${structure.inicio}

                    ${c1.toUpperCase()}
          Nada de esto es coincidencia. Alguien nos trajo hasta aquí.

                    ${c2.toUpperCase()}
          Por eso vine. ${structure.conflicto}

3. EXT. ${loc1.toUpperCase()} — MADRUGADA
Se escucha la llegada de ${ant}.
${ch1.cliffhanger}

FADE OUT.`,

    serie_vertical: `SERIE VERTICAL 9:16 — "${title}" · Episodio ${ch1.number} (55 s)

[00:00 - 00:02] GANCHO EN 2 SEGUNDOS
Visual: Primer plano extremo en ${loc1}.
Texto: "Nadie imaginó que ${c1} abriría esto…"
SFX: Impacto grave.

[00:02 - 00:16] CONTEXTO RÁPIDO
Visual: Cortes rápidos de ${universe.name}.
Voz en off: "${seed.idea.slice(0, 120)}"

[00:16 - 00:36] CONFLICTO
Visual: ${c1} y ${c2} centrados en vertical.
Subtítulo: "${structure.conflicto}"

[00:36 - 00:55] FINAL DE SUSPENSO
Visual: Sombra de ${ant} al fondo.
Texto: "${ch1.cliffhanger} — Parte ${ch1.number + 1} pronto."`,

    comic: `CÓMIC A COLOR — "${title}" · Número ${ch1.number}
Paleta: Atmósfera ${toneText} con acentos cálidos en focos de luz.

PÁGINA 1 (4 viñetas)
• Viñeta 1 (Cabecera): ${loc1} en gran angular.
  Cartucho: "${universe.name}. Todo está por cambiar."
• Viñeta 2 (Izquierda): ${c1} examina la pista [CHARACTER LOCK].
  Globo (${c1}): "Esto no aparece en ningún archivo."
• Viñeta 3 (Derecha): ${c2} señala la amenaza.
  Globo (${c2}): "${ant} ya nos está buscando."
• Viñeta 4 (Base panorámica):
  Cartucho final: "${ch1.cliffhanger}"`,

    audiolibro: `GUION DE AUDIOLIBRO — "${title}" · Capítulo ${ch1.number}

[MÚSICA DE ENTRADA: 4 s — ${universe.musicStyle}]
[EFECTO: ${universe.soundPalette}]

NARRADOR (ritmo pausado, tono ${toneText}):
${universe.name} guardaba un secreto antiguo. [pausa 1 s] ${structure.inicio}

${c1.toUpperCase()} (voz firme):
"No pienso rendirme justo ahora."

${c2.toUpperCase()} (voz alerta):
"Entonces avanza rápido. ${ant} no perdona preguntas."

[pausa 2 s]
NARRADOR:
${ch1.cliffhanger}

[MÚSICA DE CIERRE: descenso lento]`,
  };
}

export function buildFramesFromStory(
  title: string,
  seed: StorySeedInput,
  universe: UniverseData,
  characters: CharacterData[],
  structure: StoryStructure,
  chapter: ChapterData,
  count = 6,
  startOrder = 1,
  sequenceLabel = 'Episodio 1'
): CanvasFrame[] {
  const c1 = characters[0];
  const c2 = characters[1];
  const ant = characters[2];
  const c1Name = c1?.name || 'Protagonista';
  const c2Name = c2?.name || 'Aliado';
  const antName = ant?.name || 'Antagonista';
  const locs = universe.locations.length ? universe.locations.map((l) => l.name) : [universe.name];
  const primaryGenre = seed.genres[0] || 'misterio';
  const music = MUSIC_BY_GENRE[primaryGenre];

  const templates = [
    {
      title: `Estableciendo ${universe.name}`,
      shotType: 'Plano general aéreo',
      desc: `Vista amplia de ${locs[0]} bajo una atmósfera ${TONE_LABELS[seed.tone]}. ${universe.atmosphere}`,
      dialogue: `Narrador: "${universe.tagline}"`,
      voice: 'Narrador · grave y envolvente',
      sfx: universe.soundPalette,
      dur: 2,
      motion: 'zoom_in' as const,
      transition: 'barrido' as const,
      fx: ['cam-acercar'],
      charIds: [] as string[],
    },
    {
      title: `${c1Name} ante la pista`,
      shotType: 'Plano medio',
      desc: `${c1Name} descubre el primer indicio clave dentro de ${locs[1 % locs.length]}.`,
      dialogue: `${c1Name}: "Esto no puede ser una casualidad."`,
      voice: c1?.lock?.voice || `${c1Name} · sereno e intrigado`,
      sfx: 'Silencio tenso y leve crujido ambiental',
      dur: 3,
      motion: 'paneo_der' as const,
      transition: 'zoom' as const,
      fx: ['cam-paneo'],
      charIds: c1 ? [c1.id] : [],
    },
    {
      title: 'El detalle decisivo',
      shotType: 'Primer plano',
      desc: `Acercamiento cinematográfico al objeto o señal que desata el conflicto en "${title}".`,
      dialogue: `${c1Name} (pensando): "Aquí empieza todo."`,
      voice: c1?.lock?.voice || `${c1Name} · susurro reflexivo`,
      sfx: 'Pulso grave y sonido metálico sutil',
      dur: 2,
      motion: 'zoom_out' as const,
      transition: 'corte' as const,
      fx: ['tr-corte-rapido'],
      charIds: c1 ? [c1.id] : [],
    },
    {
      title: `Aparece ${c2Name}`,
      shotType: 'Plano detalle',
      desc: `${c2Name} irrumpe desde las sombras de ${locs[2 % locs.length]} advirtiendo del peligro inmediato.`,
      dialogue: `${c2Name}: "Si seguimos aquí cuando llegue ${antName}, no saldremos."`,
      voice: c2?.lock?.voice || `${c2Name} · urgente y protector`,
      sfx: 'Pasos rápidos y viento frío',
      dur: 3,
      motion: 'paneo_izq' as const,
      transition: 'barrido' as const,
      fx: ['tr-barrido'],
      charIds: c2 ? [c2.id] : [],
    },
    {
      title: 'Tensión frente a frente',
      shotType: 'Plano medio doble',
      desc: `${c1Name} y ${c2Name} deciden si confiar el uno en el otro: ${structure.conflicto}`,
      dialogue: `${c1Name}: "Entonces dime la verdad completa."`,
      voice: c1?.lock?.voice || `${c1Name} · firme y directo`,
      sfx: 'Aumento gradual de tensión sonora',
      dur: 2,
      motion: 'zoom_in' as const,
      transition: 'zoom' as const,
      fx: ['cam-acercar'],
      charIds: [c1?.id, c2?.id].filter((x): x is string => Boolean(x)),
    },
    {
      title: 'Final de suspenso',
      shotType: 'Plano general de cierre',
      desc: `Imagen impactante del giro final del capítulo: ${chapter.cliffhanger}`,
      dialogue: `Narrador: "${chapter.cliffhanger}"`,
      voice: 'Narrador · dramático',
      sfx: 'Impacto final y eco prolongado',
      dur: 3,
      motion: 'zoom_out' as const,
      transition: 'fundido' as const,
      fx: ['tr-fundido'],
      charIds: [c1?.id, ant?.id].filter((x): x is string => Boolean(x)),
    },
  ];

  const frames: CanvasFrame[] = [];
  for (let i = 0; i < count; i++) {
    const t = templates[i % templates.length];
    const order = startOrder + i;
    const suffix = i >= templates.length ? ` (Toma ${Math.floor(i / templates.length) + 1})` : '';
    const basePrompt = `Cinematic storyboard frame, ${t.shotType.toLowerCase()}, ${t.desc}, ${TONE_LABELS[seed.tone]} mood, ${seed.genres.map((g) => GENRE_LABELS[g]).join(' and ')} aesthetic, dramatic rim lighting, deep shadows and warm amber highlights, rich film texture, ultra detailed, no text or watermarks`;

    frames.push({
      id: uid('fr'),
      order,
      sequence: sequenceLabel,
      title: `${t.title}${suffix}`,
      shotType: t.shotType,
      imageDescription: t.desc,
      imagePrompt: applyCharacterLockToPrompt(basePrompt, t.charIds, characters),
      characterIds: t.charIds,
      effects: t.fx,
      dialogue: t.dialogue,
      voice: t.voice,
      music,
      sfx: t.sfx,
      subtitles: t.dialogue.replace(/^[^:]+:\s*"?/, '').replace(/"$/, ''),
      durationSec: t.dur,
      status: 'pendiente',
      paletteIndex: (order - 1) % 6,
      cinemaMotion: t.motion,
      cinemaTransition: t.transition,
    });
  }
  return frames;
}

export function buildPublishData(
  title: string,
  subtitle: string,
  genres: GenreId[],
  chapter1Cliffhanger: string
): NexoProject['publish'] {
  const cleanTag = title.replace(/[^a-zA-Z0-9áéíóúÁÉÍÓÚñÑ]/g, '');
  const genreTags = genres.map((g) => `#${GENRE_LABELS[g].charAt(0).toUpperCase() + GENRE_LABELS[g].slice(1)}`).join(' ');

  return {
    coverTitle: title,
    coverSubtitle: subtitle,
    aiNotice: 'Aviso de transparencia: Parte de los recursos visuales, voces o adaptaciones creativas de esta obra pueden estar apoyados por herramientas de inteligencia artificial. Historia 100 % original de su autor.',
    facebook: {
      title: `${title} — Episodio 1`,
      description: `${subtitle}\n\n${chapter1Cliffhanger}\n\n¿Qué decisión tomarías en lugar del protagonista? Déjalo en los comentarios.`,
      hashtags: `#${cleanTag} #HistoriaOriginal ${genreTags} #NexoVerseStudio`.trim(),
      cta: 'Guarda esta publicación para seguir la parte 2.',
    },
    tiktok: {
      title: title,
      description: `${subtitle} ${chapter1Cliffhanger} ¿Subimos la Parte 2?`,
      hashtags: `#${cleanTag} #StoryTime #SerieVertical ${genreTags} #NexoVerse`.trim(),
      cta: 'Comenta "PARTE 2" para el próximo episodio.',
    },
    youtube: {
      title: `${title} | Episodio 1 (Historia Original)`,
      description: `${subtitle}\n\nObra original creada dentro de NexoVerse Universe.\n\n${chapter1Cliffhanger}\n\nAviso: Obra original que puede apoyarse en herramientas digitales y de IA para apoyo visual o sonoro.`,
      hashtags: `#${cleanTag} #HistoriaOriginal #PeliculaCorta ${genreTags} #NexoVerseStudio`.trim(),
      cta: 'Suscríbete para ver el desarrollo completo.',
    },
    checklist: [
      { id: 'ck-1', label: 'Verificar que la historia y los personajes sean 100 % originales', done: false },
      { id: 'ck-2', label: 'Revisar que NEXO CHARACTER LOCK esté bloqueado en los personajes clave', done: false },
      { id: 'ck-3', label: 'Revisar ortografía en portada, subtítulos y descripciones', done: false },
      { id: 'ck-4', label: 'Incluir el aviso de contenido generado o apoyado con IA', done: false },
      { id: 'ck-5', label: 'Confirmar gancho visual en los primeros 2 segundos', done: false },
      { id: 'ck-6', label: 'Revisar música y efectos antes de exportar o subir', done: false },
    ],
  };
}

export function generateUniverseFromSeed(rawSeed: StorySeedInput): NexoProject {
  const idea = cleanIdea(rawSeed.idea);
  const genres: GenreId[] = rawSeed.genres.length ? rawSeed.genres : ['misterio', 'fantasia'];
  const seed: StorySeedInput = { ...rawSeed, idea, genres };

  const title = deriveTitle(idea, genres);
  const worldName = pickWorldName(genres);
  const names = pickNames(genres);
  const primaryGenre = genres[0];
  const toneLabel = TONE_LABELS[seed.tone];
  const now = new Date().toISOString();

  const subtitle = `Una historia de ${genres.map((g) => GENRE_LABELS[g]).join(', ')} con tono ${toneLabel}.`;

  const universe: UniverseData = {
    name: worldName,
    tagline: `En ${worldName}, cada decisión deja una huella imposible de ocultar.`,
    era: genres.includes('fantasia')
      ? 'Época atemporal con arquitectura antigua y misterios luminosos.'
      : 'Presente cercano con rincones nocturnos, archivos antiguos y tensión urbana.',
    atmosphere: `Visuales de contraste marcado, tono ${toneLabel} y escenarios llenos de textura.`,
    locations: [
      { id: uid('loc'), name: `Plaza Central de ${worldName}`, description: 'Escenario principal donde se cruzan los rumores y las primeras pistas.' },
      { id: uid('loc'), name: 'El Refugio Cerrado', description: 'Lugar íntimo donde el protagonista analiza sus hallazgos.' },
      { id: uid('loc'), name: 'La Frontera Nocturna', description: 'Punto arriesgado donde ocurren persecuciones y revelaciones.' },
    ],
    rules: [
      'Toda pista encontrada conlleva una consecuencia inmediata para quien la conoce.',
      'Nadie en este universo puede escapar indefinidamente de una promesa rota.',
      genres.includes('fantasia')
        ? 'Las fuerzas extraordinarias responden a las emociones sinceras, nunca al engaño.'
        : 'Los secretos más protegidos siempre dejan una señal en los lugares cotidianos.',
    ],
    secrets: [
      `${names.p1} y ${names.p2} comparten un vínculo con el origen del conflicto que aún desconocen.`,
      `${names.ant} oculta una pérdida antigua que lo impulsó a mentir.`,
    ],
    timeline: [
      { id: uid('tl'), era: 'Años atrás', title: 'El incidente olvidado', description: 'Un suceso que nadie quiso registrar sentó las bases del conflicto.' },
      { id: uid('tl'), era: 'Hoy', title: 'La primera señal', description: idea },
    ],
    musicStyle: MUSIC_BY_GENRE[primaryGenre],
    soundPalette: 'Ambiente nocturno detallado, pasos en superficie húmeda y acentos sonoros sutiles.',
  };

  const ageMain = seed.audience === 'infantil' ? '12 años' : seed.audience === 'juvenil' ? '18 años' : '26 años';
  const characters: CharacterData[] = [
    {
      id: uid('char'),
      name: names.p1,
      role: 'Protagonista',
      age: ageMain,
      appearance: 'Presencia decidida, mirada atenta, vestuario práctico de tonos oscuros con un detalle distintivo.',
      personality: 'Curiosa, resiliente y honesta; prefiere arriesgarse antes que vivir con una duda.',
      backstory: `Ha crecido observando los cambios silenciosos en ${worldName}.`,
      motivation: 'Resolver el misterio principal y proteger a quienes dependen de la verdad.',
      relationships: `Desconfía al inicio de ${names.p2}, pero ambos construyen una alianza firme.`,
      speechStyle: 'Claro, directo y cargado de observación.',
      evolution: 'Convierte el miedo en determinación y aprende a confiar.',
      lock: createDefaultLock({
        age: ageMain,
        face: 'Ojos oscuros expresivos, mirada firme y facciones naturales definidas',
        hair: 'Cabello oscuro medio recogido o suelto al viento',
        clothing: 'Abrigo práctico oscuro con cuello alto y detalle distintivo',
        colors: 'Azul noche, carbón y un toque ámbar',
        voice: 'Femenina cercana, segura y emotiva',
        fixedTraits: 'Colgante o herramienta personal siempre visible',
      }),
    },
    {
      id: uid('char'),
      name: names.p2,
      role: 'Coprotagonista / Aliado',
      age: seed.audience === 'infantil' ? '13 años' : seed.audience === 'juvenil' ? '19 años' : '28 años',
      appearance: 'Ropa desgastada por el camino, gesto calmado incluso ante el peligro.',
      personality: 'Ingenioso, protector y con humor oportuno para aliviar la tensión.',
      backstory: `Conoce los atajos secretos de ${worldName} tras años moviéndose en silencio.`,
      motivation: 'Saldar una deuda pendiente del pasado.',
      relationships: `Mayor apoyo y contrapunto emocional de ${names.p1}.`,
      speechStyle: 'Ágil y francamente humano.',
      evolution: 'Deja de huir y elige enfrentar el conflicto de frente.',
      lock: createDefaultLock({
        age: seed.audience === 'infantil' ? '13 años' : seed.audience === 'juvenil' ? '19 años' : '28 años',
        face: 'Expresión serena con cicatriz sutil o gesto atento',
        hair: 'Cabello castaño corto y despeinado',
        clothing: 'Chaqueta gastada oscura sobre camisa sobria',
        colors: 'Pardo oscuro, gris humo y bronce',
        voice: 'Masculina ágil, cálida y protectora',
        fixedTraits: 'Pulsera o reloj antiguo en la muñeca',
      }),
    },
    {
      id: uid('char'),
      name: names.ant,
      role: 'Antagonista',
      age: '48 años',
      appearance: 'Porte elegante e intimidante, colores sobrios y expresión imperturbable.',
      personality: 'Estratégico, paciente y convencido de controlar todas las piezas.',
      backstory: `Construyó su influencia en ${worldName} manteniendo oculta la verdad original.`,
      motivation: 'Impedir que salga a la luz lo ocurrido años atrás.',
      relationships: `Subestima al principio a ${names.p1}.`,
      speechStyle: 'Sereno, pausado y persuasivo.',
      evolution: 'Su control se quiebra cuando sus aliados comienzan a dudar.',
      lock: createDefaultLock({
        age: '48 años',
        face: 'Mirada fría calculadora y gesto serio impecable',
        hair: 'Cabello gris plateado peinado hacia atrás',
        clothing: 'Abrigo largo oscuro ceremonial',
        colors: 'Negro absoluto y plata fría',
        voice: 'Grave, pausada y autoritaria',
        fixedTraits: 'Broche metálico en la solapa',
      }),
    },
  ];

  const structure: StoryStructure = {
    inicio: `En ${worldName}, ${names.p1} se topa con el detonante central: ${idea}`,
    conflicto: `${names.ant} reacciona para ocultar la verdad, obligando a ${names.p1} a aliarse con ${names.p2}.`,
    desarrollo: `Juntos siguen pistas entre los rincones ocultos de ${worldName} y revelan grietas en su pasado.`,
    climax: `En un enfrentamiento decisivo deben elegir entre ponerse a salvo o exponer el secreto.`,
    desenlace: `La verdad cambia el equilibrio de ${worldName}, dejando una puerta abierta hacia nuevas historias.`,
  };

  const chapterCount = seed.duration === 'corto' ? 1 : seed.duration === 'miniserie' ? 3 : 2;
  const chapters: ChapterData[] = Array.from({ length: chapterCount }).map((_, idx) => {
    const n = idx + 1;
    if (n === 1) {
      return {
        id: uid('ch'),
        number: 1,
        title: 'La primera señal',
        summary: structure.inicio,
        scenes: [`Presentación de ${worldName}.`, `${names.p1} halla la pista clave.`, `Encuentro inesperado con ${names.p2}.`],
        cliffhanger: `Una señal confirma que ${names.ant} ya conoce su siguiente paso.`,
      };
    }
    if (n === 2) {
      return {
        id: uid('ch'),
        number: 2,
        title: 'El rastro oculto',
        summary: structure.desarrollo,
        scenes: [`Recorrido nocturno por ${universe.locations[1]?.name || worldName}.`, 'Hallazgo del documento decisivo.', 'Escape al límite.'],
        cliffhanger: 'Al abrir el último archivo descubren un nombre completamente inesperado.',
      };
    }
    return {
      id: uid('ch'),
      number: n,
      title: 'La hora de la verdad',
      summary: structure.climax,
      scenes: ['Preparación antes del choque.', `Confrontación directa con ${names.ant}.`, 'Resolución con giro abierto.'],
      cliffhanger: 'Todo parece resuelto hasta que una segunda señal aparece al amanecer.',
    };
  });

  const memory: MemoryFact[] = [
    { id: uid('mem'), category: 'hecho', title: `Origen en ${worldName}`, detail: idea, source: 'Crear historia' },
    { id: uid('mem'), category: 'relacion', title: `Alianza ${names.p1} y ${names.p2}`, detail: `Se unen para enfrentar a ${names.ant}.`, source: 'Crear historia' },
    { id: uid('mem'), category: 'decision', title: 'Tono base del universo', detail: `Historia dirigida a público ${AUDIENCE_LABELS[seed.audience]} con tono ${toneLabel}.`, source: 'Crear historia' },
  ];

  const formats = buildFormatsFromProjectData(title, seed, universe, characters, structure, chapters);
  const frameCount = seed.duration === 'miniserie' ? 8 : seed.duration === 'pelicula' ? 10 : 6;
  const frames = buildFramesFromStory(title, seed, universe, characters, structure, chapters[0], frameCount, 1, 'Episodio 1');
  const publish = buildPublishData(title, subtitle, genres, chapters[0].cliffhanger);

  return {
    id: uid('proj'),
    title,
    subtitle,
    createdAt: now,
    updatedAt: now,
    seed,
    universe,
    memory,
    characters,
    structure,
    chapters,
    formats,
    frames,
    publish,
    directorHistory: [
      {
        id: uid('dir'),
        timestamp: now,
        command: `Crear mi universo: "${idea.slice(0, 80)}${idea.length > 80 ? '…' : ''}"`,
        plan: [
          `Construir universo «${worldName}» y su atmósfera`,
          `Generar ${characters.length} personajes con NEXO CHARACTER LOCK activado`,
          'Registrar hechos iniciales en Memoria del Universo',
          `Crear ${frames.length} cuadros conectados en NEXO INFINITY`,
          'Adaptar los 7 formatos narrativos y textos de publicación',
        ],
        summary: `Se creó «${title}» dentro de NexoVerse Universe con todos los módulos sincronizados.`,
        actions: [
          `Universo «${worldName}» con ${universe.locations.length} lugares y ${universe.rules.length} reglas`,
          `${characters.length} fichas con NEXO CHARACTER LOCK listo`,
          `${memory.length} registros en Memoria del Universo`,
          `${frames.length} cuadros listos en NEXO INFINITY`,
          '7 formatos adaptados: Novela, Manga, Anime, Película corta, Serie vertical, Cómic y Audiolibro',
        ],
        targetSection: 'lienzo',
      },
    ],
  };
}

export function formatDuration(totalSec: number): string {
  const sec = Math.max(0, Math.round(totalSec));
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}
