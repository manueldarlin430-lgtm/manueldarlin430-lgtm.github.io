import {
  CanvasFrame,
  NexoProject,
  SceneConnectionVersion,
  SceneContinuityIssue,
  SceneContinuityKind,
  SceneFrameLink,
  SceneLinkTransition,
  SceneStateSnapshot,
} from '../types';
import { uid } from './storyGenerator';

export const TRANSITION_LABELS: Record<SceneLinkTransition, string> = {
  continuo: 'Corte continuo',
  salto_temporal: 'Salto temporal',
  cambio_lugar: 'Cambio de lugar',
  elipsis: 'Elipsis narrativa',
  flashback: 'Flashback / recuerdo',
};

export const CONTINUITY_KIND_LABELS: Record<SceneContinuityKind, string> = {
  personaje: 'Personajes',
  objeto: 'Objeto importante',
  lugar: 'Lugar',
  hora: 'Hora / luz',
  vestuario: 'Vestuario',
  emocion: 'Emoción',
  accion: 'Acción',
};

const TIME_KEYWORDS: { label: string; keys: string[] }[] = [
  { label: 'Amanecer', keys: ['amanecer', 'alba', 'madrugada'] },
  { label: 'Día', keys: ['día', 'dia', 'mediodía', 'sol', 'mañana'] },
  { label: 'Atardecer', keys: ['atardecer', 'ocaso', 'tarde', 'crepúsculo'] },
  { label: 'Noche', keys: ['noche', 'nocturno', 'oscuridad', 'luna', 'farol', 'faro'] },
];

const IMPORTANT_OBJECTS = [
  'faro',
  'llave',
  'carta',
  'colgante',
  'espada',
  'mapa',
  'reloj',
  'archivo',
  'linterna',
  'foto',
  'diario',
  'anillo',
  'cápsula',
  'mano',
];

function inferLocation(frame: CanvasFrame, project: NexoProject): string {
  const text = `${frame.imageDescription} ${frame.imagePrompt} ${frame.title}`.toLowerCase();
  for (const loc of project.universe.locations) {
    const firstWord = loc.name.toLowerCase().split(/\s+/)[0];
    if (firstWord.length >= 4 && text.includes(firstWord)) return loc.name;
  }
  return project.universe.locations[0]?.name || project.universe.name;
}

function inferTimeOfDay(frame: CanvasFrame): string {
  const text = `${frame.imageDescription} ${frame.imagePrompt} ${frame.title}`.toLowerCase();
  for (const bucket of TIME_KEYWORDS) {
    if (bucket.keys.some((k) => text.includes(k))) return bucket.label;
  }
  return 'Noche';
}

function inferObjects(frame: CanvasFrame): string[] {
  const text = `${frame.imageDescription} ${frame.dialogue} ${frame.title}`.toLowerCase();
  return IMPORTANT_OBJECTS.filter((obj) => text.includes(obj)).slice(0, 3);
}

function inferWardrobe(frame: CanvasFrame, project: NexoProject): string {
  const firstChar = project.characters.find((c) => (frame.characterIds || []).includes(c.id));
  if (firstChar?.lock?.clothing) return firstChar.lock.clothing.split(',')[0].trim();
  return 'Vestuario principal del personaje';
}

export function inferDefaultSceneState(
  frame: CanvasFrame,
  project: NexoProject
): { start: SceneStateSnapshot; end: SceneStateSnapshot } {
  const chars = project.characters
    .filter((c) => {
      if ((frame.characterIds || []).includes(c.id)) return true;
      const first = c.name.split(/\s+/)[0].toLowerCase();
      return first.length >= 3 && `${frame.speaker || ''} ${frame.dialogue || ''}`.toLowerCase().includes(first);
    })
    .map((c) => c.name);

  const emotion = frame.performance?.emotion?.trim() || 'Tensión / expectativa';
  const base: SceneStateSnapshot = {
    location: inferLocation(frame, project),
    timeOfDay: inferTimeOfDay(frame),
    characters: chars,
    objects: inferObjects(frame),
    emotion,
    wardrobe: inferWardrobe(frame, project),
    action: frame.title,
  };
  return {
    start: { ...base, characters: [...base.characters], objects: [...base.objects] },
    end: { ...base, characters: [...base.characters], objects: [...base.objects] },
  };
}

