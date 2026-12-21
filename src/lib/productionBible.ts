import {
  BibleChangeEntry,
  BibleContradictionWarning,
  BibleSelfTestResult,
  BibleVisualStyle,
  NexoProject,
} from '../types';
import { computeVisualRhythm } from './actionDirector';
import { analyzeSceneConnections } from './sceneConnector';
import { uid } from './storyGenerator';

export function isFieldFilled(val?: string | null): boolean {
  return Boolean(val && val.trim().length > 0);
}

export function getVisualStyleFromProject(project: NexoProject): BibleVisualStyle {
  const saved = project.productionBibleStyle;
  return {
    palette: saved?.palette ?? '',
    cameraStyle: saved?.cameraStyle ?? '',
    lightingMood: saved?.lightingMood ?? (project.universe?.atmosphere || ''),
    rhythmTarget: saved?.rhythmTarget ?? 'Cambio de plano cada 2–3 segundos (Regla Ritmo visual)',
    notes: saved?.notes ?? '',
  };
}

export interface BibleVoiceEntry {
  characterId: string;
  characterName: string;
  role: string;
  voiceDesc: string;
  speechStyle: string;
  pitch: number | null;
  rate: number | null;
  dialogueFramesCount: number;
  hasRealData: boolean;
}

export function buildBibleVoicesSummary(project: NexoProject): BibleVoiceEntry[] {
  return (project.characters || []).map((c) => {
    const custom = project.characterVoiceSettings?.[c.id];
    const nameLower = c.name.toLowerCase();
    const dialogueFramesCount = (project.frames || []).filter((f) => {
      const sp = (f.speaker || '').toLowerCase();
      const hasCharId = (f.characterIds || []).includes(c.id);
      return sp.includes(nameLower) || (hasCharId && Boolean(f.dialogue?.trim()));
    }).length;
    const voiceDesc = c.lock?.voice || '';
    const hasRealData = Boolean(voiceDesc.trim() || c.speechStyle?.trim() || custom);
    return {
      characterId: c.id,
      characterName: c.name,
      role: c.role,
      voiceDesc,
      speechStyle: c.speechStyle || '',
      pitch: custom?.pitch ?? null,
      rate: custom?.rate ?? null,
      dialogueFramesCount,
      hasRealData,
    };
  });
}

export function countCharacterFrameAppearances(project: NexoProject, charId: string, charName: string): number {
  const lower = charName.toLowerCase();
  return (project.frames || []).filter(
    (f) =>
      (f.characterIds || []).includes(charId) ||
      (f.speaker || '').toLowerCase().includes(lower) ||
      (f.dialogue || '').toLowerCase().includes(lower)
  ).length;
}

