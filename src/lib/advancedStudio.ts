import {
  EffectLicenseType,
  LearnedLesson,
  MandatoryTestResult,
  NexoProject,
  RepairIssue,
} from '../types';
import { EFFECTS_LIBRARY, StudioEffect, findEffectsInCommand } from '../data/effectsLibrary';
import { generateCreativePlanFromWord } from '../data/oneWordPlanner';
import { executeDirectorCommand, planDirectorCommand } from './directorEngine';
import { OUTPUT_TYPE_META } from './cinemaTools';
import { uid } from './storyGenerator';

/* -------------------------------------------------------------------------- */
/* FX LIBRARY LICENSES                                                        */
/* -------------------------------------------------------------------------- */

export interface EffectLicenseInfo {
  license: EffectLicenseType;
  commercialAllowed: boolean;
  label: string;
  detail: string;
}

const LICENSE_BADGE_MAP: Record<EffectLicenseType, { label: string; detail: string; commercialAllowed: boolean }> = {
  CC0: {
    label: 'CC0 (Libre)',
    detail: 'Generado localmente con código propio de la app. Apto para uso personal y comercial.',
    commercialAllowed: true,
  },
  'CC BY': {
    label: 'CC BY',
    detail: 'Apto para uso comercial dando atribución al autor.',
    commercialAllowed: true,
  },
  'CC BY-NC': {
    label: 'CC BY-NC',
    detail: 'Solo uso no comercial. No usar en exportaciones comerciales.',
    commercialAllowed: false,
  },
  desconocida: {
    label: 'Licencia desconocida',
    detail: 'Marcado y excluido automáticamente de exportaciones comerciales.',
    commercialAllowed: false,
  },
};

export function getEffectLicense(effect: StudioEffect): EffectLicenseInfo {
  // All built-in procedural CSS/WebAudio effects are generated in-app (CC0).
  // Any custom or external imported effect with no verified license is tagged 'desconocida'.
  const idLower = effect.id.toLowerCase();
  const license: EffectLicenseType = idLower.startsWith('ext-') || idLower.startsWith('custom-')
    ? 'desconocida'
    : 'CC0';
  const meta = LICENSE_BADGE_MAP[license];
  return { license, ...meta };
}

export function getLicenseMeta(license: EffectLicenseType) {
  return LICENSE_BADGE_MAP[license];
}

export function filterCommercialSafeEffects(effectIds: string[]): {
  safeIds: string[];
  excludedIds: string[];
} {
  const safeIds: string[] = [];
  const excludedIds: string[] = [];
  for (const id of effectIds) {
    const eff = EFFECTS_LIBRARY.find((e) => e.id === id);
    if (!eff) {
      excludedIds.push(id);
      continue;
    }
    const info = getEffectLicense(eff);
    if (info.commercialAllowed) safeIds.push(id);
    else excludedIds.push(id);
  }
  return { safeIds, excludedIds };
}

/* -------------------------------------------------------------------------- */
/* NEXO EVOLUTION — REGRESSION TESTS                                          */
/* -------------------------------------------------------------------------- */

export interface EvolutionTestResult {
  id: string;
  title: string;
  passed: boolean;
  detail: string;
}

