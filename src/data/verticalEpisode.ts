import { CanvasFrame, CharacterData, NexoProject } from '../types';
import { applyCharacterLockToPrompt, createDefaultLock } from './exampleProject';

export const VERTICAL_EPISODE_ID = 'ep-vert-luz-bajo-agua';
export const VERTICAL_EPISODE_TITLE = 'Episodio 1: La luz bajo el agua';
export const VERTICAL_EPISODE_SEQUENCE = 'Episodio 1: La luz bajo el agua';
export const VERTICAL_EPISODE_MUSIC =
  'Piano triste con violonchelo melancólico y campanas de agua';
export const VERTICAL_EPISODE_DURATION_SEC = 60;

export const VERTICAL_EPISODE_ASSETS = {
  faro: '/src/assets/images/ep1_aurelia_faro_1797822080001.jpg',
  elianClara: '/src/assets/images/ep1_elian_clara_1797822080578.jpg',
  noahMarea: '/src/assets/images/ep1_noah_marea_1797822083584.jpg',
  grietaFinal: '/src/assets/images/ep1_grieta_final_1797822081958.jpg',
  elianRecuerdo: '/src/assets/images/ep1_elian_recuerdo_1797822100198.jpg',
  claraPromesa: '/src/assets/images/ep1_clara_promesa_1797822100115.jpg',
};

const EPISODE_FORMAT_MARKER = '=== EPISODIO 1: LA LUZ BAJO EL AGUA (SERIE VERTICAL 1:00) ===';

interface EpisodeFrameSpec {
  id: string;
  beat: string;
  timeRange: string;
  title: string;
  shotType: string;
  speaker: 'Narradora' | 'Elian' | 'Clara' | 'Noah';
  line: string;
  narration: string;
  voice: string;
  sfx: string;
  imageDescription: string;
  imagePrompt: string;
  imageUrl: string;
  characterIds: string[];
  effects: string[];
  paletteIndex: number;
}

