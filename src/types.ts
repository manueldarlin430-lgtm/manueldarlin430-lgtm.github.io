export type GenreId =
  | 'misterio'
  | 'fantasia'
  | 'romance'
  | 'accion'
  | 'drama'
  | 'comedia'
  | 'terror';

export type AudienceId =
  | 'infantil'
  | 'juvenil'
  | 'adulto_joven'
  | 'adulto'
  | 'todo_publico';

export type ToneId =
  | 'oscuro_cinematografico'
  | 'epico_emocionante'
  | 'misterioso_intimo'
  | 'tierno_nostalgico'
  | 'tenso_suspenso'
  | 'ligero_divertido';

export type DurationId = 'corto' | 'episodio' | 'miniserie' | 'pelicula' | 'saga';

export type FormatId =
  | 'novela'
  | 'manga'
  | 'anime'
  | 'pelicula'
  | 'serie_vertical'
  | 'comic'
  | 'audiolibro';

export type FrameStatus = 'pendiente' | 'lista' | 'aprobada';

export type NavSection =
  | 'inicio'
  | 'crear'
  | 'universo'
  | 'world'
  | 'compiler'
  | 'memoria'
  | 'personajes'
  | 'consistencia'
  | 'historia'
  | 'formatos'
  | 'lienzo'
  | 'efectos'
  | 'accion'
  | 'conexiones'
  | 'mind'
  | 'aprendizaje'
  | 'ensenar'
  | 'actualizaciones'
  | 'calidad'
  | 'recovery'
  | 'biblia'
  | 'flow'
  | 'cinema'
  | 'screening'
  | 'audio'
  | 'modelos'
  | 'recursos'
  | 'reparacion'
  | 'open_studio'
  | 'produccion'
  | 'publicar'
  | 'exportar'
  | 'ayuda';

export type EffectCategoryId =
  | 'transiciones'
  | 'camara'
  | 'ambiente'
  | 'particulas'
  | 'color'
  | 'textos'
  | 'audio'
  | 'personaje';

export interface TimelineEvent {
  id: string;
  era: string;
  title: string;
  description: string;
}

export interface WorldLocation {
  id: string;
  name: string;
  description: string;
}

export interface UniverseData {
  name: string;
  tagline: string;
  era: string;
  atmosphere: string;
  locations: WorldLocation[];
  rules: string[];
  secrets: string[];
  timeline: TimelineEvent[];
  musicStyle: string;
  soundPalette: string;
}

export interface MemoryFact {
  id: string;
  category: 'hecho' | 'relacion' | 'decision';
  title: string;
  detail: string;
  source: string;
}

export interface CharacterLock {
  locked: boolean;
  face: string;
  hair: string;
  clothing: string;
  colors: string;
  age: string;
  voice: string;
  fixedTraits: string;
}

export interface MasterSheetFields {
  face: string;
  hair: string;
  eyes: string;
  clothing: string;
  voice: string;
  gestures: string;
}

export interface MasterSheetReference {
  id: string;
  label: string;
  note: string;
  imageUrl?: string;
  approvedByDaniel: boolean;
  addedAt: string;
}

export interface MasterSheetVersion {
  version: number;
  approvedAt: string;
  approvedBy: string;
  summary: string;
  snapshot: MasterSheetFields;
}

export interface MasterSheetHistoryEntry {
  id: string;
  date: string;
  action: string;
  detail: string;
  version: number;
}

export interface CharacterChangeRequest {
  id: string;
  createdAt: string;
  proposedSummary: string;
  proposedFields: MasterSheetFields;
  status: 'pendiente' | 'aprobado' | 'rechazado';
  resolvedAt?: string;
}

export interface CharacterMasterSheet {
  version: number;
  protected: boolean;
  updatedAt: string;
  approvedBy: string;
  fields: MasterSheetFields;
  references: MasterSheetReference[];
  versions: MasterSheetVersion[];
  changeHistory: MasterSheetHistoryEntry[];
  pendingChange?: CharacterChangeRequest;
}

export interface ConsistencyDiscrepancy {
  id: string;
  frameId: string;
  frameOrder: number;
  frameTitle: string;
  characterId: string;
  characterName: string;
  field: keyof MasterSheetFields;
  fieldLabel: string;
  severity: 'alta' | 'media' | 'baja';
  masterValue: string;
  foundDetail: string;
  proposedPrompt: string;
  proposedVoice?: string;
  assignCharacterId?: boolean;
  missingToVerify: string;
}

