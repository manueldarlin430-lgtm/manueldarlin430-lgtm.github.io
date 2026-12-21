import {
  NavSection,
  NexoProject,
  ProductionChapterProgress,
  ProductionManagerSelfTestResult,
  ProductionManagerTask,
  ProductionTaskArea,
  ProductionTaskStatus,
} from '../types';
import { analyzeSceneConnections } from './sceneConnector';

export const TASK_AREA_META: Record<
  ProductionTaskArea,
  { label: string; targetSection: NavSection }
> = {
  guion: { label: 'Guion', targetSection: 'biblia' },
  imagen: { label: 'Imagen', targetSection: 'lienzo' },
  continuidad: { label: 'Continuidad', targetSection: 'conexiones' },
  voz: { label: 'Voz', targetSection: 'audio' },
  musica: { label: 'Música', targetSection: 'audio' },
  subtitulos: { label: 'Subtítulos', targetSection: 'cinema' },
  calidad: { label: 'Calidad', targetSection: 'calidad' },
};

export const TASK_STATUS_META: Record<
  ProductionTaskStatus,
  { label: string; badgeClass: string }
> = {
  pendiente: {
    label: 'Pendiente',
    badgeClass: 'border-[#EAB44A]/45 bg-[#EAB44A]/14 text-[#FDE6A8]',
  },
  en_curso: {
    label: 'En curso',
    badgeClass: 'border-sky-300/45 bg-sky-500/16 text-[#BAE6FD]',
  },
  listo: {
    label: 'Listo',
    badgeClass: 'border-[#34A876]/50 bg-[#34A876]/16 text-[#7BE0B2]',
  },
  revisar: {
    label: 'Revisar',
    badgeClass: 'border-[#E05263]/55 bg-[#E05263]/16 text-[#FCA5A5]',
  },
};

export function makeTaskId(frameId: string, area: ProductionTaskArea): string {
  return `${frameId}::${area}`;
}

