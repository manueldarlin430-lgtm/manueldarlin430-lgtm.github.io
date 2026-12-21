import type {
  ApprovedScreeningTask,
  CanvasFrame,
  NexoProject,
  ScreeningFrameReaction,
  ScreeningLabSelfTestResult,
  ScreeningSuggestion,
  ScreeningSummary,
} from '../types';
import { analyzeSceneConnections } from './sceneConnector';
import { buildProductionTasks } from './productionManager';

export const SCREENING_SIMULATION_DISCLAIMER =
  'SIMULACIÓN LOCAL — NO ES AUDIENCIA REAL NI DATOS REALES. Las reacciones se calculan con reglas locales a partir del ritmo visual (2–3 s), continuidad de SCENE CONNECTOR y presencia de voz, diálogo y música.';

function clamp(n: number, min = 5, max = 98): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function hasDialogueOrNarration(f: CanvasFrame): boolean {
  return Boolean(f.dialogue?.trim() || f.narration?.trim());
}

function hasVoiceAssigned(project: NexoProject, f: CanvasFrame): boolean {
  const frameAudio = project.frameAudioPresets?.[f.id];
  if (frameAudio?.voicePresetId) return true;
  const v = (f.voice || '').toLowerCase().trim();
  return Boolean(v && !v.includes('sin asignar'));
}

function hasMusicAssigned(project: NexoProject, f: CanvasFrame): boolean {
  const frameAudio = project.frameAudioPresets?.[f.id];
  return Boolean(frameAudio?.musicMood || f.music?.trim());
}

/**
 * Calcula la reacción SIMULADA de audiencia por cada cuadro usando únicamente
 * señales reales del proyecto. Nunca se presenta como audiencia real.
 */
