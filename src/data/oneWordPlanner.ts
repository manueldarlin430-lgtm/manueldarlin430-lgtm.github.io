import {
  AudienceId,
  ChapterData,
  CharacterData,
  DurationId,
  FORMAT_META,
  FormatId,
  GENRE_OPTIONS,
  GenreId,
  NexoProject,
  OneWordCreativePlan,
  ProductionStageId,
  ProductionStageState,
  ProductionStageStatus,
  StorySeedInput,
  TONE_OPTIONS,
  ToneId,
} from '../types';
import { createDefaultLock } from './exampleProject';
import {
  createDefaultLessons,
  createDefaultUpdateProposals,
} from './learningDefaults';
import {
  buildFormatsFromProjectData,
  buildFramesFromStory,
  buildPublishData,
  uid,
} from '../lib/storyGenerator';

export const ONE_WORD_EXAMPLES: string[] = [
  'Farero',
  'Dragón',
  'Eclipse',
  'Renacer',
  'Océano',
  'Desaparecida',
  'Inmortal',
  'Portal',
];

interface WordTemplate {
  key: string;
  match: string[];
  title: string;
  tagline: string;
  concept: string;
  genres: GenreId[];
  audience: AudienceId;
  tone: ToneId;
  duration: DurationId;
  premise: string;
  synopsis: string;
  conflict: string;
  worldName: string;
  worldEra: string;
  worldRules: string[];
  locations: { name: string; description: string }[];
  characters: { name: string; role: string; age: string; trait: string; appearance: string }[];
  relationships: string[];
  secrets: string[];
  timeline: { era: string; title: string; description: string }[];
  seasons: string[];
  chapters: { number: number; title: string; summary: string; cliffhanger: string }[];
}

