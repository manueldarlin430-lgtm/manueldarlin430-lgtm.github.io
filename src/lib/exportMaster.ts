import {
  ExportHistoryEntry,
  ExportMasterFormatId,
  ExportMasterSelfTestResult,
  NexoProject,
} from '../types';
import { computeVisualRhythm } from './actionDirector';
import { getVoicePresetById, SCENE_SFX_OPTIONS } from './audioDirector';
import { exportBibleAsMarkdown, buildBibleVoicesSummary } from './productionBible';
import {
  buildProductionTasks,
  computeChapterProgress,
  computeWhatIsMissing,
} from './productionManager';
import { analyzeSceneConnections } from './sceneConnector';
import { buildSrtFromFrames } from './cinemaTools';
import { safeSlug } from './exportUtils';
import { formatDuration, uid } from './storyGenerator';

export interface ExportArtifact {
  id: ExportMasterFormatId;
  label: string;
  description: string;
  filename: string;
  mimeType: string;
  content: string;
  bytes: number;
}

export function getUtf8ByteLength(str: string): number {
  if (typeof TextEncoder !== 'undefined') {
    return new TextEncoder().encode(str).length;
  }
  return str.length;
}

export function formatByteSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function toVttTimestamp(sec: number): string {
  const totalMs = Math.max(0, Math.round(sec * 1000));
  const hrs = Math.floor(totalMs / 3600000);
  const mins = Math.floor((totalMs % 3600000) / 60000);
  const s = Math.floor((totalMs % 60000) / 1000);
  const ms = totalMs % 1000;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

export function buildVttFromFrames(project: NexoProject): string {
  const sorted = [...(project.frames || [])].sort((a, b) => a.order - b.order);
  const lines: string[] = ['WEBVTT', ''];
  let cursor = 0;
  for (const f of sorted) {
    const dur = Math.max(1, Number(f.durationSec) || 6);
    const start = toVttTimestamp(cursor);
    const end = toVttTimestamp(cursor + dur);
    cursor += dur;
    const text = (f.subtitles || f.dialogue || f.title || '').trim();
    lines.push(`${f.order}`);
    lines.push(`${start} --> ${end}`);
    lines.push(f.speaker ? `${f.speaker}: ${text}` : text);
    lines.push('');
  }
  return lines.join('\n');
}

export function buildScriptText(project: NexoProject): string {
  const sorted = [...(project.frames || [])].sort((a, b) => a.order - b.order);
  const lines: string[] = [
    `GUION — ${project.title}`,
    `${project.subtitle}`,
    `Capítulos: ${project.chapters.length} | Cuadros: ${sorted.length}`,
    '',
  ];
  let currentSeq = '';
  let t = 0;
  for (const f of sorted) {
    if (f.sequence !== currentSeq) {
      currentSeq = f.sequence || 'General';
      lines.push(`=== ${currentSeq} ===`);
    }
    const dur = Math.max(1, Number(f.durationSec) || 6);
    lines.push(
      `[#${f.order} · ${t}s-${t + dur}s] ${f.title} (${f.shotType || 'Plano'})`
    );
    lines.push(`  ${f.speaker || 'Voz'}: «${f.dialogue || f.narration || '(sin diálogo)'}»`);
    lines.push('');
    t += dur;
  }
  return lines.join('\n');
}

export function buildScriptMarkdown(project: NexoProject): string {
  const sorted = [...(project.frames || [])].sort((a, b) => a.order - b.order);
  const lines: string[] = [
    `# Guion — ${project.title}`,
    '',
    `> ${project.subtitle} · ${project.chapters.length} capítulos · ${sorted.length} cuadros reales`,
    '',
  ];
  let currentSeq = '';
  let t = 0;
  for (const f of sorted) {
    if (f.sequence !== currentSeq) {
      currentSeq = f.sequence || 'General';
      lines.push(`## ${currentSeq}`);
      lines.push('');
    }
    const dur = Math.max(1, Number(f.durationSec) || 6);
    lines.push(`### #${f.order} · ${f.title} (${t}s–${t + dur}s)`);
    lines.push(`- **Plano**: ${f.shotType || 'Sin definir'}`);
    lines.push(`- **${f.speaker || 'Voz'}**: «${f.dialogue || f.narration || '(sin diálogo)'}»`);
    lines.push('');
    t += dur;
  }
  return lines.join('\n');
}

export function buildFramesRhythmMarkdown(project: NexoProject): string {
  const sorted = [...(project.frames || [])].sort((a, b) => a.order - b.order);
  const rhythm = computeVisualRhythm(sorted);
  const continuity = analyzeSceneConnections(project);
  const totalDur = sorted.reduce((acc, f) => acc + Math.max(1, Number(f.durationSec) || 6), 0);

  const lines: string[] = [
    `# Cuadros, tiempos y ritmo visual — ${project.title}`,
    '',
    `- **Total de cuadros**: ${sorted.length}`,
    `- **Duración total**: ${formatDuration(totalDur)} (${totalDur} s)`,
    `- **Ritmo visual medido**: ${rhythm.shotsPerMinute} planos/min · ${rhythm.avgShotSec} s/plano`,
    `- **Regla 2–3 s**: ${rhythm.statusLabel}`,
    `- **Enlaces SCENE CONNECTOR**: ${continuity.links.length} · **Avisos**: ${continuity.issues.length}`,
    '',
    '| # | Secuencia | Título | Plano | Duración | Movimiento | Estado |',
    '|---|---|---|---|---|---|---|',
    ...sorted.map(
      (f) =>
        `| ${f.order} | ${f.sequence} | ${f.title} | ${f.shotType || '—'} | ${f.durationSec}s | ${f.cinemaMotion || 'quieto'} | ${f.status} |`
    ),
  ];
  return lines.join('\n');
}

export function buildAudioVoicesMarkdown(project: NexoProject): string {
  const voices = buildBibleVoicesSummary(project);
  const sorted = [...(project.frames || [])].sort((a, b) => a.order - b.order);

  const lines: string[] = [
    `# Voces y audio por escena — ${project.title}`,
    '',
    `> Generado desde NEXO AUDIO DIRECTOR (sin claves ni pagos).`,
    '',
    '## Voces por personaje',
    ...voices.map((v) => {
      const saved = project.characterVoiceSettings?.[v.characterId];
      const preset = getVoicePresetById(saved?.presetId);
      return `- **${v.characterName}** (${v.dialogueFramesCount} diálogo(s)): ${preset ? preset.label : v.voiceDesc || 'Por completar'} · tono=${v.pitch ?? 'pred.'} · vel=${v.rate ?? 'pred.'}`;
    }),
    '',
    '## Audio por cuadro',
    '| # | Secuencia | Hablante | Perfil voz | Música | Efecto |',
    '|---|---|---|---|---|---|',
    ...sorted.map((f) => {
      const fa = project.frameAudioPresets?.[f.id];
      const preset = getVoicePresetById(fa?.voicePresetId);
      const sfx = SCENE_SFX_OPTIONS.find((s) => s.id === fa?.sfxId);
      return `| ${f.order} | ${f.sequence} | ${f.speaker || '—'} | ${preset?.label || f.voice || '—'} | ${fa?.musicMood || f.music || '—'} | ${sfx?.label || f.sfx || '—'} |`;
    }),
  ];
  return lines.join('\n');
}

export function buildProductionReportMarkdown(project: NexoProject): string {
  const tasks = buildProductionTasks(project);
  const chapters = computeChapterProgress(tasks);
  const missing = computeWhatIsMissing(tasks);

  const lines: string[] = [
    `# Informe de producción y pendientes — ${project.title}`,
    '',
    `- **Progreso real**: ${missing.overallPct}% (${missing.done}/${missing.total} tareas listas)`,
    `- **En curso**: ${missing.inProgress} · **Pendientes**: ${missing.pending} · **Revisar**: ${missing.review}`,
    `- **Bloqueos activos**: ${missing.blockers}`,
    '',
    '## Avance por capítulo / episodio',
    ...chapters.map(
      (c) => `- **${c.sequence}**: ${c.doneTasks}/${c.totalTasks} listas (${c.pct}%) · ${c.blockerCount} bloqueo(s)`
    ),
    '',
    '## Qué falta por área',
    ...missing.byArea.map(
      (a) => `- **${a.label}**: ${a.remaining === 0 ? 'Completo' : `Faltan ${a.remaining}`} (${a.blockers} bloqueo(s))`
    ),
    '',
    '## Pendientes prioritarios (top 25)',
    ...tasks
      .filter((t) => t.status !== 'listo')
      .slice(0, 25)
      .map(
        (t) =>
          `- [P${t.priority}] Cuadro #${t.frameOrder} (${t.areaLabel}) — ${t.status}${t.blockerReason ? ` · Bloqueo: ${t.blockerReason}` : ''}`
      ),
  ];
  return lines.join('\n');
}

export function buildAllExportArtifacts(project: NexoProject): ExportArtifact[] {
  const slug = safeSlug(project.title);
  const sorted = [...(project.frames || [])].sort((a, b) => a.order - b.order);

  const projectJson = JSON.stringify(project, null, 2);
  const scriptTxt = buildScriptText(project);
  const scriptMd = buildScriptMarkdown(project);
  const bibleMd = exportBibleAsMarkdown(project);
  const framesRhythmMd = buildFramesRhythmMarkdown(project);
  const srt = buildSrtFromFrames(sorted);
  const vtt = buildVttFromFrames(project);
  const audioMd = buildAudioVoicesMarkdown(project);
  const prodMd = buildProductionReportMarkdown(project);

  const packageObj = {
    format: 'nexoverse-production-package-v1',
    exportedAt: new Date().toISOString(),
    honestyNote: 'Paquete completo local sin claves ni facturación. Video final: preparado, aún no exporta video.',
    projectTitle: project.title,
    counts: {
      frames: project.frames.length,
      chapters: project.chapters.length,
      characters: project.characters.length,
    },
    files: {
      [`${slug}-proyecto.json`]: project,
      [`${slug}-guion.txt`]: scriptTxt,
      [`${slug}-guion.md`]: scriptMd,
      [`${slug}-biblia.md`]: bibleMd,
      [`${slug}-cuadros-ritmo.md`]: framesRhythmMd,
      [`${slug}-subtitulos.srt`]: srt,
      [`${slug}-subtitulos.vtt`]: vtt,
      [`${slug}-audio-voces.md`]: audioMd,
      [`${slug}-informe-produccion.md`]: prodMd,
    },
  };
  const packageJson = JSON.stringify(packageObj, null, 2);

  const make = (
    id: ExportMasterFormatId,
    label: string,
    description: string,
    filename: string,
    mimeType: string,
    content: string
  ): ExportArtifact => ({
    id,
    label,
    description,
    filename,
    mimeType,
    content,
    bytes: getUtf8ByteLength(content),
  });

  return [
    make('paquete_completo', 'Paquete completo de producción', 'Reúne todos los archivos en un solo JSON descargable.', `${slug}-paquete-completo.json`, 'application/json;charset=utf-8', packageJson),
    make('proyecto_json', 'Proyecto completo (JSON)', 'Respaldo íntegro editable compatible con Importar y Recovery.', `${slug}-proyecto.json`, 'application/json;charset=utf-8', projectJson),
    make('guion_txt', 'Guion en texto (.txt)', 'Guion ordenado por secuencia, cuadro y tiempos.', `${slug}-guion.txt`, 'text/plain;charset=utf-8', scriptTxt),
    make('guion_md', 'Guion en Markdown (.md)', 'Formato limpio para leer, editar o compartir.', `${slug}-guion.md`, 'text/markdown;charset=utf-8', scriptMd),
    make('biblia_md', 'Biblia de producción (.md)', 'Exportación viva de NEXO PRODUCTION BIBLE.', `${slug}-biblia-produccion.md`, 'text/markdown;charset=utf-8', bibleMd),
    make('cuadros_ritmo', 'Cuadros, tiempos y ritmo visual (.md)', 'Tabla completa con planos/min y regla 2–3 s.', `${slug}-cuadros-ritmo.md`, 'text/markdown;charset=utf-8', framesRhythmMd),
    make('subtitulos_srt', 'Subtítulos SRT (.srt)', 'Tiempos sincronizados cuadro por cuadro.', `${slug}-subtitulos.srt`, 'text/plain;charset=utf-8', srt),
    make('subtitulos_vtt', 'Subtítulos VTT (.vtt)', 'Formato WebVTT listo para reproductores web.', `${slug}-subtitulos.vtt`, 'text/vtt;charset=utf-8', vtt),
    make('audio_voces', 'Voces y audio por escena (.md)', 'Asignaciones reales de NEXO AUDIO DIRECTOR.', `${slug}-audio-voces.md`, 'text/markdown;charset=utf-8', audioMd),
    make('produccion_informe', 'Informe de producción y pendientes (.md)', 'Avance real, bloqueos y cola de PRODUCTION MANAGER.', `${slug}-informe-produccion.md`, 'text/markdown;charset=utf-8', prodMd),
  ];
}

export function appendExportHistory(
  project: NexoProject,
  artifact: ExportArtifact
): NexoProject {
  const entry: ExportHistoryEntry = {
    id: uid('exph'),
    date: new Date().toISOString(),
    formatId: artifact.id,
    label: artifact.label,
    filename: artifact.filename,
    bytes: artifact.bytes,
  };
  return {
    ...project,
    updatedAt: entry.date,
    exportHistory: [entry, ...(project.exportHistory || [])].slice(0, 60),
  };
}

export function runExportMasterSelfTests(project: NexoProject): ExportMasterSelfTestResult[] {
  const artifacts = buildAllExportArtifacts(project);
  return artifacts.map((art) => {
    let passed = art.bytes > 0;
    let reason = `Estructura válida (${formatByteSize(art.bytes)})`;

    if (art.id === 'proyecto_json' || art.id === 'paquete_completo') {
      try {
        const parsed = JSON.parse(art.content);
        if (art.id === 'paquete_completo') {
          const fileCount = Object.keys(parsed.files || {}).length;
          passed = fileCount === 9;
          reason = passed
            ? `OK: JSON válido con ${fileCount} archivos empaquetados (${formatByteSize(art.bytes)}).`
            : 'Error: faltan archivos dentro del paquete.';
        } else {
          passed = parsed.title === project.title && Array.isArray(parsed.frames);
          reason = passed
            ? `OK: JSON válido con ${parsed.frames.length} cuadros (${formatByteSize(art.bytes)}).`
            : 'Error: JSON incompleto.';
        }
      } catch {
        passed = false;
        reason = 'Error: JSON inválido.';
      }
    } else if (art.id === 'subtitulos_srt') {
      passed = art.content.includes('-->') && art.content.includes(',');
      reason = passed ? `OK: SRT con marcas de tiempo válidas (${formatByteSize(art.bytes)}).` : 'Error: formato SRT inválido.';
    } else if (art.id === 'subtitulos_vtt') {
      passed = art.content.startsWith('WEBVTT') && art.content.includes('-->');
      reason = passed ? `OK: WebVTT con cabecera y tiempos válidos (${formatByteSize(art.bytes)}).` : 'Error: formato VTT inválido.';
    } else {
      passed = art.content.includes(project.title) && art.bytes > 50;
      reason = passed ? `OK: incluye datos reales de «${project.title}» (${formatByteSize(art.bytes)}).` : 'Error: contenido vacío o sin título.';
    }

    return {
      id: `exp-test-${art.id}`,
      name: art.label,
      passed,
      detail: reason,
    };
  });
}