export function getOrInitSceneStates(
  project: NexoProject
): Record<string, { start: SceneStateSnapshot; end: SceneStateSnapshot }> {
  const saved = project.sceneStates || {};
  const result: Record<string, { start: SceneStateSnapshot; end: SceneStateSnapshot }> = {};
  for (const frame of project.frames) {
    result[frame.id] = saved[frame.id] || inferDefaultSceneState(frame, project);
  }
  return result;
}

export function getOrInitSceneLinks(project: NexoProject): SceneFrameLink[] {
  if (project.sceneLinks && project.sceneLinks.length > 0) {
    const validIds = new Set(project.frames.map((f) => f.id));
    const filtered = project.sceneLinks.filter(
      (l) => validIds.has(l.fromFrameId) && validIds.has(l.toFrameId)
    );
    if (filtered.length > 0) return filtered;
  }
  const sorted = [...project.frames].sort((a, b) => a.order - b.order);
  const links: SceneFrameLink[] = [];
  const now = new Date().toISOString();
  for (let i = 0; i < sorted.length - 1; i++) {
    const a = sorted[i];
    const b = sorted[i + 1];
    const sameSeq = (a.sequence || '') === (b.sequence || '');
    links.push({
      id: `link-${a.id}-${b.id}`,
      fromFrameId: a.id,
      toFrameId: b.id,
      transition: sameSeq ? 'continuo' : 'cambio_lugar',
      note: sameSeq ? 'Enlace directo dentro de la misma secuencia.' : 'Cambio de episodio o secuencia.',
      version: 1,
      updatedAt: now,
    });
  }
  return links;
}

/* -------------------------------------------------------------------------- */
/* CONTINUITY DETECTOR (PURE — NEVER AUTO-FIXES SILENTLY)                     */
/* -------------------------------------------------------------------------- */

const OPPOSITE_EMOTIONS: [string[], string[]][] = [
  [['alegría', 'alegria', 'feliz', 'risa', 'calma', 'paz'], ['terror', 'pánico', 'panico', 'furia', 'rabia', 'desesper']],
  [['triste', 'llanto', 'melancol'], ['euforia', 'euforic', 'celebr', 'carcajada']],
];

function emotionsClash(a: string, b: string): boolean {
  const la = (a || '').toLowerCase();
  const lb = (b || '').toLowerCase();
  if (!la || !lb) return false;
  for (const [grp1, grp2] of OPPOSITE_EMOTIONS) {
    const a1 = grp1.some((k) => la.includes(k));
    const b2 = grp2.some((k) => lb.includes(k));
    const a2 = grp2.some((k) => la.includes(k));
    const b1 = grp1.some((k) => lb.includes(k));
    if ((a1 && b2) || (a2 && b1)) return true;
  }
  return false;
}

