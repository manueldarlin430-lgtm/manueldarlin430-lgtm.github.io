import {
  CanvasFrame,
  NexoProject,
  QualityIssue,
  QualityIssueCategory,
  QualityReport,
  QualitySceneScore,
} from '../types';
import { applyCharacterLockToPrompt } from '../data/exampleProject';
import { VERTICAL_EPISODE_ID, VERTICAL_EPISODE_SEQUENCE } from '../data/verticalEpisode';
import { computeVisualRhythm, splitDurationIntoRhythmChunks } from './actionDirector';
import { formatDuration, uid } from './storyGenerator';

export const QUALITY_CATEGORY_LABELS: Record<QualityIssueCategory, string> = {
  continuidad: 'Continuidad / Memoria',
  personajes: 'Personajes / Lock',
  dialogo: 'Diálogo / Quién habla',
  voz: 'Voz asignada',
  musica: 'Música / Sonido',
  subtitulos: 'Subtítulos',
  cuadros: 'Cuadros faltantes',
  duracion: 'Duración',
  orden: 'Orden de escenas',
  ritmo: 'Ritmo visual (2–3 s)',
};

function stripAccents(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function extractDialogueSpeaker(dialogue: string): string | null {
  const match = dialogue.trim().match(/^([A-Za-zÁÉÍÓÚáéíóúÑñ ]{2,24})\s*(?:\([^)]*\))?\s*:/);
  return match ? match[1].trim() : null;
}

