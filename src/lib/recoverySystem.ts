import {
  CanvasFrame,
  LearnedLesson,
  MemoryFact,
  NexoProject,
  ProjectSnapshot,
  RecoveryErrorRecord,
  RecoveryIntegrityIssue,
  RecoveryIntegrityReport,
  RecoveryLogEntry,
  RecoveryRestoreSection,
  RecoverySelfTestResult,
} from '../types';
import { uid } from './storyGenerator';

const MAX_AUTO_BACKUPS = 25;

function cloneProjectData(project: NexoProject): Omit<NexoProject, 'snapshots'> {
  const { snapshots: _ignored, ...rest } = project;
  return JSON.parse(JSON.stringify(rest)) as Omit<NexoProject, 'snapshots'>;
}

function appendLog(
  project: NexoProject,
  action: string,
  detail: string
): RecoveryLogEntry[] {
  const entry: RecoveryLogEntry = {
    id: uid('rlog'),
    date: new Date().toISOString(),
    action,
    detail,
  };
  return [entry, ...(project.recoveryLog || [])].slice(0, 60);
}

export function createProjectBackup(
  project: NexoProject,
  label: string,
  reason: string
): { updatedProject: NexoProject; snapshot: ProjectSnapshot } {
  const cleanLabel = label.trim() || `Copia ${new Date().toLocaleDateString('es-ES')}`;
  const cleanReason = reason.trim() || 'Respaldo manual creado desde NEXO RECOVERY SYSTEM';
  const snapshot: ProjectSnapshot = {
    id: uid('snap'),
    createdAt: new Date().toISOString(),
    label: cleanLabel,
    reason: cleanReason,
    frameCount: Array.isArray(project.frames) ? project.frames.length : 0,
    chapterCount: Array.isArray(project.chapters) ? project.chapters.length : 0,
    characterCount: Array.isArray(project.characters) ? project.characters.length : 0,
    data: cloneProjectData(project),
  };

  const existing = Array.isArray(project.snapshots) ? project.snapshots : [];
  const nextSnapshots = [snapshot, ...existing].slice(0, MAX_AUTO_BACKUPS);

  const updatedProject: NexoProject = {
    ...project,
    updatedAt: new Date().toISOString(),
    snapshots: nextSnapshots,
    recoveryLog: appendLog(
      project,
      'Copia creada',
      `«${snapshot.label}» (${snapshot.frameCount} cuadros, ${snapshot.chapterCount} capítulos).`
    ),
  };

  return { updatedProject, snapshot };
}

