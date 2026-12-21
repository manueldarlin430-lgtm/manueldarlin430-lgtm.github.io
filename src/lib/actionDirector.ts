import {
  ActionBeat,
  ActionChoreography,
  ActionMoveType,
  CanvasFrame,
  CinemaMotionType,
  CinemaTransitionType,
  NexoProject,
  SpatialPosition,
  VisualRhythmMetrics,
} from '../types';
import { EFFECTS_LIBRARY, StudioEffect, getEffectById } from '../data/effectsLibrary';
import { applyCharacterLockToPrompt } from '../data/exampleProject';
import { getEffectLicense } from './advancedStudio';
import { uid } from './storyGenerator';

export const ACTION_MOVE_LABELS: Record<ActionMoveType, string> = {
  golpe: 'Golpe',
  esquiva: 'Esquiva',
  bloqueo: 'Bloqueo',
  patada: 'Patada',
  salto: 'Salto',
  persecucion: 'Persecución',
  agarre: 'Agarre',
  caida: 'Caída',
  desarme: 'Desarme',
  desplazamiento: 'Desplazamiento',
};

export const SPATIAL_POSITION_LABELS: Record<SpatialPosition, string> = {
  izquierda: 'Izquierda',
  centro: 'Centro',
  derecha: 'Derecha',
  fondo: 'Fondo',
  primer_plano: 'Primer plano',
};

export const SHOT_TYPE_CYCLE = [
  'Plano general',
  'Plano medio',
  'Primer plano',
  'Plano detalle',
];

export const MOTION_CYCLE: CinemaMotionType[] = [
  'zoom_in',
  'paneo_der',
  'zoom_out',
  'paneo_izq',
];

export const TRANSITION_CYCLE: CinemaTransitionType[] = [
  'barrido',
  'zoom',
  'corte',
  'fundido',
];

/* -------------------------------------------------------------------------- */
/* LICENSED EFFECTS & AUDIO ONLY                                              */
/* -------------------------------------------------------------------------- */

export function isKnownAllowedLicense(effect: StudioEffect): boolean {
  const info = getEffectLicense(effect);
  return info.license !== 'desconocida' && info.commercialAllowed;
}

export function getLicensedActionEffects(): StudioEffect[] {
  return EFFECTS_LIBRARY.filter(
    (e) =>
      isKnownAllowedLicense(e) &&
      (e.category === 'transiciones' || e.category === 'camara' || e.category === 'particulas')
  );
}

export function getLicensedAudioEffects(): StudioEffect[] {
  return EFFECTS_LIBRARY.filter((e) => isKnownAllowedLicense(e) && e.category === 'audio');
}

/* -------------------------------------------------------------------------- */
/* SPATIAL TELEPORTATION DETECTOR                                             */
/* -------------------------------------------------------------------------- */

export interface TeleportWarning {
  id: string;
  entityName: string;
  fromBeat: number;
  toBeat: number;
  fromPos: SpatialPosition;
  toPos: SpatialPosition;
  detail: string;
}

const TRANSITION_MOVES = new Set<ActionMoveType>(['salto', 'persecucion', 'desplazamiento', 'caida']);

function isAbruptJump(a: SpatialPosition, b: SpatialPosition): boolean {
  if (a === b) return false;
  if ((a === 'izquierda' && b === 'derecha') || (a === 'derecha' && b === 'izquierda')) return true;
  if ((a === 'fondo' && b === 'primer_plano') || (a === 'primer_plano' && b === 'fondo')) return true;
  return false;
}

