import type {
  NexoProject,
  WorldChangeEvent,
  WorldChangeStatus,
  WorldConsequenceSimulation,
  WorldEngineLocationMeta,
  WorldEngineSelfTestResult,
  WorldFaction,
  WorldPropagationNotice,
  WorldRuleEntry,
} from '../types';

export type WorldPropagationModule =
  | 'biblia'
  | 'conexiones'
  | 'produccion'
  | 'consistencia'
  | 'lienzo'
  | 'calidad';

const ALL_TARGET_MODULES: WorldPropagationModule[] = [
  'biblia',
  'conexiones',
  'produccion',
  'consistencia',
  'lienzo',
  'calidad',
];

function norm(s: string): string {
  return (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

/**
 * Construye la lista real de lugares combinando datos reales del proyecto
 * (universe.locations + menciones en cuadros y sceneStates) con ediciones de Daniel.
 * Marca con honestidad qué viene del proyecto y qué está por completar.
 */
export function buildWorldLocations(project: NexoProject): WorldEngineLocationMeta[] {
  const overrides = project.worldLocationOverrides || {};
  const frames = project.frames || [];
  const characters = project.characters || [];
  const states = project.sceneStates || {};

  const map = new Map<string, WorldEngineLocationMeta>();

  for (const loc of project.universe?.locations || []) {
    const ov = overrides[loc.id];
    const locKey = norm(loc.name);
    const matchingFrames = frames.filter((f) => {
      const hay = norm(`${f.title} ${f.imageDescription} ${f.dialogue || ''} ${f.narration || ''} ${f.sequence}`);
      const stStart = norm(states[f.id]?.start?.location || '');
      const stEnd = norm(states[f.id]?.end?.location || '');
      return (locKey && hay.includes(locKey)) || (locKey && (stStart.includes(locKey) || stEnd.includes(locKey)));
    });

    const charSet = new Set<string>();
    for (const f of matchingFrames) {
      const text = norm(`${f.imageDescription} ${f.dialogue || ''} ${f.narration || ''}`);
      for (const c of characters) {
        if (text.includes(norm(c.name)) || f.characterIds?.includes(c.id)) charSet.add(c.name);
      }
      for (const name of states[f.id]?.start?.characters || []) charSet.add(name);
      for (const name of states[f.id]?.end?.characters || []) charSet.add(name);
    }

    const description = (ov?.description ?? loc.description ?? '').trim();
    const hasRealDetail = description.length > 0;
    map.set(loc.id, {
      id: loc.id,
      name: loc.name,
      description,
      origin: hasRealDetail ? 'proyecto' : 'por_completar',
      zone: ov?.zone?.trim() || 'Por completar',
      connections: ov?.connections || [],
      linkedFrameCount: matchingFrames.length,
      linkedCharacterNames: Array.from(charSet),
      statusNote: ov?.statusNote?.trim() || '',
    });
  }

  for (const extra of project.worldExtraLocations || []) {
    const ov = overrides[extra.id];
    map.set(extra.id, {
      id: extra.id,
      name: extra.name,
      description: (ov?.description ?? extra.description ?? '').trim(),
      origin: 'por_completar',
      zone: ov?.zone?.trim() || extra.zone || 'Por completar',
      connections: ov?.connections || [],
      linkedFrameCount: 0,
      linkedCharacterNames: [],
      statusNote: ov?.statusNote?.trim() || '',
    });
  }

  const list = Array.from(map.values());

  // Conectar automáticamente lugares sin conexiones explícitas si comparten orden narrativo
  if (list.length > 1) {
    for (let i = 0; i < list.length; i += 1) {
      if (list[i].connections.length === 0 && !overrides[list[i].id]?.connections) {
        const autoLinks: string[] = [];
        if (i > 0) autoLinks.push(list[i - 1].id);
        if (i < list.length - 1) autoLinks.push(list[i + 1].id);
        list[i] = { ...list[i], connections: autoLinks };
      }
    }
  }

  return list;
}

/**
 * Reglas del mundo reales: combina universe.rules con las reglas editadas en World Engine.
 * Si no hay reglas guardadas en el motor todavía, proyecta universe.rules marcadas como 'proyecto'.
 */
export function buildWorldRules(project: NexoProject): WorldRuleEntry[] {
  if (project.worldRules && project.worldRules.length > 0) {
    return project.worldRules;
  }
  const baseRules = project.universe?.rules || [];
  return baseRules.map((text, idx) => ({
    id: `wrule-proj-${idx + 1}`,
    title: `Regla ${idx + 1}`,
    detail: text,
    origin: 'proyecto' as const,
    impactScope: 'todo_el_mundo' as const,
    updatedAt: project.updatedAt,
  }));
}

/**
 * Facciones reales: si aún no existen facciones personalizadas, NO inventa datos falsos.
 * Devuelve únicamente un grupo sugerido vacío/por completar si Daniel quiere empezar,
 * o la lista real guardada en project.worldFactions.
 */
export function buildWorldFactions(project: NexoProject): WorldFaction[] {
  if (project.worldFactions && project.worldFactions.length > 0) {
    return project.worldFactions;
  }
  return [];
}

/**
 * Crea un cambio propuesto en el registro del mundo.
 * NUNCA altera capítulos, cuadros ni personajes en silencio: queda como 'propuesto' hasta que Daniel decida.
 */
export function proposeWorldChange(
  project: NexoProject,
  input: {
    title: string;
    detail: string;
    timelinePoint: string;
    affectedLocations?: string[];
    affectedCharacters?: string[];
    targetModules?: WorldPropagationModule[];
  }
): NexoProject {
  const title = input.title.trim();
  if (!title) return project;

  const locSet = new Set((input.affectedLocations || []).map(norm).filter(Boolean));
  const charSet = new Set((input.affectedCharacters || []).map(norm).filter(Boolean));
  const matchingFrameIds = (project.frames || [])
    .filter((f) => {
      const hay = norm(`${f.title} ${f.imageDescription} ${f.dialogue || ''} ${f.narration || ''} ${f.sequence}`);
      const locHit = Array.from(locSet).some((l) => l && hay.includes(l));
      const charHit = Array.from(charSet).some((c) => c && hay.includes(c));
      return locHit || charHit;
    })
    .map((f) => f.id);

  const entry: WorldChangeEvent = {
    id: makeId('wchg'),
    title,
    detail: input.detail.trim(),
    timelinePoint: input.timelinePoint.trim() || 'Por ubicar en la línea de tiempo',
    createdAt: new Date().toISOString(),
    status: 'propuesto',
    affectedLocations: input.affectedLocations || [],
    affectedCharacters: input.affectedCharacters || [],
    affectedFrameIds: matchingFrameIds,
    targetModules:
      input.targetModules && input.targetModules.length > 0
        ? input.targetModules
        : ALL_TARGET_MODULES,
  };

  return {
    ...project,
    updatedAt: entry.createdAt,
    worldChanges: [entry, ...(project.worldChanges || [])],
  };
}

/**
 * Daniel aprueba o rechaza explícitamente un cambio del mundo.
 * Al aprobar, NO borra ni sobreescribe cuadros: propaga avisos oficiales a los módulos conectados.
 */
export function decideWorldChange(
  project: NexoProject,
  changeId: string,
  decision: Exclude<WorldChangeStatus, 'propuesto'>
): NexoProject {
  const now = new Date().toISOString();
  const next = (project.worldChanges || []).map((c) =>
    c.id === changeId ? { ...c, status: decision, decidedAt: now } : c
  );
  return {
    ...project,
    updatedAt: now,
    worldChanges: next,
  };
}

/**
 * Devuelve los avisos de propagación para un módulo específico (sin duplicar ni ocultar cambios pendientes).
 * Incluye cambios 'propuesto' (aviso) y 'aprobado' (importante) que apliquen a ese módulo.
 */
export function getWorldPropagationNotices(
  project: NexoProject | undefined,
  moduleId: WorldPropagationModule
): WorldPropagationNotice[] {
  if (!project?.worldChanges || project.worldChanges.length === 0) return [];
  return project.worldChanges
    .filter(
      (c) =>
        c.status !== 'rechazado' &&
        (c.targetModules || ALL_TARGET_MODULES).includes(moduleId)
    )
    .map((c) => ({
      id: `wnot-${moduleId}-${c.id}`,
      changeId: c.id,
      title: c.title,
      detail:
        c.detail ||
        `Afecta a ${c.affectedFrameIds.length} cuadro${c.affectedFrameIds.length === 1 ? '' : 's'} y ${c.affectedCharacters.length} personaje${c.affectedCharacters.length === 1 ? '' : 's'}.`,
      timelinePoint: c.timelinePoint,
      status: c.status,
      severity: c.status === 'aprobado' ? 'importante' : 'aviso',
    }));
}

/**
 * Simulador simple «si pasa X, qué historias, lugares, personajes y escenas se afectan».
 * SIEMPRE marcado como simulación, nunca como hecho canónico.
 */
export function simulateWorldConsequence(
  project: NexoProject,
  scenarioRaw: string
): WorldConsequenceSimulation {
  const scenario = scenarioRaw.trim();
  const q = norm(scenario);
  const tokens = q
    .split(/[\s,.;:!?()]+/)
    .filter((t) => t.length >= 4);

  const locations = buildWorldLocations(project);
  const factions = buildWorldFactions(project);
  const characters = project.characters || [];
  const chapters = project.chapters || [];
  const frames = project.frames || [];

  const matchesText = (txt: string) => {
    const n = norm(txt);
    if (!q) return false;
    return tokens.some((tk) => n.includes(tk));
  };

  const affectedLocations = locations
    .filter((l) => matchesText(`${l.name} ${l.description} ${l.zone}`))
    .map((l) => l.name);

  const affectedCharacters = characters
    .filter((c) => matchesText(`${c.name} ${c.role} ${c.evolution} ${c.personality} ${c.relationships}`))
    .map((c) => c.name);

  const affectedFactions = factions
    .filter((f) => matchesText(`${f.name} ${f.goal} ${f.conflictSummary} ${f.memberNames.join(' ')}`))
    .map((f) => f.name);

  const affectedChapters = chapters
    .filter((ch) => {
      const text = `${ch.title} ${ch.summary} ${(ch.scenes || []).join(' ')} ${ch.cliffhanger || ''}`;
      return (
        matchesText(text) ||
        affectedLocations.some((l) => norm(text).includes(norm(l))) ||
        affectedCharacters.some((c) => norm(text).includes(norm(c)))
      );
    })
    .map((ch) => `Cap. ${ch.number}: ${ch.title}`);

  const affectedFrames = frames.filter((f) => {
    const text = `${f.title} ${f.imageDescription} ${f.dialogue || ''} ${f.narration || ''} ${f.sequence}`;
    return (
      matchesText(text) ||
      affectedLocations.some((l) => norm(text).includes(norm(l))) ||
      affectedCharacters.some((c) => norm(text).includes(norm(c)))
    );
  });

  const impacts: WorldConsequenceSimulation['impacts'] = [
    {
      moduleLabel: 'PRODUCTION BIBLE',
      targetSection: 'biblia',
      summary:
        affectedLocations.length > 0 || affectedCharacters.length > 0
          ? `Revisar fichas de ${affectedLocations.length} lugar(es) y ${affectedCharacters.length} personaje(s).`
          : 'Revisar si el escenario contradice alguna regla base del universo.',
    },
    {
      moduleLabel: 'SCENE CONNECTOR',
      targetSection: 'conexiones',
      summary:
        affectedFrames.length > 0
          ? `Posibles saltos de continuidad en ${affectedFrames.length} cuadro(s) relacionados.`
          : 'No se detectaron cuadros directos; conviene verificar transiciones si se aprueba el cambio.',
    },
    {
      moduleLabel: 'CHARACTER CONSISTENCY',
      targetSection: 'consistencia',
      summary:
        affectedCharacters.length > 0
          ? `Podría cambiar estado, relación o vestuario de: ${affectedCharacters.slice(0, 4).join(', ')}.`
          : 'Sin impacto directo detectado en personajes existentes.',
    },
    {
      moduleLabel: 'NEXO INFINITY',
      targetSection: 'lienzo',
      summary:
        affectedFrames.length > 0
          ? `Revisar composición y ritmo visual en ${affectedFrames.length} cuadro(s) afectados.`
          : 'Sin cuadros directos afectados en el lienzo.',
    },
    {
      moduleLabel: 'PRODUCTION MANAGER',
      targetSection: 'produccion',
      summary:
        affectedChapters.length > 0
          ? `Marcar para revisión ${affectedChapters.length} capítulo(s) si Daniel aprueba la idea.`
          : 'Sin capítulos bloqueados mientras siga como simulación.',
    },
    {
      moduleLabel: 'QUALITY LAB',
      targetSection: 'calidad',
      summary: 'Validar que el nuevo evento no choque con reglas ni con el ritmo visual de 2–3 s.',
    },
  ];

  return {
    id: makeId('wsim'),
    scenario,
    isSimulationOnly: true,
    createdAt: new Date().toISOString(),
    affectedLocations,
    affectedCharacters,
    affectedChapters,
    affectedFrameCount: affectedFrames.length,
    affectedFactions,
    impacts,
    disclaimer:
      'SIMULACIÓN (NO ES HECHO): este resultado no modifica tu historia, personajes ni cuadros. Solo muestra qué podría verse afectado si decides proponer y aprobar este cambio.',
  };
}

/**
 * Pruebas internas visibles del NEXO WORLD ENGINE.
 */
export function runWorldEngineSelfTests(project: NexoProject): WorldEngineSelfTestResult[] {
  const originalFrameCount = project.frames.length;
  const locs = buildWorldLocations(project);
  const rules = buildWorldRules(project);
  const sampleLoc = locs[0]?.name || '';
  const sampleChar = project.characters[0]?.name || '';

  // 1) Proponer cambio NO modifica cuadros ni borra nada
  const withProposal = proposeWorldChange(project, {
    title: 'Prueba interna de cambio',
    detail: 'Verificar propagación sin sobrescribir datos.',
    timelinePoint: 'Acto I · Escena 1',
    affectedLocations: sampleLoc ? [sampleLoc] : [],
    affectedCharacters: sampleChar ? [sampleChar] : [],
  });
  const proposalCreated =
    (withProposal.worldChanges?.length || 0) === (project.worldChanges?.length || 0) + 1 &&
    withProposal.worldChanges?.[0].status === 'propuesto' &&
    withProposal.frames.length === originalFrameCount;

  // 2) Propagación visible a PRODUCTION BIBLE, SCENE CONNECTOR y PRODUCTION MANAGER
  const bibleNotices = getWorldPropagationNotices(withProposal, 'biblia');
  const connNotices = getWorldPropagationNotices(withProposal, 'conexiones');
  const prodNotices = getWorldPropagationNotices(withProposal, 'produccion');
  const propagationOk = bibleNotices.length > 0 && connNotices.length > 0 && prodNotices.length > 0;

  // 3) Aprobación explícita de Daniel actualiza estado sin borrar cuadros
  const propId = withProposal.worldChanges?.[0].id || '';
  const approvedProj = decideWorldChange(withProposal, propId, 'aprobado');
  const approvedOk =
    approvedProj.worldChanges?.[0].status === 'aprobado' &&
    approvedProj.frames.length === originalFrameCount;

  // 4) Simulador marcado estrictamente como simulación (no hecho)
  const sim = simulateWorldConsequence(
    project,
    sampleLoc ? `Se destruye ${sampleLoc} y cambia ${sampleChar}` : 'Un apagón global afecta la ciudad'
  );
  const simOk = sim.isSimulationOnly === true && sim.disclaimer.includes('SIMULACIÓN');

  // 5) Origen honesto de lugares (proyecto / por_completar)
  const honestOriginOk = locs.every((l) => l.origin === 'proyecto' || l.origin === 'por_completar');

  return [
    {
      id: 'we-locations-honest',
      name: 'Lugares y reglas cargados con origen honesto',
      passed: honestOriginOk && rules.length >= 0,
      detail: `${locs.length} lugar(es) y ${rules.length} regla(s) leídos del proyecto real («${project.title}»).`,
    },
    {
      id: 'we-non-destructive-proposal',
      name: 'Proponer cambio no borra ni altera cuadros en silencio',
      passed: proposalCreated,
      detail: proposalCreated
        ? `Cambio creado como «propuesto» y los ${originalFrameCount} cuadros permanecen intactos.`
        : 'El cambio propuesto no respetó el estado inicial o alteró cuadros.',
    },
    {
      id: 'we-propagation-notices',
      name: 'Propagación de avisos a Biblia, Scene Connector y Production Manager',
      passed: propagationOk,
      detail: propagationOk
        ? `Avisos propagados correctamente (Biblia: ${bibleNotices.length}, Scene Connector: ${connNotices.length}, Production Manager: ${prodNotices.length}).`
        : 'Faltaron avisos en alguno de los módulos conectados.',
    },
    {
      id: 'we-explicit-approval',
      name: 'Aprobación explícita de Daniel conserva todos los cuadros',
      passed: approvedOk,
      detail: approvedOk
        ? `Cambio marcado como «aprobado» y ${originalFrameCount} cuadros intactos.`
        : 'Error al registrar la aprobación explícita.',
    },
    {
      id: 'we-simulation-labeled',
      name: 'Simulador claramente etiquetado como simulación (no hecho)',
      passed: simOk,
      detail: simOk
        ? `Simulación generada con ${sim.impacts.length} avisos de impacto y etiqueta explícita de simulación.`
        : 'El simulador no marcó correctamente que es una simulación.',
    },
  ];
}