const WORD_TEMPLATES: WordTemplate[] = [
  {
    key: 'farero',
    match: ['farero', 'faro', 'luz'],
    title: 'El Último Farero',
    tagline: 'Cada vez que la lámpara se enciende, el mar devuelve un secreto.',
    concept: 'Un drama de misterio marítimo sobre un guardián que guía barcos que ya no existen.',
    genres: ['misterio', 'fantasia', 'drama'],
    audience: 'todo_publico',
    tone: 'misterioso_intimo',
    duration: 'miniserie',
    premise: 'Mateo hereda el faro de Roca Gris y descubre que su luz abre cartas de náufragos del futuro.',
    synopsis: 'En un pueblo costero aislado por la niebla, Mateo solo debía cuidar la torre hasta el invierno. Una noche, el haz dorado proyecta nombres grabados en el agua. Junto a Sofía, una cartógrafa escéptica, deberá decidir si apaga el faro para salvar al pueblo o lo mantiene encendido para traer de vuelta a quienes desaparecieron.',
    conflict: 'Cada noche que el faro brilla acerca a los perdidos, pero también borra un recuerdo del pueblo.',
    worldName: 'Costa de Roca Gris',
    worldEra: 'Época atemporal con faros mecánicos y barcos antiguos',
    worldRules: [
      'La luz dorada solo se enciende si hay niebla espesa.',
      'Cada señal del faro dura exactamente 60 segundos.',
      'Nadie puede salir al mar sin escuchar primero tres campanadas.',
    ],
    locations: [
      { name: 'Faro de Roca Gris', description: 'Torre alta de piedra oscura con lente de cristal ámbar sobre un acantilado.' },
      { name: 'Muelle de los Ecos', description: 'Embarcadero de madera húmeda donde llegan botellas selladas.' },
      { name: 'Archivo del Pueblo', description: 'Sala pequeña llena de mapas salinos y diarios de capitanes.' },
    ],
    characters: [
      { name: 'Mateo', role: 'Protagonista · Farero', age: '29 años', trait: 'Observador, protector y paciente', appearance: 'Abrigo azul marino gastado, bufanda ocre, mirada tranquila y cicatriz pequeña en la ceja.' },
      { name: 'Sofía', role: 'Coprotagonista · Cartógrafa', age: '27 años', trait: 'Curiosa, valiente y analítica', appearance: 'Chaqueta de cuero café, cabello oscuro recogido, cuaderno de mapas siempre en mano.' },
      { name: 'Capitán Bruno', role: 'Antagonista misterioso', age: '54 años', trait: 'Calculador y obsesionado con el pasado', appearance: 'Capa gris larga, reloj de latón y voz grave pausada.' },
    ],
    relationships: [
      'Mateo y Sofía pasan de desconfiar a depender uno del otro para descifrar la luz.',
      'Bruno fue el antiguo mentor del padre de Mateo y oculta por qué abandonó el faro.',
    ],
    secrets: [
      'La lente del faro fue tallada con piedra de un barco hundido hace cien años.',
      'El primer mensaje que llega del futuro lleva la letra de Mateo.',
    ],
    timeline: [
      { era: 'Hace 100 años', title: 'El hundimiento del Alba', description: 'Desaparece el navío más grande de la costa en una noche sin luna.' },
      { era: 'Presente', title: 'La primera señal dorada', description: 'Mateo enciende el faro y recibe el primer nombre escrito en el agua.' },
      { era: 'Clímax', title: 'La marea de tres campanadas', description: 'El pueblo debe elegir qué recuerdos conservar.' },
    ],
    seasons: ['Temporada 1: La señal en la niebla (5 episodios)', 'Temporada 2: El mar detrás del cristal'],
    chapters: [
      { number: 1, title: 'La lámpara que no dormía', summary: 'Mateo sube a la torre y nota que la lente gira sola hacia un barco invisible.', cliffhanger: 'Una botella golpea el muelle con el nombre de Sofía.' },
      { number: 2, title: 'El mapa de sal', summary: 'Sofía compara las coordenadas de la luz con registros perdidos del archivo.', cliffhanger: 'Las coordenadas apuntan debajo de la plaza del pueblo.' },
      { number: 3, title: 'La promesa del capitán', summary: 'Bruno regresa exigiendo la llave del cuarto inferior del faro.', cliffhanger: 'Mateo descubre que su padre jamás abandonó la isla.' },
    ],
  },
  {
    key: 'dragon',
    match: ['dragon', 'dragón', 'fuego'],
    title: 'Ceniza y Escama',
    tagline: 'El último dragón no nació para destruir el reino, sino para recordarlo.',
    concept: 'Fantasía épica sobre una aprendiz de herrera que encuentra un huevo vivo bajo las cenizas.',
    genres: ['fantasia', 'accion', 'drama'],
    audience: 'juvenil',
    tone: 'epico_emocionante',
    duration: 'miniserie',
    premise: 'Cuando Kira forja una espada con metal estelar, despierta a un pequeño dragón perseguido por la Corona.',
    synopsis: 'Durante siglos la gente creyó que los dragones eran solo ceniza y mito. Kira trabaja en la herrería más humilde del valle cuando una piedra ardiente eclosiona en sus manos. Para proteger a la criatura deberá cruzar la montaña prohibida antes de que el ejército real descubra su secreto.',
    conflict: 'Si el rey captura al dragón, encenderá una guerra eterna; si Kira lo oculta, pone en peligro a su aldea.',
    worldName: 'Reino de Brasa Alta',
    worldEra: 'Edad antigua de piedra, forjas volcánicas y murallas de bronce',
    worldRules: [
      'El fuego del dragón solo responde al ánimo de quien lo cuida.',
      'El hierro común se derrite cerca de una escama viva.',
      'Cada luna roja debilita las alas durante una hora.',
    ],
    locations: [
      { name: 'La Forja del Valle', description: 'Taller iluminado por brasas naranjas y rodeado de humo suave.' },
      { name: 'Cumbres de Obsidiana', description: 'Montañas negras con nidos antiguos cubiertos de nieve.' },
      { name: 'Ciudadela de Bronce', description: 'Fortaleza imponente donde gobierna el Consejo de Hierro.' },
    ],
    characters: [
      { name: 'Kira', role: 'Protagonista · Aprendiz de herrera', age: '19 años', trait: 'Decidida, leal y valiente', appearance: 'Delantal de cuero oscuro sobre túnica carmesí, cabello cobrizo suelto y guantes quemados.' },
      { name: 'Brisa', role: 'Compañera · Joven dragón', age: 'Recién nacido', trait: 'Curioso, juguetón y feroz al proteger', appearance: 'Escamas violeta y oro, ojos ámbar luminosos y chispas suaves en las alas.' },
      { name: 'Comandante Darío', role: 'Antagonista', age: '42 años', trait: 'Implacable y disciplinado', appearance: 'Armadura azul oscura con bordes dorados y cicatriz en el cuello.' },
    ],
    relationships: [
      'Kira y Brisa comparten un vínculo silencioso que crece con cada batalla.',
      'Darío juró cazar al último dragón tras perder su ciudad natal en una leyenda equivocada.',
    ],
    secrets: [
      'El escudo de la Corona fue fundido con escamas antiguas para controlar el miedo del pueblo.',
      'La montaña prohibida guarda un segundo nido dormido.',
    ],
    timeline: [
      { era: 'Era Antigua', title: 'El pacto de ceniza', description: 'Humanos y dragones firmaron un tratado que luego fue borrado.' },
      { era: 'Presente', title: 'La noche de la eclosión', description: 'Kira encuentra el huevo vivo en el horno apagado.' },
      { era: 'Clímax', title: 'Vuelo sobre la Ciudadela', description: 'La verdad sobre el fuego se revela ante todo el reino.' },
    ],
    seasons: ['Temporada 1: La chispa prohibida', 'Temporada 2: El regreso de los nidos'],
    chapters: [
      { number: 1, title: 'La piedra que latía', summary: 'Una brasa violeta se niega a enfriarse en la herrería de Kira.', cliffhanger: 'Un pequeño dragón abre los ojos y susurra el nombre de Kira.' },
      { number: 2, title: 'Huida por el bosque negro', summary: 'Los exploradores reales rodean la aldea buscando rastros de humo dorado.', cliffhanger: 'Brisa despliega sus alas por primera vez justo frente al abismo.' },
      { number: 3, title: 'La verdad de Darío', summary: 'Kira descubre un mural antiguo escondido detrás del cuartel real.', cliffhanger: 'Otro huevo comienza a brillar bajo la Ciudadela.' },
    ],
  },
  {
    key: 'eclipse',
    match: ['eclipse', 'sol', 'luna', 'sombra'],
    title: 'Bajo el Eclipse Eterno',
    tagline: 'Siete minutos de oscuridad cambiaron la historia para siempre.',
    concept: 'Suspenso fantástico donde un eclipse nunca terminó en una sola ciudad.',
    genres: ['misterio', 'terror', 'fantasia'],
    audience: 'adulto_joven',
    tone: 'oscuro_cinematografico',
    duration: 'pelicula',
    premise: 'Cuando el sol no volvió a salir en Valenora, las sombras empezaron a caminar solas.',
    synopsis: 'En Valenora el día se detuvo en pleno eclipse. Solo quedan linternas azules y relojes que avanzan hacia atrás. Valeria descubre que una persona en la ciudad guarda la última chispa del amanecer y deberá encontrarla antes de que el anillo dorado del cielo se cierre por completo.',
    conflict: 'Quienes habitan las sombras ofrecen paz sin dolor, pero a cambio de no volver a ver el sol.',
    worldName: 'Valenora',
    worldEra: 'Presente alterado bajo un cielo violeta perpetuo',
    worldRules: [
      'Nadie puede salir sin una linterna de luz fría.',
      'El sonido viaja el doble de rápido durante la oscuridad.',
      'Solo el reloj de la plaza central muestra la hora real.',
    ],
    locations: [
      { name: 'Plaza del Reloj Quieto', description: 'Explanada circular iluminada por un anillo solar suspendido.' },
      { name: 'Observatorio Norte', description: 'Cúpula antigua llena de espejos y lentes rotos.' },
      { name: 'Túneles de Cristal', description: 'Pasadizos subterráneos que reflejan la luz restante.' },
    ],
    characters: [
      { name: 'Valeria', role: 'Protagonista · Astrónoma', age: '26 años', trait: 'Aguda, valiente y persistente', appearance: 'Abrigo negro con detalles violetas, gafas redondas y linterna de latón.' },
      { name: 'Tomás', role: 'Aliado · Relojero', age: '33 años', trait: 'Sereno y astuto', appearance: 'Chaleco gris oscuro, camisa blanca remangada y lupa colgada al cuello.' },
      { name: 'La Voz del Anillo', role: 'Fuerza antagonista', age: 'Sin edad', trait: 'Hipnótica y paciente', appearance: 'Silueta alta hecha de sombra azul con un borde dorado brillante.' },
    ],
    relationships: [
      'Valeria y Tomás intentan salvar a sus familias mientras resuelven el fallo del observatorio.',
      'La Voz del Anillo parece conocer los miedos secretos de Valeria.',
    ],
    secrets: [
      'El eclipse no fue astronómico: fue activado para proteger un recuerdo colectivo.',
      'La llave para traer el amanecer está escondida dentro del reloj de Tomás.',
    ],
    timeline: [
      { era: 'Día 0', title: 'El séptimo minuto', description: 'La luna se detiene exactamente frente al sol.' },
      { era: 'Día 30', title: 'Las primeras sombras', description: 'La ciudad aprende a vivir con linternas.' },
      { era: 'Final', title: 'El destello dorado', description: 'Valeria decide si abre de nuevo el cielo.' },
    ],
    seasons: ['Película corta en 3 actos', 'Posible expansión: Crónicas del Alba'],
    chapters: [
      { number: 1, title: 'Siete minutos que no acaban', summary: 'Valeria mide la órbita y confirma que el tiempo dejó de correr igual.', cliffhanger: 'Su propia sombra da un paso hacia atrás sin que ella se mueva.' },
      { number: 2, title: 'Los espejos del observatorio', summary: 'Tomás logra encender un haz de luz que revela palabras grabadas en la cúpula.', cliffhanger: 'El anillo dorado comienza a encogerse.' },
      { number: 3, title: 'Devolver el sol', summary: 'Frente a la plaza, Valeria enfrenta la tentación de dejar la ciudad en silencio eterno.', cliffhanger: 'Un primer rayo cálido toca el horizonte.' },
    ],
  },
  {
    key: 'renacer',
    match: ['renacer', 'vida', 'segunda oportunidad', 'fenix', 'fénix'],
    title: 'Segunda Vida en Alba',
    tagline: 'Morir fue apenas el comienzo de la verdad.',
    concept: 'Drama emocionante con toque fantástico sobre regresar con una sola oportunidad para cambiar el final.',
    genres: ['drama', 'romance', 'fantasia'],
    audience: 'adulto_joven',
    tone: 'tierno_nostalgico',
    duration: 'miniserie',
    premise: 'Lucas despierta exactamente 24 horas antes del accidente que lo cambió todo.',
    synopsis: 'Con un reloj invisible marcando un día entero, Lucas vuelve a ver a las personas que dio por sentado. Para evitar la tragedia debe descubrir qué decisión equivocó realmente y perdonarse a sí mismo antes de que caiga la medianoche.',
    conflict: 'Cada vez que corrige un error pequeño, el día se altera y pone en riesgo a alguien distinto.',
    worldName: 'Ciudad de Alba',
    worldEra: 'Contemporánea con lluvia cálida y atardeceres dorados',
    worldRules: [
      'Solo Lucas recuerda lo que pasó en la primera línea.',
      'Tiene tres intentos para cambiar el momento clave.',
      'Decirle a alguien que viene del futuro lo hace olvidar todo al instante.',
    ],
    locations: [
      { name: 'Estación del Tren Sur', description: 'Andén cubierto de neblina dorada donde todo comienza.' },
      { name: 'Cafetería Mirador', description: 'Pequeño local con ventanas grandes y piano suave.' },
      { name: 'Puente de las Flores', description: 'Cruce iluminado al anochecer sobre el río.' },
    ],
    characters: [
      { name: 'Lucas', role: 'Protagonista', age: '28 años', trait: 'Impulsivo pero de buen corazón', appearance: 'Chaqueta azul oscuro, camiseta crema y reloj plateado detenido.' },
      { name: 'Camila', role: 'Coprotagonista', age: '26 años', trait: 'Luminosa, sincera y valiente', appearance: 'Abrigo beige largo, cabello castaño ondulado y sonrisa tranquila.' },
      { name: 'Andrés', role: 'Amigo y rival', age: '30 años', trait: 'Reservado y protector', appearance: 'Suéter gris grafito, mirada cansada y cuaderno de notas.' },
    ],
    relationships: [
      'Lucas y Camila se amaron en silencio durante años sin decirlo a tiempo.',
      'Andrés ocultaba la verdadera causa del accidente para proteger a Lucas.',
    ],
    secrets: [
      'No fue Lucas quien comenzó el ciclo de 24 horas.',
      'Alguien más en la estación también recuerda el primer día.',
    ],
    timeline: [
      { era: '08:00 AM', title: 'El despertar', description: 'Lucas escucha la lluvia y nota que la fecha retrocedió.' },
      { era: '06:00 PM', title: 'La confesión', description: 'Camila revela el viaje que nunca le contó.' },
      { era: '11:59 PM', title: 'La última decisión', description: 'En el puente, Lucas elige salvar el futuro.' },
    ],
    seasons: ['Temporada 1: Las tres oportunidades', 'Temporada 2: El día después'],
    chapters: [
      { number: 1, title: 'La hora repetida', summary: 'Lucas se levanta con el sabor del recuerdo y el reloj marcando el día anterior.', cliffhanger: 'Camila le dice exactamente la misma frase antes de que él hable.' },
      { number: 2, title: 'Lo que callamos', summary: 'En la cafetería intenta cambiar el destino sin revelar su secreto.', cliffhanger: 'El tren adelanta su salida sin explicación.' },
      { number: 3, title: 'Medianoche en el puente', summary: 'Lucas entiende que renacer significa soltar la culpa.', cliffhanger: 'El reloj vuelve a avanzar hacia el 00:01.' },
    ],
  },
  {
    key: 'oceano',
    match: ['oceano', 'océano', 'mar', 'agua', 'profundidades'],
    title: 'La Ciudad Bajo la Marea',
    tagline: 'El agua no nos separó: nos escondió del mundo.',
    concept: 'Aventura de misterio y ciencia ficción suave bajo el océano profundo.',
    genres: ['fantasia', 'misterio', 'accion'],
    audience: 'todo_publico',
    tone: 'oscuro_cinematografico',
    duration: 'miniserie',
    premise: 'Una buceadora descubre una cúpula iluminada a dos mil metros de profundidad donde todavía vive gente.',
    synopsis: 'Mientras busca una señal de radio perdida, Marina desciende más allá del límite seguro y cae frente a una ciudad sumergida hecha de cristal y corales luminosos. Sus habitantes juran que la superficie desapareció hace siglos. Marina deberá demostrarles que el cielo sigue ahí.',
    conflict: 'Si abre la compuerta superior para salir, el agua podría inundar el último refugio.',
    worldName: 'Nereida',
    worldEra: 'Futuro luminoso submarino con energía de corrientes',
    worldRules: [
      'La cúpula respira gracias a los jardines de luz azul.',
      'Solo se puede salir durante la calma de la marea baja.',
      'Los mensajes de radio solo atraviesan el agua al amanecer.',
    ],
    locations: [
      { name: 'Cúpula de Coral', description: 'Ciudad circular bajo el agua con torres de vidrio azul.' },
      { name: 'Fosa del Silencio', description: 'Barranco oscuro donde duermen los antiguos submarinos.' },
      { name: 'Jardín de Bioluz', description: 'Zona serena llena de plantas luminosas doradas y turquesa.' },
    ],
    characters: [
      { name: 'Marina', role: 'Protagonista · Buceadora', age: '25 años', trait: 'Audaz y compasiva', appearance: 'Traje técnico azul profundo con franjas doradas y casco transparente.' },
      { name: 'Kael', role: 'Guía de Nereida', age: '27 años', trait: 'Curioso y fiel a su gente', appearance: 'Túnica ligera plateada y brazalete luminoso turquesa.' },
      { name: 'Directora Nora', role: 'Antagonista con motivos humanos', age: '50 años', trait: 'Prudente al extremo', appearance: 'Abrigo blanco marfil con líneas azules y voz firme.' },
    ],
    relationships: [
      'Marina y Kael quieren unir los dos mundos aunque teman las consecuencias.',
      'Nora ocultó la verdad del cielo para evitar una rebelión.',
    ],
    secrets: [
      'El transmisor que Marina siguió fue encendido por el propio padre de Kael.',
      'Hay más de una cúpula escondida en el fondo del planeta.',
    ],
    timeline: [
      { era: 'Hace 80 años', title: 'El descenso', description: 'Los primeros fundadores cerraron la compuerta para sobrevivir.' },
      { era: 'Presente', title: 'La señal', description: 'Marina llega al límite abisal y encuentra Nereida.' },
      { era: 'Clímax', title: 'El regreso al sol', description: 'La compuerta se abre por primera vez.' },
    ],
    seasons: ['Temporada 1: La señal azul', 'Temporada 2: Las siete cúpulas'],
    chapters: [
      { number: 1, title: 'Más allá del azul', summary: 'El sonar de Marina dibuja una ciudad imposible bajo la tormenta.', cliffhanger: 'Una compuerta gigante se ilumina y se abre frente a ella.' },
      { number: 2, title: 'El mito del cielo', summary: 'Kael le muestra que en los libros escolares el sol solo es una leyenda.', cliffhanger: 'Nora ordena confiscar la radio de Marina.' },
      { number: 3, title: 'La marea ascendente', summary: 'Marina y Kael preparan una transmisión al amanecer.', cliffhanger: 'Desde arriba llega una respuesta real.' },
    ],
  },
  {
    key: 'desaparecida',
    match: ['desaparecida', 'perdida', 'misterio', 'carta'],
    title: 'La Habitación 407',
    tagline: 'Todo el pueblo asegura que ella nunca existió.',
    concept: 'Thriller de misterio psicológico con pistas claras y giros emocionantes.',
    genres: ['misterio', 'drama', 'terror'],
    audience: 'adulto',
    tone: 'tenso_suspenso',
    duration: 'miniserie',
    premise: 'Elena despierta buscando a su hermana menor, pero todas las fotos y registros la han borrado.',
    synopsis: 'Una noche de lluvia, la hermana de Elena desaparece sin dejar rastro. Cuando pide ayuda, la policía le dice que ella es hija única. Solo una llave con el número 407 y una nota escondida detrás de un espejo le demuestran que no está loca.',
    conflict: 'Cada pista que Elena sigue la acerca a una verdad que alguien poderoso del pueblo pagó por enterrar.',
    worldName: 'Puerto Niebla',
    worldEra: 'Actual, estética cinematográfica fría y luces de neón tenues',
    worldRules: [
      'Nadie puede confiar solo en los archivos digitales: hay que buscar pruebas físicas.',
      'La verdad se esconde en objetos cotidianos.',
      'Cada capítulo revela una pista verificable.',
    ],
    locations: [
      { name: 'Hotel Miramar · Cuarto 407', description: 'Pasillo silencioso con luces cálidas parpadeantes.' },
      { name: 'Estación de Radio Local', description: 'Cabina antigua donde se graban cintas de noche.' },
      { name: 'Muelle Viejo', description: 'Zona de bodegas grises donde termina la carretera.' },
    ],
    characters: [
      { name: 'Elena', role: 'Protagonista', age: '29 años', trait: 'Tenaz, intuitiva y valiente', appearance: 'Abrigo negro largo, bufanda gris y collar plateado con llave.' },
      { name: 'Detective Vera', role: 'Aliada indecisa', age: '38 años', trait: 'Seria, observadora y justa', appearance: 'Chaqueta azul oscuro, libreta de cuero y mirada alerta.' },
      { name: 'Hugo', role: 'Sospechoso principal', age: '45 años', trait: 'Amable en apariencia, frío al hablar', appearance: 'Traje gris oscuro impecable y anillo dorado.' },
    ],
    relationships: [
      'Elena desconfía de Vera hasta que la detective descubre una inconsistencia en su propio informe.',
      'Hugo administra el hotel donde desapareció la hermana.',
    ],
    secrets: [
      'El cuarto 407 fue sellado en los planos del edificio hace diez años.',
      'Las cintas de la radio conservan una llamada de voz de la hermana.',
    ],
    timeline: [
      { era: 'Noche 1', title: 'La desaparición', description: 'Elena vuelve a casa y no encuentra rastro alguno.' },
      { era: 'Día 3', title: 'La llave 407', description: 'Hallazgo de una puerta que no aparece en el ascensor.' },
      { era: 'Final', title: 'La cinta completa', description: 'La verdad sale al aire en toda la ciudad.' },
    ],
    seasons: ['Temporada 1: La búsqueda', 'Temporada 2: Lo que pasó en el piso 4'],
    chapters: [
      { number: 1, title: 'La foto vacía', summary: 'Elena mira el álbum familiar y descubre que borraron a su hermana.', cliffhanger: 'Encuentra la llave 407 cosida dentro de su abrigo.' },
      { number: 2, title: 'La llamada de medianoche', summary: 'La cabina de radio reproduce una grabación con ruido de lluvia.', cliffhanger: 'Al fondo de la grabación se oye la voz de Hugo.' },
      { number: 3, title: 'Detrás de la pared', summary: 'Elena y Vera localizan el cuarto oculto en las escaleras de servicio.', cliffhanger: 'Dentro hay una nota fresca escrita hoy mismo.' },
    ],
  },
  {
    key: 'inmortal',
    match: ['inmortal', 'eterno', 'tiempo', 'siglos'],
    title: 'Quien No Puede Olvidar',
    tagline: 'Vivir para siempre es recordar cada despedida.',
    concept: 'Fantasía dramática y romántica a través de distintas épocas de la historia.',
    genres: ['drama', 'fantasia', 'romance'],
    audience: 'adulto_joven',
    tone: 'oscuro_cinematografico',
    duration: 'saga',
    premise: 'Adrián lleva trescientos años vivo y por primera vez conoce a alguien que parece reconocerlo.',
    synopsis: 'Desde 1720 Adrián ha cambiado de ciudad cada veinte años para que nadie note que no envejece. En el presente, una restauradora de arte encuentra un retrato antiguo idéntico a él y descubre su secreto. Por primera vez, Adrián debe decidir si vuelve a huir o se queda a luchar por una vida normal.',
    conflict: 'Quien comparte su misma maldición lo busca para impedir que rompa la regla de no amar.',
    worldName: 'Crónica de las Épocas',
    worldEra: 'Del siglo XVIII hasta la ciudad moderna',
    worldRules: [
      'Adrián no puede ser herido de gravedad, pero siente todo el dolor emocional.',
      'Cada cambio de época se guarda en un baúl de recuerdos.',
      'Solo existe una forma de volver a envejecer.',
    ],
    locations: [
      { name: 'Taller de Restauración', description: 'Estudio luminoso lleno de lienzos dorados y polvo flotando.' },
      { name: 'Biblioteca de Piedra', description: 'Salón de arcos altos con libros centenarios.' },
      { name: 'Mirador Nocturno', description: 'Terraza sobre la ciudad donde se cruzan las líneas del tiempo.' },
    ],
    characters: [
      { name: 'Adrián', role: 'Protagonista · Inmortal', age: 'Apariencia de 30 años', trait: 'Sabio, nostálgico y reservado', appearance: 'Abrigo negro clásico, camisa azul pálido y ojos serenos.' },
      { name: 'Lucía', role: 'Coprotagonista · Restauradora', age: '28 años', trait: 'Sensible, aguda y valiente', appearance: 'Blusa marfil, delantal de lienzo y pinceles en el bolsillo.' },
      { name: 'Sebastián', role: 'Antagonista · Otro inmortal', age: 'Apariencia de 36 años', trait: 'Cínico y peligroso', appearance: 'Traje oscuro con pañuelo borgoña y reloj de bolsillo antiguo.' },
    ],
    relationships: [
      'Adrián y Lucía descubren que sus historias se cruzaron en una pintura de hace dos siglos.',
      'Sebastián fue el hermano jurado de Adrián y hoy es su mayor rival.',
    ],
    secrets: [
      'El retrato antiguo tiene una firma escondida debajo de la pintura.',
      'Sebastián busca ese cuadro porque contiene la clave para romper la inmortalidad.',
    ],
    timeline: [
      { era: '1720', title: 'El pacto de la noche', description: 'Adrián y Sebastián sobreviven al evento que detuvo su edad.' },
      { era: '1890', title: 'El cuadro perdido', description: 'Una pintora retrata a Adrián en secreto.' },
      { era: 'Presente', title: 'El reencuentro', description: 'Lucía limpia el lienzo y ve el rostro del hombre frente a ella.' },
    ],
    seasons: ['Temporada 1: El retrato de 1890', 'Temporada 2: El precio del tiempo'],
    chapters: [
      { number: 1, title: 'La pintura bajo el polvo', summary: 'Lucía descubre un retrato que coincide exactamente con el desconocido del café.', cliffhanger: 'Adrián paga la cuenta dejando una moneda de 1720.' },
      { number: 2, title: 'Tres vidas en un baúl', summary: 'Adrián le muestra a Lucía una pequeña muestra de su pasado.', cliffhanger: 'Sebastián aparece en la puerta del taller.' },
      { number: 3, title: 'Elegir una sola vida', summary: 'Ambos inmortales chocan por el destino del cuadro.', cliffhanger: 'La pintura revela una segunda figura detrás de Adrián.' },
    ],
  },
  {
    key: 'portal',
    match: ['portal', 'puerta', 'dimension', 'dimensión', 'viaje'],
    title: 'La Puerta de Cristal',
    tagline: 'Cruzar solo cuesta un segundo. Volver puede costar todo.',
    concept: 'Aventura de ciencia ficción y fantasía sobre puertas ocultas entre mundos paralelos.',
    genres: ['accion', 'fantasia', 'misterio'],
    audience: 'todo_publico',
    tone: 'epico_emocionante',
    duration: 'miniserie',
    premise: 'Dos hermanos encuentran un marco de luz en el sótano de su abuelo que abre una ciudad imposible.',
    synopsis: 'Mientras ordenan la vieja casa familiar, Diego y Sofía activan por accidente un portal de cristal violeta. Al otro lado hay una ciudad flotante donde cada puerta lleva a una versión distinta de su mundo. Para volver a casa antes de que el portal se cierre deberán seguir el mapa que su abuelo dejó incompleto.',
    conflict: 'Cada vez que usan el portal dejan una grieta que mezcla un objeto del otro mundo con el suyo.',
    worldName: 'El Cruce de los Umbrales',
    worldEra: 'Contemporánea combinada con arquitectura fantástica luminosa',
    worldRules: [
      'Un portal abierto permanece estable exactamente 12 minutos.',
      'Solo se puede cruzar llevando la llave que coincide con ese mundo.',
      'No puedes encontrarte frente a frente con tu versión del otro lado.',
    ],
    locations: [
      { name: 'El Sótano del Abuelo', description: 'Habitación llena de relojes, mapas y un marco metálico tallado.' },
      { name: 'Ciudad Flotante de Aurea', description: 'Puentes dorados entre torres suspendidas sobre nubes violeta.' },
      { name: 'Sala de las Mil Puertas', description: 'Cámara gigante donde brillan todos los portales posibles.' },
    ],
    characters: [
      { name: 'Diego', role: 'Protagonista · Hermano mayor', age: '21 años', trait: 'Protector, ingenioso y valiente', appearance: 'Chaqueta azul rey, mochila gris y linterna compacta.' },
      { name: 'Sofía', role: 'Coprotagonista · Hermana menor', age: '17 años', trait: 'Rápida, curiosa y optimista', appearance: 'Sudadera violeta, tenis blancos y diario del abuelo en mano.' },
      { name: 'El Guardián Orin', role: 'Aliado misterioso', age: '60 años', trait: 'Sabio y exigente', appearance: 'Capa azul oscura con hilos dorados y bastón de cristal.' },
    ],
    relationships: [
      'Diego y Sofía aprenden a escucharse y confiar en las ideas del otro.',
      'El Guardián Orin fue compañero de viaje del abuelo.',
    ],
    secrets: [
      'El abuelo no desapareció: eligió quedarse cuidando la última puerta.',
      'La llave más pequeña del sótano abre el mundo donde todavía está vivo.',
    ],
    timeline: [
      { era: 'Hace 15 años', title: 'El último viaje', description: 'El abuelo sella el sótano y esconde las llaves.' },
      { era: 'Presente', title: 'La puerta despierta', description: 'Diego y Sofía activan el marco de cristal.' },
      { era: 'Clímax', title: 'Los 12 minutos finales', description: 'Los hermanos deben elegir qué puerta cruzar antes del cierre.' },
    ],
    seasons: ['Temporada 1: La ciudad flotante', 'Temporada 2: Las llaves perdidas'],
    chapters: [
      { number: 1, title: 'La llave número doce', summary: 'En el sótano encuentran un marco silencioso que empieza a brillar.', cliffhanger: 'Sofía toca el cristal y atraviesa la luz hacia las nubes.' },
      { number: 2, title: 'La ciudad en el cielo', summary: 'Diego la sigue y ambos conocen a Orin en los puentes dorados.', cliffhanger: 'Su reloj marca que solo quedan diez minutos de regreso.' },
      { number: 3, title: 'La sala secreta', summary: 'Orin revela que el abuelo dejó una segunda puerta oculta.', cliffhanger: 'Una silueta familiar aparece al otro lado del cristal.' },
    ],
  },
];