const EPISODE_FRAME_SPECS: EpisodeFrameSpec[] = [
  {
    id: 'epv1-fr-01',
    beat: 'Gancho inicial',
    timeRange: '0:00–0:06',
    title: 'El faro despierta en Aurelia',
    shotType: 'Plano general vertical 9:16',
    speaker: 'Narradora',
    line: 'En Aurelia, la ciudad sumergida, un faro despertó bajo el agua.',
    narration: 'En Aurelia, la ciudad sumergida, un faro despertó bajo el agua.',
    voice: 'Narradora · pausada, grave y misteriosa',
    sfx: 'Campana de agua lejana y corriente profunda',
    imageDescription:
      'Vertical 9:16: Vista majestuosa de Aurelia sumergida en azul índigo y violeta; un antiguo faro de piedra despierta con luz dorada atravesando el agua entre burbujas y niebla.',
    imagePrompt:
      'Vertical 9:16 cinematic anime film still of sunken ancient city Aurelia deep underwater at night, stone lighthouse awakening with warm golden amber light glowing through deep indigo-violet ocean water, floating golden dust and rising bubbles, ethereal mist, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.faro,
    characterIds: [],
    effects: ['txt-titulo-grande', 'amb-agua', 'amb-niebla', 'part-burbujas', 'part-polvo', 'cam-dron', 'col-cine'],
    paletteIndex: 0,
  },
  {
    id: 'epv1-fr-02',
    beat: 'Descubrimiento',
    timeRange: '0:06–0:12',
    title: 'Elian descubre la luz',
    shotType: 'Plano medio vertical 9:16',
    speaker: 'Elian',
    line: 'Clara, mira... el faro está encendido otra vez.',
    narration: 'Bajo los arcos de piedra sumergidos, Elian señala el resplandor dorado que corta la penumbra.',
    voice: 'Elian · masculino joven, asombrado y suave',
    sfx: 'Resonancia suave del agua y burbujas ascendiendo',
    imageDescription:
      'Vertical 9:16: Elian y Clara dentro de un santuario de piedra sumergido mirando hacia el faro encendido a lo lejos, iluminados por la brújula dorada y reflejos violeta.',
    imagePrompt:
      'Vertical 9:16 cinematic anime still of Elian (dark messy hair, dark coat) and Clara (wavy dark hair, charcoal cloak, glowing brass compass) inside a submerged stone archway gazing toward a distant glowing golden lighthouse, deep blue violet gold lighting, bubbles and mist, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.elianClara,
    characterIds: ['char-elian', 'char-clara'],
    effects: ['tr-fundido', 'cam-acercar', 'part-burbujas', 'part-polvo', 'amb-niebla', 'col-cine'],
    paletteIndex: 1,
  },
  {
    id: 'epv1-fr-03',
    beat: 'Incredulidad',
    timeRange: '0:12–0:18',
    title: 'Cien años dormido',
    shotType: 'Primer plano vertical 9:16',
    speaker: 'Clara',
    line: 'Imposible. Ese faro lleva cien años dormido.',
    narration: 'Clara sostiene su brújula encendida; sus ojos reflejan la luz imposible del faro.',
    voice: 'Clara · femenina joven, firme y desconcertada',
    sfx: 'Tictac metálico suave y eco de piedra húmeda',
    imageDescription:
      'Vertical 9:16: Clara observa el faro con gesto incrédulo mientras la luz dorada brilla en sus ojos ámbar y la niebla marina envuelve su capa oscura.',
    imagePrompt:
      'Vertical 9:16 cinematic anime close-up of Clara (wavy dark hair, amber eyes, charcoal cloak) holding hands near glowing golden lighthouse mist, emotional disbelief, soft underwater bubbles, deep violet and gold cinematic palette, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.claraPromesa,
    characterIds: ['char-clara', 'char-elian'],
    effects: ['cam-respiracion', 'chr-ojos', 'part-polvo', 'amb-niebla', 'col-dorado'],
    paletteIndex: 2,
  },
  {
    id: 'epv1-fr-04',
    beat: 'Revelación',
    timeRange: '0:18–0:24',
    title: 'La advertencia de Noah',
    shotType: 'Plano contrapicado vertical 9:16',
    speaker: 'Noah',
    line: 'Si brilla, es porque alguien robó un recuerdo.',
    narration: 'Desde los arcos góticos, Noah aparece con la respiración agitada antes de que llegue la onda de luz.',
    voice: 'Noah · masculino misterioso, grave y tenso',
    sfx: 'Golpe grave de campana sumergida y crujido lejano',
    imageDescription:
      'Vertical 9:16: Noah, con mechones plateados y bufanda de viajero, se gira alerta entre ruinas góticas sumergidas mientras una estela de luz violeta y oro se enciende detrás.',
    imagePrompt:
      'Vertical 9:16 cinematic anime still of Noah (silver-streaked dark hair, traveler scarf, intense eyes) inside submerged Gothic stone arches turning urgently as golden-violet underwater light erupts behind him, bubbles and lens flare, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.noahMarea,
    characterIds: ['char-noah'],
    effects: ['tr-zoom', 'cam-acercar', 'amb-agua', 'part-burbujas', 'col-cine'],
    paletteIndex: 3,
  },
  {
    id: 'epv1-fr-05',
    beat: 'Dolor íntimo',
    timeRange: '0:24–0:30',
    title: 'El recuerdo de su madre',
    shotType: 'Primer plano emotivo vertical 9:16',
    speaker: 'Elian',
    line: 'Entonces mi madre no olvidó... le quitaron su memoria.',
    narration: 'Una esfera dorada flota frente a Elian mostrando la silueta cálida de su madre sonriendo.',
    voice: 'Elian · voz quebrada, íntima y conmovida',
    sfx: 'Acorde de piano solo y murmullo de burbujas',
    imageDescription:
      'Vertical 9:16: Primer plano emotivo de Elian contemplando una esfera luminosa dorada con el recuerdo de su madre, lágrimas brillando bajo la luz azul profunda.',
    imagePrompt:
      'Vertical 9:16 cinematic anime close-up of Elian (dark hair, dark coat) looking sorrowfully at a glowing golden memory orb showing the silhouette of a smiling mother, underwater stone hall bathed in deep blue and amber light, drifting golden dust and bubbles, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.elianRecuerdo,
    characterIds: ['char-elian'],
    effects: ['tr-fundido', 'cam-alejar', 'chr-lagrimas', 'part-polvo', 'amb-niebla', 'col-sueno'],
    paletteIndex: 4,
  },
  {
    id: 'epv1-fr-06',
    beat: 'Promesa',
    timeRange: '0:30–0:36',
    title: 'La promesa entre los dos',
    shotType: 'Primer plano de vínculo vertical 9:16',
    speaker: 'Clara',
    line: 'Iremos juntos. Pero prométeme que no soltarás mi mano.',
    narration: 'Clara sujeta con firmeza la mano de Elian frente al resplandor del faro sumergido.',
    voice: 'Clara · cálida, valiente y protectora',
    sfx: 'Brisa submarina cálida y campana aguda de cristal',
    imageDescription:
      'Vertical 9:16: Clara toma la mano de Elian mirándolo con ternura y valentía; el faro dorado brilla entre la niebla detrás de ellos.',
    imagePrompt:
      'Vertical 9:16 cinematic anime close-up of Clara gently grasping Elian hand with determination and tenderness, golden lighthouse reflections glistening in her eyes, soft swirling mist and underwater bubbles, violet-blue and gold palette, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.claraPromesa,
    characterIds: ['char-clara', 'char-elian'],
    effects: ['tr-fundido', 'cam-acercar', 'chr-ojos', 'part-polvo', 'part-burbujas', 'col-dorado'],
    paletteIndex: 5,
  },
  {
    id: 'epv1-fr-07',
    beat: 'Peligro',
    timeRange: '0:36–0:42',
    title: 'La marea de luz',
    shotType: 'Plano dinámico vertical 9:16',
    speaker: 'Noah',
    line: 'Rápido, la marea de luz viene hacia nosotros.',
    narration: 'Una ola deslumbrante de energía dorada y violeta arrasa los arcos sumergidos.',
    voice: 'Noah · rápido, urgente y alarmado',
    sfx: 'Onda profunda de energía bajo el agua y burbujas rápidas',
    imageDescription:
      'Vertical 9:16: Noah corre mirando atrás mientras una gigantesca marea de luz dorada y violeta atraviesa los corredores sumergidos de Aurelia.',
    imagePrompt:
      'Vertical 9:16 dynamic anime shot of Noah running through submerged Gothic stone ruins as a massive radiant wave of golden-violet underwater light rushes toward the camera, intense motion, flying bubbles and lens flare, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.noahMarea,
    characterIds: ['char-noah'],
    effects: ['tr-destello', 'cam-temblor', 'part-burbujas', 'amb-agua', 'col-cine'],
    paletteIndex: 0,
  },
  {
    id: 'epv1-fr-08',
    beat: 'Clímax de acción',
    timeRange: '0:42–0:48',
    title: 'La grieta se abre',
    shotType: 'Plano abierto de impacto vertical 9:16',
    speaker: 'Elian',
    line: '¡Clara, detrás de ti! ¡La grieta está abriéndose!',
    narration: 'El suelo de piedra se parte dejando brotar un haz vertical de luz violeta y ámbar.',
    voice: 'Elian · grito urgente y tenso',
    sfx: 'Estruendo de piedra abriéndose y destello de agua',
    imageDescription:
      'Vertical 9:16: Una grieta abisal luminosa se abre en el suelo marino emitiendo haces de luz dorada y violeta frente a Elian, Clara y Noah.',
    imagePrompt:
      'Vertical 9:16 dramatic anime cliffhanger scene: abyssal crack opening in underwater stone floor emitting blinding golden-violet light beams, three young silhouettes (Elian, Clara holding hands, Noah horrified) surrounded by swirling mist, embers and bubbles, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.grietaFinal,
    characterIds: ['char-elian', 'char-clara', 'char-noah'],
    effects: ['tr-destello', 'cam-temblor', 'part-polvo', 'part-burbujas', 'col-cine'],
    paletteIndex: 1,
  },
  {
    id: 'epv1-fr-09',
    beat: 'Ancla emocional',
    timeRange: '0:48–0:54',
    title: 'Mírame a mí',
    shotType: 'Primer plano intenso vertical 9:16',
    speaker: 'Clara',
    line: 'Elian, escucha mi voz... no mires la luz, mírame a mí.',
    narration: 'Mientras el resplandor los rodea, Clara aferra el rostro y la mano de Elian para que no ceda.',
    voice: 'Clara · voz intensa, firme y conmovedora',
    sfx: 'Latido suave bajo el agua y campana de cristal suspendida',
    imageDescription:
      'Vertical 9:16: Elian y Clara se miran fijamente dentro del halo de luz dorada y violeta mientras la niebla y las burbujas giran alrededor.',
    imagePrompt:
      'Vertical 9:16 emotional anime shot of Elian and Clara standing close under a glowing archway filled with golden underwater light, Clara holding tightly to his hand, dramatic contrast, mist and glowing bubbles, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.elianClara,
    characterIds: ['char-clara', 'char-elian'],
    effects: ['tr-fundido', 'cam-acercar', 'chr-ojos', 'amb-niebla', 'part-polvo', 'col-sueno'],
    paletteIndex: 2,
  },
  {
    id: 'epv1-fr-10',
    beat: 'Final con suspenso',
    timeRange: '0:54–1:00',
    title: 'El faro sabe nuestros nombres',
    shotType: 'Plano de cierre con suspenso 9:16',
    speaker: 'Noah',
    line: 'Ya es tarde... el faro sabe nuestros nombres.',
    narration: 'Un pulso final de luz dorada envuelve Aurelia antes de cortar a negro en suspenso.',
    voice: 'Noah · susurro helado, pausado y ominoso',
    sfx: 'Campana profunda de agua que se apaga en silencio',
    imageDescription:
      'Vertical 9:16: Cierre dramático con el faro sumergido encendiendo toda Aurelia en luz dorada y violeta mientras la grieta ruge bajo las sombras.',
    imagePrompt:
      'Vertical 9:16 dramatic cliffhanger finale of the giant submerged stone lighthouse of Aurelia flaring brightly with golden-violet light beams through dark ocean depths, floating embers, bubbles and ominous mist, cinematic anime poster quality, no text',
    imageUrl: VERTICAL_EPISODE_ASSETS.grietaFinal,
    characterIds: ['char-noah', 'char-elian', 'char-clara'],
    effects: ['tr-destello', 'cam-alejar', 'chr-silueta', 'amb-niebla', 'part-burbujas', 'part-polvo', 'col-cine'],
    paletteIndex: 3,
  },
];

