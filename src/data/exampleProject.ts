import { CharacterData, CharacterLock, NexoProject } from '../types';

export const EXAMPLE_ASSETS = {
  heroCover: '/src/assets/images/hero_universe_cover_1797819273156.jpg',
  frameCity: '/src/assets/images/frame_01_city_1797819273506.jpg',
  frameProtagonist: '/src/assets/images/frame_02_protagonist_1797819275135.jpg',
  frameDiscovery: '/src/assets/images/frame_03_discovery_1797819274727.jpg',
  frameConfrontation: '/src/assets/images/frame_04_confrontation_1797819275179.jpg',
  verticalCover: '/src/assets/images/frame_05_vertical_cover_1797819275206.jpg',
};

export function createDefaultLock(partial?: Partial<CharacterLock>): CharacterLock {
  return {
    locked: true,
    face: partial?.face || 'Rostro expresivo de facciones definidas',
    hair: partial?.hair || 'Cabello oscuro cuidado',
    clothing: partial?.clothing || 'Abrigo o chaqueta en tonos neutros oscuros',
    colors: partial?.colors || 'Negro carbón, gris pizarra y detalles ámbar',
    age: partial?.age || '25 años',
    voice: partial?.voice || 'Voz clara, cercana y con matices emocionales',
    fixedTraits: partial?.fixedTraits || 'Un objeto personal reconocible siempre visible',
  };
}

export function formatCharacterLockSnippet(character: CharacterData): string {
  const l = character.lock;
  const cues = `${character.role || ''} ${l.voice || ''} ${character.appearance || ''} ${l.clothing || ''} ${l.hair || ''}`.toLowerCase(); const genero = /femenin|heroina|heroína|falda|vestido|blusa|chica|mujer|melena|cabello largo|pelo largo/.test(cues) ? '1girl, female character, young woman' : '1boy, MALE PROTAGONIST, young man, masculine face, short hair, flat chest, NOT a girl, NOT feminine'; return `[CHARACTER LOCK: ${genero}, ${character.name} | Edad: ${l.age} | Rostro: ${l.face} | Pelo: ${l.hair} | Ropa: ${l.clothing} | Colores: ${l.colors} | Rasgos fijos: ${l.fixedTraits}]`;
}

export function stripCharacterLockBlocks(prompt: string): string {
  return prompt.replace(/\s*\[CHARACTER LOCK:[^\]]*\]/g, '').trim();
}

export function applyCharacterLockToPrompt(
  prompt: string,
  characterIds: string[],
  characters: CharacterData[]
): string {
  const base = stripCharacterLockBlocks(prompt);
  const locks = characterIds
    .map((id) => characters.find((c) => c.id === id))
    .filter((c): c is CharacterData => Boolean(c && c.lock?.locked))
    .map((c) => formatCharacterLockSnippet(c));

  if (locks.length === 0) return base;
  return `${base}\n${locks.join('\n')}`;
}