export function detectContinuityBetweenStates(
  links: SceneFrameLink[],
  frames: CanvasFrame[],
  states: Record<string, { start: SceneStateSnapshot; end: SceneStateSnapshot }>
): SceneContinuityIssue[] {
  const issues: SceneContinuityIssue[] = [];
  const frameById = new Map(frames.map((f) => [f.id, f]));

  for (const link of links) {
    const fromF = frameById.get(link.fromFrameId);
    const toF = frameById.get(link.toFrameId);
    if (!fromF || !toF) continue;
    const endA = states[fromF.id]?.end;
    const startB = states[toF.id]?.start;
    if (!endA || !startB) continue;

    const isContinuous = link.transition === 'continuo';
    const allowsPlaceChange =
      link.transition === 'cambio_lugar' ||
      link.transition === 'salto_temporal' ||
      link.transition === 'elipsis' ||
      link.transition === 'flashback';
    const allowsTimeChange =
      link.transition === 'salto_temporal' ||
      link.transition === 'elipsis' ||
      link.transition === 'flashback';

    // 1. Place jump
    if (
      !allowsPlaceChange &&
      endA.location.trim() &&
      startB.location.trim() &&
      endA.location.trim().toLowerCase() !== startB.location.trim().toLowerCase()
    ) {
      issues.push({
        id: `sc-loc-${link.id}`,
        linkId: link.id,
        fromFrameId: fromF.id,
        fromFrameOrder: fromF.order,
        fromTitle: fromF.title,
        toFrameId: toF.id,
        toFrameOrder: toF.order,
        toTitle: toF.title,
        kind: 'lugar',
        severity: 'alta',
        title: `Salto de lugar (#${fromF.order} → #${toF.order})`,
        detail: `Termina en «${endA.location}» y empieza en «${startB.location}» con enlace «Corte continuo».`,
        proposedFixDescription: `Cambiar el enlace #${fromF.order} → #${toF.order} a «Cambio de lugar».`,
        proposedTransition: 'cambio_lugar',
      });
    }

    // 2. Time jump
    if (
      !allowsTimeChange &&
      endA.timeOfDay.trim() &&
      startB.timeOfDay.trim() &&
      endA.timeOfDay.trim().toLowerCase() !== startB.timeOfDay.trim().toLowerCase()
    ) {
      issues.push({
        id: `sc-time-${link.id}`,
        linkId: link.id,
        fromFrameId: fromF.id,
        fromFrameOrder: fromF.order,
        fromTitle: fromF.title,
        toFrameId: toF.id,
        toFrameOrder: toF.order,
        toTitle: toF.title,
        kind: 'hora',
        severity: 'alta',
        title: `Salto de hora (#${fromF.order} → #${toF.order})`,
        detail: `Termina en «${endA.timeOfDay}» y empieza en «${startB.timeOfDay}» sin transición temporal.`,
        proposedFixDescription: `Cambiar el enlace a «Salto temporal» para explicar el paso del tiempo.`,
        proposedTransition: 'salto_temporal',
      });
    }

    // 3. Character disappearing or appearing unexpectedly on continuous cut
    if (isContinuous) {
      const aSet = new Set(endA.characters.map((c) => c.trim().toLowerCase()));
      const bSet = new Set(startB.characters.map((c) => c.trim().toLowerCase()));
      const missing = endA.characters.filter((c) => !bSet.has(c.trim().toLowerCase()));
      const sudden = startB.characters.filter((c) => !aSet.has(c.trim().toLowerCase()));

      if (missing.length > 0) {
        issues.push({
          id: `sc-char-miss-${link.id}`,
          linkId: link.id,
          fromFrameId: fromF.id,
          fromFrameOrder: fromF.order,
          fromTitle: fromF.title,
          toFrameId: toF.id,
          toFrameOrder: toF.order,
          toTitle: toF.title,
          kind: 'personaje',
          severity: 'alta',
          title: `Personaje desaparece sin explicación (#${fromF.order} → #${toF.order})`,
          detail: `${missing.join(', ')} estaba(n) al final de #${fromF.order} pero no figura(n) al inicio de #${toF.order}.`,
          proposedFixDescription: `Añadir ${missing.join(', ')} al estado inicial de #${toF.order} (manteniendo intactos los demás datos).`,
          proposedStartPatch: {
            characters: Array.from(new Set([...startB.characters, ...missing])),
          },
        });
      }
      if (sudden.length > 0) {
        issues.push({
          id: `sc-char-new-${link.id}`,
          linkId: link.id,
          fromFrameId: fromF.id,
          fromFrameOrder: fromF.order,
          fromTitle: fromF.title,
          toFrameId: toF.id,
          toFrameOrder: toF.order,
          toTitle: toF.title,
          kind: 'personaje',
          severity: 'media',
          title: `Personaje aparece de repente (#${fromF.order} → #${toF.order})`,
          detail: `${sudden.join(', ')} entra en #${toF.order} sin estar en #${fromF.order} ni haber transición de cambio de lugar.`,
          proposedFixDescription: `Cambiar el enlace a «Cambio de lugar» o confirmar entrada en la nota del enlace.`,
          proposedTransition: 'elipsis',
        });
      }
    }

    // 4. Lost important objects
    if (isContinuous && endA.objects.length > 0) {
      const bObjSet = new Set(startB.objects.map((o) => o.trim().toLowerCase()));
      const lostObjs = endA.objects.filter((o) => !bObjSet.has(o.trim().toLowerCase()));
      if (lostObjs.length > 0) {
        issues.push({
          id: `sc-obj-${link.id}`,
          linkId: link.id,
          fromFrameId: fromF.id,
          fromFrameOrder: fromF.order,
          fromTitle: fromF.title,
          toFrameId: toF.id,
          toFrameOrder: toF.order,
          toTitle: toF.title,
          kind: 'objeto',
          severity: 'media',
          title: `Objeto importante perdido (#${fromF.order} → #${toF.order})`,
          detail: `Al final de #${fromF.order} aparece «${lostObjs.join(', ')}», pero falta al inicio de #${toF.order}.`,
          proposedFixDescription: `Conservar «${lostObjs.join(', ')}» en el estado inicial de #${toF.order}.`,
          proposedStartPatch: {
            objects: Array.from(new Set([...startB.objects, ...lostObjs])),
          },
        });
      }
    }

    // 5. Wardrobe change without transition
    if (
      isContinuous &&
      endA.wardrobe.trim() &&
      startB.wardrobe.trim() &&
      endA.wardrobe.trim().toLowerCase() !== startB.wardrobe.trim().toLowerCase()
    ) {
      issues.push({
        id: `sc-wardrobe-${link.id}`,
        linkId: link.id,
        fromFrameId: fromF.id,
        fromFrameOrder: fromF.order,
        fromTitle: fromF.title,
        toFrameId: toF.id,
        toFrameOrder: toF.order,
        toTitle: toF.title,
        kind: 'vestuario',
        severity: 'alta',
        title: `Vestuario cambiado sin transición (#${fromF.order} → #${toF.order})`,
        detail: `Termina con «${endA.wardrobe}» y empieza con «${startB.wardrobe}» en corte continuo.`,
        proposedFixDescription: `Igualar el vestuario inicial de #${toF.order} a «${endA.wardrobe}».`,
        proposedStartPatch: { wardrobe: endA.wardrobe },
      });
    }

    // 6. Emotion clash
    if (isContinuous && emotionsClash(endA.emotion, startB.emotion)) {
      issues.push({
        id: `sc-emo-${link.id}`,
        linkId: link.id,
        fromFrameId: fromF.id,
        fromFrameOrder: fromF.order,
        fromTitle: fromF.title,
        toFrameId: toF.id,
        toFrameOrder: toF.order,
        toTitle: toF.title,
        kind: 'emocion',
        severity: 'baja',
        title: `Cambio brusco de emoción (#${fromF.order} → #${toF.order})`,
        detail: `Pasa de «${endA.emotion}» a «${startB.emotion}» sin elipsis ni transición.`,
        proposedFixDescription: `Ajustar transición a «Elipsis narrativa» para suavizar el cambio emocional.`,
        proposedTransition: 'elipsis',
      });
    }

    // 7. Empty action continuity check
    if (isContinuous && (!endA.action.trim() || !startB.action.trim())) {
      issues.push({
        id: `sc-act-${link.id}`,
        linkId: link.id,
        fromFrameId: fromF.id,
        fromFrameOrder: fromF.order,
        fromTitle: fromF.title,
        toFrameId: toF.id,
        toFrameOrder: toF.order,
        toTitle: toF.title,
        kind: 'accion',
        severity: 'baja',
        title: `Acción sin conectar (#${fromF.order} → #${toF.order})`,
        detail: `Falta describir la acción final de #${fromF.order} o la inicial de #${toF.order}.`,
        proposedFixDescription: `Completar la acción inicial de #${toF.order} con «${endA.action || toF.title}».`,
        proposedStartPatch: { action: endA.action || toF.title },
      });
    }
  }

  return issues;
}