export interface CharacterConsistencySummary {
  characterId: string;
  characterName: string;
  version: number;
  checkedFrames: number;
  framesWithImage: number;
  approvedRefsCount: number;
  estimatedMatchPct: number;
  visualFaceVerified: boolean;
  missingVerification: string[];
  discrepancyCount: number;
}

export interface CharacterData {
  id: string;
  name: string;
  role: string;
  age: string;
  appearance: string;
  personality: string;
  backstory: string;
  motivation: string;
  relationships: string;
  speechStyle: string;
  evolution: string;
  lock: CharacterLock;
  masterSheet?: CharacterMasterSheet;
}

export interface StoryStructure {
  inicio: string;
  conflicto: string;
  desarrollo: string;
  climax: string;
  desenlace: string;
}

export interface ChapterData {
  id: string;
  number: number;
  title: string;
  summary: string;
  scenes: string[];
  cliffhanger: string;
}

export type CinemaOutputType = 'animacion_local' | 'video_ia_real' | 'montaje_clips';
export type CinemaTransitionType = 'fundido' | 'zoom' | 'barrido' | 'corte';
export type CinemaMotionType = 'zoom_in' | 'zoom_out' | 'paneo_izq' | 'paneo_der' | 'quieto';
export type CinemaSceneStatus = 'pendiente' | 'en_produccion' | 'lista' | 'aprobada';

export interface CharacterPerformance {
  emotion: string;
  expression: string;
  movement: string;
  gaze: string;
  gestures: string;
}

export interface CharacterVoiceSettings {
  pitch: number;
  rate: number;
  volume?: number;
  presetId?: string;
}

export interface CinemaQueueItem {
  id: string;
  signature: string;
  frameId: string;
  frameOrder: number;
  frameTitle: string;
  outputType: CinemaOutputType;
  status: 'en_cola' | 'completado_local' | 'bloqueado_sin_acceso';
  createdAt: string;
  note: string;
}

export interface CanvasFrame {
  id: string;
  order: number;
  sequence: string;
  title: string;
  shotType: string;
  imageDescription: string;
  imagePrompt: string;
  imageUrl?: string;
  imageSeed?: number;
  imageAttempt?: number;
  imageFinalPrompt?: string;
  imageAspect?: '16:9' | '9:16' | '1:1';
  characterIds: string[];
  effects?: string[];
  dialogue: string;
  voice: string;
  music: string;
  sfx: string;
  subtitles: string;
  durationSec: number;
  status: FrameStatus;
  paletteIndex: number;
  episodeId?: string;
  speaker?: string;
  narration?: string;
  isVertical?: boolean;
  performance?: CharacterPerformance;
  cinemaMotion?: CinemaMotionType;
  cinemaTransition?: CinemaTransitionType;
  cinemaStatus?: CinemaSceneStatus;
  cinemaOutputType?: CinemaOutputType;
  uploadedAudioName?: string;
}

export interface PublishPlatformPost {
  title: string;
  description: string;
  hashtags: string;
  cta: string;
}

export interface PublishChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface PublishData {
  coverTitle: string;
  coverSubtitle: string;
  aiNotice: string;
  facebook: PublishPlatformPost;
  tiktok: PublishPlatformPost;
  youtube: PublishPlatformPost;
  checklist: PublishChecklistItem[];
}

export type CommandModuleId =
  | 'lienzo'
  | 'audio'
  | 'personajes'
  | 'historia'
  | 'formatos'
  | 'universo'
  | 'publicar'
  | 'calidad';

export interface CommandExecutionMetrics {
  module: CommandModuleId;
  moduleLabel: string;
  beforeFrames: number;
  afterFrames: number;
  beforeCharacters: number;
  afterCharacters: number;
  beforeChapters: number;
  afterChapters: number;
  beforeMemory: number;
  afterMemory: number;
  modifiedFieldsSummary: string;
  untouchedModules: string;
}

export interface DirectorMessage {
  id: string;
  timestamp: string;
  command: string;
  plan: string[];
  summary: string;
  actions: string[];
  targetSection?: NavSection;
  targetFormat?: FormatId;
  feedback?: 'good' | 'corrected';
  feedbackNote?: string;
  metrics?: CommandExecutionMetrics;
}