function createEpisodeCharacters(): CharacterData[] {
  return [
    {
      id: 'char-elian',
      name: 'Elian',
      role: 'Coprotagonista · Buscador del recuerdo perdido',
      age: '23 años',
      appearance: 'Cabello negro despeinado, abrigo largo oscuro y mirada emotiva marcada por la pérdida de su madre.',
      personality: 'Sensible, valiente y leal; se mueve por el amor hacia su familia y Clara.',
      backstory: 'Creyó durante años que su madre lo había olvidado hasta que el faro de Aurelia volvió a encenderse.',
      motivation: 'Descubrir quién le quitó la memoria a su madre y proteger a Clara.',
      relationships: 'Confía plenamente en Clara y escucha con cautela las advertencias de Noah.',
      speechStyle: 'Directo, emotivo y sincero.',
      evolution: 'Pasa del miedo a la determinación de enfrentar el faro sumergido.',
      lock: createDefaultLock({
        age: '23 años',
        face: 'Ojos azul grisáceo expresivos, facciones jóvenes definidas',
        hair: 'Cabello negro despeinado hasta la nuca',
        clothing: 'Abrigo largo oscuro de cuello alto y botas de cuero',
        colors: 'Azul noche, carbón y reflejos dorados',
        voice: 'Masculina joven, emotiva y cercana',
        fixedTraits: 'Siempre permanece cerca de Clara en la grieta de luz',
      }),
    },
    {
      id: 'char-noah',
      name: 'Noah',
      role: 'Guía misterioso · Vigía de las mareas de luz',
      age: '26 años',
      appearance: 'Cabello oscuro con mechones plateados, bufanda gastada y bolso de explorador.',
      personality: 'Observador, alerta y reservado; conoce las reglas peligrosas del faro.',
      backstory: 'Sobrevivió a la última marea de luz y descubrió que el faro recuerda los nombres de quienes se acercan.',
      motivation: 'Impedir que el faro robe más recuerdos antes de que se abra la grieta.',
      relationships: 'Advierte a Elian y Clara sobre el precio real de acercarse a la luz.',
      speechStyle: 'Breve, tenso y con tono de advertencia.',
      evolution: 'Se convierte en el guía indispensable para sobrevivir a la ciudad sumergida.',
      lock: createDefaultLock({
        age: '26 años',
        face: 'Mirada intensa y alerta, rasgos angulosos',
        hair: 'Cabello oscuro con mechones plateados al frente',
        clothing: 'Chaqueta de viaje desgastada, bufanda oscura y bolso cruzado',
        colors: 'Gris tormenta, negro azulado y destellos violeta',
        voice: 'Masculina grave, tensa y misteriosa',
        fixedTraits: 'Bufanda oscura al viento y bolso de exploración',
      }),
    },
  ];
}