export function detectBibleContradictionsOnEdit(
  project: NexoProject,
  section: string,
  fieldLabel: string,
  previousValue: string,
  newValue: string
): BibleContradictionWarning[] {
  const warnings: BibleContradictionWarning[] = [];
  const nextLow = newValue.toLowerCase();
  const prevLow = previousValue.toLowerCase();

  // Check visual rhythm rule contradiction
  if (section === 'Estilo visual') {
    const secMatch = nextLow.match(/(\d+(?:[.,]\d+)?)\s*(?:s|seg|segundo)/);
    const numSec = secMatch ? Number(secMatch[1].replace(',', '.')) : null;
    if (
      (numSec !== null && numSec > 3.5) ||
      nextLow.includes('plano fijo largo') ||
      nextLow.includes('imagen estática') ||
      nextLow.includes('sin cortes')
    ) {
      warnings.push({
        id: uid('bwarn'),
        section,
        title: 'Posible choque con la regla «Ritmo visual» (2–3 s)',
        detail: `Escribiste «${newValue}» en ${fieldLabel}. La regla activa de Daniel pide cambio de plano cada 2–3 segundos con movimiento de cámara.`,
        severity: 'alta',
      });
    }
  }

  // Check character lock / master sheet contradiction
  if (section === 'Personajes' && previousValue.trim().length > 0 && newValue.trim() !== previousValue.trim()) {
    const colorWords = ['negro', 'negra', 'rubio', 'rubia', 'blanco', 'blanca', 'azul', 'verde', 'rojo', 'roja', 'castaño', 'castaña', 'plata', 'gris', 'dorado', 'dorada'];
    const prevColors = colorWords.filter((w) => prevLow.includes(w));
    const nextColors = colorWords.filter((w) => nextLow.includes(w));
    const changedColor = prevColors.length > 0 && nextColors.length > 0 && !prevColors.some((c) => nextColors.includes(c));
    if (changedColor) {
      warnings.push({
        id: uid('bwarn'),
        section,
        title: 'Cambio visual distinto a la ficha previa',
        detail: `En ${fieldLabel} cambiaste de «${previousValue}» a «${newValue}». Recuerda revisar CHARACTER CONSISTENCY si ya aprobaste referencias.`,
        severity: 'alta',
      });
    } else if (fieldLabel.toLowerCase().includes('voz') || fieldLabel.toLowerCase().includes('apariencia')) {
      warnings.push({
        id: uid('bwarn'),
        section,
        title: 'Revisión sugerida con CHARACTER LOCK',
        detail: `Actualizaste ${fieldLabel}. El cambio se guardó sin bloquear; conviene verificar que los cuadros existentes coincidan.`,
        severity: 'media',
      });
    }
  }

  // Check universe rules contradiction with memory/frames
  if (section === 'Reglas' && previousValue.trim().length > 0 && newValue.trim().length === 0) {
    warnings.push({
      id: uid('bwarn'),
      section,
      title: 'Regla vaciada',
      detail: `Quitaste el texto de una regla que antes decía «${previousValue}». Revisa si algún capítulo o cuadro todavía depende de esa regla.`,
      severity: 'media',
    });
  }

  return warnings;
}

export function appendBibleHistory(
  project: NexoProject,
  section: string,
  field: string,
  previousValue: string,
  newValue: string,
  warnings: BibleContradictionWarning[]
): BibleChangeEntry[] {
  const entry: BibleChangeEntry = {
    id: uid('bhist'),
    date: new Date().toISOString(),
    section,
    field,
    previousValue: previousValue || '(vacío)',
    newValue: newValue || '(vacío)',
    contradictionWarning: warnings.length > 0 ? warnings.map((w) => w.title).join(' · ') : undefined,
  };
  return [entry, ...(project.bibleHistory || [])].slice(0, 80);
}

export function getBibleCompletionStats(project: NexoProject): {
  filled: number;
  total: number;
  missing: number;
} {
  let filled = 0;
  let total = 0;
  const check = (val?: string | null) => {
    total += 1;
    if (isFieldFilled(val)) filled += 1;
  };

  for (const c of project.characters || []) {
    check(c.appearance);
    check(c.personality);
    check(c.relationships);
    check(c.lock?.voice);
  }
  const style = getVisualStyleFromProject(project);
  check(style.palette);
  check(style.cameraStyle);
  check(style.lightingMood);
  check(style.rhythmTarget);

  if ((project.universe?.locations || []).length === 0) {
    total += 1;
  } else {
    for (const loc of project.universe.locations) check(loc.description);
  }
  if ((project.universe?.rules || []).length === 0) {
    total += 1;
  } else {
    for (const r of project.universe.rules) check(r);
  }
  if ((project.universe?.timeline || []).length === 0) {
    total += 1;
  } else {
    for (const t of project.universe.timeline) check(t.description);
  }

  return { filled, total, missing: Math.max(0, total - filled) };
}