export type LessonRuleType =
  | 'no_add_frames_on_music'
  | 'always_ask_count'
  | 'avoid_phrase'
  | 'prefer_effect'
  | 'custom';

export interface LearnedLesson {
  id: string;
  createdAt: string;
  originalCommand?: string;
  mistake: string;
  correction: string;
  ruleType: LessonRuleType;
  triggerKeyword?: string;
  active: boolean;
}

export type TeachingCategory =
  | 'imagen'
  | 'estilo'
  | 'voz'
  | 'musica'
  | 'regla'
  | 'no_gusta';

export interface TeachingPreference {
  id: string;
  createdAt: string;
  category: TeachingCategory;
  title: string;
  content: string;
  active: boolean;
}

export type UpdateFeatureFlag =
  | 'auto_apply_style_to_prompts'
  | 'auto_music_from_preferences'
  | 'strict_self_review'
  | 'auto_snapshot_before_mind'
  | 'show_director_tips';

export interface UpdateProposal {
  id: string;
  title: string;
  area: 'módulo' | 'efectos' | 'formatos' | 'automatización';
  description: string;
  benefit: string;
  status: 'pending' | 'accepted' | 'rejected';
  featureFlag?: UpdateFeatureFlag;
  activatedNote?: string;
}

export interface ProjectSnapshot {
  id: string;
  createdAt: string;
  label: string;
  reason: string;
  frameCount: number;
  chapterCount: number;
  characterCount: number;
  data: Omit<NexoProject, 'snapshots'>;
}

export interface StorySeedInput {
  idea: string;
  genres: GenreId[];
  audience: AudienceId;
  tone: ToneId;
  duration: DurationId;
}

export type QualityIssueCategory =
  | 'continuidad'
  | 'personajes'
  | 'dialogo'
  | 'voz'
  | 'musica'
  | 'subtitulos'
  | 'cuadros'
  | 'duracion'
  | 'orden'
  | 'ritmo';

export type QualityIssueSeverity = 'auto_fixed' | 'needs_decision';

export interface QualityIssue {
  id: string;
  category: QualityIssueCategory;
  severity: QualityIssueSeverity;
  frameId?: string;
  frameOrder?: number;
  sceneLabel: string;
  description: string;
  actionTaken?: string;
  suggestedFix?: string;
}

export interface QualitySceneScore {
  sequence: string;
  frameCount: number;
  durationSec: number;
  score: number;
  issuesFound: number;
  autoFixed: number;
  pendingDecision: number;
  approvedByUser: boolean;
  shotsPerMinute?: number;
  avgShotSec?: number;
}

export interface QualityReport {
  id: string;
  checkedAt: string;
  overallScore: number;
  totalFrames: number;
  totalDurationSec: number;
  expectedDurationNote: string;
  issuesFound: number;
  autoFixedCount: number;
  pendingCount: number;
  issues: QualityIssue[];
  scenes: QualitySceneScore[];
  approved: boolean;
  approvedAt?: string;
  triggeredBy: string;
}

export type ProductionStageId =
  | 'universo'
  | 'personajes'
  | 'historia'
  | 'capitulos'
  | 'guiones'
  | 'cuadros'
  | 'storyboard'
  | 'dialogos'
  | 'voces'
  | 'musica_efectos'
  | 'subtitulos'
  | 'adaptaciones'
  | 'produccion_av'
  | 'calidad'
  | 'exportacion';

export type ProductionStageStatus = 'pendiente' | 'en_proceso' | 'lista' | 'aprobada';

export interface ProductionStageState {
  id: ProductionStageId;
  order: number;
  label: string;
  description: string;
  status: ProductionStageStatus;
  approved: boolean;
  approvedAt?: string;
  targetSection: NavSection;
}

export interface OneWordCreativePlan {
  id: string;
  createdAt: string;
  sourceWord: string;
  title: string;
  tagline: string;
  concept: string;
  genres: GenreId[];
  genreLabels: string[];
  audience: AudienceId;
  tone: ToneId;
  toneLabel: string;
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
  adaptations: { format: FormatId; label: string; note: string }[];
}

export type EffectLicenseType = 'CC0' | 'CC BY' | 'CC BY-NC' | 'desconocida';

export type MemoryCoreBucket = 'daniel' | 'proyecto' | 'tecnica' | 'produccion';