export function buildProductionTasks(project: NexoProject): ProductionManagerTask[] {
  const overrides = project.productionTaskStatuses || {};
  const continuity = analyzeSceneConnections(project);
  const issuesByFrame = new Map<string, string>();
  for (const iss of continuity.issues) {
    if (!issuesByFrame.has(iss.toFrameId)) {
      issuesByFrame.set(iss.toFrameId, `SCENE CONNECTOR: ${iss.title}`);
    }
  }

  const qualityIssuesByFrame = new Map<string, string>();
  for (const qi of project.qualityReport?.issues || []) {
    if (qi.frameId && qi.severity === 'needs_decision') {
      qualityIssuesByFrame.set(qi.frameId, `QUALITY LAB: ${qi.description}`);
    }
  }

  const sortedFrames = [...(project.frames || [])].sort((a, b) => a.order - b.order);
  const tasks: ProductionManagerTask[] = [];

  for (const frame of sortedFrames) {
    const seq = frame.sequence || 'General';
    const frameAudio = project.frameAudioPresets?.[frame.id];

    const pushTask = (
      area: ProductionTaskArea,
      inferredStatus: ProductionTaskStatus,
      blockerReason?: string
    ) => {
      const id = makeTaskId(frame.id, area);
      const status = overrides[id] ?? inferredStatus;
      const effectiveBlocker = status === 'listo' ? undefined : blockerReason;
      const priority: 1 | 2 | 3 =
        status === 'revisar' || effectiveBlocker
          ? 1
          : status === 'pendiente'
            ? 2
            : 3;

      tasks.push({
        id,
        frameId: frame.id,
        frameOrder: frame.order,
        frameTitle: frame.title,
        sequence: seq,
        area,
        areaLabel: TASK_AREA_META[area].label,
        status,
        priority,
        blockerReason: effectiveBlocker,
        targetSection: TASK_AREA_META[area].targetSection,
      });
    };

    // 1. Guion
    const hasScript = Boolean(frame.dialogue?.trim() || frame.narration?.trim());
    pushTask(
      'guion',
      hasScript ? 'listo' : 'pendiente',
      hasScript ? undefined : 'Sin diálogo ni narración en este cuadro'
    );

    // 2. Imagen
    const hasImage = Boolean(frame.imageUrl?.trim());
    pushTask(
      'imagen',
      hasImage ? 'listo' : 'pendiente',
      hasImage ? undefined : 'Imagen visual aún no generada o cargada en INFINITY'
    );

    // 3. Continuidad (SCENE CONNECTOR)
    const contIssue = issuesByFrame.get(frame.id);
    pushTask('continuidad', contIssue ? 'revisar' : 'listo', contIssue);

    // 4. Voz (AUDIO DIRECTOR)
    const hasAssignedPreset = Boolean(frameAudio?.voicePresetId);
    const speakerLow = (frame.speaker || '').toLowerCase();
    const matchedChar = (project.characters || []).find((c) =>
      speakerLow.includes(c.name.toLowerCase())
    );
    const hasCharPreset = matchedChar ? Boolean(project.characterVoiceSettings?.[matchedChar.id]?.presetId) : false;
    const hasTextVoice = Boolean(frame.voice?.trim()) && !frame.voice.toLowerCase().includes('sin asignar');
    const voiceOk = hasAssignedPreset || hasCharPreset || hasTextVoice;
    pushTask(
      'voz',
      voiceOk ? 'listo' : 'pendiente',
      voiceOk ? undefined : 'Sin voz asignada en AUDIO DIRECTOR'
    );

    // 5. Música
    const hasMusic = Boolean(frameAudio?.musicMood || frame.music?.trim());
    pushTask('musica', hasMusic ? 'listo' : 'pendiente', hasMusic ? undefined : 'Sin música asignada');

    // 6. Subtítulos
    const hasSubs = Boolean(frame.subtitles?.trim());
    pushTask('subtitulos', hasSubs ? 'listo' : 'pendiente', hasSubs ? undefined : 'Subtítulo vacío');

    // 7. Calidad (QUALITY LAB)
    const qIssue = qualityIssuesByFrame.get(frame.id);
    const qStatus: ProductionTaskStatus = qIssue
      ? 'revisar'
      : project.qualityReport?.approved
        ? 'listo'
        : 'pendiente';
    pushTask('calidad', qStatus, qIssue);
  }

  // Approved suggestions from NEXO VIRTUAL SCREENING LAB
  for (const st of project.screeningTasks || []) {
    const id = `screening-${st.suggestionId}`;
    const status = overrides[id] ?? 'pendiente';
    const effectiveBlocker = status === 'listo' ? undefined : `Screening Lab (aprobada): ${st.title}`;
    tasks.push({
      id,
      frameId: st.frameId,
      frameOrder: st.frameOrder,
      frameTitle: st.frameTitle,
      sequence: st.sequence,
      area: 'calidad',
      areaLabel: 'Screening Lab',
      status,
      priority: status === 'listo' ? 3 : 1,
      blockerReason: effectiveBlocker,
      targetSection: st.targetSection,
    });
  }

  // Order by priority (1 first), then frame order
  return tasks.sort((a, b) => a.priority - b.priority || a.frameOrder - b.frameOrder);
}

export function computeChapterProgress(tasks: ProductionManagerTask[]): ProductionChapterProgress[] {
  const bySeq = new Map<string, ProductionManagerTask[]>();
  for (const t of tasks) {
    const arr = bySeq.get(t.sequence) || [];
    arr.push(t);
    bySeq.set(t.sequence, arr);
  }

  return Array.from(bySeq.entries()).map(([sequence, list]) => {
    const doneTasks = list.filter((t) => t.status === 'listo').length;
    const inProgressTasks = list.filter((t) => t.status === 'en_curso').length;
    const pendingTasks = list.filter((t) => t.status === 'pendiente').length;
    const reviewTasks = list.filter((t) => t.status === 'revisar').length;
    const blockerCount = list.filter((t) => Boolean(t.blockerReason)).length;
    const totalTasks = list.length;
    const pct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;

    return {
      sequence,
      totalTasks,
      doneTasks,
      inProgressTasks,
      pendingTasks,
      reviewTasks,
      blockerCount,
      pct,
    };
  });
}

export interface MissingSummary {
  total: number;
  done: number;
  inProgress: number;
  pending: number;
  review: number;
  blockers: number;
  overallPct: number;
  byArea: { area: ProductionTaskArea; label: string; remaining: number; blockers: number }[];
}