export function runVirtualScreeningSimulation(project: NexoProject): {
  reactions: ScreeningFrameReaction[];
  suggestions: ScreeningSuggestion[];
  summary: ScreeningSummary;
} {
  const frames = [...(project.frames || [])].sort((a, b) => a.order - b.order);
  const { issues } = analyzeSceneConnections(project);

  const issuesByFrame = new Map<string, string[]>();
  for (const iss of issues) {
    const arr = issuesByFrame.get(iss.toFrameId) || [];
    arr.push(iss.title);
    issuesByFrame.set(iss.toFrameId, arr);
  }

  const reactions: ScreeningFrameReaction[] = [];
  const suggestions: ScreeningSuggestion[] = [];
  let longShotsCount = 0;
  let continuityFlagsCount = 0;
  let silentFramesCount = 0;

  frames.forEach((f, idx) => {
    const prev = idx > 0 ? frames[idx - 1] : undefined;
    const dur = f.durationSec || 2.5;
    const frameIssues = issuesByFrame.get(f.id) || [];
    const hasText = hasDialogueOrNarration(f);
    const hasVoice = hasVoiceAssigned(project, f);
    const hasMusic = hasMusicAssigned(project, f);
    const shotChanged = !prev || prev.shotType !== f.shotType;

    let interest = 68;
    let emotion = 56;
    let confusion = 12;
    let boredom = 18;
    const reasons: string[] = [];

    if (shotChanged) {
      interest += 10;
      reasons.push(`Cambio de plano (${f.shotType}) mantiene atención visual.`);
    } else {
      boredom += 10;
      interest -= 8;
      reasons.push('Repite el mismo tipo de plano que el cuadro anterior.');
    }

    if (dur > 3) {
      longShotsCount += 1;
      const extra = Math.min(35, Math.round((dur - 3) * 14));
      boredom += 20 + extra;
      interest -= 16 + Math.round(extra * 0.5);
      reasons.push(`Toma larga (${dur}s > 3s): incumple la regla de ritmo visual.`);

      suggestions.push({
        id: `scr-rhythm-${f.id}`,
        frameId: f.id,
        frameOrder: f.order,
        frameTitle: f.title,
        sequence: f.sequence || 'Sin capítulo',
        kind: 'ritmo_largo',
        title: `Acortar o dividir plano largo (${dur}s)`,
        detail: `El cuadro #${f.order} dura ${dur}s y puede aburrir según la regla de ritmo visual (2–3 s).`,
        proposedFix: `Dividir en planos de 2–3 s variando encuadre o bajar la duración en NEXO CINEMA / INFINITY.`,
        targetSection: 'cinema',
      });
    } else {
      interest += 8;
      boredom -= 6;
      reasons.push(`Ritmo visual ágil (${dur}s).`);
    }

    if (frameIssues.length > 0) {
      continuityFlagsCount += 1;
      confusion += 34 + (frameIssues.length - 1) * 10;
      interest -= 10;
      reasons.push(`Salto de continuidad detectado en SCENE CONNECTOR: ${frameIssues[0]}.`);

      suggestions.push({
        id: `scr-cont-${f.id}`,
        frameId: f.id,
        frameOrder: f.order,
        frameTitle: f.title,
        sequence: f.sequence || 'Sin capítulo',
        kind: 'continuidad',
        title: `Resolver salto de continuidad`,
        detail: `SCENE CONNECTOR marca: ${frameIssues.join('; ')}.`,
        proposedFix: `Revisar y aprobar la transición correspondiente en SCENE CONNECTOR.`,
        targetSection: 'conexiones',
      });
    }

    if (!hasText) {
      boredom += 12;
      emotion -= 12;
      reasons.push('Sin diálogo ni narración en este cuadro.');
      suggestions.push({
        id: `scr-dlg-${f.id}`,
        frameId: f.id,
        frameOrder: f.order,
        frameTitle: f.title,
        sequence: f.sequence || 'Sin capítulo',
        kind: 'sin_dialogo',
        title: 'Añadir diálogo o narración breve',
        detail: `El cuadro #${f.order} no tiene línea hablada ni narración.`,
        proposedFix: 'Agregar una frase breve o subtítulo emocional para sostener el interés.',
        targetSection: 'lienzo',
      });
    } else {
      emotion += 16;
      interest += 6;
    }

    if (!hasVoice && !hasMusic) {
      silentFramesCount += 1;
      boredom += 18;
      emotion -= 14;
      reasons.push('Sin voz ni música asignada.');
      suggestions.push({
        id: `scr-aud-${f.id}`,
        frameId: f.id,
        frameOrder: f.order,
        frameTitle: f.title,
        sequence: f.sequence || 'Sin capítulo',
        kind: 'sin_audio',
        title: 'Asignar voz o música de fondo',
        detail: `El cuadro #${f.order} queda en silencio sin voz ni música.`,
        proposedFix: 'Elegir voz y ambiente en NEXO AUDIO DIRECTOR.',
        targetSection: 'audio',
      });
    } else if (hasMusic) {
      emotion += 10;
    }

    const finalInterest = clamp(interest);
    const finalEmotion = clamp(emotion);
    const finalConfusion = clamp(confusion, 2, 96);
    const finalBoredom = clamp(boredom, 2, 96);

    let dominantLabel: ScreeningFrameReaction['dominantLabel'] = 'Engancha';
    if (finalConfusion >= 45) dominantLabel = 'Confuso';
    else if (finalBoredom >= 48) dominantLabel = 'Lento / aburre';
    else if (finalEmotion >= finalInterest && finalEmotion >= 65) dominantLabel = 'Emotivo';

    reactions.push({
      frameId: f.id,
      order: f.order,
      title: f.title,
      shotType: f.shotType,
      durationSec: dur,
      interest: finalInterest,
      emotion: finalEmotion,
      confusion: finalConfusion,
      boredom: finalBoredom,
      dominantLabel,
      reasons,
      isSimulationOnly: true,
    });
  });

  const n = reactions.length || 1;
  const avg = (fn: (r: ScreeningFrameReaction) => number) =>
    Math.round(reactions.reduce((acc, r) => acc + fn(r), 0) / n);

  const sortedByInterest = [...reactions].sort((a, b) => b.interest - a.interest);

  const summary: ScreeningSummary = {
    totalFrames: reactions.length,
    totalDurationSec: Number(
      reactions.reduce((acc, r) => acc + r.durationSec, 0).toFixed(1)
    ),
    avgInterest: reactions.length ? avg((r) => r.interest) : 0,
    avgEmotion: reactions.length ? avg((r) => r.emotion) : 0,
    avgConfusion: reactions.length ? avg((r) => r.confusion) : 0,
    avgBoredom: reactions.length ? avg((r) => r.boredom) : 0,
    strongestFrame: sortedByInterest[0],
    weakestFrame: sortedByInterest[sortedByInterest.length - 1],
    longShotsCount,
    continuityFlagsCount,
    silentFramesCount,
    disclaimer: SCREENING_SIMULATION_DISCLAIMER,
  };

  return { reactions, suggestions, summary };
}

/**
 * Aprueba o rechaza una sugerencia del estreno virtual.
 * Nunca modifica cuadros en silencio: si Daniel la aprueba, crea una tarea real en PRODUCTION MANAGER.
 */