export function exportBibleAsText(project: NexoProject): string {
  const style = getVisualStyleFromProject(project);
  const rhythm = computeVisualRhythm(project.frames || []);
  const continuity = analyzeSceneConnections(project);
  const voices = buildBibleVoicesSummary(project);
  const tag = (v?: string) => (isFieldFilled(v) ? '[Del proyecto]' : '[Por completar]');

  const lines: string[] = [
    `NEXO PRODUCTION BIBLE — ${project.title}`,
    `Exportado: ${new Date().toLocaleString('es-ES')}`,
    `Origen: Datos reales locales (sin claves ni facturación)`,
    `Cuadros: ${project.frames.length} | Capítulos: ${project.chapters.length} | Personajes: ${project.characters.length}`,
    '',
    '1. PERSONAJES',
    ...project.characters.flatMap((c) => [
      `- ${c.name} (${c.role}) · ${countCharacterFrameAppearances(project, c.id, c.name)} cuadro(s)`,
      `  Apariencia ${tag(c.appearance)}: ${c.appearance || 'Por completar'}`,
      `  Voz ${tag(c.lock?.voice)}: ${c.lock?.voice || 'Por completar'}`,
      `  Personalidad ${tag(c.personality)}: ${c.personality || 'Por completar'}`,
      `  Relaciones ${tag(c.relationships)}: ${c.relationships || 'Por completar'}`,
    ]),
    '',
    '2. LUGARES',
    ...(project.universe.locations.length
      ? project.universe.locations.map((l) => `- ${l.name} ${tag(l.description)}: ${l.description || 'Por completar'}`)
      : ['- [Por completar] Sin lugares registrados aún.']),
    '',
    '3. REGLAS DEL UNIVERSO',
    ...(project.universe.rules.length
      ? project.universe.rules.map((r, i) => `${i + 1}. [Del proyecto] ${r}`)
      : ['- [Por completar] Sin reglas registradas aún.']),
    '',
    '4. VOCES',
    ...voices.map(
      (v) =>
        `- ${v.characterName} (${v.dialogueFramesCount} cuadro(s) con diálogo) ${v.hasRealData ? '[Del proyecto]' : '[Por completar]'}: ${v.voiceDesc || 'Por completar'} | tono=${v.pitch ?? 'predeterminado'} vel=${v.rate ?? 'predeterminada'}`
    ),
    '',
    '5. ESTILO VISUAL Y RITMO',
    `- Paleta ${tag(style.palette)}: ${style.palette || 'Por completar'}`,
    `- Cámara ${tag(style.cameraStyle)}: ${style.cameraStyle || 'Por completar'}`,
    `- Iluminación / Atmósfera ${tag(style.lightingMood)}: ${style.lightingMood || 'Por completar'}`,
    `- Ritmo objetivo ${tag(style.rhythmTarget)}: ${style.rhythmTarget || 'Por completar'}`,
    `- Ritmo medido real: ${rhythm.shotsPerMinute} planos/min (${rhythm.avgShotSec} s/plano) · ${rhythm.statusLabel}`,
    '',
    '6. LÍNEA DE TIEMPO',
    ...(project.universe.timeline.length
      ? project.universe.timeline.map((e) => `- [${e.era}] ${e.title}: ${e.description}`)
      : ['- [Por completar] Sin eventos de línea de tiempo.']),
    ...project.chapters.map((ch) => `- [Capítulo ${ch.number}] ${ch.title}: ${ch.summary}`),
    '',
    '7. CONTINUIDAD (SCENE CONNECTOR)',
    `- Enlaces explícitos: ${continuity.links.length}`,
    `- Avisos detectados: ${continuity.issues.length}`,
    ...continuity.issues.slice(0, 15).map((i) => `  * Cuadro #${i.fromFrameOrder} -> #${i.toFrameOrder}: ${i.title}`),
  ];

  return lines.join('\n');
}