export interface MemoryCoreItem {
  id: string;
  bucket: MemoryCoreBucket;
  title: string;
  detail: string;
  createdAt: string;
  source: string;
}

export type RepairSeverity = 'leve' | 'serio' | 'critico';

export interface RepairIssue {
  id: string;
  severity: RepairSeverity;
  risky: boolean;
  title: string;
  detail: string;
  suggestedAction: string;
  frameId?: string;
}

export interface MandatoryTestResult {
  id: string;
  number: number;
  title: string;
  passed: boolean;
  detail: string;
}

export type ActionMoveType =
  | 'golpe'
  | 'esquiva'
  | 'bloqueo'
  | 'patada'
  | 'salto'
  | 'persecucion'
  | 'agarre'
  | 'caida'
  | 'desarme'
  | 'desplazamiento';

export type SpatialPosition =
  | 'izquierda'
  | 'centro'
  | 'derecha'
  | 'fondo'
  | 'primer_plano';

export interface ActionSpatialPlacement {
  entityName: string;
  kind: 'personaje' | 'objeto';
  position: SpatialPosition;
}

export interface ActionBeat {
  id: string;
  order: number;
  moveType: ActionMoveType;
  actorName: string;
  targetName: string;
  description: string;
  shotType: string;
  cameraMotion: CinemaMotionType;
  transition: CinemaTransitionType;
  effectId?: string;
  audioEffectId?: string;
  durationSec: number;
  positions: ActionSpatialPlacement[];
}

export interface ActionChoreography {
  id: string;
  name: string;
  sequence: string;
  description: string;
  beats: ActionBeat[];
  updatedAt: string;
}

export interface VisualRhythmMetrics {
  totalFrames: number;
  totalDurationSec: number;
  shotsPerMinute: number;
  avgShotSec: number;
  varietyCount: number;
  staticLongCount: number;
  meetsRule: boolean;
  statusLabel: string;
}

export interface SceneStateSnapshot {
  location: string;
  timeOfDay: string;
  characters: string[];
  objects: string[];
  emotion: string;
  wardrobe: string;
  action: string;
}

export type SceneLinkTransition =
  | 'continuo'
  | 'salto_temporal'
  | 'cambio_lugar'
  | 'elipsis'
  | 'flashback';

export interface SceneFrameLink {
  id: string;
  fromFrameId: string;
  toFrameId: string;
  transition: SceneLinkTransition;
  note: string;
  version: number;
  updatedAt: string;
}

export interface SceneConnectionVersion {
  id: string;
  version: number;
  date: string;
  action: string;
  summary: string;
  author: string;
  linkId?: string;
  fromFrameId?: string;
  toFrameId?: string;
}

export type SceneContinuityKind =
  | 'personaje'
  | 'objeto'
  | 'lugar'
  | 'hora'
  | 'vestuario'
  | 'emocion'
  | 'accion';

export interface SceneContinuityIssue {
  id: string;
  linkId: string;
  fromFrameId: string;
  fromFrameOrder: number;
  fromTitle: string;
  toFrameId: string;
  toFrameOrder: number;
  toTitle: string;
  kind: SceneContinuityKind;
  severity: 'alta' | 'media' | 'baja';
  title: string;
  detail: string;
  proposedFixDescription: string;
  proposedTransition?: SceneLinkTransition;
  proposedStartPatch?: Partial<SceneStateSnapshot>;
}

export type AutosaveStatus = 'guardado' | 'guardando' | 'error';

export type RecoveryRestoreSection = 'completo' | 'cuadros' | 'personajes' | 'universo' | 'enlaces' | 'memoria';

export interface RecoveryErrorRecord {
  id: string;
  timestamp: string;
  module: string;
  operation: string;
  cause: string;
  lessonLearned: string;
  severity: 'leve' | 'media' | 'alta';
  status: 'pendiente' | 'reintentado_ok' | 'reintentado_fallo' | 'resuelto';
  retryCount: number;
  idempotencyKey?: string;
  lastRetryMessage?: string;
  connectedLessonId?: string;
  simulated?: boolean;
}

export interface RecoveryIntegrityIssue {
  id: string;
  severity: 'leve' | 'serio' | 'critico';
  field: string;
  title: string;
  detail: string;
  repairableFromSnapshot: boolean;
}