export function detectTeleportations(beats: ActionBeat[]): TeleportWarning[] {
  const warnings: TeleportWarning[] = [];
  const sorted = [...beats].sort((a, b) => a.order - b.order);

  for (let i = 1; i < sorted.length; i++) {
    const prev = sorted[i - 1];
    const curr = sorted[i];
    if (TRANSITION_MOVES.has(curr.moveType)) continue;

    for (const currPos of curr.positions || []) {
      const prevPos = (prev.positions || []).find(
        (p) => p.entityName.trim().toLowerCase() === currPos.entityName.trim().toLowerCase()
      );
      if (!prevPos) continue;
      if (isAbruptJump(prevPos.position, currPos.position)) {
        warnings.push({
          id: `tp-${prev.id}-${curr.id}-${currPos.entityName}`,
          entityName: currPos.entityName,
          fromBeat: prev.order,
          toBeat: curr.order,
          fromPos: prevPos.position,
          toPos: currPos.position,
          detail: `${currPos.entityName} salta de «${SPATIAL_POSITION_LABELS[prevPos.position]}» (acción #${prev.order}) a «${SPATIAL_POSITION_LABELS[currPos.position]}» (acción #${curr.order}) sin un movimiento de desplazamiento, salto o persecución.`,
        });
      }
    }
  }
  return warnings;
}

/* -------------------------------------------------------------------------- */
/* VISUAL RHYTHM RULE (2–3 SECONDS PER SHOT, VARIED FRAMINGS)                 */
/* -------------------------------------------------------------------------- */

function classifyShotBucket(shotType: string): string {
  const s = (shotType || '').toLowerCase();
  if (s.includes('detalle') || s.includes('extremo')) return 'detalle';
  if (s.includes('primer')) return 'primer_plano';
  if (s.includes('general') || s.includes('aéreo') || s.includes('aereo') || s.includes('panorám')) {
    return 'general';
  }
  return 'medio';
}

export function computeVisualRhythm(frames: CanvasFrame[]): VisualRhythmMetrics {
  if (!frames || frames.length === 0) {
    return {
      totalFrames: 0,
      totalDurationSec: 0,
      shotsPerMinute: 0,
      avgShotSec: 0,
      varietyCount: 0,
      staticLongCount: 0,
      meetsRule: false,
      statusLabel: 'Sin planos todavía',
    };
  }

  const totalDurationSec = frames.reduce(
    (sum, f) => sum + Math.max(1, Number(f.durationSec) || 0),
    0
  );
  const shotsPerMinute =
    totalDurationSec > 0 ? Math.round((frames.length / totalDurationSec) * 600) / 10 : 0;
  const avgShotSec = Math.round((totalDurationSec / frames.length) * 10) / 10;

  const buckets = new Set(frames.map((f) => classifyShotBucket(f.shotType)));
  const varietyCount = buckets.size;
  const staticLongCount = frames.filter((f) => (Number(f.durationSec) || 0) > 3).length;

  const meetsRule = staticLongCount === 0 && avgShotSec <= 3 && (frames.length < 3 || varietyCount >= 2);
  let statusLabel = 'Ritmo ágil (cumple 2–3 s)';
  if (staticLongCount > 0) {
    statusLabel = `${staticLongCount} toma(s) larga(s) (>3 s)`;
  } else if (frames.length >= 3 && varietyCount < 2) {
    statusLabel = 'Poca variedad de planos';
  }

  return {
    totalFrames: frames.length,
    totalDurationSec,
    shotsPerMinute,
    avgShotSec,
    varietyCount,
    staticLongCount,
    meetsRule,
    statusLabel,
  };
}

/**
 * Splits a duration > 3 into integer chunks of 2 or 3 seconds summing EXACTLY to total.
 * Example: 6 -> [3, 3], 5 -> [3, 2], 7 -> [3, 2, 2], 4 -> [2, 2], 10 -> [3, 3, 2, 2].
 */
export function splitDurationIntoRhythmChunks(totalSec: number): number[] {
  const n = Math.max(1, Math.round(totalSec));
  if (n <= 3) return [n];
  const chunks: number[] = [];
  let rem = n;
  while (rem > 0) {
    if (rem === 4) {
      chunks.push(2, 2);
      rem = 0;
    } else if (rem === 2) {
      chunks.push(2);
      rem = 0;
    } else if (rem >= 3) {
      chunks.push(3);
      rem -= 3;
    } else {
      chunks[chunks.length - 1] += rem;
      rem = 0;
    }
  }
  return chunks;
}