export function createExampleProject(): NexoProject {
  const now = new Date().toISOString();
  const characters: CharacterData[] = [
    {
      id: 'char-clara',
      name: 'Clara Mendoza',
      role: 'Aliada del protagonista · Cartógrafa de recuerdos',
      age: '24 años',
      appearance: 'Cabello oscuro ondulado, capa gruesa de lana gris carbón, manos manchadas de tinta sepia y brújula de latón.',
      personality: 'Analítica, valiente bajo presión, reservada con sus emociones pero leal hasta el final.',
      backstory: 'Creció dibujando los mapas que su padre dejó incompletos antes de desaparecer en la Torre del Minuto Cero.',
      motivation: 'Recuperar el último recuerdo perdido de su familia y evitar que la segunda inundación destruya los barrios del muelle.',
      relationships: 'Desconfía inicialmente de Mateo, pero entre ambos nace un vínculo profundo al descubrir que comparten un pasado borrado.',
      speechStyle: 'Preciso y observador; hace preguntas breves que desarman excusas.',
      evolution: 'Pasa de protegerse tras sus mapas a atreverse a sentir y recordar la verdad junto a Mateo.',
      lock: {
        locked: true,
        face: 'Ojos ámbar oscuros, cejas definidas, piel clara con ligero rubor frío',
        hair: 'Cabello castaño casi negro, ondulado hasta los hombros, flequillo abierto',
        clothing: 'Capa larga de lana gris carbón con broche de latón sobre blusa oscura',
        colors: 'Gris carbón, azul noche y acentos dorados envejecidos',
        age: '24 años',
        voice: 'Femenina joven, firme, serena y ligeramente melancólica',
        fixedTraits: 'Brújula antigua de latón siempre encendida en la mano izquierda',
      },
    },
    {
      id: 'char-mateo',
      name: 'Mateo Valdés',
      role: 'Coprotagonista · Guardián fugitivo',
      age: '27 años',
      appearance: 'Chaqueta oscura gastada por la sal, cicatriz discreta en la ceja, mirada alerta y sonrisa contenida.',
      personality: 'Ingenioso, protector, impulsivo cuando siente que alguien inocente corre peligro.',
      backstory: 'Fue aprendiz del antiguo gremio de relojeros antes de ser acusado de robar el reloj de bolsillo invertido.',
      motivation: 'Conservar el último recuerdo de su madre y saldar la promesa que olvidó hacerle a Clara.',
      relationships: 'Choca con Clara por los métodos, pero se interpone sin dudarlo cuando los guardias la acorralan.',
      speechStyle: 'Ágil, con humor seco en momentos tensos, profundamente sincero cuando baja la guardia.',
      evolution: 'Deja de huir solo y elige enfrentar el precio de la verdad para salvar la ciudad.',
      lock: {
        locked: true,
        face: 'Mandíbula marcada, ojos avellana intensos, cicatriz pequeña en la ceja izquierda',
        hair: 'Cabello castaño oscuro despeinado por el viento marino, corto en los lados',
        clothing: 'Chaqueta de cuero y lona oscura salpicada de lluvia sobre jersey negro',
        colors: 'Negro mate, pardo marino y reflejos bronce',
        age: '27 años',
        voice: 'Masculina joven, grave suave, urgente y protectora',
        fixedTraits: 'Reloj de bolsillo de plata con cadena roto en el bolsillo derecho',
      },
    },
    {
      id: 'char-sergio',
      name: 'Magistrado Sergio Alcázar',
      role: 'Antagonista · Guardián del Puerto',
      age: '52 años',
      appearance: 'Abrigo negro impecable con broche de bronce, voz grave, reloj de cadena oculto en el guante.',
      personality: 'Calculador, sereno, convencido de que borrar la memoria del pueblo evita el dolor.',
      backstory: 'Firmó la orden que selló la torre hace doce años para ocultar el desastre que causó.',
      motivation: 'Silenciar el péndulo para siempre antes de que el puerto recuerde quién abrió las compuertas.',
      relationships: 'Considera a Clara una amenaza heredada y a Mateo un peón incómodo.',
      speechStyle: 'Cortés y frío; nunca alza la voz porque sabe que su presencia intimida.',
      evolution: 'Su control impecable se quiebra al darse cuenta de que no puede gobernar una ciudad que vuelve a recordar.',
      lock: {
        locked: true,
        face: 'Mirada fría grisácea, barba corta entrecana impecable, gesto imperturbable',
        hair: 'Cabello plateado peinado hacia atrás con rigor',
        clothing: 'Abrigo largo negro ceremonial con cuello alto y guantes de piel',
        colors: 'Negro absoluto, plata fría y un único broche bronce oscuro',
        age: '52 años',
        voice: 'Masculina madura, profunda, pausada y autoritaria',
        fixedTraits: 'Broche circular de bronce en la solapa izquierda',
      },
    },
  ];

  const baseFrames = [
    {
      id: 'fr-01',
      order: 1,
      sequence: 'Episodio 1 · Apertura',
      title: 'La ciudad de los faroles',
      shotType: 'Plano general aéreo',
      imageDescription: 'Vista panorámica de Bahía de Veralia al anochecer con canales de piedra, linternas doradas flotando y un enorme engranaje de bronce visible bajo el agua oscura.',
      imagePrompt: 'Atmospheric wide establishing shot of a flooded ancient coastal town at dusk, intricate stone canals illuminated by floating warm gold paper lanterns, towering submerged bronze clock gear faintly visible beneath dark rippling water, mystery and wonder, cinematic anime film background art, rich shadow detail, no text',
      imageUrl: EXAMPLE_ASSETS.frameCity,
      characterIds: [],
      dialogue: 'Voz en off: "Nadie recuerda qué día se detuvo el reloj bajo la bahía."',
      voice: 'Narradora · grave y serena',
      music: 'Cello solitario con notas largas',
      sfx: 'Oleaje suave y faroles rozando el agua',
      subtitles: 'Nadie recuerda qué día se detuvo el reloj bajo la bahía.',
      durationSec: 6,
      status: 'aprobada' as const,
      paletteIndex: 0,
    },
    {
      id: 'fr-02',
      order: 2,
      sequence: 'Episodio 1 · Apertura',
      title: 'La Torre del Minuto Cero',
      shotType: 'Plano cinematográfico amplio',
      imageDescription: 'La gran torre de reloj iluminada con esfera ámbar alzándose sobre el mar quieto y un puente de piedra cubierto de faroles entre la niebla.',
      imagePrompt: 'Cinematic wide-angle concept art of a mysterious sunken clocktower rising from calm dark indigo waters at twilight, warm amber lanterns glowing along arched stone bridges, drifting mist, dramatic fantasy-mystery atmosphere, Leica 35mm film grain aesthetic, moody dark slate and gold color palette, no text',
      imageUrl: EXAMPLE_ASSETS.heroCover,
      characterIds: [],
      dialogue: 'Narrador: "Pero esta noche, la esfera volvió a encenderse para devolver un solo recuerdo."',
      voice: 'Narrador · pausado y misterioso',
      music: 'Tensión ascendente con cuerdas bajas',
      sfx: 'Campana lejana reverberando en la bruma',
      subtitles: 'Pero esta noche, la esfera volvió a encenderse.',
      durationSec: 6,
      status: 'aprobada' as const,
      paletteIndex: 1,
    },
    {
      id: 'fr-03',
      order: 3,
      sequence: 'Episodio 1 · El hallazgo',
      title: 'Clara en el observatorio',
      shotType: 'Plano medio',
      imageDescription: 'Clara Mendoza vestida con capa oscura dentro de su observatorio de cristal bajo la lluvia, mirando el mapa iluminado por la luz dorada de su brújula.',
      imagePrompt: 'Cinematic medium close-up of a young woman cartographer wearing a dark wool cloak inside a rain-streaked glass observatory at night, holding an ornate brass pocket compass emitting a soft warm golden glow on her face, mystery fantasy aesthetic, shallow depth of field, high-contrast warm and cool lighting, no text',
      imageUrl: EXAMPLE_ASSETS.frameProtagonist,
      characterIds: ['char-clara'],
      dialogue: 'Clara: "El norte ya no apunta al mar… apunta al recuerdo que intenté olvidar."',
      voice: 'Clara · firme e intrigada',
      music: 'Piano íntimo en tono menor',
      sfx: 'Lluvia fina sobre cristal y plumilla en papel',
      subtitles: 'El norte ya no apunta al mar… apunta al recuerdo que olvidé.',
      durationSec: 5,
      status: 'lista' as const,
      paletteIndex: 2,
    },
    {
      id: 'fr-04',
      order: 4,
      sequence: 'Episodio 1 · El hallazgo',
      title: 'El reloj invertido',
      shotType: 'Primer plano cenital',
      imageDescription: 'Reloj de bolsillo de plata abierto con números romanos al revés sobre pizarra mojada junto a un mapa náutico antiguo iluminado por una vela cálida.',
      imagePrompt: 'Dramatic overhead cinematic close-up of an antique silver pocket clock with reversed Roman numerals resting on wet dark slate beside a hand-drawn nautical parchment map, illuminated by warm amber candlelight, glistening raindrops, tactile realistic textures, mystery thriller cinematography, no text',
      imageUrl: EXAMPLE_ASSETS.frameDiscovery,
      characterIds: ['char-clara', 'char-mateo'],
      dialogue: 'Clara (susurro): "Está retrocediendo… y tiene nuestras dos iniciales grabadas."',
      voice: 'Clara · susurro tenso',
      music: 'Silencio breve con pulso grave',
      sfx: 'Tictac metálico invertido',
      subtitles: 'Está retrocediendo… y tiene nuestras iniciales grabadas.',
      durationSec: 5,
      status: 'lista' as const,
      paletteIndex: 3,
    },
    {
      id: 'fr-05',
      order: 5,
      sequence: 'Episodio 1 · El puente',
      title: 'Encuentro bajo el farol',
      shotType: 'Plano general simétrico',
      imageDescription: 'Clara y Mateo frente a frente en medio del Puente de los Siete Faroles bajo la lluvia nocturna y la niebla, iluminados por un único farol dorado.',
      imagePrompt: 'Romantic action cinematic wide shot on a narrow fog-drenched stone archway bridge at night during light rain, two silhouetted young figures facing each other closely across the center, a warm golden glass lantern hanging between them cutting through the blue-black mist, dramatic emotional cinema still, no text',
      imageUrl: EXAMPLE_ASSETS.frameConfrontation,
      characterIds: ['char-clara', 'char-mateo'],
      dialogue: 'Mateo: "Nos quedan tres noches antes de perder el último recuerdo que nos une."',
      voice: 'Mateo · voz baja y urgente',
      music: 'Tema romántico melancólico con cuerdas',
      sfx: 'Lluvia ligera y pasos de guardias a lo lejos',
      subtitles: 'Nos quedan tres noches antes de perder nuestro último recuerdo.',
      durationSec: 7,
      status: 'aprobada' as const,
      paletteIndex: 4,
    },
    {
      id: 'fr-06',
      order: 6,
      sequence: 'Episodio 1 · Suspenso',
      title: 'La barca bajo la luna creciente',
      shotType: 'Plano vertical de cierre',
      imageDescription: 'La torre sumergida emerge entre nubes oscuras y una luna creciente dorada ilumina un bote solitario que avanza hacia la entrada de la bóveda.',
      imagePrompt: 'Dramatic vertical movie poster illustration of a massive ancient clocktower emerging from misty dark ocean waters under a thin golden crescent moon, narrow amber light beam piercing the clouds onto a small wooden boat, dark obsidian slate and warm gold palette, atmospheric mystery fantasy art, no text',
      imageUrl: EXAMPLE_ASSETS.verticalCover,
      characterIds: ['char-mateo', 'char-sergio'],
      dialogue: 'Mateo: "¿Estás lista para recordar la noche que ambos juramos borrar?"',
      voice: 'Mateo · sereno y decidido',
      music: 'Clímax contenido que corta a silencio',
      sfx: 'Golpe profundo de campana sumergida',
      subtitles: '¿Estás lista para recordar la noche que juramos borrar?',
      durationSec: 6,
      status: 'pendiente' as const,
      paletteIndex: 0,
    },
  ].map((fr) => ({
    ...fr,
    imagePrompt: applyCharacterLockToPrompt(fr.imagePrompt, fr.characterIds, characters),
  }));

  return {
    id: 'proyecto-ejemplo-ultimo-recuerdo',
    title: 'El Último Recuerdo',
    subtitle: 'Una ciudad sumergida guarda la única memoria capaz de salvarlos.',
    createdAt: now,
    updatedAt: now,
    coverImage: EXAMPLE_ASSETS.heroCover,
    verticalCoverImage: EXAMPLE_ASSETS.verticalCover,
    seed: {
      idea: 'Una cartógrafa solitaria descubre bajo la bahía una torre de reloj que aún late. Cuando encuentra un reloj de bolsillo con números al revés, un guardián fugitivo le revela que ambos tienen solo tres noches para recuperar el último recuerdo antes de perder su pasado para siempre.',
      genres: ['misterio', 'fantasia', 'romance', 'accion', 'drama'],
      audience: 'adulto_joven',
      tone: 'oscuro_cinematografico',
      duration: 'miniserie',
    },
    universe: {
      name: 'Bahía de Veralia',
      tagline: 'Donde la marea borra los nombres, pero el reloj recuerda la verdad.',
      era: 'Época portuaria atemporal con faroles de aceite, latón antiguo y astronomía.',
      atmosphere: 'Niebla azul noche sobre canales de piedra, reflejos ámbar y lluvia fina.',
      locations: [
        {
          id: 'loc-1',
          name: 'La Torre del Minuto Cero',
          description: 'Campanario sumergido hasta la mitad en la bahía. Sus engranajes giran únicamente cuando alguien recuerda una verdad dolorosa.',
        },
        {
          id: 'loc-2',
          name: 'Observatorio de Cristal de Clara',
          description: 'Cúpula húmeda en lo alto del puerto, llena de mapas náuticos, tinta sepia y una brújula que señala hacia el pasado.',
        },
        {
          id: 'loc-3',
          name: 'Puente de los Siete Faroles',
          description: 'Estrecho arco de piedra cubierto de neblina donde ocurren persecuciones e intercambios secretos entre guardias y fugitivos.',
        },
        {
          id: 'loc-4',
          name: 'El Archivo de la Marea Baja',
          description: 'Biblioteca subterránea accesible solo durante cuarenta minutos al amanecer, cuando el mar retrocede.',
        },
      ],
      rules: [
        'Cada campanada inversa borra una memoria valiosa de quien cruza el puente sin decir la verdad.',
        'Los relojes de plata vibran cuando detectan una mentira directa a menos de tres pasos.',
        'La marea obedece al péndulo principal sumergido bajo la Torre del Minuto Cero.',
      ],
      secrets: [
        'El fundador de Veralia no salvó la ciudad del naufragio: la hundió a propósito para ocultar una traición.',
        'Mateo y Clara fueron aliados en un recuerdo que ambos borraron la noche del último eclipse.',
        'La llave del péndulo no es de metal, sino la melodía que cantaban los viejos fareros.',
      ],
      timeline: [
        {
          id: 'tl-1',
          era: 'Año 0',
          title: 'El Primer Silencio',
          description: 'La torre se detiene durante la tormenta mayor y la parte baja del puerto queda bajo el agua.',
        },
        {
          id: 'tl-2',
          era: 'Hace 12 años',
          title: 'La desaparición del cartógrafo',
          description: 'El padre de Clara deja inconcluso el mapa profundo tras bajar a la bóveda.',
        },
        {
          id: 'tl-3',
          era: 'Noche actual',
          title: 'El hallazgo del reloj invertido',
          description: 'El reloj de plata aparece sobre la mesa de Clara mientras la campana vuelve a latir.',
        },
      ],
      musicStyle: 'Cello solitario, piano íntimo en tono menor y percusión grave de engranajes lejanos.',
      soundPalette: 'Lluvia constante en cristal, tictac metálico sumergido, remos en agua oscura y campana profunda.',
    },
    memory: [
      {
        id: 'mem-1',
        category: 'hecho',
        title: 'El reloj de plata camina hacia atrás',
        detail: 'Tiene grabadas las iniciales de Clara y Mateo en la tapa interior.',
        source: 'Capítulo 1',
      },
      {
        id: 'mem-2',
        category: 'relacion',
        title: 'Vínculo olvidado entre Clara y Mateo',
        detail: 'Se protegieron hace tres años durante el eclipse, pero ninguno recuerda el rostro del otro de aquella noche.',
        source: 'Universo base',
      },
      {
        id: 'mem-3',
        category: 'decision',
        title: 'La segunda inundación es evitable',
        detail: 'Si ambos llegan al péndulo antes del amanecer de la tercera noche, podrán decidir si salvan sus recuerdos o el puerto.',
        source: 'Estructura',
      },
    ],
    characters,
    structure: {
      inicio: 'En una noche de lluvia en Bahía de Veralia, Clara descubre un reloj de plata con números al revés que reacciona al brillo de su brújula.',
      conflicto: 'Mateo irrumpe perseguido por los guardias de Alcázar y revela que la torre sumergida volvió a girar hacia atrás.',
      desarrollo: 'Ambos cruzan el Puente de los Siete Faroles y descienden al Archivo de la Marea Baja, donde descubren su pasado compartido.',
      climax: 'Frente al péndulo gigante, Alcázar abre las compuertas para hundir la verdad; Clara y Mateo enfrentan el sacrificio final.',
      desenlace: 'La melodía prohibida detiene la marea al amanecer. Veralia despierta intacta, pero un último recuerdo cambia para siempre sus vidas.',
    },
    chapters: [
      {
        id: 'ch-1',
        number: 1,
        title: 'La hora que camina hacia atrás',
        summary: 'Clara recibe un mapa incompleto y un reloj de bolsillo que late bajo la lluvia. En el puente conoce a Mateo mientras los guardias rodean el canal.',
        scenes: [
          'Vista aérea nocturna de Bahía de Veralia iluminada por linternas flotantes.',
          'Clara estudia el mapa y activa la brújula dorada en su observatorio.',
          'Primer plano del reloj de plata con números romanos invertidos.',
          'Persecución silenciosa bajo los arcos de piedra hasta el encuentro con Mateo.',
        ],
        cliffhanger: 'Justo cuando sus manos se rozan sobre el reloj, la campana sumergida suena por primera vez en doce años y el agua del canal retrocede.',
      },
      {
        id: 'ch-2',
        number: 2,
        title: 'El archivo bajo la marea',
        summary: 'Clara y Mateo aprovechan la retirada del agua para entrar a la biblioteca sumergida y hallan un registro escrito con la letra del padre de Clara.',
        scenes: [
          'Descenso por la escalinata húmeda hacia el archivo oculto.',
          'Descubrimiento de la bitácora sellada con los nombres de ambos.',
          'Emboscada dramática de los faroleros de Alcázar entre las estanterías de piedra.',
        ],
        cliffhanger: 'En la última página del registro hay un retrato reciente: Clara y Mateo ya estuvieron juntos allí, pero ninguno recuerda haberlo vivido.',
      },
    ],
    formats: {
      novela: `Capítulo 1 — La hora que camina hacia atrás

La lluvia golpeaba la cúpula de cristal del observatorio con la paciencia de un relojero viejo. Clara Mendoza inclinó la lámpara de latón sobre el pergamino húmedo. Había trazado los canales de Bahía de Veralia cientos de veces, pero esa noche la tinta parecía moverse sola, dibujando el camino hacia el único recuerdo que le habían arrebatado.

Al abrir su brújula, un resplandor tibio le tiñó los dedos de oro. Sobre la piedra descansaba un reloj de plata con números al revés. Cada pulso metálico le apretaba el pecho, como el eco de una promesa rota.

—No lo abras si valoras lo que aún recuerdas —susurró una voz desde el puente.

En medio de la niebla del Puente de los Siete Faroles, Clara sostuvo la mirada de Mateo Valdés bajo una sola linterna ámbar. Entre los dos latía el peso del peligro y una ternura inexplicable.

—Mi brújula nunca falla —respondió Clara—. ¿Por qué tu nombre está escrito junto al mío?

Antes de que Mateo pudiera contestar, la campana sumergida rompió doce años de silencio. El agua del canal se detuvo en seco.`,

      manga: `MANGA — "El Último Recuerdo" · Capítulo 1
Estilo visual: Alto contraste en tinta negra, lluvia con tramas finas, foco intenso en ojos y manos.

PÁGINA 1
• Viñeta 1 (Panorámica superior): Bahía de Veralia al anochecer. Faroles flotantes y engranajes sumergidos.
  Narración: "En Veralia la marea no solo se lleva barcos. Se lleva recuerdos."
• Viñeta 2 (Plano medio): Clara en el observatorio sosteniendo su brújula dorada [CHARACTER LOCK aplicado].
  SFX: "TIC... TIC..."
• Viñeta 3 (Primer plano inclinado): Reloj de plata abierto con números al revés.
  Clara (pensando): "Las dos iniciales… ¿quién es Mateo?"

PÁGINA 2
• Viñeta 1 (Acción vertical): Mateo irrumpe corriendo por los charcos del puente.
  SFX: "¡PLASH!"
• Viñeta 2 (Contraplano dramático): Cara a cara bajo el farol en la lluvia.
  Mateo: "Si los guardias te ven con ese reloj, borrarán tu historia antes del alba."
• Viñeta 3 (Doble altura de suspenso): La campana sumergida vibra bajo el mar.
  SFX: "D O O O O M"
  Pie: "Continuará — El agua acaba de retroceder."`,

      anime: `ANIME — "El Último Recuerdo" · Episodio 1
Dirección de arte: Paleta índigo profunda, iluminación ámbar cinematográfica, lluvia con desenfoque suave.

ESCENA 01 — EXT. BAHÍA DE VERALIA — CREPÚSCULO (0:00 - 0:18)
• Cámara: Paneo aéreo descendente hasta revelar el engranaje de bronce bajo el agua.
• Música: Cello solitario + acorde grave de piano.
• SFX: Oleaje suave, murmullo lejano del puerto.

ESCENA 02 — INT. OBSERVATORIO DE CRISTAL — NOCHE (0:18 - 0:42)
• Cámara: Acercamiento lento hacia Clara Mendoza (broche de latón, capa gris carbón).
• Voz de Clara: "Los mapas contaban el pasado. Nunca pensé que uno me devolvería lo que perdí."
• SFX: Lluvia constante sobre cristal.

ESCENA 03 — EXT. PUENTE DE LOS SIETE FAROLES — NOCHE (0:42 - 1:18)
• Cámara: Plano secuencia lateral entre la niebla. El farol central corta la oscuridad.
• Voz de Mateo: "Nos quedan tres noches antes de que la ciudad olvide quién somos."
• Acción: Pasos de guardias al fondo. Corte en sus dedos tocando la tapa de plata.`,

      pelicula: `GUION DE PELÍCULA CORTA — "EL ÚLTIMO RECUERDO"

1. EXT. BAHÍA DE VERALIA — ATARDECER
Aguas oscuras rodean los arcos de piedra. Faroles flotan hacia la Torre del Minuto Cero.

2. INT. OBSERVATORIO DE CRISTAL — NOCHE
CLARA (24) revisa el mapa bajo la lluvia. Su brújula se enciende sobre un reloj de plata invertido.

                    CLARA
          (en susurro)
          Los números… caminan hacia atrás.

3. EXT. PUENTE DE LOS SIETE FAROLES — NOCHE
Una linterna cálida pende en la niebla. MATEO (27) emerge agitado.

                    MATEO
          Dámelo, Clara. Si Alcázar lo encuentra, te quitará
          el último recuerdo que te queda.

                    CLARA
          ¿Y tú cómo sabes qué perdí?

Mateo baja la mirada con dolor contenido.

                    MATEO
          Porque estuve ahí la noche que lo entregaste para
          salvarme.

Estalla una campanada profunda bajo el puente.

FADE OUT.`,

      serie_vertical: `SERIE VERTICAL 9:16 — "El Último Recuerdo" · Episodio 1 (58 s)

[00:00 - 00:02] GANCHO EN 2 SEGUNDOS
Visual: Primer plano del reloj de plata retrocediendo bajo la lluvia.
Texto grande: "Si este reloj se detiene, olvidas a quien amas."
SFX: Campanada grave + golpe seco.

[00:02 - 00:15] CONTEXTO INMEDIATO
Visual: Corte rápido de Bahía de Veralia iluminada por faroles.
Voz en off: "En mi ciudad la marea borra los recuerdos más valiosos."

[00:15 - 00:34] EL HALLAZGO
Visual: Clara abriendo la brújula dorada en el observatorio.
Subtítulo: "Encontré un reloj invertido con nuestras iniciales grabadas."

[00:34 - 00:50] DRAMA Y ROMANCE EN EL PUENTE
Visual: Clara y Mateo frente a frente bajo la linterna en 9:16.
Mateo: "Nos quedan tres noches para recuperar nuestro último recuerdo."

[00:50 - 00:58] FINAL DE SUSPENSO
Visual: La torre sumergida se enciende y el agua retrocede.
Texto: "¿Guardarías tu memoria o salvarías la ciudad? Parte 2 pronto."`,

      comic: `CÓMIC A COLOR — "El Último Recuerdo" · Número 1
Paleta: Azul noche, piedra gris húmeda, ámbar cálido y oro antiguo.

PÁGINA 1 (4 viñetas)
• Viñeta 1 (Panorámica superior): Bahía de Veralia al anochecer.
  Cartucho: "Bahía de Veralia. Tres noches para recordar."
• Viñeta 2 (Izquierda): Clara con la brújula encendida sobre el mapa.
  Globo (Clara): "El norte ya no apunta al mar."
• Viñeta 3 (Derecha): El reloj de plata abierto junto a una vela.
  Cartucho: "Cada campanada borra un nombre."
• Viñeta 4 (Base dramática): Clara y Mateo bajo el farol en la lluvia.
  Globo (Mateo): "Corre antes de que Alcázar nos alcance."
  Globo (Clara): "No me moveré hasta saber la verdad."`,

      audiolibro: `GUION DE AUDIOLIBRO — "El Último Recuerdo" · Capítulo 1

[MÚSICA: 4 s — cello solitario y agua calma]
[EFECTO: lluvia suave sobre vidrio]

NARRADOR (voz cálida, pausada, íntima):
En Bahía de Veralia nadie pregunta por qué los faroles nunca se apagan. [pausa 1 s] Solo quienes perdieron un nombre saben que la respuesta duerme bajo la marea.

[EFECTO: tictac lento e invertido]

Clara Mendoza cerró el mapa. Su brújula de latón pesaba como una despedida que aún no había comprendido.

CLARA (susurro firme):
"Los números están al revés…"

[MÚSICA: entra piano en tono menor]
[EFECTO: pasos rápidos sobre piedra mojada]

En el Puente de los Siete Faroles la esperaba Mateo. No traía armas; solo la urgencia de quien corre para rescatar un recuerdo antes de que el mar se lo trague para siempre.

[EFECTO: campanada grave con eco largo]
[pausa 2 s]

NARRADOR:
Esa noche, el reloj sumergido respondió.

[MÚSICA DE CIERRE: descenso lento hasta silencio]`,
    },
    frames: baseFrames,
    publish: {
      coverTitle: 'El Último Recuerdo',
      coverSubtitle: 'Episodio 1 · Un universo bajo la niebla',
      aiNotice: 'Aviso de transparencia: Parte de los recursos visuales, voces o adaptaciones creativas de esta obra pueden estar apoyados por herramientas de inteligencia artificial. Historia 100 % original de su autor.',
      facebook: {
        title: 'El Último Recuerdo — Episodio 1',
        description: 'En una ciudad sumergida entre faroles y lluvia, una cartógrafa encuentra un reloj de bolsillo que camina hacia atrás. Cuando un fugitivo aparece en el puente, ambos descubren que solo tienen tres noches para recuperar el último recuerdo antes de perder su pasado. ¿Qué decisión tomarías tú?',
        hashtags: '#ElUltimoRecuerdo #HistoriaOriginal #Misterio #Fantasia #Drama #NexoVerseStudio',
        cta: 'Guarda esta publicación para ver el Episodio 2.',
      },
      tiktok: {
        title: 'Si este reloj se detiene, olvidas a quien amas',
        description: 'Parte 1 de mi historia original «El Último Recuerdo» (misterio, fantasía, romance, acción y drama). Creada dentro de NexoVerse Studio con NEXO INFINITY.',
        hashtags: '#ElUltimoRecuerdo #HistoriaOriginal #Misterio #Fantasia #SerieVertical #NexoVerse',
        cta: 'Comenta "PARTE 2" para el episodio en el archivo sumergido.',
      },
      youtube: {
        title: 'El Último Recuerdo | Episodio 1 (Misterio, Fantasía, Romance y Acción)',
        description: 'Bienvenidos a Bahía de Veralia dentro de NexoVerse Universe. Clara Mendoza descubre un reloj de plata invertido justo cuando la torre sumergida vuelve a sonar tras doce años de silencio.\n\nNota de transparencia: Obra 100 % original que puede apoyarse en herramientas digitales y de inteligencia artificial en su producción visual o sonora.',
        hashtags: '#ElUltimoRecuerdo #HistoriaOriginal #PeliculaCorta #Audiolibro #NexoVerseStudio',
        cta: 'Suscríbete para seguir los próximos episodios.',
      },
      checklist: [
        { id: 'ck-1', label: 'Revisar que los nombres y la historia sean 100 % originales', done: true },
        { id: 'ck-2', label: 'Confirmar que NEXO CHARACTER LOCK esté bloqueado en los protagonistas', done: true },
        { id: 'ck-3', label: 'Verificar ortografía de subtítulos y portada', done: true },
        { id: 'ck-4', label: 'Incluir aviso de contenido generado o apoyado con IA', done: true },
        { id: 'ck-5', label: 'Comprobar que el gancho ocurra en los primeros 2 segundos', done: false },
        { id: 'ck-6', label: 'Revisar música y efectos antes de subir', done: false },
      ],
    },
    directorHistory: [
      {
        id: 'dir-welcome',
        timestamp: now,
        command: 'Preparar NexoVerse Universe con ejemplo inicial',
        plan: [
          'Cargar universo Bahía de Veralia con 4 lugares y 3 reglas',
          'Configurar 3 personajes con NEXO CHARACTER LOCK activado',
          'Registrar hechos, relaciones y decisiones en Memoria del Universo',
          'Armar 6 cuadros conectados en NEXO INFINITY con prompts bloqueados',
          'Adaptar los 7 formatos narrativos y textos de publicación',
        ],
        summary: 'Se cargó el proyecto de ejemplo «El Último Recuerdo» (misterio, fantasía, romance, acción y drama) listo para explorar y editar.',
        actions: [
          '3 fichas de personaje con rasgos fijos bloqueados en NEXO CHARACTER LOCK',
          '3 entradas iniciales en Memoria del Universo',
          '6 cuadros en NEXO INFINITY listos para Vista Video',
          '7 formatos adaptados: Novela, Manga, Anime, Película corta, Serie vertical, Cómic y Audiolibro',
        ],
        targetSection: 'lienzo',
      },
    ],
  };
}