export interface RecoveryIntegrityReport {
  healthy: boolean;
  checkedAt: string;
  issues: RecoveryIntegrityIssue[];
  summary: string;
}

export interface RecoveryLogEntry {
  id: string;
  date: string;
  action: string;
  detail: string;
}

export interface RecoverySelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export interface BibleVisualStyle {
  palette: string;
  cameraStyle: string;
  lightingMood: string;
  rhythmTarget: string;
  notes: string;
}

export interface BibleChangeEntry {
  id: string;
  date: string;
  section: string;
  field: string;
  previousValue: string;
  newValue: string;
  contradictionWarning?: string;
}

export interface BibleContradictionWarning {
  id: string;
  section: string;
  title: string;
  detail: string;
  severity: 'media' | 'alta';
}

export interface BibleSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export type SceneSfxPresetId = 'ambiente' | 'tension' | 'lluvia' | 'mar' | 'campana';

export interface VoicePresetItem {
  id: string;
  label: string;
  category: 'narracion' | 'cinematografica' | 'personaje' | 'especial';
  description: string;
  preferGender: 'female' | 'male' | 'neutral';
  pitch: number;
  rate: number;
  volume: number;
  isRoboticIntentional?: boolean;
  naturalPriorityNote: string;
  sampleLine: string;
}

export interface FrameAudioPresetAssignment {
  voicePresetId?: string;
  musicMood?: string;
  sfxId?: SceneSfxPresetId;
}

export interface AudioDirectorSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export type ProductionTaskArea =
  | 'guion'
  | 'imagen'
  | 'continuidad'
  | 'voz'
  | 'musica'
  | 'subtitulos'
  | 'calidad';

export type ProductionTaskStatus = 'pendiente' | 'en_curso' | 'listo' | 'revisar';

export interface ProductionManagerTask {
  id: string;
  frameId: string;
  frameOrder: number;
  frameTitle: string;
  sequence: string;
  area: ProductionTaskArea;
  areaLabel: string;
  status: ProductionTaskStatus;
  priority: 1 | 2 | 3;
  blockerReason?: string;
  targetSection: NavSection;
}

export interface ProductionChapterProgress {
  sequence: string;
  totalTasks: number;
  doneTasks: number;
  inProgressTasks: number;
  pendingTasks: number;
  reviewTasks: number;
  blockerCount: number;
  pct: number;
}

export interface ProductionManagerSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export type ExportMasterFormatId =
  | 'proyecto_json'
  | 'guion_txt'
  | 'guion_md'
  | 'biblia_md'
  | 'cuadros_ritmo'
  | 'subtitulos_srt'
  | 'subtitulos_vtt'
  | 'audio_voces'
  | 'produccion_informe'
  | 'paquete_completo';

export interface ExportHistoryEntry {
  id: string;
  date: string;
  formatId: ExportMasterFormatId;
  label: string;
  filename: string;
  bytes: number;
}

export interface ExportMasterSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export type ModelBridgeTaskId = 'texto' | 'imagen' | 'video' | 'voz' | 'musica';

export type ModelBridgeProviderStatus =
  | 'conectado_probado'
  | 'preparado'
  | 'bloqueado_pago'
  | 'no_disponible';

export interface ModelBridgeFallbackEvent {
  id: string;
  date: string;
  task: ModelBridgeTaskId;
  fromProviderId: string;
  fromProviderName: string;
  toProviderId: string;
  toProviderName: string;
  reason: string;
}

export interface ModelBridgeAttemptRecord {
  lastAttemptAt: string;
  status: ModelBridgeProviderStatus;
  message: string;
}

export interface ModelBridgeSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export type WorldDataOrigin = 'proyecto' | 'por_completar';
export type WorldFactionRelation = 'aliado' | 'neutral' | 'rival' | 'conflicto';
export type WorldChangeStatus = 'propuesto' | 'aprobado' | 'rechazado';

export interface WorldEngineLocationMeta {
  id: string;
  name: string;
  description: string;
  origin: WorldDataOrigin;
  zone: string;
  connections: string[];
  linkedFrameCount: number;
  linkedCharacterNames: string[];
  statusNote: string;
}

export interface WorldRuleEntry {
  id: string;
  title: string;
  detail: string;
  origin: WorldDataOrigin;
  impactScope: 'todo_el_mundo' | 'lugares' | 'personajes' | 'escenas';
  updatedAt: string;
}