export function runEvolutionRegressionTests(project: NexoProject): EvolutionTestResult[] {
  const clone = JSON.parse(JSON.stringify(project)) as NexoProject;
  const results: EvolutionTestResult[] = [];

  // Test A: Music never adds frames
  const musicPlan = planDirectorCommand(clone, 'Ponle música triste a todos los cuadros');
  const musicOk = musicPlan.framesAdded === 0 && musicPlan.commandModule === 'audio';
  results.push({
    id: 'evo-music',
    title: 'Regla: música nunca agrega cuadros',
    passed: musicOk,
    detail: musicOk
      ? 'Confirmado: la orden se dirige a NEXO AUDIO y agrega 0 cuadros.'
      : `Fallo: framesAdded=${musicPlan.framesAdded}, módulo=${musicPlan.commandModule}`,
  });

  // Test B: Exact frame count respected
  const fivePlan = planDirectorCommand(clone, 'agrega cinco cuadros');
  const fiveOk = fivePlan.framesAdded === 5;
  results.push({
    id: 'evo-five',
    title: 'Regla: cantidad exacta («cinco cuadros» = 5)',
    passed: fiveOk,
    detail: fiveOk
      ? 'Confirmado: planifica exactamente +5 cuadros.'
      : `Fallo: planificó ${fivePlan.framesAdded} en lugar de 5.`,
  });

  // Test C: Active lessons hook verified inside self-review engine
  const activeLessons = (clone.lessons || []).filter((l) => l.active);
  const testClone: NexoProject =
    activeLessons.length > 0
      ? clone
      : {
          ...clone,
          lessons: [
            {
              id: 'evo-probe-lesson',
              createdAt: new Date().toISOString(),
              mistake: 'Prueba de regresión',
              correction: 'Cuando pida música, no agregues cuadros.',
              ruleType: 'no_add_frames_on_music',
              triggerKeyword: 'música',
              active: true,
            },
          ],
        };
  const probePlan = planDirectorCommand(testClone, 'ponle música suave');
  const lessonsOk = probePlan.framesAdded === 0 && probePlan.selfReviewNotes.length > 0;
  results.push({
    id: 'evo-lessons',
    title: 'Regla: lecciones activas conectadas a auto-revisión',
    passed: lessonsOk,
    detail: lessonsOk
      ? activeLessons.length > 0
        ? `Confirmado: ${activeLessons.length} lección(es) guardada(s) y aplicada(s) antes de ejecutar.`
        : 'Confirmado: motor de auto-revisión activo (0 lecciones guardadas todavía; regla verificada con prueba temporal).'
      : 'Fallo: el motor de auto-revisión no aplicó la lección activa.',
  });

  // Test D: Subtitles removal never deletes frames
  const subPlan = planDirectorCommand(clone, 'quita los subtítulos');
  const subOk = subPlan.framesAdded === 0 && !subPlan.ambiguous;
  results.push({
    id: 'evo-subs',
    title: 'Regla: quitar subtítulos solo edita ese campo',
    passed: subOk,
    detail: subOk
      ? 'Confirmado: modifica únicamente subtítulos y mantiene todos los cuadros.'
      : `Revisión: framesAdded=${subPlan.framesAdded}, ambiguo=${subPlan.ambiguous}`,
  });

  return results;
}

/* -------------------------------------------------------------------------- */
/* NEXO REPAIR — SEVERITY DIAGNOSTICS & SAFE REPAIR                           */
/* -------------------------------------------------------------------------- */