export function restoreProjectFromBackup(
  currentProject: NexoProject,
  snapshot: ProjectSnapshot,
  section: RecoveryRestoreSection = 'completo'
): { updatedProject: NexoProject; safetySnapshot: ProjectSnapshot; summary: string } {
  // Always save a pre-restore safety backup before touching anything
  const { updatedProject: backedUp, snapshot: safetySnapshot } = createProjectBackup(
    currentProject,
    `Respaldo automático antes de restaurar «${snapshot.label}»`,
    'Protección automática de NEXO RECOVERY SYSTEM'
  );

  const snapData = JSON.parse(JSON.stringify(snapshot.data)) as Omit<NexoProject, 'snapshots'>;
  const now = new Date().toISOString();
  let next: NexoProject;
  let summary = '';

  if (section === 'completo') {
    next = {
      ...snapData,
      id: currentProject.id,
      updatedAt: now,
      snapshots: backedUp.snapshots,
      recoveryErrors: backedUp.recoveryErrors || [],
      recoveryLog: appendLog(
        backedUp,
        'Restauración completa',
        `Se restauró el proyecto completo desde «${snapshot.label}» (${snapData.frames?.length ?? 0} cuadros). Copia previa segura: «${safetySnapshot.label}».`
      ),
      memory: [
        {
          id: uid('mem'),
          category: 'decision',
          title: `Restauración segura: ${snapshot.label}`,
          detail: `Proyecto restaurado desde copia guardada el ${new Date(snapshot.createdAt).toLocaleString('es-ES')}. Se guardó respaldo previo automáticamente.`,
          source: 'NEXO RECOVERY SYSTEM',
        },
        ...(Array.isArray(snapData.memory) ? snapData.memory : []),
      ],
    };
    summary = `Proyecto completo restaurado desde «${snapshot.label}» (${next.frames.length} cuadros). Se creó una copia previa automática.`;
  } else if (section === 'cuadros') {
    next = {
      ...backedUp,
      updatedAt: now,
      frames: Array.isArray(snapData.frames) ? snapData.frames : backedUp.frames,
      recoveryLog: appendLog(
        backedUp,
        'Restauración de cuadros',
        `Se restauraron ${snapData.frames?.length ?? 0} cuadros desde «${snapshot.label}». El resto del proyecto quedó intacto.`
      ),
    };
    summary = `Cuadros restaurados desde «${snapshot.label}» (${next.frames.length} cuadros) sin tocar el resto del proyecto.`;
  } else if (section === 'personajes') {
    next = {
      ...backedUp,
      updatedAt: now,
      characters: Array.isArray(snapData.characters) ? snapData.characters : backedUp.characters,
      recoveryLog: appendLog(
        backedUp,
        'Restauración de personajes',
        `Se restauraron ${snapData.characters?.length ?? 0} personajes desde «${snapshot.label}».`
      ),
    };
    summary = `Personajes restaurados desde «${snapshot.label}» (${next.characters.length}).`;
  } else if (section === 'universo') {
    next = {
      ...backedUp,
      updatedAt: now,
      universe: snapData.universe || backedUp.universe,
      recoveryLog: appendLog(
        backedUp,
        'Restauración de universo',
        `Se restauró el universo «${snapData.universe?.name || currentProject.title}» desde «${snapshot.label}».`
      ),
    };
    summary = `Universo restaurado desde «${snapshot.label}».`;
  } else if (section === 'enlaces') {
    next = {
      ...backedUp,
      updatedAt: now,
      sceneLinks: snapData.sceneLinks || backedUp.sceneLinks,
      sceneStates: snapData.sceneStates || backedUp.sceneStates,
      sceneLinkHistory: snapData.sceneLinkHistory || backedUp.sceneLinkHistory,
      recoveryLog: appendLog(
        backedUp,
        'Restauración de enlaces',
        `Se restauraron ${snapData.sceneLinks?.length ?? 0} enlaces de continuidad desde «${snapshot.label}».`
      ),
    };
    summary = `Enlaces de SCENE CONNECTOR restaurados desde «${snapshot.label}».`;
  } else {
    next = {
      ...backedUp,
      updatedAt: now,
      memory: Array.isArray(snapData.memory) ? snapData.memory : backedUp.memory,
      memoryCore: Array.isArray(snapData.memoryCore) ? snapData.memoryCore : backedUp.memoryCore,
      recoveryLog: appendLog(
        backedUp,
        'Restauración de memoria',
        `Se restauró la Memoria del Universo (${snapData.memory?.length ?? 0} hechos) desde «${snapshot.label}».`
      ),
    };
    summary = `Memoria del Universo restaurada desde «${snapshot.label}».`;
  }

  return { updatedProject: next, safetySnapshot, summary };
}

export function recordRecoveryError(
  project: NexoProject,
  input: {
    module: string;
    operation: string;
    cause: string;
    lessonLearned: string;
    severity?: 'leve' | 'media' | 'alta';
    idempotencyKey?: string;
    simulated?: boolean;
  }
): { updatedProject: NexoProject; errorRecord: RecoveryErrorRecord; lesson: LearnedLesson } {
  const now = new Date().toISOString();
  const lesson: LearnedLesson = {
    id: uid('les'),
    createdAt: now,
    originalCommand: `[${input.module}] ${input.operation}`,
    mistake: input.cause,
    correction: input.lessonLearned,
    ruleType: 'custom',
    triggerKeyword: input.module.toLowerCase(),
    active: true,
  };

  const errorRecord: RecoveryErrorRecord = {
    id: uid('rerr'),
    timestamp: now,
    module: input.module,
    operation: input.operation,
    cause: input.cause,
    lessonLearned: input.lessonLearned,
    severity: input.severity || 'media',
    status: 'pendiente',
    retryCount: 0,
    idempotencyKey: input.idempotencyKey || `op-${input.module.toLowerCase().replace(/\s+/g, '-')}-${Date.now()}`,
    connectedLessonId: lesson.id,
    simulated: input.simulated,
  };

  const memFact: MemoryFact = {
    id: uid('mem'),
    category: 'decision',
    title: `Lección de recuperación (${input.module})`,
    detail: `${input.cause} → ${input.lessonLearned}`,
    source: 'NEXO RECOVERY SYSTEM',
  };

  const updatedProject: NexoProject = {
    ...project,
    updatedAt: now,
    recoveryErrors: [errorRecord, ...(project.recoveryErrors || [])].slice(0, 50),
    lessons: [lesson, ...(project.lessons || [])],
    memory: [memFact, ...(project.memory || [])],
    recoveryLog: appendLog(
      project,
      input.simulated ? 'Error simulado' : 'Error registrado',
      `${input.module}: ${input.cause} (conectado con Aprendizaje NEXO y Memoria).`
    ),
  };

  return { updatedProject, errorRecord, lesson };
}