function capitalizeFirst(text: string): string {
  const clean = text.trim();
  if (!clean) return 'Nuevo Universo';
  return clean.charAt(0).toUpperCase() + clean.slice(1);
}

export function generateCreativePlanFromWord(rawInput: string): OneWordCreativePlan {
  const clean = rawInput.trim() || 'Farero';
  const norm = clean
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const matched = WORD_TEMPLATES.find((tpl) =>
    tpl.match.some((m) => norm === m || norm.includes(m))
  );

  const adaptMeta = FORMAT_META.map((f) => ({
    format: f.id,
    label: f.label,
    note: f.subtitle,
  }));

  if (matched) {
    return {
      id: uid('plan'),
      createdAt: new Date().toISOString(),
      sourceWord: clean,
      title: matched.title,
      tagline: matched.tagline,
      concept: matched.concept,
      genres: matched.genres,
      genreLabels: matched.genres.map(
        (g) => GENRE_OPTIONS.find((o) => o.id === g)?.label || g
      ),
      audience: matched.audience,
      tone: matched.tone,
      toneLabel:
        TONE_OPTIONS.find((o) => o.id === matched.tone)?.label || matched.tone,
      duration: matched.duration,
      premise: matched.premise,
      synopsis: matched.synopsis,
      conflict: matched.conflict,
      worldName: matched.worldName,
      worldEra: matched.worldEra,
      worldRules: [...matched.worldRules],
      locations: matched.locations.map((l) => ({ ...l })),
      characters: matched.characters.map((c) => ({ ...c })),
      relationships: [...matched.relationships],
      secrets: [...matched.secrets],
      timeline: matched.timeline.map((t) => ({ ...t })),
      seasons: [...matched.seasons],
      chapters: matched.chapters.map((c) => ({ ...c })),
      adaptations: adaptMeta,
    };
  }

  // Smart custom blueprint for any arbitrary word or short idea
  const titleWord = capitalizeFirst(clean.split(/\s+/).slice(0, 4).join(' '));
  const genres: GenreId[] = ['misterio', 'fantasia', 'drama'];
  const tone: ToneId = 'oscuro_cinematografico';

  return {
    id: uid('plan'),
    createdAt: new Date().toISOString(),
    sourceWord: clean,
    title: `Crónicas de ${titleWord}`,
    tagline: `Una sola palabra abrió un mundo que nadie esperaba: «${clean}».`,
    concept: `Historia original de misterio y aventura construida alrededor de la idea «${clean}».`,
    genres,
    genreLabels: genres.map(
      (g) => GENRE_OPTIONS.find((o) => o.id === g)?.label || g
    ),
    audience: 'todo_publico',
    tone,
    toneLabel: TONE_OPTIONS.find((o) => o.id === tone)?.label || tone,
    duration: 'miniserie',
    premise: `Cuando la señal vinculada a «${clean}» aparece de nuevo, una protagonista común descubre un secreto que cambia las reglas de su mundo.`,
    synopsis: `En una ciudad llena de calma aparente, el hallazgo de «${clean}» desata una cadena de pistas y decisiones difíciles. Acompañada por un aliado inesperado, deberá descifrar qué ocurrió en el pasado antes de que el conflicto alcance a todos.`,
    conflict: `Proteger la verdad detrás de «${clean}» obliga a elegir entre la seguridad del presente y el futuro de quienes más ama.`,
    worldName: `Universo de ${titleWord}`,
    worldEra: 'Atemporal con atmósfera cinematográfica azul, violeta y dorada',
    worldRules: [
      `Todo giro principal gira alrededor del significado oculto de «${clean}».`,
      'Los personajes actúan siempre de forma coherente con su motivación.',
      'Cada capítulo termina con una pregunta clara que invita a continuar.',
    ],
    locations: [
      { name: `Centro de ${titleWord}`, description: `Lugar emblemático donde aparece la primera pista sobre «${clean}».` },
      { name: 'El Archivo Olvidado', description: 'Espacio tranquilo y misterioso donde descansan registros antiguos.' },
      { name: 'El Mirador del Horizonte', description: 'Punto alto donde se toman las decisiones definitivas.' },
    ],
    characters: [
      { name: 'Clara', role: 'Protagonista', age: '26 años', trait: 'Curiosa, valiente y leal', appearance: 'Abrigo azul oscuro con detalles dorados, mirada decidida y cuaderno de notas.' },
      { name: 'Leo', role: 'Aliado clave', age: '28 años', trait: 'Analítico y protector', appearance: 'Chaqueta gris carbón, bufanda oscura y voz serena.' },
      { name: 'Damián', role: 'Antagonista', age: '44 años', trait: 'Estratégico y reservado', appearance: 'Traje negro elegante con acento violeta y presencia imponente.' },
    ],
    relationships: [
      'Clara y Leo forman equipo tras descubrir que comparten la misma pérdida.',
      'Damián oculta su vínculo real con el origen de esta historia.',
    ],
    secrets: [
      `Lo que todos creen sobre «${clean}» es solo la mitad de la verdad.`,
      'Un objeto guardado en el archivo conecta el inicio con el final.',
    ],
    timeline: [
      { era: 'Origen', title: `Primera aparición de ${titleWord}`, description: 'Un suceso antiguo marcó el destino del mundo.' },
      { era: 'Presente', title: 'El despertar', description: 'Clara encuentra la primera pista real.' },
      { era: 'Clímax', title: 'La revelación', description: 'Todos enfrentan la verdad frente al mirador.' },
    ],
    seasons: ['Temporada 1: El descubrimiento (3 capítulos iniciales)', 'Temporada 2: Las consecuencias'],
    chapters: [
      { number: 1, title: `La señal de ${titleWord}`, summary: `Clara descubre la primera pista real vinculada a «${clean}».`, cliffhanger: 'Encuentra un nombre grabado que coincide con su propio pasado.' },
      { number: 2, title: 'El archivo oculto', summary: 'Junto a Leo analiza documentos que nadie quería mostrar.', cliffhanger: 'Alguien los observa desde la puerta principal.' },
      { number: 3, title: 'Frente a la verdad', summary: 'Damián revela por qué trató de silenciar el misterio.', cliffhanger: 'La verdadera historia apenas está por comenzar.' },
    ],
    adaptations: adaptMeta,
  };
}