export interface WorldFaction {
  id: string;
  name: string;
  goal: string;
  origin: WorldDataOrigin;
  memberNames: string[];
  relationToProtagonists: WorldFactionRelation;
  conflictSummary: string;
  relatedLocationIds: string[];
  updatedAt: string;
}

export interface WorldChangeEvent {
  id: string;
  title: string;
  detail: string;
  timelinePoint: string;
  createdAt: string;
  status: WorldChangeStatus;
  decidedAt?: string;
  affectedLocations: string[];
  affectedCharacters: string[];
  affectedFrameIds: string[];
  targetModules: ('biblia' | 'conexiones' | 'produccion' | 'consistencia' | 'lienzo' | 'calidad')[];
}

export interface WorldConsequenceSimulation {
  id: string;
  scenario: string;
  isSimulationOnly: true;
  createdAt: string;
  affectedLocations: string[];
  affectedCharacters: string[];
  affectedChapters: string[];
  affectedFrameCount: number;
  affectedFactions: string[];
  impacts: { moduleLabel: string; targetSection: NavSection; summary: string }[];
  disclaimer: string;
}

export interface WorldPropagationNotice {
  id: string;
  changeId: string;
  title: string;
  detail: string;
  timelinePoint: string;
  status: WorldChangeStatus;
  severity: 'aviso' | 'importante';
}

export interface WorldEngineSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export type CompilerStepId = 'universo' | 'personajes' | 'guion' | 'adaptaciones';
export type CompilerFormatKey = 'novela' | 'manga' | 'anime' | 'pelicula' | 'serie_vertical';

export interface StoryCompilerShot {
  id: string;
  order: number;
  sceneNumber: number;
  shotType: 'Plano general' | 'Plano medio' | 'Primer plano' | 'Detalle';
  durationSec: number;
  location: string;
  timeOfDay: string;
  characters: string[];
  action: string;
  dialogue: string;
  emotion: string;
  cameraMove: string;
}

export interface StoryCompilerCharacter {
  id: string;
  name: string;
  role: string;
  personality: string;
  wardrobe: string;
  voiceStyle: string;
  goal: string;
}

export interface StoryCompilerDraft {
  id: string;
  seedInput: string;
  genre: GenreId;
  tone: ToneId;
  title: string;
  createdAt: string;
  generationSource: 'local_reglas';
  aiUpgradeNote: string;
  universe: {
    name: string;
    tagline: string;
    era: string;
    atmosphere: string;
    locations: { id: string; name: string; description: string }[];
    rules: string[];
    secrets: string[];
  };
  characters: StoryCompilerCharacter[];
  shots: StoryCompilerShot[];
  adaptations: Record<CompilerFormatKey, string>;
  approvedSteps: Record<CompilerStepId, boolean>;
}

export interface StoryCompilerConsistencyCheck {
  passed: boolean;
  sameNamesInAll5: boolean;
  sameWorldInAll5: boolean;
  sameRulesInAll5: boolean;
  allShotsWithin2To3s: boolean;
  details: string[];
}

export interface StoryCompilerSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export type ScreeningDecisionStatus = 'pendiente' | 'aprobada' | 'rechazada';

export interface ScreeningFrameReaction {
  frameId: string;
  order: number;
  title: string;
  shotType: string;
  durationSec: number;
  interest: number;
  emotion: number;
  confusion: number;
  boredom: number;
  dominantLabel: 'Engancha' | 'Emotivo' | 'Confuso' | 'Lento / aburre';
  reasons: string[];
  isSimulationOnly: true;
}

export interface ScreeningSuggestion {
  id: string;
  frameId: string;
  frameOrder: number;
  frameTitle: string;
  sequence: string;
  kind: 'ritmo_largo' | 'continuidad' | 'sin_audio' | 'sin_dialogo';
  title: string;
  detail: string;
  proposedFix: string;
  targetSection: NavSection;
}

export interface ApprovedScreeningTask {
  id: string;
  suggestionId: string;
  frameId: string;
  frameOrder: number;
  frameTitle: string;
  sequence: string;
  title: string;
  reason: string;
  targetSection: NavSection;
  approvedAt: string;
}