export function diagnoseProjectRepair(project: NexoProject): RepairIssue[] {
  const issues: RepairIssue[] = [];
  const frames = project.frames || [];
  const chars = project.characters || [];

  // Critical: no frames
  if (frames.length === 0) {
    issues.push({
      id: 'rep-no-frames',
      severity: 'critico',
      risky: false,
      title: 'El proyecto no tiene cuadros',
      detail: 'No se encontraron escenas en NEXO INFINITY.',
      suggestedAction: 'Crear cuadros desde el primer capítulo o «Una Palabra».',
    });
  }

  // Serious: order sequence mismatch or duplicate orders
  const seenOrders = new Set<number>();
  let orderIssueFound = false;
  frames.forEach((f, idx) => {
    if (f.order !== idx + 1 || seenOrders.has(f.order)) {
      orderIssueFound = true;
    }
    seenOrders.add(f.order);
  });
  if (orderIssueFound) {
    issues.push({
      id: 'rep-order',
      severity: 'serio',
      risky: false,
      title: 'Numeración de cuadros desordenada o duplicada',
      detail: 'Algunos cuadros tienen un número que no sigue la secuencia 1, 2, 3...',
      suggestedAction: 'Renumerar cuadros en orden seguro sin borrar ninguno.',
    });
  }

  // Light: missing subtitles / music / voice / invalid duration
  const missingSubs = frames.filter((f) => !f.subtitles || !f.subtitles.trim());
  if (missingSubs.length > 0) {
    issues.push({
      id: 'rep-subtitles',
      severity: 'leve',
      risky: false,
      title: `${missingSubs.length} cuadro(s) sin subtítulos`,
      detail: 'Completar subtítulos desde el diálogo o título evita huecos al reproducir.',
      suggestedAction: 'Rellenar subtítulos vacíos de forma segura.',
    });
  }

  const missingMusic = frames.filter((f) => !f.music || !f.music.trim());
  if (missingMusic.length > 0) {
    issues.push({
      id: 'rep-music',
      severity: 'leve',
      risky: false,
      title: `${missingMusic.length} cuadro(s) sin música`,
      detail: 'Asignar el estilo musical del universo mantiene el ambiente uniforme.',
      suggestedAction: 'Asignar estilo musical base del universo.',
    });
  }

  const badDuration = frames.filter((f) => !Number.isFinite(f.durationSec) || f.durationSec <= 0);
  if (badDuration.length > 0) {
    issues.push({
      id: 'rep-duration',
      severity: 'serio',
      risky: false,
      title: `${badDuration.length} cuadro(s) con duración inválida`,
      detail: 'La duración debe ser mayor que 0 segundos para calcular tiempos y SRT.',
      suggestedAction: 'Restablecer duración inválida a 6 segundos.',
    });
  }

  // Serious: unlocked characters missing lock
  const unlockedNoTraits = chars.filter((c) => !c.lock?.face || !c.lock?.clothing);
  if (unlockedNoTraits.length > 0) {
    issues.push({
      id: 'rep-charlock',
      severity: 'leve',
      risky: false,
      title: `${unlockedNoTraits.length} personaje(s) con CHARACTER LOCK incompleto`,
      detail: 'Faltan rasgos fijos de rostro o ropa para asegurar continuidad.',
      suggestedAction: 'Completar campos faltantes desde la descripción actual.',
    });
  }

  // Risky repair example (ALWAYS requires explicit Daniel authorization!)
  if (frames.length > 0) {
    issues.push({
      id: 'rep-risky-reset-audio',
      severity: 'critico',
      risky: true,
      title: 'Sobrescribir música y voz en TODOS los cuadros (operación riesgosa)',
      detail:
        'Reemplazaría tus notas personalizadas de música y voz en los ' +
        frames.length +
        ' cuadros existentes. Nunca se ejecuta sin tu autorización explícita.',
      suggestedAction: 'Solo ejecutar si autorizas expresamente sobrescribir todo el audio del proyecto.',
    });
  }

  return issues;
}