export function subdivideFrameForVisualRhythm(frame: CanvasFrame): CanvasFrame[] {
  const total = Math.max(1, Math.round(Number(frame.durationSec) || 6));
  if (total <= 3) return [frame];

  const chunks = splitDurationIntoRhythmChunks(total);
  const startBucket = classifyShotBucket(frame.shotType);
  const offset = Math.max(
    0,
    SHOT_TYPE_CYCLE.findIndex((s) => classifyShotBucket(s) === startBucket)
  );
  const licensedCam = ['tr-corte-rapido', 'tr-barrido', 'cam-acercar', 'cam-paneo'];

  return chunks.map((dur, idx) => {
    const shotType = idx === 0 ? frame.shotType || SHOT_TYPE_CYCLE[0] : SHOT_TYPE_CYCLE[(offset + idx) % SHOT_TYPE_CYCLE.length];
    const motion = MOTION_CYCLE[(idx + frame.order) % MOTION_CYCLE.length];
    const transition = TRANSITION_CYCLE[(idx + frame.order) % TRANSITION_CYCLE.length];
    const extraFx = licensedCam[idx % licensedCam.length];
    const currentEffects = (frame.effects || []).filter((id) => {
      const eff = getEffectById(id);
      return eff ? isKnownAllowedLicense(eff) : false;
    });
    const nextEffects = currentEffects.includes(extraFx)
      ? currentEffects
      : [...currentEffects, extraFx].slice(0, 3);

    return {
      ...frame,
      id: idx === 0 ? frame.id : uid('fr'),
      title: idx === 0 ? `${frame.title} (Plano 1/${chunks.length})` : `${frame.title} (Plano ${idx + 1}/${chunks.length})`,
      shotType,
      durationSec: dur,
      cinemaMotion: motion,
      cinemaTransition: transition,
      effects: nextEffects,
      imagePrompt:
        idx === 0
          ? frame.imagePrompt
          : `${frame.imagePrompt} [Corte de ritmo ${idx + 1}/${chunks.length}: ${shotType}, movimiento ${motion}]`,
    };
  });
}

export function previewRhythmSubdivision(
  project: NexoProject,
  sequence?: string
): {
  beforeCount: number;
  afterCount: number;
  longShotsCount: number;
  totalDurationBefore: number;
  totalDurationAfter: number;
} {
  const targets = sequence
    ? project.frames.filter((f) => (f.sequence || 'General') === sequence)
    : project.frames;
  let longShotsCount = 0;
  let added = 0;
  for (const f of targets) {
    const d = Math.max(1, Math.round(Number(f.durationSec) || 6));
    if (d > 3) {
      longShotsCount++;
      added += splitDurationIntoRhythmChunks(d).length - 1;
    }
  }
  const totalDuration = project.frames.reduce(
    (sum, f) => sum + Math.max(1, Math.round(Number(f.durationSec) || 6)),
    0
  );
  return {
    beforeCount: project.frames.length,
    afterCount: project.frames.length + added,
    longShotsCount,
    totalDurationBefore: totalDuration,
    totalDurationAfter: totalDuration,
  };
}