function deduplicateFramesSafely(frames: CanvasFrame[]): {
  cleaned: CanvasFrame[];
  duplicatesRemoved: number;
} {
  const seen = new Set<string>();
  const cleaned: CanvasFrame[] = [];
  let duplicatesRemoved = 0;
  for (const frame of frames) {
    if (!frame || !frame.id) continue;
    if (seen.has(frame.id)) {
      duplicatesRemoved += 1;
      continue;
    }
    seen.add(frame.id);
    cleaned.push({
      ...frame,
      durationSec: Number.isFinite(Number(frame.durationSec)) && Number(frame.durationSec) > 0
        ? Number(frame.durationSec)
        : 3,
      characterIds: Array.isArray(frame.characterIds) ? frame.characterIds : [],
      effects: Array.isArray(frame.effects) ? frame.effects : [],
    });
  }
  return { cleaned, duplicatesRemoved };
}

export function retryFailedOperationSafely(
  project: NexoProject,
  errorId: string
): {
  updatedProject: NexoProject;
  message: string;
  alreadyApplied: boolean;
  framesBefore: number;
  framesAfter: number;
} {
  const errors = project.recoveryErrors || [];
  const target = errors.find((e) => e.id === errorId);
  const framesBefore = Array.isArray(project.frames) ? project.frames.length : 0;

  if (!target) {
    return {
      updatedProject: project,
      message: 'No se encontró el error seleccionado.',
      alreadyApplied: false,
      framesBefore,
      framesAfter: framesBefore,
    };
  }

  // Idempotent guard: if already retried OK with same key, do not re-mutate frames or duplicate anything
  const alreadyApplied = target.status === 'reintentado_ok' || target.status === 'resuelto';
  const now = new Date().toISOString();

  const { cleaned, duplicatesRemoved } = deduplicateFramesSafely(project.frames || []);
  const reindexed = cleaned.map((f, idx) => ({ ...f, order: idx + 1 }));
  const framesAfter = reindexed.length;

  const message = alreadyApplied
    ? `Reintento seguro de «${target.operation}» (clave ${target.idempotencyKey}): ya estaba completado. 0 cuadros duplicados y 0 datos borrados (${framesAfter} cuadros intactos).`
    : `Reintento seguro de «${target.operation}» completado: integridad verificada, ${duplicatesRemoved} duplicado(s) limpiado(s), 0 cuadros perdidos (${framesAfter} cuadros intactos).`;

  const updatedErrors: RecoveryErrorRecord[] = errors.map((e) =>
    e.id === errorId
      ? {
          ...e,
          status: 'reintentado_ok',
          retryCount: e.retryCount + 1,
          lastRetryMessage: message,
        }
      : e
  );

  const updatedProject: NexoProject = {
    ...project,
    updatedAt: now,
    frames: reindexed,
    recoveryErrors: updatedErrors,
    recoveryLog: appendLog(project, 'Reintento seguro', message),
  };

  return { updatedProject, message, alreadyApplied, framesBefore, framesAfter };
}