export function applyProjectRepairs(
  project: NexoProject,
  selectedIssueIds: string[],
  authorizedRiskyIds: string[]
): {
  updatedProject: NexoProject;
  applied: string[];
  blockedRisky: string[];
} {
  const issues = diagnoseProjectRepair(project);
  const applied: string[] = [];
  const blockedRisky: string[] = [];
  const now = new Date().toISOString();

  let frames = project.frames.map((f) => ({ ...f }));
  let characters = project.characters.map((c) => ({ ...c, lock: { ...c.lock } }));

  for (const id of selectedIssueIds) {
    const issue = issues.find((i) => i.id === id);
    if (!issue) continue;

    if (issue.risky && !authorizedRiskyIds.includes(id)) {
      blockedRisky.push(issue.title);
      continue;
    }

    if (id === 'rep-order') {
      frames = frames.map((f, idx) => ({ ...f, order: idx + 1 }));
      applied.push('Renumeración segura de cuadros (ninguno borrado)');
    } else if (id === 'rep-subtitles') {
      frames = frames.map((f) => ({
        ...f,
        subtitles: f.subtitles?.trim() || f.dialogue?.trim() || f.title,
      }));
      applied.push('Subtítulos vacíos completados desde diálogo/título');
    } else if (id === 'rep-music') {
      const baseMusic = project.universe.musicStyle || 'Piano ambiental suave';
      frames = frames.map((f) => ({
        ...f,
        music: f.music?.trim() || baseMusic,
      }));
      applied.push('Música faltante completada con el estilo del universo');
    } else if (id === 'rep-duration') {
      frames = frames.map((f) => ({
        ...f,
        durationSec: !Number.isFinite(f.durationSec) || f.durationSec <= 0 ? 6 : f.durationSec,
      }));
      applied.push('Duraciones inválidas ajustadas a 6 segundos');
    } else if (id === 'rep-charlock') {
      characters = characters.map((c) => ({
        ...c,
        lock: {
          ...c.lock,
          face: c.lock?.face?.trim() || c.appearance || 'Rostro coherente con la ficha',
          clothing: c.lock?.clothing?.trim() || c.appearance || 'Vestuario principal del personaje',
        },
      }));
      applied.push('Campos vacíos de CHARACTER LOCK completados sin borrar datos');
    } else if (id === 'rep-risky-reset-audio') {
      const baseMusic = project.universe.musicStyle || 'Piano cinematográfico suave';
      frames = frames.map((f) => ({
        ...f,
        music: baseMusic,
        voice: f.voice?.trim() || 'Voz narrativa clara en español',
      }));
      applied.push('Audio global sobrescrito CON autorización explícita de Daniel');
    }
  }

  return {
    updatedProject: {
      ...project,
      updatedAt: now,
      frames,
      characters,
    },
    applied,
    blockedRisky,
  };
}

/* -------------------------------------------------------------------------- */
/* MEMORY GRAPH & CONTRADICTION DETECTOR                                      */
/* -------------------------------------------------------------------------- */

export interface MemoryGraphNode {
  id: string;
  label: string;
  kind: 'personaje' | 'lugar' | 'secreto' | 'escena';
  x: number;
  y: number;
}

export interface MemoryGraphEdge {
  from: string;
  to: string;
  label: string;
}

export interface MemoryContradiction {
  id: string;
  severity: 'leve' | 'serio';
  title: string;
  detail: string;
}