export function applyVisualRhythmToProject(
  project: NexoProject,
  sequence?: string
): { updatedProject: NexoProject; subdividedCount: number; addedShots: number } {
  const now = new Date().toISOString();
  let subdividedCount = 0;
  let addedShots = 0;
  const nextFrames: CanvasFrame[] = [];

  for (const f of project.frames) {
    const matches = !sequence || (f.sequence || 'General') === sequence;
    if (matches && Math.round(Number(f.durationSec) || 0) > 3) {
      const split = subdivideFrameForVisualRhythm(f);
      subdividedCount++;
      addedShots += split.length - 1;
      nextFrames.push(...split);
    } else {
      nextFrames.push(f);
    }
  }

  const reindexed = nextFrames.map((f, idx) => ({ ...f, order: idx + 1 }));
  return {
    updatedProject: {
      ...project,
      updatedAt: now,
      frames: reindexed,
      memory:
        subdividedCount > 0
          ? [
              {
                id: uid('mem'),
                category: 'decision',
                title: `Ritmo visual aplicado (${sequence || 'todo el proyecto'})`,
                detail: `Se subdividieron ${subdividedCount} toma(s) larga(s) en +${addedShots} plano(s) de 2–3 s manteniendo intacta la duración total y los diálogos.`,
                source: 'NEXO ACTION DIRECTOR',
              },
              ...(project.memory || []),
            ]
          : project.memory,
    },
    subdividedCount,
    addedShots,
  };
}

/* -------------------------------------------------------------------------- */
/* DEFAULT CHOREOGRAPHY & EXACT STORYBOARD GENERATOR                          */
/* -------------------------------------------------------------------------- */

export function createDefaultChoreography(project: NexoProject): ActionChoreography {
  const actor = project.characters[0]?.name || 'Protagonista';
  const target = project.characters[1]?.name || 'Rival';
  const seq = `Escena de acción: ${project.title.slice(0, 22)}`;
  return {
    id: uid('choreo'),
    name: 'Secuencia de acción inicial',
    sequence: seq,
    description: 'Coreografía coherente de 4 planos cortos (2–3 s cada uno) con control espacial.',
    updatedAt: new Date().toISOString(),
    beats: [
      {
        id: uid('beat'),
        order: 1,
        moveType: 'desplazamiento',
        actorName: actor,
        targetName: target,
        description: `${actor} avanza rápido hacia el centro para cerrar el paso a ${target}.`,
        shotType: 'Plano general',
        cameraMotion: 'paneo_der',
        transition: 'barrido',
        effectId: 'cam-paneo',
        audioEffectId: 'aud-accion',
        durationSec: 2,
        positions: [
          { entityName: actor, kind: 'personaje', position: 'izquierda' },
          { entityName: target, kind: 'personaje', position: 'derecha' },
        ],
      },
      {
        id: uid('beat'),
        order: 2,
        moveType: 'golpe',
        actorName: actor,
        targetName: target,
        description: `${actor} lanza un golpe directo que obliga a ${target} a cubrirse.`,
        shotType: 'Plano medio',
        cameraMotion: 'zoom_in',
        transition: 'corte',
        effectId: 'cam-temblor',
        audioEffectId: 'aud-accion',
        durationSec: 2,
        positions: [
          { entityName: actor, kind: 'personaje', position: 'centro' },
          { entityName: target, kind: 'personaje', position: 'derecha' },
        ],
      },
      {
        id: uid('beat'),
        order: 3,
        moveType: 'esquiva',
        actorName: target,
        targetName: actor,
        description: `${target} esquiva inclinando el torso con el borde de la luz atrás.`,
        shotType: 'Primer plano',
        cameraMotion: 'zoom_out',
        transition: 'zoom',
        effectId: 'tr-barrido',
        audioEffectId: 'aud-accion',
        durationSec: 2,
        positions: [
          { entityName: actor, kind: 'personaje', position: 'centro' },
          { entityName: target, kind: 'personaje', position: 'derecha' },
        ],
      },
      {
        id: uid('beat'),
        order: 4,
        moveType: 'salto',
        actorName: target,
        targetName: actor,
        description: `${target} salta hacia el fondo para ganar altura y preparar el contraataque.`,
        shotType: 'Plano detalle',
        cameraMotion: 'paneo_izq',
        transition: 'fundido',
        effectId: 'tr-corte-rapido',
        audioEffectId: 'aud-epico',
        durationSec: 3,
        positions: [
          { entityName: actor, kind: 'personaje', position: 'centro' },
          { entityName: target, kind: 'personaje', position: 'fondo' },
        ],
      },
    ],
  };
}