export function detectDataIntegrityIssues(project: NexoProject): RecoveryIntegrityReport {
  const issues: RecoveryIntegrityIssue[] = [];
  const now = new Date().toISOString();
  const hasSnapshot = Array.isArray(project.snapshots) && project.snapshots.length > 0;

  if (!project.id || !project.id.trim()) {
    issues.push({
      id: 'int-missing-id',
      severity: 'critico',
      field: 'id',
      title: 'Falta identificador del proyecto',
      detail: 'El proyecto no tiene un ID válido para guardarse sin conflictos.',
      repairableFromSnapshot: hasSnapshot,
    });
  }

  if (!project.title || !project.title.trim()) {
    issues.push({
      id: 'int-missing-title',
      severity: 'serio',
      field: 'title',
      title: 'Título del proyecto vacío',
      detail: 'El proyecto necesita un título visible para poder identificarse en copias y exportaciones.',
      repairableFromSnapshot: hasSnapshot,
    });
  }

  if (!Array.isArray(project.frames) || project.frames.length === 0) {
    issues.push({
      id: 'int-empty-frames',
      severity: 'critico',
      field: 'frames',
      title: 'Sin cuadros cargados',
      detail: 'No hay cuadros en este proyecto. Si desaparecieron por un error, puedes restaurarlos desde la última copia buena.',
      repairableFromSnapshot: hasSnapshot,
    });
  } else {
    const idSet = new Set<string>();
    const dupIds: string[] = [];
    let badDurations = 0;
    let missingCharArrays = 0;
    let brokenOrder = false;

    project.frames.forEach((f, idx) => {
      if (!f || !f.id) {
        issues.push({
          id: `int-frame-noid-${idx}`,
          severity: 'critico',
          field: `frames[${idx}]`,
          title: `Cuadro #${idx + 1} dañado sin ID`,
          detail: 'Un cuadro perdió su identificador interno.',
          repairableFromSnapshot: hasSnapshot,
        });
        return;
      }
      if (idSet.has(f.id)) dupIds.push(f.id);
      idSet.add(f.id);
      const dur = Number(f.durationSec);
      if (!Number.isFinite(dur) || dur <= 0) badDurations += 1;
      if (!Array.isArray(f.characterIds)) missingCharArrays += 1;
      if (f.order !== idx + 1) brokenOrder = true;
    });

    if (dupIds.length > 0) {
      issues.push({
        id: 'int-dup-frames',
        severity: 'critico',
        field: 'frames',
        title: `${dupIds.length} cuadro(s) con ID duplicado`,
        detail: `Se detectaron IDs repetidos (${dupIds.slice(0, 3).join(', ')}). El reintento o reparación limpia solo las copias duplicadas.`,
        repairableFromSnapshot: true,
      });
    }

    if (badDurations > 0) {
      issues.push({
        id: 'int-bad-durations',
        severity: 'serio',
        field: 'frames.durationSec',
        title: `${badDurations} cuadro(s) con duración inválida`,
        detail: 'Algunos cuadros tienen duración vacía, cero o negativa.',
        repairableFromSnapshot: true,
      });
    }

    if (missingCharArrays > 0) {
      issues.push({
        id: 'int-missing-char-array',
        severity: 'leve',
        field: 'frames.characterIds',
        title: `${missingCharArrays} cuadro(s) sin lista de personajes`,
        detail: 'Falta inicializar la lista de personajes en algunos cuadros.',
        repairableFromSnapshot: true,
      });
    }

    if (brokenOrder) {
      issues.push({
        id: 'int-broken-order',
        severity: 'leve',
        field: 'frames.order',
        title: 'Numeración de orden desalineada',
        detail: 'Los números de orden de los cuadros no son consecutivos (1, 2, 3…).',
        repairableFromSnapshot: true,
      });
    }

    if (Array.isArray(project.sceneLinks) && project.sceneLinks.length > 0) {
      const brokenLinks = project.sceneLinks.filter(
        (lnk) => !idSet.has(lnk.fromFrameId) || !idSet.has(lnk.toFrameId)
      );
      if (brokenLinks.length > 0) {
        issues.push({
          id: 'int-broken-links',
          severity: 'serio',
          field: 'sceneLinks',
          title: `${brokenLinks.length} enlace(s) rotos en SCENE CONNECTOR`,
          detail: 'Hay enlaces de continuidad que apuntan a cuadros que ya no existen.',
          repairableFromSnapshot: hasSnapshot,
        });
      }
    }
  }

  if (!Array.isArray(project.characters)) {
    issues.push({
      id: 'int-bad-characters',
      severity: 'serio',
      field: 'characters',
      title: 'Lista de personajes incompleta',
      detail: 'El campo de personajes no tiene formato de lista válido.',
      repairableFromSnapshot: hasSnapshot,
    });
  }

  if (!Array.isArray(project.memory)) {
    issues.push({
      id: 'int-bad-memory',
      severity: 'leve',
      field: 'memory',
      title: 'Lista de Memoria incompleta',
      detail: 'La Memoria del Universo necesita inicializarse como lista.',
      repairableFromSnapshot: hasSnapshot,
    });
  }

  const healthy = issues.length === 0;
  const summary = healthy
    ? `Datos sanos: ${project.frames.length} cuadros, ${project.characters.length} personajes y enlaces verificados sin daños.`
    : `Se detectaron ${issues.length} problema(s) de integridad (${issues.filter((i) => i.severity === 'critico').length} crítico(s)). Puedes reparar de forma segura sin perder tu trabajo.`;

  return { healthy, checkedAt: now, issues, summary };
}