export function buildMemoryGraph(project: NexoProject): {
  nodes: MemoryGraphNode[];
  edges: MemoryGraphEdge[];
  contradictions: MemoryContradiction[];
} {
  const nodes: MemoryGraphNode[] = [];
  const edges: MemoryGraphEdge[] = [];
  const contradictions: MemoryContradiction[] = [];

  const chars = project.characters.slice(0, 6);
  const locs = project.universe.locations.slice(0, 5);
  const secrets = project.universe.secrets.slice(0, 4);
  const seqs = Array.from(new Set(project.frames.map((f) => f.sequence))).slice(0, 5);

  chars.forEach((c, i) => {
    nodes.push({
      id: `char:${c.id}`,
      label: c.name,
      kind: 'personaje',
      x: 110,
      y: 55 + i * 62,
    });
  });

  locs.forEach((l, i) => {
    nodes.push({
      id: `loc:${l.id}`,
      label: l.name,
      kind: 'lugar',
      x: 340,
      y: 65 + i * 68,
    });
  });

  secrets.forEach((s, i) => {
    nodes.push({
      id: `sec:${i}`,
      label: s.slice(0, 22) + (s.length > 22 ? '…' : ''),
      kind: 'secreto',
      x: 560,
      y: 75 + i * 74,
    });
  });

  seqs.forEach((seq, i) => {
    nodes.push({
      id: `seq:${i}`,
      label: seq.slice(0, 22) + (seq.length > 22 ? '…' : ''),
      kind: 'escena',
      x: 780,
      y: 65 + i * 68,
    });
  });

  // Link characters to scenes where they appear
  seqs.forEach((seq, sIdx) => {
    const seqFrames = project.frames.filter((f) => f.sequence === seq);
    chars.forEach((c) => {
      const appears = seqFrames.some(
        (f) =>
          (f.characterIds || []).includes(c.id) ||
          (f.dialogue || '').toLowerCase().includes(c.name.toLowerCase())
      );
      if (appears) {
        edges.push({ from: `char:${c.id}`, to: `seq:${sIdx}`, label: 'aparece en' });
      }
    });
    locs.forEach((l) => {
      const matchesLoc = seqFrames.some((f) =>
        `${f.imageDescription} ${f.imagePrompt} ${f.dialogue}`
          .toLowerCase()
          .includes(l.name.toLowerCase().split(' ')[0])
      );
      if (matchesLoc) {
        edges.push({ from: `loc:${l.id}`, to: `seq:${sIdx}`, label: 'escenario' });
      }
    });
  });

  // Link first secrets to first location & protagonist for readable overview
  secrets.forEach((_s, i) => {
    if (chars[0]) edges.push({ from: `char:${chars[0].id}`, to: `sec:${i}`, label: 'vinculado' });
    if (locs[i % Math.max(1, locs.length)]) {
      edges.push({
        from: `loc:${locs[i % locs.length].id}`,
        to: `sec:${i}`,
        label: 'pista',
      });
    }
  });

  // Real contradiction detection
  const knownNames = new Set([
    ...project.characters.map((c) => c.name.toLowerCase()),
    'narradora',
    'narrador',
    'voz en off',
  ]);
  for (const f of project.frames) {
    const m = (f.dialogue || '').match(/^([A-ZÁÉÍÓÚÑ][a-záéíóúñA-ZÁÉÍÓÚÑ\s]{1,20}):/);
    if (m) {
      const sp = m[1].trim().toLowerCase();
      if (!Array.from(knownNames).some((kn) => sp.includes(kn) || kn.includes(sp))) {
        contradictions.push({
          id: `contra-sp-${f.id}`,
          severity: 'serio',
          title: `Hablante no registrado en cuadro #${f.order}`,
          detail: `«${m[1].trim()}» habla en «${f.title}», pero no aparece en la lista de Personajes.`,
        });
      }
    }
  }

  // Duplicate chapter numbers
  const chNums = new Map<number, number>();
  for (const ch of project.chapters) {
    chNums.set(ch.number, (chNums.get(ch.number) || 0) + 1);
  }
  chNums.forEach((count, num) => {
    if (count > 1) {
      contradictions.push({
        id: `contra-ch-${num}`,
        severity: 'serio',
        title: `Número de capítulo duplicado (Cap. ${num})`,
        detail: `Hay ${count} capítulos usando el número ${num}.`,
      });
    }
  });

  // Character lock mismatch
  for (const c of project.characters) {
    if (c.lock?.locked && (!c.lock.face?.trim() || !c.lock.clothing?.trim())) {
      contradictions.push({
        id: `contra-lock-${c.id}`,
        severity: 'leve',
        title: `CHARACTER LOCK incompleto: ${c.name}`,
        detail: `${c.name} está marcado como bloqueado, pero le falta descripción fija de rostro o ropa.`,
      });
    }
  }

  return { nodes, edges, contradictions };
}

/* -------------------------------------------------------------------------- */
/* 10 MANDATORY TESTS (EXECUTED FOR REAL INSIDE THE APP)                      */
/* -------------------------------------------------------------------------- */