export interface ScreeningSummary {
  totalFrames: number;
  totalDurationSec: number;
  avgInterest: number;
  avgEmotion: number;
  avgConfusion: number;
  avgBoredom: number;
  strongestFrame?: ScreeningFrameReaction;
  weakestFrame?: ScreeningFrameReaction;
  longShotsCount: number;
  continuityFlagsCount: number;
  silentFramesCount: number;
  disclaimer: string;
}

export interface ScreeningLabSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  detail: string;
}

export interface NexoProject {
  id: string;
  title: string;
  subtitle: string;
  createdAt: string;
  updatedAt: string;
  coverImage?: string;
  verticalCoverImage?: string;
  seed: StorySeedInput;
  universe: UniverseData;
  memory: MemoryFact[];
  characters: CharacterData[];
  structure: StoryStructure;
  chapters: ChapterData[];
  formats: Record<FormatId, string>;
  frames: CanvasFrame[];
  publish: PublishData;
  directorHistory: DirectorMessage[];
  favoriteEffects?: string[];
  lessons?: LearnedLesson[];
  teachings?: TeachingPreference[];
  updateProposals?: UpdateProposal[];
  snapshots?: ProjectSnapshot[];
  qualityTotalEnabled?: boolean;
  qualityReport?: QualityReport;
  approvedScenes?: string[];
  productionPlan15?: ProductionStageState[];
  sourcePlan?: OneWordCreativePlan;
  characterVoiceSettings?: Record<string, CharacterVoiceSettings>;
  cinemaQueue?: CinemaQueueItem[];
  memoryCore?: MemoryCoreItem[];
  lastIndexedDbSyncAt?: string;
  actionChoreographies?: ActionChoreography[];
  sceneStates?: Record<string, { start: SceneStateSnapshot; end: SceneStateSnapshot }>;
  sceneLinks?: SceneFrameLink[];
  sceneLinkHistory?: SceneConnectionVersion[];
  modelBridgePreferences?: Partial<Record<ModelBridgeTaskId, string>>;
  modelBridgeFallbackOrder?: Partial<Record<ModelBridgeTaskId, string[]>>;
  modelBridgeFallbackLog?: ModelBridgeFallbackEvent[];
  modelBridgeAttempts?: Record<string, ModelBridgeAttemptRecord>;
  worldLocationOverrides?: Record<
    string,
    { zone?: string; connections?: string[]; statusNote?: string; description?: string }
  >;
  worldExtraLocations?: { id: string; name: string; description: string; zone: string }[];
  worldRules?: WorldRuleEntry[];
  worldFactions?: WorldFaction[];
  worldChanges?: WorldChangeEvent[];
  worldSimulations?: WorldConsequenceSimulation[];
  screeningDecisions?: Record<string, Exclude<ScreeningDecisionStatus, 'pendiente'>>;
  screeningTasks?: ApprovedScreeningTask[];
  recoveryErrors?: RecoveryErrorRecord[];
  recoveryLog?: RecoveryLogEntry[];
  lastAutosaveAt?: string;
  productionBibleStyle?: BibleVisualStyle;
  bibleHistory?: BibleChangeEntry[];
  frameAudioPresets?: Record<string, FrameAudioPresetAssignment>;
  productionTaskStatuses?: Record<string, ProductionTaskStatus>;
  exportHistory?: ExportHistoryEntry[];
  pollinationsBaseSeed?: number;
}

export const STUDIO_MOTTO = 'Un universo. Infinitas historias. Todas las formas de imaginar';
export const NEXO_HONESTY_NOTE =
  'NEXO aprende dentro de tu proyecto y tu dispositivo: guarda tus lecciones y gustos y los aplica aquí. No se reentrena sola como modelo de IA.';
export const QUALITY_LAB_HONESTY_NOTE =
  'Calidad Total reduce los errores al mínimo con revisión por escenas. No promete perfección absoluta en una película larga de un solo golpe: se produce por escenas y capítulos revisados, y tú apruebas la entrega.';
export const FREE_MODE_NOTICE =
  'Modo gratuito activo: sin facturación, sin modelos de pago y sin claves en la app. Todo funciona localmente en tu dispositivo.';
export const CINEMA_HONESTY_NOTE =
  'NEXO CINEMA usa animación local sobre tus cuadros, subtítulos sincronizados, voces del navegador y música generada en la app. No genera ni simula video con IA externa sin acceso gratuito real.';