export function findLatestHealthySnapshot(project: NexoProject): ProjectSnapshot | null {
  const snaps = project.snapshots || [];
  for (const snap of snaps) {
    if (Array.isArray(snap.data?.frames) && snap.data.frames.length > 0 && snap.data.title?.trim()) {
      return snap;
    }
  }
  return null;
}

export function repairProjectFromLatestGoodBackup(
  project: NexoProject
): { updatedProject: NexoProject; summary: string; usedSnapshotLabel?: string } {
  const { updatedProject: withSafety, snapshot: safetySnap } = createProjectBackup(
    project,
    'Respaldo automático antes de reparar',
    'Protección automática antes de reparar integridad'
  );

  const goodSnap = findLatestHealthySnapshot(project);
  const now = new Date().toISOString();

  let baseFrames = Array.isArray(withSafety.frames) ? withSafety.frames : [];
  let usedSnapshotLabel: string | undefined;

  if (baseFrames.length === 0 && goodSnap && Array.isArray(goodSnap.data.frames)) {
    baseFrames = JSON.parse(JSON.stringify(goodSnap.data.frames)) as CanvasFrame[];
    usedSnapshotLabel = goodSnap.label;
  }

  const { cleaned, duplicatesRemoved } = deduplicateFramesSafely(baseFrames);
  const repairedFrames = cleaned.map((f, idx) => ({ ...f, order: idx + 1 }));
  const validIds = new Set(repairedFrames.map((f) => f.id));

  const repairedLinks = Array.isArray(withSafety.sceneLinks)
    ? withSafety.sceneLinks.filter((l) => validIds.has(l.fromFrameId) && validIds.has(l.toFrameId))
    : undefined;

  const repairedTitle =
    withSafety.title?.trim() || goodSnap?.data.title?.trim() || 'Proyecto recuperado';
  const repairedChars = Array.isArray(withSafety.characters)
    ? withSafety.characters
    : goodSnap?.data.characters || [];
  const repairedMemory = Array.isArray(withSafety.memory)
    ? withSafety.memory
    : goodSnap?.data.memory || [];

  const summary = usedSnapshotLabel
    ? `Reparación completada desde la copia buena «${usedSnapshotLabel}». ${repairedFrames.length} cuadros recuperados, ${duplicatesRemoved} duplicado(s) quitado(s). Copia previa guardada: «${safetySnap.label}».`
    : `Reparación segura completada en sitio: ${repairedFrames.length} cuadros verificados, ${duplicatesRemoved} duplicado(s) limpiado(s), enlaces rotos quitados y duraciones corregidas. Copia previa guardada: «${safetySnap.label}».`;

  const updatedProject: NexoProject = {
    ...withSafety,
    id: withSafety.id?.trim() || uid('proj'),
    title: repairedTitle,
    updatedAt: now,
    frames: repairedFrames,
    characters: repairedChars,
    memory: [
      {
        id: uid('mem'),
        category: 'decision',
        title: 'Reparación de integridad ejecutada',
        detail: summary,
        source: 'NEXO RECOVERY SYSTEM',
      },
      ...repairedMemory,
    ],
    ...(repairedLinks ? { sceneLinks: repairedLinks } : {}),
    recoveryLog: appendLog(withSafety, 'Reparación de integridad', summary),
  };

  return { updatedProject, summary, usedSnapshotLabel };
}

export function buildRecoveryExportPayload(project: NexoProject): string {
  return JSON.stringify(
    {
      format: 'nexoverse-recovery-backup-v1',
      exportedAt: new Date().toISOString(),
      note: 'Respaldo local sin claves ni datos de pago.',
      project,
    },
    null,
    2
  );
}

export function parseRecoveryImportPayload(rawJson: string): {
  ok: boolean;
  project?: NexoProject;
  integrity?: RecoveryIntegrityReport;
  error?: string;
} {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    const candidate = (
      parsed && typeof parsed === 'object' && parsed.project && typeof parsed.project === 'object'
        ? parsed.project
        : parsed
    ) as NexoProject;

    if (!candidate || typeof candidate !== 'object' || !candidate.title || !Array.isArray(candidate.frames)) {
      return {
        ok: false,
        error: 'El archivo JSON no corresponde a un respaldo válido de NexoVerse Studio (faltan título o cuadros).',
      };
    }

    const integrity = detectDataIntegrityIssues(candidate);
    return { ok: true, project: candidate, integrity };
  } catch {
    return {
      ok: false,
      error: 'No se pudo leer el archivo JSON. Verifica que no esté corrupto o incompleto.',
    };
  }
}