/**
 * Generates EXACTLY 1 storyboard frame per action beat (zero unnecessary extra frames).
 * Only attaches effects/audio with verified known licenses.
 */
export function generateStoryboardFromChoreography(
  project: NexoProject,
  choreography: ActionChoreography
): { updatedProject: NexoProject; generatedCount: number; excludedEffects: string[] } {
  const sorted = [...choreography.beats].sort((a, b) => a.order - b.order);
  const startOrder = project.frames.length + 1;
  const excludedEffects: string[] = [];

  const newFrames: CanvasFrame[] = sorted.map((beat, idx) => {
    const order = startOrder + idx;
    const validFx: string[] = [];
    if (beat.effectId) {
      const eff = getEffectById(beat.effectId);
      if (eff && isKnownAllowedLicense(eff)) validFx.push(eff.id);
      else excludedEffects.push(beat.effectId);
    }
    let audioLabel = project.universe.musicStyle || 'Percusión de acción CC0';
    if (beat.audioEffectId) {
      const aud = getEffectById(beat.audioEffectId);
      if (aud && isKnownAllowedLicense(aud)) {
        audioLabel = `${aud.name} (CC0)`;
      } else {
        excludedEffects.push(beat.audioEffectId);
      }
    }

    const posText = (beat.positions || [])
      .map((p) => `${p.entityName} (${SPATIAL_POSITION_LABELS[p.position]})`)
      .join(', ');

    const matchedCharIds = project.characters
      .filter((c) => {
        const lower = c.name.toLowerCase();
        return (
          lower.includes(beat.actorName.toLowerCase().split(' ')[0]) ||
          lower.includes(beat.targetName.toLowerCase().split(' ')[0])
        );
      })
      .map((c) => c.id);

    const rawPrompt = `Action storyboard frame, ${beat.shotType.toLowerCase()}, ${beat.description}. Spatial blocking: ${posText || 'centro'}. Dynamic camera ${beat.cameraMotion}, high energy lighting, no text or watermarks`;

    return {
      id: uid('fr'),
      order,
      sequence: choreography.sequence || choreography.name,
      title: `Acción #${beat.order} · ${ACTION_MOVE_LABELS[beat.moveType]}`,
      shotType: beat.shotType,
      imageDescription: `${beat.description}${posText ? ` Posiciones: ${posText}.` : ''}`,
      imagePrompt: applyCharacterLockToPrompt(rawPrompt, matchedCharIds, project.characters),
      characterIds: matchedCharIds,
      effects: validFx,
      dialogue: `${beat.actorName}: ¡${ACTION_MOVE_LABELS[beat.moveType]}!`,
      voice: `${beat.actorName} · energía alta y clara`,
      music: audioLabel,
      sfx: `Impacto / ${ACTION_MOVE_LABELS[beat.moveType]} (CC0 local)`,
      subtitles: `[${ACTION_MOVE_LABELS[beat.moveType]}] ${beat.description}`,
      durationSec: Math.max(1, Math.min(3, Math.round(beat.durationSec) || 2)),
      status: 'pendiente',
      paletteIndex: (order - 1) % 6,
      cinemaMotion: beat.cameraMotion,
      cinemaTransition: beat.transition,
    };
  });

  const now = new Date().toISOString();
  return {
    updatedProject: {
      ...project,
      updatedAt: now,
      frames: [...project.frames, ...newFrames],
      memory: [
        {
          id: uid('mem'),
          category: 'decision',
          title: `Storyboard de acción (${newFrames.length} plano${newFrames.length === 1 ? '' : 's'})`,
          detail: `Generado desde «${choreography.name}» sin cuadros extra innecesarios (1 plano por acción, ritmo 2–3 s y efectos con licencia conocida).`,
          source: 'NEXO ACTION DIRECTOR',
        },
        ...(project.memory || []),
      ],
    },
    generatedCount: newFrames.length,
    excludedEffects,
  };
}