export function analyzeSceneConnections(project: NexoProject): {
  states: Record<string, { start: SceneStateSnapshot; end: SceneStateSnapshot }>;
  links: SceneFrameLink[];
  issues: SceneContinuityIssue[];
  history: SceneConnectionVersion[];
} {
  const states = getOrInitSceneStates(project);
  const links = getOrInitSceneLinks(project);
  const issues = detectContinuityBetweenStates(links, project.frames, states);
  return {
    states,
    links,
    issues,
    history: project.sceneLinkHistory || [],
  };
}

/* -------------------------------------------------------------------------- */
/* APPROVAL-GATED UPDATES & VERSION HISTORY                                   */
/* -------------------------------------------------------------------------- */

function nextVersionNumber(history: SceneConnectionVersion[]): number {
  if (history.length === 0) return 1;
  return Math.max(...history.map((h) => h.version)) + 1;
}

export function approveContinuityIssueFix(
  project: NexoProject,
  issue: SceneContinuityIssue
): NexoProject {
  const now = new Date().toISOString();
  const states = { ...getOrInitSceneStates(project) };
  const links = getOrInitSceneLinks(project).map((l) => ({ ...l }));
  const history = [...(project.sceneLinkHistory || [])];
  const version = nextVersionNumber(history);

  if (issue.proposedTransition) {
    const idx = links.findIndex((l) => l.id === issue.linkId);
    if (idx >= 0) {
      links[idx] = {
        ...links[idx],
        transition: issue.proposedTransition,
        note: `Ajustado por aprobación de Daniel: ${TRANSITION_LABELS[issue.proposedTransition]}`,
        version: links[idx].version + 1,
        updatedAt: now,
      };
    }
  }

  if (issue.proposedStartPatch) {
    const curr = states[issue.toFrameId] || inferDefaultSceneState(
      project.frames.find((f) => f.id === issue.toFrameId)!,
      project
    );
    states[issue.toFrameId] = {
      ...curr,
      start: {
        ...curr.start,
        ...issue.proposedStartPatch,
      },
    };
  }

  const entry: SceneConnectionVersion = {
    id: uid('scv'),
    version,
    date: now,
    action: 'Corrección aprobada',
    summary: `${issue.title} → ${issue.proposedFixDescription}`,
    author: 'Daniel',
    linkId: issue.linkId,
    fromFrameId: issue.fromFrameId,
    toFrameId: issue.toFrameId,
  };

  return {
    ...project,
    updatedAt: now,
    sceneStates: states,
    sceneLinks: links,
    sceneLinkHistory: [entry, ...history],
    memory: [
      {
        id: uid('mem'),
        category: 'decision',
        title: `Continuidad aprobada (v${version}): ${issue.title}`,
        detail: issue.proposedFixDescription,
        source: 'NEXO SCENE CONNECTOR',
      },
      ...(project.memory || []),
    ],
  };
}