const STAGE_BLUEPRINTS: {
  id: ProductionStageId;
  label: string;
  description: string;
  targetSection: ProductionStageState['targetSection'];
}[] = [
  { id: 'universo', label: 'Universo y reglas', description: 'Nombre, época, lugares y leyes del mundo.', targetSection: 'universo' },
  { id: 'personajes', label: 'Personajes y Lock', description: 'Fichas completas y rasgos bloqueados.', targetSection: 'personajes' },
  { id: 'historia', label: 'Historia principal', description: 'Premisa, conflicto, clímax y desenlace.', targetSection: 'historia' },
  { id: 'capitulos', label: 'Capítulos', description: 'Arcos y ganchos episodio por episodio.', targetSection: 'historia' },
  { id: 'guiones', label: 'Guiones', description: 'Escenas narradas y ritmo base.', targetSection: 'formatos' },
  { id: 'cuadros', label: 'Cuadros', description: 'Secuencias en NEXO INFINITY.', targetSection: 'lienzo' },
  { id: 'storyboard', label: 'Storyboard', description: 'Encuadres, descripciones y prompts.', targetSection: 'lienzo' },
  { id: 'dialogos', label: 'Diálogos', description: 'Intercambios coherentes entre personajes.', targetSection: 'lienzo' },
  { id: 'voces', label: 'Voces', description: 'Voz asignada y pruebas en NEXO AUDIO.', targetSection: 'audio' },
  { id: 'musica_efectos', label: 'Música y efectos', description: 'Ambiente musical y Biblioteca de Efectos.', targetSection: 'efectos' },
  { id: 'subtitulos', label: 'Subtítulos', description: 'Líneas claras sincronizadas por cuadro.', targetSection: 'lienzo' },
  { id: 'adaptaciones', label: 'Adaptaciones', description: 'Novela, manga, anime, película, serie, cómic y audiolibro.', targetSection: 'formatos' },
  { id: 'produccion_av', label: 'Producción audiovisual', description: 'Vista previa animada en NEXO CINEMA.', targetSection: 'cinema' },
  { id: 'calidad', label: 'Calidad', description: 'Revisión escena por escena en NEXO QUALITY LAB.', targetSection: 'calidad' },
  { id: 'exportacion', label: 'Exportación', description: 'Respaldo JSON/TXT listo para guardar o compartir.', targetSection: 'exportar' },
];