function stripSpeakerPrefix(dialogue: string): string {
  return dialogue
    .trim()
    .replace(/^[^:]{1,28}:\s*[«"]?/, '')
    .replace(/[»"]$/, '')
    .trim();
}

const KNOWN_NARRATOR_SPEAKERS = new Set([
  'narradora',
  'narrador',
  'voz en off',
  'voz',
  'off',
]);

export interface QualityAuditOptions {
  autoFix?: boolean;
  triggeredBy?: string;
}

export interface QualityAuditResult {
  updatedProject: NexoProject;
  report: QualityReport;
}

/**
 * Performs a thorough scene-by-scene Quality Lab audit of the entire project.
 * NEVER deletes frames or projects. Safe fixes are applied only when autoFix is true.
 * Never auto-approves delivery — Daniel must explicitly click «Aprobar entrega».
 */
export function runQualityLabAudit(
  project: NexoProject,
  options: QualityAuditOptions = {}
): QualityAuditResult {
  const autoFix = options.autoFix !== false;
  const triggeredBy = options.triggeredBy || 'Revisión manual';
  const now = new Date().toISOString();

  const issues: QualityIssue[] = [];
  const characters = project.characters || [];
  const characterIdsSet = new Set(characters.map((c) => c.id));
  const characterNamesNorm = new Set(
    characters.flatMap((c) => {
      const full = stripAccents(c.name);
      const first = full.split(/\s+/)[0];
      return [full, first];
    })
  );
  const approvedSet = new Set(project.approvedScenes || []);

  // Clone frames without ever deleting any
  const workingFrames: CanvasFrame[] = (project.frames || []).map((f) => ({
    ...f,
    characterIds: Array.isArray(f.characterIds) ? [...f.characterIds] : [],
    effects: Array.isArray(f.effects) ? [...f.effects] : [],
  }));

  // 1. Check empty project / missing frames
  if (workingFrames.length === 0) {
    issues.push({
      id: uid('q'),
      category: 'cuadros',
      severity: 'needs_decision',
      sceneLabel: 'Proyecto completo',
      description: 'No hay cuadros en NEXO INFINITY todavía.',
      suggestedFix: 'Agrega cuadros desde NEXO INFINITY o pide a NEXO MIND crear una escena.',
    });
  }

  // 2. Check frame ordering (1..N sequential)
  const expectedOrders = workingFrames.map((_, idx) => idx + 1);
  const hasOrderMismatch = workingFrames.some((f, idx) => f.order !== expectedOrders[idx]);
  if (hasOrderMismatch) {
    if (autoFix) {
      workingFrames.forEach((f, idx) => {
        f.order = idx + 1;
      });
      issues.push({
        id: uid('q'),
        category: 'orden',
        severity: 'auto_fixed',
        sceneLabel: 'Secuencia completa',
        description: 'La numeración de cuadros tenía saltos o números repetidos.',
        actionTaken: `Renumeré los ${workingFrames.length} cuadros del #1 al #${workingFrames.length} sin borrar ni mover nada.`,
      });
    } else {
      issues.push({
        id: uid('q'),
        category: 'orden',
        severity: 'needs_decision',
        sceneLabel: 'Secuencia completa',
        description: 'La numeración de cuadros tiene saltos o números repetidos.',
        suggestedFix: 'Pulsa «Revisar ahora» con auto-corrección para renumerar en orden.',
      });
    }
  }

  // 3. Check Memoria del Universo continuity baseline
  const memoryFacts = project.memory || [];
  if (memoryFacts.length === 0) {
    issues.push({
      id: uid('q'),
      category: 'continuidad',
      severity: 'needs_decision',
      sceneLabel: 'Memoria del Universo',
      description: 'Memoria del Universo aún no tiene hechos guardados para validar continuidad.',
      suggestedFix: 'Agrega al menos un hecho o regla en Memoria del Universo.',
    });
  }

  // 4. Frame-by-frame audit
  const defaultMusic = project.universe?.musicStyle?.trim() || 'Bandasonora cinematográfica suave';

  for (const frame of workingFrames) {
    const sceneLabel = frame.sequence || 'General';
    const orderNum = frame.order || 0;

    // 4a. Duration validity
    const durNum = Number(frame.durationSec);
    if (!Number.isFinite(durNum) || durNum < 1) {
      if (autoFix) {
        frame.durationSec = 5;
        issues.push({
          id: uid('q'),
          category: 'duracion',
          severity: 'auto_fixed',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} («${frame.title}») no tenía una duración válida.`,
          actionTaken: 'Asigné 5 segundos por defecto para que el tiempo total sume bien.',
        });
      } else {
        issues.push({
          id: uid('q'),
          category: 'duracion',
          severity: 'needs_decision',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} («${frame.title}») no tiene una duración válida.`,
          suggestedFix: 'Asigna una duración en segundos dentro de NEXO INFINITY.',
        });
      }
    }

    // 4b. Visual description / prompt completeness
    if (!frame.imageDescription?.trim()) {
      issues.push({
        id: uid('q'),
        category: 'cuadros',
        severity: 'needs_decision',
        frameId: frame.id,
        frameOrder: orderNum,
        sceneLabel,
        description: `El cuadro #${orderNum} («${frame.title}») no tiene descripción visual.`,
        suggestedFix: 'Describe brevemente qué se ve en la escena dentro de NEXO INFINITY.',
      });
    }

    if (!frame.imagePrompt?.trim() && (frame.imageDescription?.trim() || frame.title?.trim())) {
      if (autoFix) {
        const baseDesc = frame.imageDescription?.trim() || frame.title.trim();
        frame.imagePrompt = applyCharacterLockToPrompt(
          `Cinematic still, ${baseDesc}, no text`,
          frame.characterIds,
          characters
        );
        issues.push({
          id: uid('q'),
          category: 'cuadros',
          severity: 'auto_fixed',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} («${frame.title}») no tenía prompt visual.`,
          actionTaken: 'Generé el prompt automáticamente usando su descripción y CHARACTER LOCK.',
        });
      } else {
        issues.push({
          id: uid('q'),
          category: 'cuadros',
          severity: 'needs_decision',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} («${frame.title}») no tiene prompt visual.`,
          suggestedFix: 'Activa auto-corrección o redacta el prompt en NEXO INFINITY.',
        });
      }
    }

    // 4c. Character references & CHARACTER LOCK
    const validCharIds = frame.characterIds.filter((id) => characterIdsSet.has(id));
    const missingCharIds = frame.characterIds.filter((id) => !characterIdsSet.has(id));
    if (missingCharIds.length > 0) {
      issues.push({
        id: uid('q'),
        category: 'personajes',
        severity: 'needs_decision',
        frameId: frame.id,
        frameOrder: orderNum,
        sceneLabel,
        description: `El cuadro #${orderNum} referencia un personaje que ya no existe en el proyecto.`,
        suggestedFix: 'Revisa los personajes asignados a este cuadro en NEXO INFINITY.',
      });
    }

    const lockedInFrame = validCharIds
      .map((id) => characters.find((c) => c.id === id))
      .filter((c) => Boolean(c && c.lock?.locked));

    if (lockedInFrame.length > 0 && frame.imagePrompt?.trim()) {
      const missingLockInPrompt = lockedInFrame.some(
        (c) => c && !frame.imagePrompt.includes(`[CHARACTER LOCK: ${c.name}`)
      );
      if (missingLockInPrompt) {
        if (autoFix) {
          frame.imagePrompt = applyCharacterLockToPrompt(
            frame.imagePrompt,
            validCharIds,
            characters
          );
          issues.push({
            id: uid('q'),
            category: 'personajes',
            severity: 'auto_fixed',
            frameId: frame.id,
            frameOrder: orderNum,
            sceneLabel,
            description: `Al prompt del cuadro #${orderNum} le faltaba el bloque NEXO CHARACTER LOCK.`,
            actionTaken: `Inserté los rasgos fijos bloqueados de ${lockedInFrame.map((c) => c!.name).join(', ')}.`,
          });
        } else {
          issues.push({
            id: uid('q'),
            category: 'personajes',
            severity: 'needs_decision',
            frameId: frame.id,
            frameOrder: orderNum,
            sceneLabel,
            description: `Al prompt del cuadro #${orderNum} le falta NEXO CHARACTER LOCK.`,
            suggestedFix: 'Pulsa «Sincronizar Character Lock» o activa auto-corrección.',
          });
        }
      }
    }

    // 4d. Dialogue (who speaks & coherence)
    const rawDialogue = (frame.dialogue || '').trim();
    const rawSubs = (frame.subtitles || '').trim();
    if (!rawDialogue && rawSubs) {
      const inferredSpeaker =
        frame.speaker?.trim() ||
        characters.find((c) => frame.characterIds.includes(c.id))?.name.split(' ')[0] ||
        'Narradora';
      if (autoFix) {
        frame.dialogue = `${inferredSpeaker}: «${rawSubs}»`;
        issues.push({
          id: uid('q'),
          category: 'dialogo',
          severity: 'auto_fixed',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} tenía subtítulo pero no diálogo con nombre de personaje.`,
          actionTaken: `Armé el diálogo asignando a «${inferredSpeaker}» a partir del subtítulo.`,
        });
      } else {
        issues.push({
          id: uid('q'),
          category: 'dialogo',
          severity: 'needs_decision',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} no tiene diálogo con el nombre de quien habla.`,
          suggestedFix: 'Escribe el diálogo en el formato «Nombre: texto».',
        });
      }
    } else if (!rawDialogue && !rawSubs) {
      issues.push({
        id: uid('q'),
        category: 'dialogo',
        severity: 'needs_decision',
        frameId: frame.id,
        frameOrder: orderNum,
        sceneLabel,
        description: `El cuadro #${orderNum} («${frame.title}») no tiene diálogo ni subtítulo.`,
        suggestedFix: 'Agrega un diálogo o indica narración para este cuadro.',
      });
    } else {
      const parsedSpeaker = extractDialogueSpeaker(frame.dialogue);
      if (!parsedSpeaker && frame.speaker?.trim()) {
        if (autoFix) {
          frame.dialogue = `${frame.speaker.trim()}: «${frame.dialogue.replace(/^[«"]|[»"]$/g, '')}»`;
          issues.push({
            id: uid('q'),
            category: 'dialogo',
            severity: 'auto_fixed',
            frameId: frame.id,
            frameOrder: orderNum,
            sceneLabel,
            description: `El diálogo del cuadro #${orderNum} no mostraba claramente quién habla.`,
            actionTaken: `Añadí el nombre «${frame.speaker.trim()}:» al inicio del diálogo.`,
          });
        }
      } else if (parsedSpeaker) {
        const spNorm = stripAccents(parsedSpeaker);
        const isKnown =
          KNOWN_NARRATOR_SPEAKERS.has(spNorm) ||
          characterNamesNorm.has(spNorm) ||
          characterNamesNorm.has(spNorm.split(/\s+/)[0]);
        if (!isKnown) {
          issues.push({
            id: uid('q'),
            category: 'continuidad',
            severity: 'needs_decision',
            frameId: frame.id,
            frameOrder: orderNum,
            sceneLabel,
            description: `En el cuadro #${orderNum} habla «${parsedSpeaker}», que no aparece en la lista de Personajes.`,
            suggestedFix: `Crea la ficha de «${parsedSpeaker}» en Personajes o cambia el nombre en el diálogo.`,
          });
        }
      }
    }

    // 4e. Subtitles check
    if (!frame.subtitles?.trim() && frame.dialogue?.trim()) {
      if (autoFix) {
        frame.subtitles = stripSpeakerPrefix(frame.dialogue);
        issues.push({
          id: uid('q'),
          category: 'subtitulos',
          severity: 'auto_fixed',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} tenía subtítulos vacíos.`,
          actionTaken: 'Rellené los subtítulos copiando la frase exacta del diálogo.',
        });
      } else {
        issues.push({
          id: uid('q'),
          category: 'subtitulos',
          severity: 'needs_decision',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} no tiene subtítulos.`,
          suggestedFix: 'Copia el texto del diálogo al campo Subtítulos.',
        });
      }
    }

    // 4f. Voice check
    if (!frame.voice?.trim()) {
      const charVoice =
        validCharIds.length > 0
          ? characters.find((c) => c.id === validCharIds[0])?.lock?.voice
          : '';
      const speakerHint = frame.speaker?.trim() || extractDialogueSpeaker(frame.dialogue) || 'Narradora';
      if (autoFix) {
        frame.voice = charVoice?.trim()
          ? `${speakerHint} · ${charVoice.trim()}`
          : `${speakerHint} · voz clara y pausada`;
        issues.push({
          id: uid('q'),
          category: 'voz',
          severity: 'auto_fixed',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} no tenía voz asignada.`,
          actionTaken: `Asigné «${frame.voice}» automáticamente.`,
        });
      } else {
        issues.push({
          id: uid('q'),
          category: 'voz',
          severity: 'needs_decision',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} no tiene voz asignada.`,
          suggestedFix: 'Elige o escribe una voz en NEXO INFINITY.',
        });
      }
    }

    // 4g. Music check
    if (!frame.music?.trim()) {
      if (autoFix) {
        frame.music = defaultMusic;
        issues.push({
          id: uid('q'),
          category: 'musica',
          severity: 'auto_fixed',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} no tenía música asignada.`,
          actionTaken: `Asigné la música base del universo: «${defaultMusic}».`,
        });
      } else {
        issues.push({
          id: uid('q'),
          category: 'musica',
          severity: 'needs_decision',
          frameId: frame.id,
          frameOrder: orderNum,
          sceneLabel,
          description: `El cuadro #${orderNum} no tiene música asignada.`,
          suggestedFix: 'Elige un ambiente musical desde Biblioteca de Efectos o NEXO MIND.',
        });
      }
    }

    // 4h. Regla «Ritmo visual» de Daniel: flag static long shots (> 3 s)
    if (Number.isFinite(durNum) && durNum > 3) {
      const chunks = splitDurationIntoRhythmChunks(durNum);
      issues.push({
        id: uid('q'),
        category: 'ritmo',
        severity: 'needs_decision',
        frameId: frame.id,
        frameOrder: orderNum,
        sceneLabel,
        description: `Toma estática larga en cuadro #${orderNum} («${frame.title}»): dura ${durNum} s sin cambio de plano cada 2–3 s.`,
        suggestedFix: `Subdividir en ${chunks.length} planos cortos (${chunks.join(' s + ')} s) con encuadres distintos, movimiento de cámara y transiciones en NEXO ACTION DIRECTOR.`,
      });
    }
  }

  // 5. Check vertical Episode 1 exact 1:00 duration rule (do NOT overwrite user timing silently!)
  const ep1Frames = workingFrames.filter(
    (f) => f.episodeId === VERTICAL_EPISODE_ID || f.sequence === VERTICAL_EPISODE_SEQUENCE
  );
  let expectedDurationNote = 'Duración libre según tus escenas.';
  if (ep1Frames.length > 0) {
    const ep1Sum = ep1Frames.reduce((acc, f) => acc + (Number(f.durationSec) || 0), 0);
    if (ep1Sum === 60 && ep1Frames.length === 10) {
      expectedDurationNote = 'Episodio 1 vertical verificado: 10 cuadros suman 1:00 exacto.';
    } else {
      expectedDurationNote = `Episodio 1 vertical suma ${formatDuration(ep1Sum)} (${ep1Frames.length} cuadros).`;
      issues.push({
        id: uid('q'),
        category: 'duracion',
        severity: 'needs_decision',
        sceneLabel: VERTICAL_EPISODE_SEQUENCE,
        description: `El Episodio 1 vertical debería durar 1:00 (60 s), pero ahora suma ${ep1Sum} s en ${ep1Frames.length} cuadros.`,
        suggestedFix: 'Ajusta cada cuadro a 6 segundos para volver al minuto exacto.',
      });
    }
  }

  // 6. Check chapters without matching frames (only informational warning if project has >= 2 chapters)
  const chapters = project.chapters || [];
  for (const ch of chapters) {
    const chNorm = stripAccents(ch.title || '');
    const matched = workingFrames.some((f) => {
      const seqNorm = stripAccents(f.sequence || '');
      return (
        seqNorm.includes(`capitulo ${ch.number}`) ||
        seqNorm.includes(`episodio ${ch.number}`) ||
        (chNorm.length >= 6 && seqNorm.includes(chNorm.slice(0, 12)))
      );
    });
    if (!matched && chapters.length > 1) {
      issues.push({
        id: uid('q'),
        category: 'cuadros',
        severity: 'needs_decision',
        sceneLabel: `Capítulo ${ch.number}: ${ch.title}`,
        description: `No encontré cuadros claramente etiquetados para «${ch.title}».`,
        suggestedFix: 'Crea cuadros para este capítulo o etiqueta su secuencia en NEXO INFINITY.',
      });
    }
  }

  // 7. Compute per-scene breakdown & scores
  const sequenceMap = new Map<string, CanvasFrame[]>();
  for (const f of workingFrames) {
    const key = f.sequence || 'General';
    const list = sequenceMap.get(key) || [];
    list.push(f);
    sequenceMap.set(key, list);
  }

  const scenes: QualitySceneScore[] = Array.from(sequenceMap.entries()).map(([seq, list]) => {
    const sceneIssues = issues.filter((i) => i.sceneLabel === seq);
    const autoFixed = sceneIssues.filter((i) => i.severity === 'auto_fixed').length;
    const pendingDecision = sceneIssues.filter((i) => i.severity === 'needs_decision').length;
    const rawPenalty = pendingDecision * 14 + autoFixed * 2;
    const score = Math.max(0, Math.min(100, 100 - rawPenalty));
    const rhythm = computeVisualRhythm(list);
    return {
      sequence: seq,
      frameCount: list.length,
      durationSec: list.reduce((acc, f) => acc + (Number(f.durationSec) || 0), 0),
      score,
      issuesFound: sceneIssues.length,
      autoFixed,
      pendingDecision,
      approvedByUser: approvedSet.has(seq),
      shotsPerMinute: rhythm.shotsPerMinute,
      avgShotSec: rhythm.avgShotSec,
    };
  });

  const totalDurationSec = workingFrames.reduce((acc, f) => acc + (Number(f.durationSec) || 0), 0);
  const autoFixedCount = issues.filter((i) => i.severity === 'auto_fixed').length;
  const pendingCount = issues.filter((i) => i.severity === 'needs_decision').length;
  const globalPenalty = pendingCount * 8 + autoFixedCount * 1;
  const overallScore =
    scenes.length > 0
      ? Math.max(
          0,
          Math.min(
            100,
            Math.round(
              (scenes.reduce((acc, s) => acc + s.score, 0) / scenes.length) * 0.6 +
                Math.max(0, 100 - globalPenalty) * 0.4
            )
          )
        )
      : 0;

  const report: QualityReport = {
    id: uid('qrep'),
    checkedAt: now,
    overallScore,
    totalFrames: workingFrames.length,
    totalDurationSec,
    expectedDurationNote,
    issuesFound: issues.length,
    autoFixedCount,
    pendingCount,
    issues,
    scenes,
    // NEVER auto-approve! Daniel must review & approve delivery explicitly.
    approved: false,
    triggeredBy,
  };

  const updatedProject: NexoProject = {
    ...project,
    updatedAt: now,
    frames: workingFrames,
    qualityTotalEnabled: project.qualityTotalEnabled ?? true,
    qualityReport: report,
    approvedScenes: project.approvedScenes || [],
  };

  return { updatedProject, report };
}