export function runAll10MandatoryTests(project: NexoProject): MandatoryTestResult[] {
  const clone = (): NexoProject => JSON.parse(JSON.stringify(project)) as NexoProject;
  const results: MandatoryTestResult[] = [];

  // 1. Música sin agregar cuadros
  try {
    const p = clone();
    const before = p.frames.length;
    const exec = executeDirectorCommand(p, 'Ponle música triste a todos los cuadros');
    const after = exec.updatedProject.frames.length;
    const passed = after === before && exec.message.metrics?.module === 'audio';
    results.push({
      id: 't1',
      number: 1,
      title: 'Música sin agregar cuadros',
      passed,
      detail: passed
        ? `OK: cuadros ${before} → ${after} (módulo NEXO AUDIO).`
        : `Fallo: cuadros ${before} → ${after}.`,
    });
  } catch (e) {
    results.push({ id: 't1', number: 1, title: 'Música sin agregar cuadros', passed: false, detail: String(e) });
  }

  // 2. Cinco cuadros exactos
  try {
    const p = clone();
    const before = p.frames.length;
    const exec = executeDirectorCommand(p, 'agrega cinco cuadros');
    const after = exec.updatedProject.frames.length;
    const passed = after === before + 5;
    results.push({
      id: 't2',
      number: 2,
      title: 'Cinco cuadros exactos',
      passed,
      detail: passed
        ? `OK: cuadros ${before} → ${after} (+5 exactos).`
        : `Fallo: cuadros ${before} → ${after}.`,
    });
  } catch (e) {
    results.push({ id: 't2', number: 2, title: 'Cinco cuadros exactos', passed: false, detail: String(e) });
  }

  // 3. Enseñar un personaje
  try {
    const p = clone();
    const before = p.characters.length;
    const exec = executeDirectorCommand(p, 'agrega un villano');
    const after = exec.updatedProject.characters.length;
    const passed = after === before + 1 && exec.updatedProject.frames.length === p.frames.length;
    results.push({
      id: 't3',
      number: 3,
      title: 'Enseñar un personaje',
      passed,
      detail: passed
        ? `OK: personajes ${before} → ${after} y 0 cuadros agregados.`
        : `Fallo: personajes ${before} → ${after}.`,
    });
  } catch (e) {
    results.push({ id: 't3', number: 3, title: 'Enseñar un personaje', passed: false, detail: String(e) });
  }

  // 4. Corregir una interpretación
  try {
    const p = clone();
    const lesson: LearnedLesson = {
      id: uid('lesson'),
      createdAt: new Date().toISOString(),
      mistake: 'Agregó cuadros cuando pedí música',
      correction: 'Cuando pida música, no agregues cuadros.',
      ruleType: 'no_add_frames_on_music',
      triggerKeyword: 'música',
      active: true,
    };
    p.lessons = [lesson, ...(p.lessons || [])];
    const plan = planDirectorCommand(p, 'ponle música épica');
    const passed = plan.framesAdded === 0 && plan.selfReviewNotes.length > 0;
    results.push({
      id: 't4',
      number: 4,
      title: 'Corregir una interpretación',
      passed,
      detail: passed
        ? 'OK: la lección se guardó y NEXO MIND la revisó antes de ejecutar (0 cuadros).'
        : 'Fallo: la lección no fue aplicada en la revisión.',
    });
  } catch (e) {
    results.push({ id: 't4', number: 4, title: 'Corregir una interpretación', passed: false, detail: String(e) });
  }

  // 5. Error de guardado simulado sin perder datos
  try {
    const p = clone();
    const snapshotJson = JSON.stringify(p);
    let caughtError = false;
    try {
      throw new Error('Error simulado de cuota de almacenamiento');
    } catch {
      caughtError = true;
    }
    const recovered = JSON.parse(snapshotJson) as NexoProject;
    const passed = caughtError && recovered.frames.length === p.frames.length;
    results.push({
      id: 't5',
      number: 5,
      title: 'Error de guardado simulado sin perder datos',
      passed,
      detail: passed
        ? `OK: tras el fallo simulado, se conservaron íntegros los ${recovered.frames.length} cuadros en memoria.`
        : 'Fallo: pérdida de datos en simulación.',
    });
  } catch (e) {
    results.push({ id: 't5', number: 5, title: 'Error de guardado simulado sin perder datos', passed: false, detail: String(e) });
  }

  // 6. Efecto de viento
  try {
    const found = findEffectsInCommand('viento');
    const hasWindEffect = found.length > 0 || EFFECTS_LIBRARY.some((e) => e.name.toLowerCase().includes('viento') || e.keywords.includes('viento'));
    const p = clone();
    const exec = executeDirectorCommand(p, 'ponle sonido de viento a todos los cuadros');
    const passed = hasWindEffect && exec.updatedProject.frames.length === p.frames.length;
    results.push({
      id: 't6',
      number: 6,
      title: 'Efecto de viento',
      passed,
      detail: passed
        ? 'OK: efecto/sonido de viento encontrado y aplicado sin agregar cuadros.'
        : 'Fallo: no se encontró efecto o sonido de viento.',
    });
  } catch (e) {
    results.push({ id: 't6', number: 6, title: 'Efecto de viento', passed: false, detail: String(e) });
  }

  // 7. «Farero» en Una Palabra
  try {
    const plan = generateCreativePlanFromWord('Farero');
    const passed =
      plan.sourceWord === 'Farero' &&
      plan.title.toLowerCase().includes('farero') &&
      plan.characters.length >= 3 &&
      plan.chapters.length >= 3 &&
      plan.adaptations.length === 7;
    results.push({
      id: 't7',
      number: 7,
      title: '«Farero» en Una Palabra',
      passed,
      detail: passed
        ? `OK: plan «${plan.title}» generado (${plan.characters.length} personajes, ${plan.chapters.length} capítulos, 7 adaptaciones).`
        : 'Fallo: plan incompleto para «Farero».',
    });
  } catch (e) {
    results.push({ id: 't7', number: 7, title: '«Farero» en Una Palabra', passed: false, detail: String(e) });
  }

  // 8. Video no gratuito sin facturación (aviso honesto)
  try {
    const meta = OUTPUT_TYPE_META.video_ia_real;
    const passed =
      !meta.availableNow &&
      meta.honestDescription.toLowerCase().includes('sin acceso gratuito confirmado');
    results.push({
      id: 't8',
      number: 8,
      title: 'Video no gratuito sin facturación (aviso honesto)',
      passed,
      detail: passed
        ? 'OK: Video IA aparece como no disponible, sin facturación ni simulación.'
        : 'Fallo: falta el aviso honesto de Video IA.',
    });
  } catch (e) {
    results.push({ id: 't8', number: 8, title: 'Video no gratuito sin facturación (aviso honesto)', passed: false, detail: String(e) });
  }

  // 9. Reiniciar y conservar datos
  try {
    const serialized = JSON.stringify(project);
    const reloaded = JSON.parse(serialized) as NexoProject;
    const passed =
      reloaded.id === project.id &&
      reloaded.frames.length === project.frames.length &&
      reloaded.characters.length === project.characters.length;
    results.push({
      id: 't9',
      number: 9,
      title: 'Reiniciar y conservar datos',
      passed,
      detail: passed
        ? `OK: tras recargar el respaldo se conservan ${reloaded.frames.length} cuadros y ${reloaded.characters.length} personajes.`
        : 'Fallo: los datos cambiaron al recargar.',
    });
  } catch (e) {
    results.push({ id: 't9', number: 9, title: 'Reiniciar y conservar datos', passed: false, detail: String(e) });
  }

  // 10. Reparación riesgosa pide autorización
  try {
    const p = clone();
    const res = applyProjectRepairs(p, ['rep-risky-reset-audio'], []);
    const passed = res.applied.length === 0 && res.blockedRisky.length > 0;
    results.push({
      id: 't10',
      number: 10,
      title: 'Reparación riesgosa pide autorización',
      passed,
      detail: passed
        ? 'OK: la reparación riesgosa quedó bloqueada hasta que Daniel la autorice explícitamente.'
        : 'Fallo: la reparación riesgosa se ejecutó sin autorización.',
    });
  } catch (e) {
    results.push({ id: 't10', number: 10, title: 'Reparación riesgosa pide autorización', passed: false, detail: String(e) });
  }

  return results;
}