export function createDefault15Stages(project: Partial<NexoProject>): ProductionStageState[] {
  const frames = project.frames || [];
  const chars = project.characters || [];
  const chapters = project.chapters || [];
  const formatCount = project.formats
    ? Object.values(project.formats).filter((v) => Boolean(v && v.trim())).length
    : 0;
  const hasUniverse = Boolean(project.universe?.name && (project.universe.locations?.length || 0) > 0);
  const hasLock = chars.some((c) => c.lock?.locked);
  const hasDialogues = frames.some((f) => f.dialogue && f.dialogue.trim().length > 0);
  const hasVoices = frames.length > 0 && frames.every((f) => Boolean(f.voice && f.voice.trim()));
  const hasMusic = frames.length > 0 && frames.every((f) => Boolean(f.music && f.music.trim()));
  const hasSubtitles = frames.length > 0 && frames.every((f) => Boolean(f.subtitles && f.subtitles.trim()));
  const hasQuality = Boolean(project.qualityReport?.approved);

  const computeStatus = (id: ProductionStageId): ProductionStageStatus => {
    switch (id) {
      case 'universo':
        return hasUniverse ? 'lista' : 'pendiente';
      case 'personajes':
        return chars.length > 0 && hasLock ? 'lista' : chars.length > 0 ? 'en_proceso' : 'pendiente';
      case 'historia':
        return project.structure?.conflicto ? 'lista' : 'pendiente';
      case 'capitulos':
        return chapters.length >= 2 ? 'lista' : chapters.length > 0 ? 'en_proceso' : 'pendiente';
      case 'guiones':
        return formatCount >= 3 ? 'lista' : formatCount > 0 ? 'en_proceso' : 'pendiente';
      case 'cuadros':
        return frames.length >= 6 ? 'lista' : frames.length > 0 ? 'en_proceso' : 'pendiente';
      case 'storyboard':
        return frames.length > 0 && frames.every((f) => Boolean(f.imagePrompt)) ? 'lista' : frames.length > 0 ? 'en_proceso' : 'pendiente';
      case 'dialogos':
        return hasDialogues ? 'lista' : 'pendiente';
      case 'voces':
        return hasVoices ? 'lista' : frames.some((f) => f.voice) ? 'en_proceso' : 'pendiente';
      case 'musica_efectos':
        return hasMusic ? 'lista' : frames.some((f) => f.music) ? 'en_proceso' : 'pendiente';
      case 'subtitulos':
        return hasSubtitles ? 'lista' : frames.some((f) => f.subtitles) ? 'en_proceso' : 'pendiente';
      case 'adaptaciones':
        return formatCount >= 7 ? 'lista' : formatCount > 0 ? 'en_proceso' : 'pendiente';
      case 'produccion_av':
        return frames.some((f) => f.status === 'aprobada') ? 'en_proceso' : 'pendiente';
      case 'calidad':
        return hasQuality ? 'aprobada' : project.qualityReport ? 'en_proceso' : 'pendiente';
      case 'exportacion':
        return (project.snapshots?.length || 0) > 0 ? 'en_proceso' : 'pendiente';
      default:
        return 'pendiente';
    }
  };

  return STAGE_BLUEPRINTS.map((bp, idx) => {
    const status = computeStatus(bp.id);
    return {
      id: bp.id,
      order: idx + 1,
      label: bp.label,
      description: bp.description,
      status,
      approved: status === 'aprobada',
      targetSection: bp.targetSection,
    };
  });
}