export const AUDIO_HONESTY_NOTE =
  'NEXO AUDIO usa únicamente las voces reales de tu navegador, síntesis musical local (WebAudio) y archivos de audio que tú importes desde tu dispositivo. Nada se sube a servidores.';
export const MODEL_BRIDGE_HONESTY_NOTE =
  '«Preparado» no es «conectado». Solo un conector que complete una prueba gratuita real en esta sesión aparece como «Conectado / probado». Las claves solo vivirían en servidor y la app nunca pide ni guarda claves.';
export const CHARACTER_CONSISTENCY_HONESTY_NOTE =
  'NEXO no afirma rostros idénticos sin comprobar visualmente. El nivel de coincidencia mostrado es estimado a partir de la ficha maestra, los prompts, las voces y las referencias aprobadas; la verificación visual final siempre corresponde a Daniel.';
export const VISUAL_RHYTHM_RULE_NOTE =
  'Regla «Ritmo visual» de Daniel: ninguna imagen se queda estática demasiado tiempo. Cambio de plano cada 2–3 segundos, variedad de encuadres (general, medio, primer plano, detalle), movimiento de cámara y transiciones con licencia conocida.';

export const GENRE_OPTIONS: { id: GenreId; label: string; hint: string }[] = [
  { id: 'misterio', label: 'Misterio', hint: 'Pistas, secretos y giros' },
  { id: 'fantasia', label: 'Fantasía', hint: 'Magia, mundos y reglas propias' },
  { id: 'romance', label: 'Romance', hint: 'Vínculos, tensión y afecto' },
  { id: 'accion', label: 'Acción', hint: 'Ritmo ágil, riesgos y escape' },
  { id: 'drama', label: 'Drama', hint: 'Conflictos humanos intensos' },
  { id: 'comedia', label: 'Comedia', hint: 'Chispa, ironía y alivio' },
  { id: 'terror', label: 'Terror', hint: 'Inquietud, sombras y tensión' },
];

export const AUDIENCE_OPTIONS: { id: AudienceId; label: string }[] = [
  { id: 'todo_publico', label: 'Todo público' },
  { id: 'infantil', label: 'Infantil' },
  { id: 'juvenil', label: 'Juvenil' },
  { id: 'adulto_joven', label: 'Adulto joven' },
  { id: 'adulto', label: 'Adulto' },
];

export const TONE_OPTIONS: { id: ToneId; label: string }[] = [
  { id: 'oscuro_cinematografico', label: 'Oscuro cinematográfico' },
  { id: 'epico_emocionante', label: 'Épico y emocionante' },
  { id: 'misterioso_intimo', label: 'Misterioso e íntimo' },
  { id: 'tenso_suspenso', label: 'Tenso y de suspenso' },
  { id: 'tierno_nostalgico', label: 'Tierno y nostálgico' },
  { id: 'ligero_divertido', label: 'Ligero y divertido' },
];

export const DURATION_OPTIONS: { id: DurationId; label: string; detail: string }[] = [
  { id: 'corto', label: 'Historia corta', detail: '3–5 min · 1 episodio' },
  { id: 'episodio', label: 'Episodio piloto', detail: '10–15 min · 1 capítulo' },
  { id: 'miniserie', label: 'Miniserie vertical', detail: '5 episodios de 60 s' },
  { id: 'pelicula', label: 'Película corta', detail: '20–30 min · 3 actos' },
  { id: 'saga', label: 'Saga / Serie larga', detail: 'Varios capítulos abiertos' },
];

export const FORMAT_META: {
  id: FormatId;
  label: string;
  subtitle: string;
}[] = [
  { id: 'novela', label: 'Novela', subtitle: 'Capítulo narrado literario' },
  { id: 'manga', label: 'Manga', subtitle: 'Páginas, viñetas y diálogos' },
  { id: 'anime', label: 'Anime', subtitle: 'Escenas con cámara, voz y sonido' },
  { id: 'pelicula', label: 'Película corta', subtitle: 'Guion cinematográfico' },
  { id: 'serie_vertical', label: 'Serie vertical', subtitle: 'Episodios 9:16 con gancho 2 s' },
  { id: 'comic', label: 'Cómic', subtitle: 'Páginas a color y globos' },
  { id: 'audiolibro', label: 'Audiolibro', subtitle: 'Narración, pausas y ambiente' },
];