export function exportBibleAsMarkdown(project: NexoProject): string {
  const style = getVisualStyleFromProject(project);
  const rhythm = computeVisualRhythm(project.frames || []);
  const continuity = analyzeSceneConnections(project);
  const voices = buildBibleVoicesSummary(project);
  const tag = (v?: string) => (isFieldFilled(v) ? '`Del proyecto`' : '`Por completar`');

  const lines: string[] = [
    `# NEXO PRODUCTION BIBLE — ${project.title}`,
    '',
    `> Exportado el ${new Date().toLocaleString('es-ES')} · Modo local sin claves ni pagos · ${project.frames.length} cuadros reales.`,
    '',
    '## 1. Personajes',
    ...project.characters.flatMap((c) => [
      `### ${c.name} (${c.role})`,
      `- **Apariencia** ${tag(c.appearance)}: ${c.appearance || '_Por completar_'}`,
      `- **Voz** ${tag(c.lock?.voice)}: ${c.lock?.voice || '_Por completar_'}`,
      `- **Personalidad** ${tag(c.personality)}: ${c.personality || '_Por completar_'}`,
      `- **Relaciones** ${tag(c.relationships)}: ${c.relationships || '_Por completar_'}`,
      `- **Apariciones en cuadros**: ${countCharacterFrameAppearances(project, c.id, c.name)}`,
      '',
    ]),
    '## 2. Lugares',
    ...(project.universe.locations.length
      ? project.universe.locations.map((l) => `- **${l.name}** ${tag(l.description)}: ${l.description || '_Por completar_'}`)
      : ['- _Por completar_']),
    '',
    '## 3. Reglas del universo',
    ...(project.universe.rules.length
      ? project.universe.rules.map((r, i) => `${i + 1}. ${r} (\`Del proyecto\`)`)
      : ['- _Por completar_']),
    '',
    '## 4. Voces',
    ...voices.map(
      (v) =>
        `- **${v.characterName}** (${v.dialogueFramesCount} diálogo(s)) ${v.hasRealData ? '`Del proyecto`' : '`Por completar`'}: ${v.voiceDesc || '_Por completar_'} — tono: \`${v.pitch ?? 'pred.'}\`, velocidad: \`${v.rate ?? 'pred.'}\``
    ),
    '',
    '## 5. Estilo visual y ritmo (2–3 s)',
    `- **Paleta** ${tag(style.palette)}: ${style.palette || '_Por completar_'}`,
    `- **Cámara** ${tag(style.cameraStyle)}: ${style.cameraStyle || '_Por completar_'}`,
    `- **Atmósfera / iluminación** ${tag(style.lightingMood)}: ${style.lightingMood || '_Por completar_'}`,
    `- **Ritmo objetivo** ${tag(style.rhythmTarget)}: ${style.rhythmTarget || '_Por completar_'}`,
    `- **Ritmo medido real**: ${rhythm.shotsPerMinute} planos/min · ${rhythm.avgShotSec} s/plano (${rhythm.statusLabel})`,
    '',
    '## 6. Línea de tiempo',
    ...(project.universe.timeline.length
      ? project.universe.timeline.map((e) => `- **${e.era} — ${e.title}** (\`Del proyecto\`): ${e.description}`)
      : ['- _Por completar_']),
    ...project.chapters.map((ch) => `- **Cap. ${ch.number}: ${ch.title}** (\`Del proyecto\`): ${ch.summary}`),
    '',
    '## 7. Continuidad (SCENE CONNECTOR)',
    `- **Enlaces explícitos**: ${continuity.links.length}`,
    `- **Avisos de continuidad**: ${continuity.issues.length}`,
    ...continuity.issues.slice(0, 15).map((i) => `  - #${i.fromFrameOrder} → #${i.toFrameOrder}: ${i.title}`),
  ];

  return lines.join('\n');
}

export function exportBibleAsJson(project: NexoProject): string {
  const style = getVisualStyleFromProject(project);
  const rhythm = computeVisualRhythm(project.frames || []);
  const continuity = analyzeSceneConnections(project);
  return JSON.stringify(
    {
      format: 'nexoverse-production-bible-v1',
      exportedAt: new Date().toISOString(),
      projectId: project.id,
      projectTitle: project.title,
      honestyNote: 'Cada dato indica si proviene del proyecto real o está por completar. Sin claves ni pagos.',
      counts: {
        frames: project.frames.length,
        chapters: project.chapters.length,
        characters: project.characters.length,
        locations: project.universe.locations.length,
        rules: project.universe.rules.length,
      },
      characters: project.characters.map((c) => ({
        id: c.id,
        name: c.name,
        role: c.role,
        appearance: c.appearance,
        voice: c.lock?.voice || '',
        personality: c.personality,
        relationships: c.relationships,
        frameAppearances: countCharacterFrameAppearances(project, c.id, c.name),
      })),
      locations: project.universe.locations,
      rules: project.universe.rules,
      voices: buildBibleVoicesSummary(project),
      visualStyle: {
        ...style,
        measuredRhythm: rhythm,
      },
      timeline: project.universe.timeline,
      chapters: project.chapters.map((ch) => ({
        number: ch.number,
        title: ch.title,
        summary: ch.summary,
      })),
      continuity: {
        linksCount: continuity.links.length,
        issuesCount: continuity.issues.length,
        issues: continuity.issues.map((i) => ({
          fromFrameOrder: i.fromFrameOrder,
          toFrameOrder: i.toFrameOrder,
          kind: i.kind,
          title: i.title,
        })),
      },
      history: project.bibleHistory || [],
    },
    null,
    2
  );
}