export function approveQualityDelivery(project: NexoProject): NexoProject {
  const now = new Date().toISOString();
  const baseReport = project.qualityReport || runQualityLabAudit(project, { autoFix: false }).report;
  const allSequences = baseReport.scenes.map((s) => s.sequence);
  return {
    ...project,
    updatedAt: now,
    approvedScenes: Array.from(new Set([...(project.approvedScenes || []), ...allSequences])),
    qualityReport: {
      ...baseReport,
      approved: true,
      approvedAt: now,
      scenes: baseReport.scenes.map((s) => ({ ...s, approvedByUser: true })),
    },
  };
}

export function toggleSceneApproval(project: NexoProject, sequence: string): NexoProject {
  const current = new Set(project.approvedScenes || []);
  const nextApproved = !current.has(sequence);
  if (nextApproved) {
    current.add(sequence);
  } else {
    current.delete(sequence);
  }
  const approvedList = Array.from(current);
  const report = project.qualityReport
    ? {
        ...project.qualityReport,
        approved: nextApproved ? project.qualityReport.approved : false,
        scenes: project.qualityReport.scenes.map((s) =>
          s.sequence === sequence ? { ...s, approvedByUser: nextApproved } : s
        ),
      }
    : undefined;

  return {
    ...project,
    updatedAt: new Date().toISOString(),
    approvedScenes: approvedList,
    qualityReport: report,
  };
}