export function buildVerticalEpisodeFrames(
  characters: CharacterData[],
  startOrder: number
): CanvasFrame[] {
  return EPISODE_FRAME_SPECS.map((spec, idx) => {
    const promptWithLock = applyCharacterLockToPrompt(
      spec.imagePrompt,
      spec.characterIds,
      characters
    );
    return {
      id: spec.id,
      order: startOrder + idx,
      sequence: VERTICAL_EPISODE_SEQUENCE,
      title: spec.title,
      shotType: spec.shotType,
      imageDescription: spec.imageDescription,
      imagePrompt: promptWithLock,
      imageUrl: spec.imageUrl,
      characterIds: [...spec.characterIds],
      effects: [...spec.effects],
      dialogue: `${spec.speaker}: «${spec.line}»`,
      voice: spec.voice,
      music: VERTICAL_EPISODE_MUSIC,
      sfx: spec.sfx,
      subtitles: spec.line,
      durationSec: 6,
      status: 'aprobada',
      paletteIndex: spec.paletteIndex,
      episodeId: VERTICAL_EPISODE_ID,
      speaker: spec.speaker,
      narration: spec.narration,
      isVertical: true,
    };
  });
}

export function buildVerticalEpisodeFormatBlock(): string {
  const lines = [
    EPISODE_FORMAT_MARKER,
    `Título: ${VERTICAL_EPISODE_TITLE}`,
    'Formato: Serie vertical 9:16 · 10 cuadros · Duración exacta: 1:00 (6 segundos por cuadro)',
    `Música: ${VERTICAL_EPISODE_MUSIC}`,
    '',
    ...EPISODE_FRAME_SPECS.map(
      (s, i) =>
        `${i + 1}. (${s.timeRange}) ${s.speaker}: «${s.line}»\n   Voz: ${s.voice} | Visual 9:16: ${s.beat} — ${s.title}`
    ),
    '',
    'Cierre: Final con suspenso antes del Episodio 2.',
  ];
  return lines.join('\n');
}

