import {
  CanvasFrame,
  CinemaMotionType,
  CinemaOutputType,
  CinemaQueueItem,
  CinemaSceneStatus,
  CinemaTransitionType,
  NexoProject,
} from '../types';
import { uid } from './storyGenerator';

export const OUTPUT_TYPE_META: Record<
  CinemaOutputType,
  { label: string; shortLabel: string; badgeClass: string; honestDescription: string; availableNow: boolean }
> = {
  animacion_local: {
    label: 'Animación local de imágenes',
    shortLabel: 'Animación local',
    badgeClass: 'border-sky-300/40 bg-sky-500/18 text-[#BAE6FD]',
    honestDescription:
      'Aplica zoom, paneo, transiciones y efectos sobre tus cuadros guardados. NO es actuación ni video generado por IA.',
    availableNow: true,
  },
  montaje_clips: {
    label: 'Montaje de clips',
    shortLabel: 'Montaje de clips',
    badgeClass: 'border-violet-300/40 bg-violet-500/18 text-[#E4DCFF]',
    honestDescription:
      'Une tus cuadros, subtítulos, música WebAudio y archivos de audio importados en una línea de tiempo multipista.',
    availableNow: true,
  },
  video_ia_real: {
    label: 'Video IA real',
    shortLabel: 'Video IA (sin acceso)',
    badgeClass: 'border-amber-300/45 bg-amber-500/15 text-[#FDE68A]',
    honestDescription:
      'Sin acceso gratuito confirmado en este entorno. No se simula ni se cobra facturación; integración preparada en MODEL BRIDGE.',
    availableNow: false,
  },
};

export const CINEMA_MOTION_OPTIONS: { id: CinemaMotionType; label: string }[] = [
  { id: 'zoom_in', label: 'Zoom acercar' },
  { id: 'zoom_out', label: 'Zoom alejar' },
  { id: 'paneo_izq', label: 'Paneo izquierda' },
  { id: 'paneo_der', label: 'Paneo derecha' },
  { id: 'quieto', label: 'Plano fijo' },
];

export const CINEMA_TRANSITION_OPTIONS: { id: CinemaTransitionType; label: string }[] = [
  { id: 'fundido', label: 'Fundido suave' },
  { id: 'zoom', label: 'Transición zoom' },
  { id: 'barrido', label: 'Barrido lateral' },
  { id: 'corte', label: 'Corte directo' },
];

export const CINEMA_SCENE_STATUS_OPTIONS: { id: CinemaSceneStatus; label: string }[] = [
  { id: 'pendiente', label: 'Pendiente' },
  { id: 'en_produccion', label: 'En producción' },
  { id: 'lista', label: 'Lista' },
  { id: 'aprobada', label: 'Aprobada' },
];

