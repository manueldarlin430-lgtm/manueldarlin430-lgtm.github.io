import { FORMAT_META, NexoProject, STUDIO_MOTTO } from '../types';
import { formatDuration } from './storyGenerator';

export function projectToPlainText(project: NexoProject): string {
  const totalSec = project.frames.reduce((acc, f) => acc + (Number(f.durationSec) || 0), 0);
  const lines: string[] = [
    `NEXOVERSE STUDIO — ${STUDIO_MOTTO}`,
    `NexoVerse Universe · Proyecto: ${project.title}`,
    `Subtítulo: ${project.subtitle}`,
    `Última actualización: ${new Date(project.updatedAt).toLocaleString('es-ES')}`,
    `Total cuadros en NEXO INFINITY: ${project.frames.length} | Duración estimada: ${formatDuration(totalSec)}`,
    ``,
    `========================================`,
    `1. UNIVERSO`,
    `========================================`,
    `Nombre: ${project.universe.name}`,
    `Frase: ${project.universe.tagline}`,
    `Época: ${project.universe.era}`,
    `Atmósfera: ${project.universe.atmosphere}`,
    `Estilo musical: ${project.universe.musicStyle}`,
    `Paleta sonora: ${project.universe.soundPalette}`,
    ``,
    `Lugares:`,
    ...project.universe.locations.map((l) => `- ${l.name}: ${l.description}`),
    ``,
    `Reglas del mundo:`,
    ...project.universe.rules.map((r) => `- ${r}`),
    ``,
    `Secretos:`,
    ...project.universe.secrets.map((s) => `- ${s}`),
    ``,
    `Línea de tiempo:`,
    ...project.universe.timeline.map((t) => `- [${t.era}] ${t.title}: ${t.description}`),
    ``,
    `========================================`,
    `2. MEMORIA DEL UNIVERSO`,
    `========================================`,
    ...(project.memory || []).map((m) => `- [${m.category.toUpperCase()}] ${m.title}: ${m.detail} (Origen: ${m.source})`),
    ``,
    `========================================`,
    `3. PERSONAJES Y NEXO CHARACTER LOCK`,
    `========================================`,
    ...project.characters.flatMap((c) => [
      `• ${c.name} (${c.role}, ${c.age})`,
      `  Apariencia: ${c.appearance}`,
      `  Personalidad: ${c.personality}`,
      `  Historia: ${c.backstory}`,
      `  Motivación: ${c.motivation}`,
      `  Relaciones: ${c.relationships}`,
      `  Forma de hablar: ${c.speechStyle}`,
      `  Evolución: ${c.evolution}`,
      `  [NEXO CHARACTER LOCK — ${c.lock?.locked ? 'BLOQUEADO' : 'EDITABLE'}]`,
      `    Rostro: ${c.lock?.face || ''}`,
      `    Pelo: ${c.lock?.hair || ''}`,
      `    Ropa: ${c.lock?.clothing || ''}`,
      `    Colores: ${c.lock?.colors || ''}`,
      `    Edad fija: ${c.lock?.age || ''}`,
      `    Voz fija: ${c.lock?.voice || ''}`,
      `    Rasgos fijos: ${c.lock?.fixedTraits || ''}`,
      ``,
    ]),
    `========================================`,
    `4. ESTRUCTURA Y CAPÍTULOS`,
    `========================================`,
    `Inicio: ${project.structure.inicio}`,
    `Conflicto: ${project.structure.conflicto}`,
    `Desarrollo: ${project.structure.desarrollo}`,
    `Clímax: ${project.structure.climax}`,
    `Desenlace: ${project.structure.desenlace}`,
    ``,
    ...project.chapters.flatMap((ch) => [
      `Capítulo ${ch.number}: ${ch.title}`,
      `Resumen: ${ch.summary}`,
      `Escenas:`,
      ...ch.scenes.map((s, i) => `  ${i + 1}. ${s}`),
      `Final con suspenso: ${ch.cliffhanger}`,
      ``,
    ]),
    `========================================`,
    `5. ESTUDIO DE FORMATOS`,
    `========================================`,
    ...FORMAT_META.flatMap((m) => [
      `--- ${m.label.toUpperCase()} ---`,
      project.formats[m.id] || '',
      ``,
    ]),
    `========================================`,
    `6. NEXO INFINITY (${project.frames.length} CUADROS)`,
    `========================================`,
    ...project.frames.flatMap((f) => [
      `Cuadro #${f.order} [${f.status.toUpperCase()}] — ${f.title} (${f.sequence} · ${f.durationSec} s)`,
      `Tipo de plano: ${f.shotType}`,
      `Descripción: ${f.imageDescription}`,
      `Prompt de imagen: ${f.imagePrompt}`,
      `Diálogo: ${f.dialogue}`,
      `Voz: ${f.voice} | Música: ${f.music} | Efectos: ${f.sfx}`,
      `Subtítulos: ${f.subtitles}`,
      ``,
    ]),
    `========================================`,
    `7. PUBLICACIÓN`,
    `========================================`,
    `Portada: ${project.publish.coverTitle} — ${project.publish.coverSubtitle}`,
    `Aviso IA: ${project.publish.aiNotice}`,
    ``,
    `Facebook: ${project.publish.facebook.title}\n${project.publish.facebook.description}\n${project.publish.facebook.hashtags}`,
    ``,
    `TikTok: ${project.publish.tiktok.title}\n${project.publish.tiktok.description}\n${project.publish.tiktok.hashtags}`,
    ``,
    `YouTube: ${project.publish.youtube.title}\n${project.publish.youtube.description}\n${project.publish.youtube.hashtags}`,
  ];
  return lines.join('\n');
}

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 500);
}

export function safeSlug(name: string): string {
  return (name || 'nexoverse-proyecto')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48) || 'nexoverse-proyecto';
}

export function validateImportedProject(data: unknown): NexoProject | null {
  if (!data || typeof data !== 'object') return null;
  const obj = data as Partial<NexoProject>;
  if (!obj.title || !obj.universe || !Array.isArray(obj.characters) || !Array.isArray(obj.frames)) {
    return null;
  }
  return obj as NexoProject;
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch {
      return false;
    }
  }
}