export function rejectContinuityIssueFix(
  project: NexoProject,
  issue: SceneContinuityIssue
): NexoProject {
  const now = new Date().toISOString();
  const history = [...(project.sceneLinkHistory || [])];
  const version = nextVersionNumber(history);

  return {
    ...project,
    updatedAt: now,
    sceneLinkHistory: [
      {
        id: uid('scv'),
        version,
        date: now,
        action: 'Corrección rechazada',
        summary: `Daniel rechazó: ${issue.title}. No se modificó ningún cuadro ni enlace.`,
        author: 'Daniel',
        linkId: issue.linkId,
        fromFrameId: issue.fromFrameId,
        toFrameId: issue.toFrameId,
      },
      ...history,
    ],
  };
}

export function saveFrameSceneState(
  project: NexoProject,
  frameId: string,
  side: 'start' | 'end',
  snapshot: SceneStateSnapshot
): NexoProject {
  const now = new Date().toISOString();
  const states = { ...getOrInitSceneStates(project) };
  const frame = project.frames.find((f) => f.id === frameId);
  if (!frame) return project;
  const curr = states[frameId] || inferDefaultSceneState(frame, project);
  states[frameId] = { ...curr, [side]: snapshot };
  const history = [...(project.sceneLinkHistory || [])];
  const version = nextVersionNumber(history);

  return {
    ...project,
    updatedAt: now,
    sceneStates: states,
    sceneLinkHistory: [
      {
        id: uid('scv'),
        version,
        date: now,
        action: side === 'start' ? 'Estado inicial editado' : 'Estado final editado',
        summary: `Cuadro #${frame.order} («${frame.title}») actualizado por Daniel.`,
        author: 'Daniel',
      },
      ...history,
    ],
  };
}

export function saveSceneLinkUpdate(
  project: NexoProject,
  linkId: string,
  patch: Partial<Pick<SceneFrameLink, 'fromFrameId' | 'toFrameId' | 'transition' | 'note'>>
): NexoProject {
  const now = new Date().toISOString();
  const links = getOrInitSceneLinks(project).map((l) =>
    l.id === linkId ? { ...l, ...patch, version: l.version + 1, updatedAt: now } : l
  );
  const history = [...(project.sceneLinkHistory || [])];
  const version = nextVersionNumber(history);

  return {
    ...project,
    updatedAt: now,
    sceneLinks: links,
    sceneLinkHistory: [
      {
        id: uid('scv'),
        version,
        date: now,
        action: 'Enlace actualizado',
        summary: `Enlace modificado (${patch.transition ? TRANSITION_LABELS[patch.transition] : 'nota/conexión'}).`,
        author: 'Daniel',
        linkId,
      },
      ...history,
    ],
  };
}