export function formatSrtTime(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = Math.floor(safe % 60);
  const ms = Math.round((safe - Math.floor(safe)) * 1000);
  const pad = (n: number, len = 2) => String(n).padStart(len, '0');
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)},${pad(Math.min(999, ms), 3)}`;
}

export function formatTimelineClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function buildTimedSubtitles(frames: CanvasFrame[]): {
  index: number;
  frameId: string;
  order: number;
  startSec: number;
  endSec: number;
  speaker: string;
  text: string;
}[] {
  let cursor = 0;
  return [...frames]
    .sort((a, b) => a.order - b.order)
    .map((f, idx) => {
      const dur = Math.max(1, Number(f.durationSec) || 6);
      const startSec = cursor;
      const endSec = cursor + dur;
      cursor = endSec;
      const text = (f.subtitles || f.dialogue || f.title || '').trim();
      return {
        index: idx + 1,
        frameId: f.id,
        order: f.order,
        startSec,
        endSec,
        speaker: f.speaker || '',
        text,
      };
    });
}

export function buildSrtFromFrames(frames: CanvasFrame[]): string {
  const items = buildTimedSubtitles(frames).filter((i) => i.text.length > 0);
  return items
    .map((item, idx) => {
      const line = item.speaker ? `${item.speaker}: ${item.text}` : item.text;
      return `${idx + 1}\n${formatSrtTime(item.startSec)} --> ${formatSrtTime(item.endSec)}\n${line}`;
    })
    .join('\n\n');
}

export function buildScriptFromFrames(project: NexoProject, frames: CanvasFrame[]): string {
  const sorted = [...frames].sort((a, b) => a.order - b.order);
  const header = [
    `GUION Y PERFORMANCE — ${project.title}`,
    `Universo: ${project.universe.name}`,
    `Total escenas: ${sorted.length}`,
    `Duración estimada: ${formatTimelineClock(sorted.reduce((s, f) => s + (Number(f.durationSec) || 6), 0))}`,
    '',
    'Nota honesta: este guion diferencia Animación local de imágenes, Montaje de clips y Video IA real (sin acceso gratuito confirmado).',
    '========================================',
    '',
  ].join('\n');

  const body = sorted
    .map((f) => {
      const out = OUTPUT_TYPE_META[f.cinemaOutputType || 'animacion_local'].label;
      const perf = f.performance;
      const perfBlock = perf
        ? `Performance → Emoción: ${perf.emotion || '—'} | Expresión: ${perf.expression || '—'} | Movimiento: ${perf.movement || '—'} | Mirada: ${perf.gaze || '—'} | Gestos: ${perf.gestures || '—'}`
        : 'Performance → Sin notas específicas todavía';
      return [
        `ESCENA ${String(f.order).padStart(2, '0')} · ${f.title} (${f.sequence}) · ${f.durationSec}s`,
        `Tipo de salida: ${out} · Estado: ${f.cinemaStatus || 'pendiente'}`,
        `Plano: ${f.shotType} · Cámara: ${f.cinemaMotion || 'zoom_in'} · Transición: ${f.cinemaTransition || 'fundido'}`,
        `Descripción visual: ${f.imageDescription || '—'}`,
        `Diálogo: ${f.dialogue || '—'}`,
        `Subtítulo: ${f.subtitles || '—'}`,
        `Voz: ${f.voice || '—'} | Música: ${f.music || '—'} | SFX: ${f.sfx || '—'}`,
        perfBlock,
      ].join('\n');
    })
    .join('\n\n----------------------------------------\n\n');

  return header + body + '\n';
}

export function buildProductionListCsv(project: NexoProject, frames: CanvasFrame[]): string {
  const esc = (v: string) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const cols = [
    'Orden',
    'Secuencia',
    'Titulo',
    'Duracion_s',
    'Tipo_Resultado',
    'Estado_Cinema',
    'Camara',
    'Transicion',
    'Habla',
    'Voz',
    'Musica',
    'Efectos_Sonido',
    'Audio_Importado',
    'Lock_Personajes',
  ];
  const rows = [...frames]
    .sort((a, b) => a.order - b.order)
    .map((f) => {
      const charNames = (f.characterIds || [])
        .map((id) => project.characters.find((c) => c.id === id))
        .filter(Boolean)
        .map((c) => `${c!.name}${c!.lock?.locked ? ' [LOCK]' : ''}`)
        .join('; ');
      return [
        String(f.order),
        f.sequence,
        f.title,
        String(f.durationSec || 6),
        OUTPUT_TYPE_META[f.cinemaOutputType || 'animacion_local'].label,
        f.cinemaStatus || 'pendiente',
        f.cinemaMotion || 'zoom_in',
        f.cinemaTransition || 'fundido',
        f.speaker || '',
        f.voice || '',
        f.music || '',
        f.sfx || '',
        f.uploadedAudioName || '',
        charNames || 'Sin asignar',
      ]
        .map(esc)
        .join(',');
    });
  return [cols.map(esc).join(','), ...rows].join('\n');
}

export function buildExportPackage(project: NexoProject, frames: CanvasFrame[]) {
  return {
    projectJson: JSON.stringify(project, null, 2),
    scriptTxt: buildScriptFromFrames(project, frames),
    subtitlesSrt: buildSrtFromFrames(frames),
    productionCsv: buildProductionListCsv(project, frames),
  };
}

export interface VideoExportSupportInfo {
  supported: boolean;
  mimeType: string | null;
  extension: string | null;
  supportsMp4: boolean;
  label: string;
  reason: string;
}

export function detectBrowserVideoExportSupport(): VideoExportSupportInfo {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return {
      supported: false,
      mimeType: null,
      extension: null,
      supportsMp4: false,
      label: 'No disponible fuera del navegador',
      reason: 'Requiere un navegador compatible con MediaRecorder y captureStream.',
    };
  }
  const canvas = document.createElement('canvas');
  const hasCapture = typeof canvas.captureStream === 'function';
  const hasRecorder = typeof window.MediaRecorder === 'function';
  if (!hasCapture || !hasRecorder) {
    return {
      supported: false,
      mimeType: null,
      extension: null,
      supportsMp4: false,
      label: 'No compatible en este navegador',
      reason: 'Tu navegador no ofrece MediaRecorder o captureStream. No se promete exportación MP4.',
    };
  }

  const candidates: { mime: string; ext: string }[] = [
    { mime: 'video/mp4', ext: 'mp4' },
    { mime: 'video/webm;codecs=vp9', ext: 'webm' },
    { mime: 'video/webm;codecs=vp8', ext: 'webm' },
    { mime: 'video/webm', ext: 'webm' },
  ];
  const mp4Ok =
    typeof MediaRecorder.isTypeSupported === 'function' &&
    MediaRecorder.isTypeSupported('video/mp4');

  const chosen = candidates.find(
    (c) => typeof MediaRecorder.isTypeSupported !== 'function' || MediaRecorder.isTypeSupported(c.mime)
  );

  if (!chosen) {
    return {
      supported: false,
      mimeType: null,
      extension: null,
      supportsMp4: false,
      label: 'Sin formato de video compatible',
      reason: 'MediaRecorder no reporta ningún formato de video soportado en este dispositivo.',
    };
  }

  return {
    supported: true,
    mimeType: chosen.mime,
    extension: chosen.ext,
    supportsMp4: mp4Ok,
    label: chosen.ext === 'mp4' ? 'Compatible (MP4 real)' : 'Compatible (WebM real · no MP4)',
    reason:
      chosen.ext === 'mp4'
        ? 'Este navegador permite grabar animación local directamente en MP4.'
        : 'Este navegador permite grabar animación local en formato WebM (sin prometer MP4).',
  };
}

export function buildQueueSignature(frame: CanvasFrame, outputType: CinemaOutputType): string {
  const perfKey = frame.performance
    ? `${frame.performance.emotion}|${frame.performance.expression}|${frame.performance.movement}`
    : '';
  return `${frame.id}::${outputType}::${frame.cinemaMotion || 'zoom_in'}::${frame.cinemaTransition || 'fundido'}::${frame.durationSec || 6}::${perfKey}`;
}

export function enqueueCinemaRequest(
  existingQueue: CinemaQueueItem[],
  frame: CanvasFrame,
  outputType: CinemaOutputType
): { added: boolean; queue: CinemaQueueItem[]; item?: CinemaQueueItem; reason: string } {
  const signature = buildQueueSignature(frame, outputType);
  const duplicate = existingQueue.find((q) => q.signature === signature);
  if (duplicate) {
    return {
      added: false,
      queue: existingQueue,
      item: duplicate,
      reason: `Solicitud evitada: ya existe un elemento idéntico para «${frame.title}» (${OUTPUT_TYPE_META[outputType].shortLabel}). No se repitió trabajo.`,
    };
  }

  const isAiVideo = outputType === 'video_ia_real';
  const item: CinemaQueueItem = {
    id: uid('cq'),
    signature,
    frameId: frame.id,
    frameOrder: frame.order,
    frameTitle: frame.title,
    outputType,
    status: isAiVideo ? 'bloqueado_sin_acceso' : 'completado_local',
    createdAt: new Date().toISOString(),
    note: isAiVideo
      ? 'Bloqueado honestamente: sin acceso gratuito confirmado para Video IA real. No se simuló generación.'
      : outputType === 'animacion_local'
        ? 'Listo en modo local: movimiento de cámara, transición y subtítulos preparados sobre la imagen.'
        : 'Listo en modo montaje: cuadro agregado a la pista multipista con sus tiempos.',
  };

  return {
    added: true,
    queue: [item, ...existingQueue],
    item,
    reason: item.note,
  };
}

export function getMotionClass(motion: CinemaMotionType | undefined, playing: boolean): string {
  if (!playing) return 'scale-100 translate-x-0';
  switch (motion) {
    case 'zoom_out':
      return 'scale-100 transition-transform duration-[6000ms] ease-linear';
    case 'paneo_izq':
      return 'scale-110 -translate-x-4 transition-transform duration-[6000ms] ease-linear';
    case 'paneo_der':
      return 'scale-110 translate-x-4 transition-transform duration-[6000ms] ease-linear';
    case 'quieto':
      return 'scale-100';
    case 'zoom_in':
    default:
      return 'scale-108 transition-transform duration-[6000ms] ease-linear';
  }
}

export function getTransitionClass(transition: CinemaTransitionType | undefined): string {
  switch (transition) {
    case 'barrido':
      return 'animate-view-enter';
    case 'zoom':
      return 'transition-all duration-500 ease-out';
    case 'corte':
      return '';
    case 'fundido':
    default:
      return 'transition-opacity duration-700 ease-in-out';
  }
}

/**
 * Records a genuine browser-rendered local animation video (WebM/MP4 depending on browser support).
 * Never fakes an output when unsupported.
 */
export async function recordLocalAnimationVideo(
  frames: CanvasFrame[],
  options: {
    width: number;
    height: number;
    onProgress?: (pct: number) => void;
  }
): Promise<{ blob: Blob; extension: string; mimeType: string }> {
  const support = detectBrowserVideoExportSupport();
  if (!support.supported || !support.mimeType || !support.extension) {
    throw new Error(support.reason);
  }

  const canvas = document.createElement('canvas');
  canvas.width = options.width;
  canvas.height = options.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No se pudo crear el lienzo de exportación.');

  const stream = canvas.captureStream(24);
  const recorder = new MediaRecorder(stream, { mimeType: support.mimeType });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const loadImg = (url?: string): Promise<HTMLImageElement | null> =>
    new Promise((resolve) => {
      if (!url) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = url;
    });

  const sorted = [...frames].sort((a, b) => a.order - b.order);
  const loadedImgs = await Promise.all(sorted.map((f) => loadImg(f.imageUrl)));

  const done = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: support.mimeType! }));
    recorder.onerror = () => reject(new Error('Error durante la grabación local del video.'));
  });

  recorder.start();

  const totalFramesCount = sorted.length;
  for (let idx = 0; idx < totalFramesCount; idx++) {
    const frame = sorted[idx];
    const img = loadedImgs[idx];
    // Cap per-frame recording time in preview export to max 2.5s so export stays responsive
    const recMs = Math.min(2500, Math.max(1200, (Number(frame.durationSec) || 6) * 350));
    const steps = Math.max(8, Math.round(recMs / 80));

    for (let s = 0; s < steps; s++) {
      const t = s / Math.max(1, steps - 1);
      ctx.fillStyle = '#070914';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const zoom = frame.cinemaMotion === 'zoom_out' ? 1.08 - 0.08 * t : frame.cinemaMotion === 'quieto' ? 1 : 1 + 0.08 * t;
      const panX =
        frame.cinemaMotion === 'paneo_izq'
          ? -24 * t
          : frame.cinemaMotion === 'paneo_der'
            ? 24 * t
            : 0;

      if (img) {
        const scale = Math.max(canvas.width / img.width, canvas.height / img.height) * zoom;
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (canvas.width - dw) / 2 + panX, (canvas.height - dh) / 2, dw, dh);
      } else {
        const grad = ctx.createLinearGradient(0, 0, canvas.width, canvas.height);
        grad.addColorStop(0, '#1B1440');
        grad.addColorStop(1, '#081226');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, canvas.width, canvas.height);
      }

      // Subtitle scrim
      const gradSub = ctx.createLinearGradient(0, canvas.height * 0.72, 0, canvas.height);
      gradSub.addColorStop(0, 'rgba(0,0,0,0)');
      gradSub.addColorStop(1, 'rgba(0,0,0,0.88)');
      ctx.fillStyle = gradSub;
      ctx.fillRect(0, canvas.height * 0.72, canvas.width, canvas.height * 0.28);

      const sub = (frame.subtitles || frame.dialogue || frame.title).trim();
      ctx.fillStyle = '#F7CC6B';
      ctx.font = `bold ${Math.round(canvas.width * 0.022)}px sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(`Animación local · Escena ${frame.order}`, canvas.width / 2, canvas.height * 0.84);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = `600 ${Math.round(canvas.width * 0.028)}px sans-serif`;
      ctx.fillText(sub.slice(0, 72), canvas.width / 2, canvas.height * 0.91);

      options.onProgress?.(Math.round(((idx + s / steps) / totalFramesCount) * 100));
      await new Promise((r) => window.setTimeout(r, 75));
    }
  }

  recorder.stop();
  const blob = await done;
  options.onProgress?.(100);
  return { blob, extension: support.extension, mimeType: support.mimeType };
}
