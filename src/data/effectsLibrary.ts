import { EffectCategoryId } from '../types';

export interface EffectCategoryMeta {
  id: EffectCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface StudioEffect {
  id: string;
  name: string;
  category: EffectCategoryId;
  description: string;
  keywords: string[];
  // Visual CSS/behavior identifiers used by EffectLayerRenderer & VideoPlayerModal
  transitionClass?: string;
  cameraClass?: string;
  filterCss?: string;
  ambientStyle?: 'amanecer' | 'neon' | 'tormenta' | 'niebla' | 'fuego' | 'agua' | 'eclipse' | 'dorada';
  particleType?: 'lluvia' | 'nieve' | 'chispas' | 'petalos' | 'polvo' | 'burbujas' | 'luciernagas' | 'ceniza';
  textStyle?: 'titulo_grande' | 'karaoke' | 'fuego' | 'neon' | 'elegante' | 'comic';
  characterFx?: 'ojos' | 'aura' | 'velocidad' | 'lagrimas' | 'sonrisa' | 'silueta' | 'poder';
  // Text presets saved into frame.music / frame.sfx for audio effects
  musicPreset?: string;
  sfxPreset?: string;
  previewText?: string;
}

export const EFFECT_CATEGORIES: EffectCategoryMeta[] = [
  {
    id: 'transiciones',
    label: 'Transiciones',
    shortLabel: 'Transiciones',
    description: 'Cómo entra o cambia cada escena en la Vista Video.',
  },
  {
    id: 'camara',
    label: 'Movimientos de cámara',
    shortLabel: 'Cámara',
    description: 'Acercamientos, paneos y ritmo cinematográfico.',
  },
  {
    id: 'ambiente',
    label: 'Luces y ambiente',
    shortLabel: 'Ambiente',
    description: 'Atmósfera luminosa que cambia el clima de la escena.',
  },
  {
    id: 'particulas',
    label: 'Partículas',
    shortLabel: 'Partículas',
    description: 'Lluvia, nieve, chispas y elementos en movimiento.',
  },
  {
    id: 'color',
    label: 'Filtros de color',
    shortLabel: 'Color',
    description: 'Tono visual de cine, anime, vintage o terror.',
  },
  {
    id: 'textos',
    label: 'Textos y títulos',
    shortLabel: 'Textos',
    description: 'Estilos vistosos para subtítulos y títulos en video.',
  },
  {
    id: 'audio',
    label: 'Sonidos y música',
    shortLabel: 'Música',
    description: 'Presets gratis que se guardan en Música/Sonido del cuadro.',
  },
  {
    id: 'personaje',
    label: 'Efectos de personaje',
    shortLabel: 'Personaje',
    description: 'Emociones y energía estilo anime o cine.',
  },
];

export const EFFECTS_LIBRARY: StudioEffect[] = [
  // ================= 1. TRANSICIONES (10) =================
  {
    id: 'tr-fundido',
    name: 'Fundido suave',
    category: 'transiciones',
    description: 'La escena aparece despacio desde la oscuridad, ideal para drama y romance.',
    keywords: ['fundido', 'fade', 'desvanecer', 'suave'],
    transitionClass: 'fx-tr-fade',
  },
  {
    id: 'tr-zoom',
    name: 'Zoom de entrada',
    category: 'transiciones',
    description: 'La toma irrumpe acercándose rápido para generar impacto inmediato.',
    keywords: ['zoom', 'entrada zoom', 'acercamiento'],
    transitionClass: 'fx-tr-zoom',
  },
  {
    id: 'tr-barrido',
    name: 'Barrido lateral',
    category: 'transiciones',
    description: 'Desliza la imagen de lado como un cambio ágil de escena.',
    keywords: ['barrido', 'wipe', 'deslizar', 'lateral'],
    transitionClass: 'fx-tr-sweep',
  },
  {
    id: 'tr-destello',
    name: 'Destello de luz',
    category: 'transiciones',
    description: 'Un golpe de luz cálida ilumina el cambio entre dos momentos clave.',
    keywords: ['destello', 'flash', 'fogón', 'relampago'],
    transitionClass: 'fx-tr-flash',
  },
  {
    id: 'tr-glitch',
    name: 'Glitch digital',
    category: 'transiciones',
    description: 'Vibración y separación de color ideal para giros, recuerdos rotos o ciencia ficción.',
    keywords: ['glitch', 'fallo', 'distorsion', 'digital', 'error'],
    transitionClass: 'fx-tr-glitch',
  },
  {
    id: 'tr-puerta',
    name: 'Puerta que se abre',
    category: 'transiciones',
    description: 'La escena se revela desde el centro como dos puertas abriéndose.',
    keywords: ['puerta', 'cortina', 'abrir', 'teatro'],
    transitionClass: 'fx-tr-door',
  },
  {
    id: 'tr-iris',
    name: 'Iris de cine',
    category: 'transiciones',
    description: 'Un círculo se abre desde el centro al estilo clásico de película.',
    keywords: ['iris', 'circulo', 'apertura'],
    transitionClass: 'fx-tr-iris',
  },
  {
    id: 'tr-desenfoque',
    name: 'Desenfoque a foco',
    category: 'transiciones',
    description: 'Entra borroso y se enfoca de golpe, perfecto para recuerdos o sueños.',
    keywords: ['desenfoque', 'blur', 'foco', 'sueño'],
    transitionClass: 'fx-tr-blur',
  },
  {
    id: 'tr-corte-rapido',
    name: 'Corte de impacto',
    category: 'transiciones',
    description: 'Entrada directa con ligero golpe visual para escenas de acción.',
    keywords: ['corte', 'impacto', 'golpe', 'rapido'],
    transitionClass: 'fx-tr-cut',
  },
  {
    id: 'tr-giro',
    name: 'Giro cinematográfico',
    category: 'transiciones',
    description: 'Entrada con rotación sutil que da sensación de revelación mágica.',
    keywords: ['giro', 'rotacion', 'spin'],
    transitionClass: 'fx-tr-spin',
  },

  // ================= 2. MOVIMIENTOS DE CÁMARA (8) =================
  {
    id: 'cam-acercar',
    name: 'Acercar (Zoom in)',
    category: 'camara',
    description: 'La cámara se acerca lentamente al centro para aumentar la emoción.',
    keywords: ['acercar', 'zoom in', 'acercamiento'],
    cameraClass: 'fx-cam-zoom-in',
  },
  {
    id: 'cam-alejar',
    name: 'Alejar (Zoom out)',
    category: 'camara',
    description: 'Abre la toma poco a poco para mostrar el paisaje o la soledad.',
    keywords: ['alejar', 'zoom out', 'alejamiento'],
    cameraClass: 'fx-cam-zoom-out',
  },
  {
    id: 'cam-paneo',
    name: 'Paneo horizontal',
    category: 'camara',
    description: 'Recorre la escena de izquierda a derecha como una cámara sobre rieles.',
    keywords: ['paneo', 'pan', 'horizontal', 'barrido camara'],
    cameraClass: 'fx-cam-pan',
  },
  {
    id: 'cam-orbita',
    name: 'Órbita suave',
    category: 'camara',
    description: 'Movimiento curvo y envolvente alrededor de la escena.',
    keywords: ['orbita', 'circular', 'envolvente'],
    cameraClass: 'fx-cam-orbit',
  },
  {
    id: 'cam-temblor',
    name: 'Temblor de acción',
    category: 'camara',
    description: 'Sacudida ligera tipo cámara en mano para peleas, explosiones o sustos.',
    keywords: ['temblor', 'shake', 'sacudida', 'terremoto', 'camara en mano'],
    cameraClass: 'fx-cam-shake',
  },
  {
    id: 'cam-dron',
    name: 'Vuelo de dron',
    category: 'camara',
    description: 'Se eleva y avanza con suavidad dando sensación épica aérea.',
    keywords: ['dron', 'drone', 'aereo', 'volar'],
    cameraClass: 'fx-cam-drone',
  },
  {
    id: 'cam-respiracion',
    name: 'Respiración natural',
    category: 'camara',
    description: 'Micro-movimiento orgánico que da vida a cualquier imagen fija.',
    keywords: ['respiracion', 'organico', 'vivo'],
    cameraClass: 'fx-cam-breathe',
  },
  {
    id: 'cam-ascenso',
    name: 'Ascenso heroico',
    category: 'camara',
    description: 'La cámara sube lentamente ideal para presentar lugares o héroes.',
    keywords: ['ascenso', 'subir', 'heroico', 'contrapicado'],
    cameraClass: 'fx-cam-rise',
  },

  // ================= 3. LUCES Y AMBIENTE (8) =================
  {
    id: 'amb-amanecer',
    name: 'Amanecer cálido',
    category: 'ambiente',
    description: 'Baña la escena con luz dorada y rosada de primera hora.',
    keywords: ['amanecer', 'alba', 'mañana', 'sol naciente'],
    ambientStyle: 'amanecer',
  },
  {
    id: 'amb-neon',
    name: 'Noche neón',
    category: 'ambiente',
    description: 'Reflejos violetas y cian estilo ciudad futurista de noche.',
    keywords: ['noche neon', 'neon', 'cyberpunk', 'futurista'],
    ambientStyle: 'neon',
  },
  {
    id: 'amb-tormenta',
    name: 'Tormenta eléctrica',
    category: 'ambiente',
    description: 'Cielo cargado con destellos ocasionales de relámpago.',
    keywords: ['tormenta', 'relampago', 'rayo', 'trueno'],
    ambientStyle: 'tormenta',
  },
  {
    id: 'amb-niebla',
    name: 'Niebla misteriosa',
    category: 'ambiente',
    description: 'Bruma animada que flota despacio dando misterio y profundidad.',
    keywords: ['niebla', 'bruma', 'neblina', 'humo'],
    ambientStyle: 'niebla',
  },
  {
    id: 'amb-fuego',
    name: 'Resplandor de fuego',
    category: 'ambiente',
    description: 'Parpadeo cálido ámbar y rojo como frente a una hoguera o incendio.',
    keywords: ['fuego', 'hoguera', 'llamas', 'incendio', 'fogata'],
    ambientStyle: 'fuego',
  },
  {
    id: 'amb-agua',
    name: 'Bajo el agua',
    category: 'ambiente',
    description: 'Luz azul turquesa ondulante como sumergido en el océano.',
    keywords: ['bajo el agua', 'agua', 'submarino', 'oceano', 'mar'],
    ambientStyle: 'agua',
  },
  {
    id: 'amb-eclipse',
    name: 'Eclipse violeta',
    category: 'ambiente',
    description: 'Penumbra mística violeta y halo dorado alrededor de los bordes.',
    keywords: ['eclipse', 'mistico', 'magico', 'violeta'],
    ambientStyle: 'eclipse',
  },
  {
    id: 'amb-dorada',
    name: 'Hora dorada',
    category: 'ambiente',
    description: 'Atardecer cinematográfico lleno de nostalgia y luz suave.',
    keywords: ['hora dorada', 'atardecer', 'golden hour'],
    ambientStyle: 'dorada',
  },

  // ================= 4. PARTÍCULAS (8) =================
  {
    id: 'part-lluvia',
    name: 'Lluvia cinematográfica',
    category: 'particulas',
    description: 'Gotas diagonales cayendo con ritmo constante para drama o misterio.',
    keywords: ['lluvia', 'llover', 'gotas', 'aguacero'],
    particleType: 'lluvia',
  },
  {
    id: 'part-nieve',
    name: 'Nieve suave',
    category: 'particulas',
    description: 'Copos cayendo lentamente con vaivén de invierno o nostalgia.',
    keywords: ['nieve', 'nevar', 'copos', 'invierno'],
    particleType: 'nieve',
  },
  {
    id: 'part-chispas',
    name: 'Chispas de fuego',
    category: 'particulas',
    description: 'Brasas brillantes que suben con energía para batallas y tensión.',
    keywords: ['chispas', 'brasas', 'ascuas', 'fuego'],
    particleType: 'chispas',
  },
  {
    id: 'part-petalos',
    name: 'Pétalos al viento',
    category: 'particulas',
    description: 'Pétalos rosados flotando estilo anime romántico o despedida.',
    keywords: ['petalos', 'flores', 'sakura', 'rosas'],
    particleType: 'petalos',
  },
  {
    id: 'part-polvo',
    name: 'Polvo dorado',
    category: 'particulas',
    description: 'Motas brillantes doradas que flotan dando magia y lujo visual.',
    keywords: ['polvo dorado', 'polvo magico', 'brillos', 'particulas doradas'],
    particleType: 'polvo',
  },
  {
    id: 'part-burbujas',
    name: 'Burbujas flotantes',
    category: 'particulas',
    description: 'Esferas translúcidas ascendiendo para escenas marinas o de fantasía.',
    keywords: ['burbujas', 'pompas', 'submarino'],
    particleType: 'burbujas',
  },
  {
    id: 'part-luciernagas',
    name: 'Luciérnagas',
    category: 'particulas',
    description: 'Puntos de luz que se encienden y apagan como en un bosque nocturno.',
    keywords: ['luciernagas', 'luz bosque', 'destellos'],
    particleType: 'luciernagas',
  },
  {
    id: 'part-ceniza',
    name: 'Ceniza lenta',
    category: 'particulas',
    description: 'Partículas grises flotando tras una batalla o tragedia.',
    keywords: ['ceniza', 'cenizas', 'ruinas'],
    particleType: 'ceniza',
  },

  // ================= 5. FILTROS DE COLOR (8) =================
  {
    id: 'col-cine',
    name: 'Filtro Cine',
    category: 'color',
    description: 'Contraste profundo y balance equilibrado estilo película de estreno.',
    keywords: ['filtro cine', 'cine', 'pelicula', 'cinematografico'],
    filterCss: 'contrast(1.12) saturate(1.08) brightness(0.95)',
  },
  {
    id: 'col-anime',
    name: 'Filtro Anime',
    category: 'color',
    description: 'Colores vibrantes, nitidez alta y luz brillante tipo animación japonesa.',
    keywords: ['filtro anime', 'anime', 'vibrante'],
    filterCss: 'saturate(1.42) contrast(1.08) brightness(1.05)',
  },
  {
    id: 'col-vintage',
    name: 'Filtro Vintage',
    category: 'color',
    description: 'Tono sepia suave y recuerdo antiguo ideal para flashbacks.',
    keywords: ['filtro vintage', 'vintage', 'retro', 'antiguo', 'sepia'],
    filterCss: 'sepia(0.48) contrast(0.95) brightness(0.98) saturate(0.88)',
  },
  {
    id: 'col-bn',
    name: 'Blanco y negro',
    category: 'color',
    description: 'Estilo manga dramático o cine clásico con contraste intenso.',
    keywords: ['blanco y negro', 'bn', 'monocromo', 'escala de grises', 'noir'],
    filterCss: 'grayscale(1) contrast(1.22) brightness(0.98)',
  },
  {
    id: 'col-dorado',
    name: 'Filtro Dorado',
    category: 'color',
    description: 'Calidez ámbar y brillo suave para recuerdos felices o épicos.',
    keywords: ['filtro dorado', 'dorado', 'oro', 'calido'],
    filterCss: 'sepia(0.28) saturate(1.32) hue-rotate(-8deg) brightness(1.04)',
  },
  {
    id: 'col-terror',
    name: 'Filtro Terror',
    category: 'color',
    description: 'Sombras frías, menos saturación y contraste inquietante.',
    keywords: ['filtro terror', 'terror', 'miedo', 'escalofriante', 'siniestro'],
    filterCss: 'grayscale(0.42) contrast(1.3) brightness(0.8) hue-rotate(155deg)',
  },
  {
    id: 'col-sueno',
    name: 'Sueño violeta',
    category: 'color',
    description: 'Atmósfera fantástica con tinte lavanda suave.',
    keywords: ['sueño violeta', 'violeta', 'fantasia', 'morado'],
    filterCss: 'saturate(1.22) contrast(1.04) hue-rotate(25deg) brightness(0.98)',
  },
  {
    id: 'col-frio',
    name: 'Frío nórdico',
    category: 'color',
    description: 'Tonos azulados limpios para invierno, distancia o suspenso.',
    keywords: ['frio', 'nordico', 'azul', 'hielo'],
    filterCss: 'saturate(0.82) contrast(1.1) brightness(0.96) hue-rotate(-18deg)',
  },

  // ================= 6. TEXTOS Y TÍTULOS (6) =================
  {
    id: 'txt-titulo-grande',
    name: 'Título grande',
    category: 'textos',
    description: 'Muestra el texto centrado y en gran formato como portada de capítulo.',
    keywords: ['titulo grande', 'titulo', 'portada', 'encabezado'],
    textStyle: 'titulo_grande',
    previewText: 'CAPÍTULO I',
  },
  {
    id: 'txt-karaoke',
    name: 'Subtítulos karaoke',
    category: 'textos',
    description: 'El texto se ilumina progresivamente en dorado para leerlo sin esfuerzo.',
    keywords: ['subtitulos karaoke', 'karaoke', 'iluminado'],
    textStyle: 'karaoke',
    previewText: 'El recuerdo regresa…',
  },
  {
    id: 'txt-fuego',
    name: 'Letras de fuego',
    category: 'textos',
    description: 'Tipografía encendida en tonos naranja y oro con resplandor animado.',
    keywords: ['letras de fuego', 'texto fuego', 'ardiente'],
    textStyle: 'fuego',
    previewText: '¡NO TE DETENGAS!',
  },
  {
    id: 'txt-neon',
    name: 'Letras de neón',
    category: 'textos',
    description: 'Brillo eléctrico violeta y cian perfecto para noche o acción moderna.',
    keywords: ['letras de neon', 'texto neon', 'electrico'],
    textStyle: 'neon',
    previewText: 'NEXO INFINITY',
  },
  {
    id: 'txt-elegante',
    name: 'Crédito elegante',
    category: 'textos',
    description: 'Tipografía literaria espaciada con acabado dorado de cine.',
    keywords: ['credito elegante', 'elegante', 'literario', 'serif'],
    textStyle: 'elegante',
    previewText: 'Una historia inolvidable',
  },
  {
    id: 'txt-comic',
    name: 'Impacto cómic',
    category: 'textos',
    description: 'Borde grueso llamativo ideal para series verticales 9:16 y ganchos.',
    keywords: ['impacto comic', 'comic', 'onomatopeya', 'gancho'],
    textStyle: 'comic',
    previewText: '¡AHORA!',
  },

  // ================= 7. SONIDOS Y MÚSICA POR AMBIENTE (8) =================
  {
    id: 'aud-triste',
    name: 'Ambiente triste',
    category: 'audio',
    description: 'Guarda piano melancólico y violonchelo en el campo Música del cuadro.',
    keywords: ['audio triste', 'musica triste', 'triste', 'melancolico'],
    musicPreset: 'Piano triste y violonchelo melancólico en tono menor',
    sfxPreset: 'Lluvia suave y silencio íntimo',
  },
  {
    id: 'aud-epico',
    name: 'Ambiente épico',
    category: 'audio',
    description: 'Guarda orquesta con percusión grave y metales crecientes en el cuadro.',
    keywords: ['audio epico', 'musica epica', 'epico', 'heroico'],
    musicPreset: 'Orquesta épica con percusión grave y metales crecientes',
    sfxPreset: 'Viento fuerte e impactos lejanos',
  },
  {
    id: 'aud-romance',
    name: 'Ambiente romance',
    category: 'audio',
    description: 'Guarda cuerdas cálidas, arpa delicada y piano romántico en el cuadro.',
    keywords: ['audio romance', 'musica romantica', 'romance', 'amor'],
    musicPreset: 'Cuerdas cálidas, arpa delicada y piano romántico',
    sfxPreset: 'Brisa nocturna y suspiro suave',
  },
  {
    id: 'aud-terror',
    name: 'Ambiente terror',
    category: 'audio',
    description: 'Guarda drone grave de suspenso y silencios tensos en el cuadro.',
    keywords: ['audio terror', 'musica de terror', 'terror', 'miedo'],
    musicPreset: 'Drone grave de suspenso, disonancias suaves y silencios tensos',
    sfxPreset: 'Crujidos lejanos y latido acelerado',
  },
  {
    id: 'aud-accion',
    name: 'Ambiente acción',
    category: 'audio',
    description: 'Guarda percusión rápida y cuerdas rítmicas de persecución en el cuadro.',
    keywords: ['audio accion', 'musica de accion', 'accion', 'persecucion'],
    musicPreset: 'Percusión rápida cinematográfica y cuerdas rítmicas de persecución',
    sfxPreset: 'Pasos veloces y golpes secos',
  },
  {
    id: 'aud-misterio',
    name: 'Ambiente misterio',
    category: 'audio',
    description: 'Guarda notas espaciadas de piano y atmósfera intrigante en el cuadro.',
    keywords: ['audio misterio', 'musica de misterio', 'misterio', 'intriga'],
    musicPreset: 'Notas espaciadas de piano misterioso y cuerdas suspendidas',
    sfxPreset: 'Tic-tac suave y ecos profundos',
  },
  {
    id: 'aud-esperanza',
    name: 'Ambiente esperanza',
    category: 'audio',
    description: 'Guarda melodía luminosa ascendente para finales emotivos o triunfos.',
    keywords: ['audio esperanza', 'esperanza', 'inspirador', 'final feliz'],
    musicPreset: 'Cuerdas ascendentes luminosas con piano esperanzador',
    sfxPreset: 'Aire abierto de mañana',
  },
  {
    id: 'aud-noche',
    name: 'Noche tranquila',
    category: 'audio',
    description: 'Guarda fondo ambiental suave ideal para diálogos nocturnos o audiolibro.',
    keywords: ['noche tranquila', 'calma', 'suave', 'nocturno'],
    musicPreset: 'Sintetizador ambiental nocturno muy suave y cálido',
    sfxPreset: 'Grillos lejanos y viento mínimo',
  },

  // ================= 8. EFECTOS DE PERSONAJE (7) =================
  {
    id: 'chr-ojos',
    name: 'Brillo en ojos',
    category: 'personaje',
    description: 'Destello dramático tipo anime cuando el personaje toma una decisión.',
    keywords: ['brillo en ojos', 'ojos', 'destello ojos', 'mirada'],
    characterFx: 'ojos',
  },
  {
    id: 'chr-aura',
    name: 'Aura de energía',
    category: 'personaje',
    description: 'Halo violeta y dorado vibrante que rodea al personaje.',
    keywords: ['aura', 'energia', 'poder aura'],
    characterFx: 'aura',
  },
  {
    id: 'chr-velocidad',
    name: 'Velocidad anime',
    category: 'personaje',
    description: 'Líneas cinéticas rápidas alrededor del encuadre estilo manga y anime.',
    keywords: ['velocidad anime', 'velocidad', 'lineas de accion', 'cinetico'],
    characterFx: 'velocidad',
  },
  {
    id: 'chr-lagrimas',
    name: 'Lágrimas brillantes',
    category: 'personaje',
    description: 'Sutiles gotas luminosas deslizándose para escenas de máxima emoción.',
    keywords: ['lagrimas', 'llanto', 'llorar', 'emocion'],
    characterFx: 'lagrimas',
  },
  {
    id: 'chr-sonrisa',
    name: 'Calidez / Sonrisa',
    category: 'personaje',
    description: 'Borde cálido dorado y destellos suaves para momentos alegres y tiernos.',
    keywords: ['sonrisa', 'alegria', 'calidez', 'tierno'],
    characterFx: 'sonrisa',
  },
  {
    id: 'chr-silueta',
    name: 'Silueta dramática',
    category: 'personaje',
    description: 'Contraluz profundo que recorta la figura con misterio.',
    keywords: ['silueta', 'contraluz', 'sombra'],
    characterFx: 'silueta',
  },
  {
    id: 'chr-poder',
    name: 'Despertar dorado',
    category: 'personaje',
    description: 'Resplandor intenso desde el centro con ondas de poder dorado.',
    keywords: ['despertar dorado', 'transformacion', 'poder dorado', 'super'],
    characterFx: 'poder',
  },
];

export function getEffectById(id: string): StudioEffect | undefined {
  return EFFECTS_LIBRARY.find((e) => e.id === id);
}

export function getCategoryMeta(id: EffectCategoryId): EffectCategoryMeta {
  return EFFECT_CATEGORIES.find((c) => c.id === id) || EFFECT_CATEGORIES[0];
}

function stripAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Matches a free-form Spanish command against the built-in Effects Library.
 * Skips pure audio presets if the caller wants to handle general music words separately.
 */
export function findEffectsInCommand(
  rawCommand: string,
  includeAudio = false
): StudioEffect[] {
  const norm = stripAccents(rawCommand);
  const pool = includeAudio
    ? EFFECTS_LIBRARY
    : EFFECTS_LIBRARY.filter((e) => e.category !== 'audio');

  // Sort by longest keyword match first so "filtro cine" beats "cine"
  const matched: { effect: StudioEffect; score: number }[] = [];
  for (const eff of pool) {
    let bestLen = 0;
    const normName = stripAccents(eff.name);
    if (norm.includes(normName)) {
      bestLen = normName.length + 5;
    }
    for (const kw of eff.keywords) {
      const nkw = stripAccents(kw);
      if (nkw.length >= 3 && new RegExp(`(?:^|[^a-z0-9])${nkw}(?:$|[^a-z0-9])`).test(norm)) {
        if (nkw.length > bestLen) bestLen = nkw.length;
      }
    }
    if (bestLen > 0) {
      matched.push({ effect: eff, score: bestLen });
    }
  }

  matched.sort((a, b) => b.score - a.score);

  // Deduplicate by category if overlapping matches are weaker substrings
  const selected: StudioEffect[] = [];
  for (const item of matched) {
    // Allow at most 1 transition, 1 camera, 1 color filter, 1 text style per command
    const exclusive = ['transiciones', 'camara', 'color', 'textos'].includes(item.effect.category);
    if (exclusive && selected.some((s) => s.category === item.effect.category)) {
      continue;
    }
    selected.push(item.effect);
  }
  return selected;
}