/* -------------------------------------------------------------------------- */
/* VISIBLE INTERNAL SELF-TESTS                                                */
/* -------------------------------------------------------------------------- */

export interface SceneConnectorSelfTestResult {
  id: string;
  name: string;
  passed: boolean;
  issuesFound: number;
  detail: string;
}

export function runSceneConnectorSelfTests(): SceneConnectorSelfTestResult[] {
  const makeDummyFrame = (id: string, order: number, title: string): CanvasFrame => ({
    id,
    order,
    sequence: 'Prueba interna',
    title,
    shotType: 'Plano medio',
    imageDescription: title,
    imagePrompt: title,
    characterIds: [],
    dialogue: '',
    voice: '',
    music: '',
    sfx: '',
    subtitles: '',
    durationSec: 3,
    status: 'pendiente',
    paletteIndex: 0,
  });

  const f1 = makeDummyFrame('tst-1', 1, 'Escena A');
  const f2 = makeDummyFrame('tst-2', 2, 'Escena B');
  const link: SceneFrameLink = {
    id: 'tst-link',
    fromFrameId: 'tst-1',
    toFrameId: 'tst-2',
    transition: 'continuo',
    note: 'Corte directo',
    version: 1,
    updatedAt: new Date().toISOString(),
  };

  // Case 1: Correct seamless continuity (must yield 0 warnings)
  const okSnap: SceneStateSnapshot = {
    location: 'Faro de Aurelia',
    timeOfDay: 'Noche',
    characters: ['Elian', 'Clara'],
    objects: ['llave', 'linterna'],
    emotion: 'Asombro y cautela',
    wardrobe: 'Abrigo azul oscuro',
    action: 'Caminan hacia la luz',
  };
  const okIssues = detectContinuityBetweenStates([link], [f1, f2], {
    'tst-1': { start: okSnap, end: okSnap },
    'tst-2': { start: okSnap, end: okSnap },
  });

  // Case 2: Intentional jump (character disappears, lost object, location/time/wardrobe jump)
  const jumpEnd: SceneStateSnapshot = {
    location: 'Faro de Aurelia',
    timeOfDay: 'Noche',
    characters: ['Elian', 'Clara'],
    objects: ['llave'],
    emotion: 'Alegría',
    wardrobe: 'Abrigo azul oscuro',
    action: 'Sostiene la llave',
  };
  const jumpStart: SceneStateSnapshot = {
    location: 'Plaza de Piedra',
    timeOfDay: 'Día',
    characters: ['Elian'],
    objects: [],
    emotion: 'Terror',
    wardrobe: 'Chaqueta roja',
    action: 'Corre solo',
  };
  const jumpIssues = detectContinuityBetweenStates([link], [f1, f2], {
    'tst-1': { start: jumpEnd, end: jumpEnd },
    'tst-2': { start: jumpStart, end: jumpStart },
  });

  return [
    {
      id: 'sc-test-ok',
      name: 'Caso correcto sin avisos',
      passed: okIssues.length === 0,
      issuesFound: okIssues.length,
      detail:
        okIssues.length === 0
          ? 'OK: dos escenas coherentes en lugar, hora, personajes, objetos, emoción y vestuario producen 0 avisos.'
          : `Fallo: se detectaron ${okIssues.length} avisos falsos en un caso correcto.`,
    },
    {
      id: 'sc-test-jump',
      name: 'Caso con salto detectado',
      passed: jumpIssues.length >= 5,
      issuesFound: jumpIssues.length,
      detail:
        jumpIssues.length >= 5
          ? `OK: se detectaron ${jumpIssues.length} saltos reales (${jumpIssues.map((i) => i.kind).join(', ')}).`
          : `Fallo: solo se detectaron ${jumpIssues.length} saltos en un caso con múltiples contradicciones.`,
    },
  ];
}