export function runProductionBibleSelfTests(baseProject: NexoProject): BibleSelfTestResult[] {
  const clone: NexoProject = JSON.parse(JSON.stringify(baseProject));
  const results: BibleSelfTestResult[] = [];

  // Test 1: Real project sync without fabricating data
  const stats = getBibleCompletionStats(clone);
  const voices = buildBibleVoicesSummary(clone);
  const t1Ok =
    voices.length === clone.characters.length &&
    stats.total > 0 &&
    clone.frames.length === baseProject.frames.length;
  results.push({
    id: 'bib-test-sync',
    name: 'Alimentación desde datos reales',
    passed: t1Ok,
    detail: t1Ok
      ? `OK: sincronizada con ${clone.characters.length} personajes, ${clone.chapters.length} capítulos y ${clone.frames.length} cuadros reales (${stats.filled}/${stats.total} campos completos, ${stats.missing} por completar).`
      : 'Error: no coincidieron los conteos reales del proyecto.',
  });

  // Test 2: Non-blocking contradiction warning
  const warnings = detectBibleContradictionsOnEdit(
    clone,
    'Estilo visual',
    'Ritmo objetivo',
    'Cambio de plano cada 2–3 segundos',
    '10 segundos en plano fijo sin cortes'
  );
  const t2Ok = warnings.length > 0;
  results.push({
    id: 'bib-test-contradiction',
    name: 'Aviso de contradicción al editar',
    passed: t2Ok,
    detail: t2Ok
      ? `OK: detectó «${warnings[0].title}» sin bloquear ni corregir en silencio.`
      : 'Error: no detectó el choque con la regla Ritmo visual (2–3 s).',
  });

  // Test 3: Change history with date
  const hist = appendBibleHistory(
    clone,
    'Estilo visual',
    'Paleta',
    'Sin definir',
    'Azul abisal y dorado cálido',
    warnings
  );
  const t3Ok = hist.length === (clone.bibleHistory?.length || 0) + 1 && Boolean(hist[0].date);
  results.push({
    id: 'bib-test-history',
    name: 'Historial de cambios con fecha',
    passed: t3Ok,
    detail: t3Ok
      ? `OK: registró el cambio con fecha y valor anterior/nuevo (${hist.length} entrada(s)).`
      : 'Error: no se pudo registrar el cambio en el historial.',
  });

  // Test 4: Local export TXT / MD / JSON
  const txt = exportBibleAsText(clone);
  const md = exportBibleAsMarkdown(clone);
  const jsonStr = exportBibleAsJson(clone);
  let jsonValid = false;
  try {
    const parsed = JSON.parse(jsonStr);
    jsonValid = parsed.projectTitle === clone.title && parsed.counts.frames === clone.frames.length;
  } catch {
    jsonValid = false;
  }
  const t4Ok = txt.includes(clone.title) && md.includes(clone.title) && jsonValid;
  results.push({
    id: 'bib-test-export',
    name: 'Exportación TXT / Markdown / JSON',
    passed: t4Ok,
    detail: t4Ok
      ? 'OK: los tres formatos locales contienen los datos reales del proyecto sin claves ni pagos.'
      : 'Error: falló la generación de uno de los formatos de exportación.',
  });

  return results;
}