export function buildProjectFromCreativePlan(plan: OneWordCreativePlan): NexoProject {
  const now = new Date().toISOString();
  const seed: StorySeedInput = {
    idea: plan.premise,
    genres: plan.genres.length > 0 ? plan.genres : ['misterio'],
    audience: plan.audience,
    tone: plan.tone,
    duration: plan.duration,
  };

  const universe = {
    name: plan.worldName,
    tagline: plan.tagline,
    era: plan.worldEra,
    atmosphere: plan.concept,
    locations: plan.locations.map((loc) => ({
      id: uid('loc'),
      name: loc.name,
      description: loc.description,
    })),
    rules: plan.worldRules.filter((r) => r.trim().length > 0),
    secrets: plan.secrets.filter((s) => s.trim().length > 0),
    timeline: plan.timeline.map((ev) => ({
      id: uid('tl'),
      era: ev.era,
      title: ev.title,
      description: ev.description,
    })),
    musicStyle: 'Piano cinematográfico, cuerdas atmosféricas y acentos de suspenso',
    soundPalette: 'Ambiente del entorno, pasos suaves, viento y transiciones limpias',
  };

  const characters: CharacterData[] = plan.characters.map((c, idx) => {
    const defaultVoice =
      idx === 0
        ? 'Voz protagonista cercana, cálida y expresiva'
        : idx === 1
          ? 'Voz clara, firme y serena'
          : 'Voz grave, pausada y misteriosa';
    return {
      id: uid('char'),
      name: c.name,
      role: c.role,
      age: c.age,
      appearance: c.appearance,
      personality: c.trait,
      backstory: `Vinculado directamente al origen de «${plan.title}».`,
      motivation: `Resolver o controlar el secreto detrás de «${plan.sourceWord}».`,
      relationships: plan.relationships.join(' · ') || 'Relación directa con el resto del elenco.',
      speechStyle: idx === 2 ? 'Directo y calculador' : 'Claro, humano y emocional',
      evolution: 'Cambia profundamente tras descubrir la verdad en el clímax.',
      lock: createDefaultLock({
        locked: true,
        face: `Rostro expresivo coherente con ${c.age}`,
        hair: c.appearance,
        clothing: c.appearance,
        colors: idx === 0 ? 'Azul profundo y dorado' : idx === 1 ? 'Violeta y plata' : 'Negro y carbón',
        age: c.age,
        voice: defaultVoice,
        fixedTraits: c.trait,
      }),
    };
  });

  const structure = {
    inicio: plan.premise,
    conflicto: plan.conflict,
    desarrollo: plan.synopsis,
    climax: plan.timeline[plan.timeline.length - 1]?.description || plan.conflict,
    desenlace: 'El cierre abre la puerta a nuevas historias dentro del mismo universo.',
  };

  const chapters: ChapterData[] = plan.chapters.map((ch) => ({
    id: uid('ch'),
    number: ch.number,
    title: ch.title,
    summary: ch.summary,
    scenes: [
      `Apertura: ${ch.summary}`,
      `Tensión: ${plan.conflict}`,
      `Cierre: ${ch.cliffhanger}`,
    ],
    cliffhanger: ch.cliffhanger,
  }));

  const formats = buildFormatsFromProjectData(
    plan.title,
    seed,
    universe,
    characters,
    structure,
    chapters
  ) as Record<FormatId, string>;

  const frames = buildFramesFromStory(plan.title, seed, universe, characters, structure, chapters[0]);
  const publish = buildPublishData(plan.title, plan.tagline, seed.genres, chapters[0]?.cliffhanger || plan.conflict);

  const memory = [
    {
      id: uid('mem'),
      category: 'decision' as const,
      title: `Plan aprobado desde la palabra «${plan.sourceWord}»`,
      detail: `${plan.concept} · Temporadas previstas: ${plan.seasons.join(' / ')}`,
      source: 'Una Palabra',
    },
    ...plan.secrets.map((secret, i) => ({
      id: uid('mem'),
      category: 'hecho' as const,
      title: `Secreto ${i + 1}`,
      detail: secret,
      source: 'Plan creativo aprobado',
    })),
    ...plan.relationships.map((rel, i) => ({
      id: uid('mem'),
      category: 'relacion' as const,
      title: `Relación ${i + 1}`,
      detail: rel,
      source: 'Plan creativo aprobado',
    })),
  ];

  const baseProject: NexoProject = {
    id: uid('proj'),
    title: plan.title,
    subtitle: plan.tagline,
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
        command: `Crear universo desde «${plan.sourceWord}»`,
        plan: [
          'Generar plan creativo completo en español',
          'Esperar aprobación explícita de Daniel',
          'Construir universo, personajes bloqueados, capítulos, formatos y cuadros base',
        ],
        summary: `Plan aprobado por Daniel. Creé «${plan.title}» con ${characters.length} personajes, ${chapters.length} capítulos, ${frames.length} cuadros iniciales y un plan de producción en 15 etapas.`,
        actions: [
          `Universo «${universe.name}» creado`,
          `${characters.length} personajes con NEXO CHARACTER LOCK`,
          `${frames.length} cuadros iniciales en NEXO INFINITY`,
          'Plan de producción de 15 etapas listo para revisar',
        ],
        targetSection: 'produccion',
      },
    ],
    favoriteEffects: [],
    lessons: createDefaultLessons(),
    teachings: [],
    updateProposals: createDefaultUpdateProposals(),
    snapshots: [],
    qualityTotalEnabled: true,
    approvedScenes: [],
    sourcePlan: plan,
  };

  baseProject.productionPlan15 = createDefault15Stages(baseProject);
  return baseProject;
}