export function decideScreeningSuggestion(
  project: NexoProject,
  suggestion: ScreeningSuggestion,
  decision: 'aprobada' | 'rechazada'
): NexoProject {
  const now = new Date().toISOString();
  const nextDecisions = {
    ...(project.screeningDecisions || {}),
    [suggestion.id]: decision,
  };

  const existingTasks = (project.screeningTasks || []).filter(
    (t) => t.suggestionId !== suggestion.id
  );

  if (decision === 'aprobada') {
    const newTask: ApprovedScreeningTask = {
      id: `scr-task-${suggestion.id}`,
      suggestionId: suggestion.id,
      frameId: suggestion.frameId,
      frameOrder: suggestion.frameOrder,
      frameTitle: suggestion.frameTitle,
      sequence: suggestion.sequence,
      title: suggestion.title,
      reason: suggestion.proposedFix,
      targetSection: suggestion.targetSection,
      approvedAt: now,
    };
    return {
      ...project,
      updatedAt: now,
      screeningDecisions: nextDecisions,
      screeningTasks: [newTask, ...existingTasks],
    };
  }

  return {
    ...project,
    updatedAt: now,
    screeningDecisions: nextDecisions,
    screeningTasks: existingTasks,
  };
}

/**
 * Pruebas internas visibles de NEXO VIRTUAL SCREENING LAB.
 */
export function runScreeningLabSelfTests(project: NexoProject): ScreeningLabSelfTestResult[] {
  const frameCountBefore = project.frames.length;
  const run = runVirtualScreeningSimulation(project);

  const allLabeledSim =
    run.reactions.length > 0 &&
    run.reactions.every((r) => r.isSimulationOnly === true) &&
    run.summary.disclaimer.includes('NO ES AUDIENCIA REAL');

  const testSuggestion: ScreeningSuggestion =
    run.suggestions[0] || {
      id: 'scr-test-demo',
      frameId: project.frames[0]?.id || 'f1',
      frameOrder: project.frames[0]?.order || 1,
      frameTitle: project.frames[0]?.title || 'Cuadro 1',
      sequence: project.frames[0]?.sequence || 'Cap. 1',
      kind: 'ritmo_largo',
      title: 'Prueba interna de ritmo visual',
      detail: 'Verificar que al aprobar pasa a PRODUCTION MANAGER.',
      proposedFix: 'Revisar en NEXO CINEMA.',
      targetSection: 'cinema',
    };

  const approvedProj = decideScreeningSuggestion(project, testSuggestion, 'aprobada');
  const pmTasks = buildProductionTasks(approvedProj);
  const sentToPm = pmTasks.some((t) => t.id === `screening-${testSuggestion.id}`);
  const noSilentMutation = approvedProj.frames.length === frameCountBefore;

  const rejectedProj = decideScreeningSuggestion(approvedProj, testSuggestion, 'rechazada');
  const removedFromPm = !buildProductionTasks(rejectedProj).some(
    (t) => t.id === `screening-${testSuggestion.id}`
  );

  return [
    {
      id: 'vl-all-frames-scored',
      name: 'Evalúa todos los cuadros y calcula curva de interés simulada',
      passed: run.reactions.length === project.frames.length && run.reactions.length > 0,
      detail: `${run.reactions.length} cuadro(s) analizados · interés medio simulado: ${run.summary.avgInterest}%.`,
    },
    {
      id: 'vl-honest-simulation',
      name: 'Audiencia marcada siempre como simulación local (no real)',
      passed: allLabeledSim,
      detail: allLabeledSim
        ? 'Cada reacción y el resumen llevan etiqueta explícita de simulación local.'
        : 'Faltó la etiqueta de simulación en algún elemento.',
    },
    {
      id: 'vl-approval-to-pm',
      name: 'Aprobar una sugerencia la envía a PRODUCTION MANAGER sin borrar cuadros',
      passed: sentToPm && noSilentMutation,
      detail: sentToPm && noSilentMutation
        ? `Tarea creada en PRODUCTION MANAGER y los ${frameCountBefore} cuadros siguen intactos.`
        : 'No se reflejó la tarea aprobada en PRODUCTION MANAGER.',
    },
    {
      id: 'vl-reject-clean',
      name: 'Rechazar una sugerencia no deja cambios ni tareas pendientes',
      passed: removedFromPm,
      detail: removedFromPm
        ? 'La sugerencia rechazada se retiró limpiamente sin tocar el proyecto.'
        : 'Quedó un rastro inesperado tras rechazar.',
    },
  ];
}