export function computeWhatIsMissing(tasks: ProductionManagerTask[]): MissingSummary {
  const total = tasks.length;
  const done = tasks.filter((t) => t.status === 'listo').length;
  const inProgress = tasks.filter((t) => t.status === 'en_curso').length;
  const pending = tasks.filter((t) => t.status === 'pendiente').length;
  const review = tasks.filter((t) => t.status === 'revisar').length;
  const blockers = tasks.filter((t) => Boolean(t.blockerReason)).length;
  const overallPct = total > 0 ? Math.round((done / total) * 100) : 0;

  const areas: ProductionTaskArea[] = [
    'guion',
    'imagen',
    'continuidad',
    'voz',
    'musica',
    'subtitulos',
    'calidad',
  ];
  const byArea = areas.map((area) => {
    const areaTasks = tasks.filter((t) => t.area === area);
    return {
      area,
      label: TASK_AREA_META[area].label,
      remaining: areaTasks.filter((t) => t.status !== 'listo').length,
      blockers: areaTasks.filter((t) => Boolean(t.blockerReason)).length,
    };
  });

  return { total, done, inProgress, pending, review, blockers, overallPct, byArea };
}

export function updateProductionTaskStatus(
  project: NexoProject,
  taskId: string,
  status: ProductionTaskStatus
): NexoProject {
  return {
    ...project,
    updatedAt: new Date().toISOString(),
    productionTaskStatuses: {
      ...(project.productionTaskStatuses || {}),
      [taskId]: status,
    },
  };
}

export function runProductionManagerSelfTests(
  baseProject: NexoProject
): ProductionManagerSelfTestResult[] {
  const clone: NexoProject = JSON.parse(JSON.stringify(baseProject));
  const results: ProductionManagerSelfTestResult[] = [];

  // Test 1: Queue built strictly from real project data
  const tasks = buildProductionTasks(clone);
  const expectedCount = clone.frames.length * 7;
  const t1Ok = tasks.length === expectedCount && expectedCount > 0;
  results.push({
    id: 'pm-test-queue',
    name: 'Cola generada desde datos reales',
    passed: t1Ok,
    detail: t1Ok
      ? `OK: ${tasks.length} tareas reales generadas (${clone.frames.length} cuadros × 7 áreas).`
      : `Error: se esperaban ${expectedCount} tareas y se obtuvieron ${tasks.length}.`,
  });

  // Test 2: One-tap status change persists in project state
  const target = tasks[0];
  let t2Ok = false;
  if (target) {
    const nextStatus: ProductionTaskStatus = target.status === 'listo' ? 'en_curso' : 'listo';
    const updated = updateProductionTaskStatus(clone, target.id, nextStatus);
    const rebuilt = buildProductionTasks(updated);
    const found = rebuilt.find((x) => x.id === target.id);
    t2Ok =
      updated.productionTaskStatuses?.[target.id] === nextStatus &&
      found?.status === nextStatus;
  }
  results.push({
    id: 'pm-test-status',
    name: 'Cambio de estado con un toque',
    passed: t2Ok,
    detail: t2Ok
      ? 'OK: el cambio de estado se guardó en el proyecto y se conserva al recalcular.'
      : 'Error: no se reflejó el cambio de estado.',
  });

  // Test 3: Real blocker detection (e.g. missing voice in AUDIO DIRECTOR)
  const testNoVoice: NexoProject = {
    ...clone,
    frameAudioPresets: {},
    characterVoiceSettings: {},
    frames: clone.frames.map((f, idx) => (idx === 0 ? { ...f, voice: 'Sin asignar' } : f)),
  };
  const noVoiceTasks = buildProductionTasks(testNoVoice);
  const voiceBlocker = noVoiceTasks.find(
    (t) => t.frameId === testNoVoice.frames[0]?.id && t.area === 'voz'
  );
  const t3Ok = Boolean(voiceBlocker?.blockerReason);
  results.push({
    id: 'pm-test-blockers',
    name: 'Detección real de bloqueos',
    passed: t3Ok,
    detail: t3Ok
      ? `OK: detectó bloqueo real («${voiceBlocker?.blockerReason}»).`
      : 'Error: no detectó el cuadro sin voz asignada.',
  });

  // Test 4: Honest "what is missing" math
  const summary = computeWhatIsMissing(tasks);
  const sumCheck = summary.done + summary.inProgress + summary.pending + summary.review;
  const t4Ok = sumCheck === summary.total && summary.overallPct >= 0 && summary.overallPct <= 100;
  results.push({
    id: 'pm-test-missing',
    name: 'Cálculo honesto de qué falta',
    passed: t4Ok,
    detail: t4Ok
      ? `OK: ${summary.done}/${summary.total} listas (${summary.overallPct}% real), ${summary.blockers} bloqueo(s).`
      : 'Error: los totales de progreso no coinciden.',
  });

  return results;
}