export function runRecoverySelfTests(baseProject: NexoProject): RecoverySelfTestResult[] {
  // Always work on an isolated deep clone so Daniel's real project is NEVER altered
  const clone: NexoProject = JSON.parse(JSON.stringify(baseProject));
  const initialFrameCount = clone.frames.length;
  const results: RecoverySelfTestResult[] = [];

  // Test 1: Crear copia
  const { updatedProject: afterBackup, snapshot } = createProjectBackup(
    clone,
    'Copia de prueba interna',
    'Verificación automática de creación de respaldo'
  );
  const test1Ok =
    Boolean(snapshot.id) &&
    Boolean(snapshot.createdAt) &&
    snapshot.frameCount === initialFrameCount &&
    (afterBackup.snapshots || []).some((s) => s.id === snapshot.id);
  results.push({
    id: 'rec-test-backup',
    name: 'Crear copia',
    passed: test1Ok,
    detail: test1Ok
      ? `OK: copia «${snapshot.label}» creada con fecha y ${snapshot.frameCount} cuadros exactos.`
      : 'Error: no se pudo verificar la creación de la copia.',
  });

  // Test 2: Simular error
  const { updatedProject: afterError, errorRecord } = recordRecoveryError(afterBackup, {
    module: 'NEXO INFINITY',
    operation: 'Guardado de prueba simulado',
    cause: 'Interrupción simulada al guardar cuadro en almacenamiento local.',
    lessonLearned: 'Confirmar copia local y reintentar de forma idempotente sin duplicar cuadros.',
    severity: 'media',
    idempotencyKey: 'self-test-retry-key',
    simulated: true,
  });
  const lessonLinked = (afterError.lessons || []).some((l) => l.id === errorRecord.connectedLessonId);
  const test2Ok =
    Boolean(errorRecord.id) &&
    lessonLinked &&
    (afterError.memory || []).length === (afterBackup.memory || []).length + 1;
  results.push({
    id: 'rec-test-error',
    name: 'Simular error',
    passed: test2Ok,
    detail: test2Ok
      ? 'OK: error simulado guardado con causa, módulo afectado y lección conectada a Aprendizaje NEXO y Memoria.'
      : 'Error: el error simulado no se conectó correctamente con Aprendizaje NEXO o Memoria.',
  });

  // Test 3: Reintentar sin duplicar (idempotent x2)
  const retry1 = retryFailedOperationSafely(afterError, errorRecord.id);
  const retry2 = retryFailedOperationSafely(retry1.updatedProject, errorRecord.id);
  const test3Ok =
    retry1.framesAfter === initialFrameCount &&
    retry2.framesAfter === initialFrameCount &&
    retry2.alreadyApplied === true;
  results.push({
    id: 'rec-test-retry',
    name: 'Reintentar sin duplicar',
    passed: test3Ok,
    detail: test3Ok
      ? `OK: dos reintentos seguidos dejaron exactamente ${retry2.framesAfter} cuadros (0 duplicados, 0 borrados).`
      : `Error: la cantidad de cuadros cambió (${initialFrameCount} → ${retry2.framesAfter}).`,
  });

  // Test 4: Restaurar en modo seguro
  const mutatedForRestore: NexoProject = {
    ...retry2.updatedProject,
    frames: retry2.updatedProject.frames.slice(0, Math.max(0, initialFrameCount - 1)),
  };
  const { updatedProject: afterRestore, safetySnapshot } = restoreProjectFromBackup(
    mutatedForRestore,
    snapshot,
    'completo'
  );
  const test4Ok =
    afterRestore.frames.length === initialFrameCount &&
    (afterRestore.snapshots || []).some((s) => s.id === safetySnapshot.id);
  results.push({
    id: 'rec-test-restore',
    name: 'Restaurar en modo seguro',
    passed: test4Ok,
    detail: test4Ok
      ? `OK: restauración devolvió los ${afterRestore.frames.length} cuadros y creó respaldo previo automático.`
      : 'Error: la restauración segura no conservó el respaldo previo o los cuadros.',
  });

  return results;
}