function isUltimoRecuerdo(project: NexoProject): boolean {
  if (project.id === 'proyecto-ejemplo-ultimo-recuerdo') return true;
  const titleNorm = (project.title || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
  return titleNorm.includes('el ultimo recuerdo');
}

/**
 * Safely and idempotently adds «Episodio 1: La luz bajo el agua» (10 frames × 6s = 1:00 exact)
 * to «El Último Recuerdo» WITHOUT ever deleting or overwriting existing frames or projects.
 */
export function ensureVerticalTestEpisode(project: NexoProject): NexoProject {
  if (!isUltimoRecuerdo(project)) return project;

  const existingFrames = Array.isArray(project.frames) ? project.frames : [];
  const hasEpisodeFrames = existingFrames.some(
    (f) =>
      f.episodeId === VERTICAL_EPISODE_ID ||
      f.id?.startsWith('epv1-fr-') ||
      f.sequence === VERTICAL_EPISODE_SEQUENCE
  );

  // Idempotently ensure Elian & Noah exist in characters without removing Clara/Mateo/Sergio
  const existingChars = Array.isArray(project.characters) ? project.characters : [];
  const nextChars = [...existingChars];
  for (const ch of createEpisodeCharacters()) {
    if (!nextChars.some((c) => c.id === ch.id || c.name.toLowerCase() === ch.name.toLowerCase())) {
      nextChars.push(ch);
    }
  }

  let nextFrames = existingFrames;
  if (!hasEpisodeFrames) {
    const maxOrder = existingFrames.reduce((max, f) => Math.max(max, Number(f.order) || 0), 0);
    const epFrames = buildVerticalEpisodeFrames(nextChars, maxOrder + 1);
    nextFrames = [...existingFrames, ...epFrames];
  }

  // Idempotently ensure chapter entry exists
  const existingChapters = Array.isArray(project.chapters) ? project.chapters : [];
  const hasChapter = existingChapters.some(
    (c) => c.id === 'ch-vert-1' || c.title.toLowerCase().includes('la luz bajo el agua')
  );
  const nextChapters = hasChapter
    ? existingChapters
    : [
        ...existingChapters,
        {
          id: 'ch-vert-1',
          number: existingChapters.length + 1,
          title: VERTICAL_EPISODE_TITLE,
          summary:
            'Episodio de serie vertical 9:16 (10 cuadros · 1:00 exacto). El faro de Aurelia despierta bajo el agua y revela una amenaza que conoce los nombres de Elian, Clara y Noah.',
          scenes: EPISODE_FRAME_SPECS.map((s) => `${s.timeRange} · ${s.speaker}: «${s.line}»`),
          cliffhanger: 'Ya es tarde... el faro sabe nuestros nombres.',
        },
      ];

  // Idempotently ensure memory fact exists
  const existingMemory = Array.isArray(project.memory) ? project.memory : [];
  const hasMem = existingMemory.some((m) => m.id === 'mem-epv1');
  const nextMemory = hasMem
    ? existingMemory
    : [
        {
          id: 'mem-epv1',
          category: 'hecho' as const,
          title: `${VERTICAL_EPISODE_TITLE} (1:00)`,
          detail:
            'Episodio vertical de prueba de 10 cuadros × 6 s con Narradora, Elian, Clara y Noah. Final con suspenso: el faro sabe sus nombres.',
          source: 'Serie vertical · NEXO INFINITY',
        },
        ...existingMemory,
      ];

  // Idempotently ensure Serie vertical format text includes Episode 1 script
  const existingFormats = project.formats || ({} as NexoProject['formats']);
  const currentVertical = existingFormats.serie_vertical || '';
  const hasFormatBlock =
    currentVertical.includes(EPISODE_FORMAT_MARKER) ||
    currentVertical.includes(VERTICAL_EPISODE_TITLE);
  const nextVertical = hasFormatBlock
    ? currentVertical
    : `${buildVerticalEpisodeFormatBlock()}\n\n${currentVertical}`.trim();

  // If nothing changed, return exact reference to avoid unnecessary writes
  if (
    hasEpisodeFrames &&
    hasChapter &&
    hasMem &&
    hasFormatBlock &&
    nextChars.length === existingChars.length
  ) {
    return project;
  }

  return {
    ...project,
    characters: nextChars,
    frames: nextFrames,
    chapters: nextChapters,
    memory: nextMemory,
    formats: {
      ...existingFormats,
      serie_vertical: nextVertical,
    },
  };
}

export function getVerticalEpisodeFrames(project: NexoProject): CanvasFrame[] {
  return (project.frames || [])
    .filter(
      (f) =>
        f.episodeId === VERTICAL_EPISODE_ID ||
        f.id?.startsWith('epv1-fr-') ||
        f.sequence === VERTICAL_EPISODE_SEQUENCE
    )
    .sort((a, b) => (a.order || 0) - (b.order || 0));
}

export function getSpeakerFromFrame(frame: CanvasFrame): string {
  if (frame.speaker && frame.speaker.trim()) return frame.speaker.trim();
  const dlg = (frame.dialogue || '').trim();
  const match = dlg.match(/^([A-Za-zÁÉÍÓÚáéíóúÑñ]+)\s*(?:\([^)]*\))?\s*:/);
  return match ? match[1] : '';
}

export function getCleanSubtitleLine(frame: CanvasFrame): string {
  const sub = (frame.subtitles || '').trim();
  if (sub) return sub;
  const dlg = (frame.dialogue || '').trim();
  return dlg.replace(/^[^:]+:\s*[«"]?/, '').replace(/[»"]$/, '').trim();
}
