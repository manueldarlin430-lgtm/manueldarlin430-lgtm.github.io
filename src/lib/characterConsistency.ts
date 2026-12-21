import {
  CanvasFrame,
  CharacterConsistencySummary,
  CharacterData,
  CharacterMasterSheet,
  ConsistencyDiscrepancy,
  MasterSheetFields,
  MasterSheetReference,
  NexoProject,
} from '../types';
import { uid } from './storyGenerator';

export const MASTER_FIELD_LABELS: Record<keyof MasterSheetFields, string> = {
  face: 'Rostro',
  hair: 'Cabello',
  eyes: 'Ojos',
  clothing: 'Vestuario',
  voice: 'Voz',
  gestures: 'Gestos',
};

const COLOR_KEYWORDS = [
  'negro',
  'negra',
  'negros',
  'negras',
  'castaño',
  'castaña',
  'castaños',
  'castañas',
  'marrón',
  'marrones',
  'rubio',
  'rubia',
  'rubios',
  'rubias',
  'pelirrojo',
  'pelirroja',
  'rojo',
  'roja',
  'rojos',
  'azul',
  'azules',
  'verde',
  'verdes',
  'gris',
  'grises',
  'blanco',
  'blanca',
  'plateado',
  'plateada',
  'dorado',
  'dorada',
  'ámbar',
  'violeta',
  'morado',
  'miel',
  'turquesa',
  'avellana',
];

function normalizeColorRoot(word: string): string {
  const w = word.toLowerCase();
  if (w.startsWith('negr')) return 'negro';
  if (w.startsWith('castañ')) return 'castaño';
  if (w.startsWith('marr')) return 'marrón';
  if (w.startsWith('rubi')) return 'rubio';
  if (w.startsWith('pelirroj') || w.startsWith('roj')) return 'rojo';
  if (w.startsWith('azul')) return 'azul';
  if (w.startsWith('verd')) return 'verde';
  if (w.startsWith('gris')) return 'gris';
  if (w.startsWith('blanc')) return 'blanco';
  if (w.startsWith('platead')) return 'plateado';
  if (w.startsWith('dorad')) return 'dorado';
  if (w.startsWith('morad') || w.startsWith('violet')) return 'violeta';
  return w;
}

function extractColors(text: string): string[] {
  const lower = (text || '').toLowerCase();
  const found = new Set<string>();
  for (const kw of COLOR_KEYWORDS) {
    const regex = new RegExp(`\\b${kw}\\b`, 'i');
    if (regex.test(lower)) {
      found.add(normalizeColorRoot(kw));
    }
  }
  return Array.from(found);
}

function extractEyesSnippet(sourceText: string): string {
  const match = (sourceText || '').match(/ojos?\s+[^.,;\n]+/i);
  if (match) return match[0].trim();
  return '';
}

function firstMeaningfulToken(text: string): string {
  const stop = new Set([
    'de',
    'del',
    'la',
    'las',
    'el',
    'los',
    'con',
    'sin',
    'para',
    'por',
    'una',
    'uno',
    'unos',
    'unas',
    'muy',
    'pero',
    'que',
    'voz',
    'ojos',
    'pelo',
    'cabello',
    'rostro',
    'ropa',
    'estilo',
    'tipo',
  ]);
  const words = (text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 4 && !stop.has(w));
  return words[0] || '';
}

function buildMasterTagBlock(char: CharacterData, sheet: CharacterMasterSheet): string {
  const parts = [
    sheet.fields.face ? `rostro: ${sheet.fields.face}` : '',
    sheet.fields.hair ? `cabello: ${sheet.fields.hair}` : '',
    sheet.fields.eyes ? `ojos: ${sheet.fields.eyes}` : '',
    sheet.fields.clothing ? `vestuario: ${sheet.fields.clothing}` : '',
    sheet.fields.gestures ? `gestos: ${sheet.fields.gestures}` : '',
  ].filter(Boolean);
  return `[FICHA MAESTRA v${sheet.version} · ${char.name}: ${parts.join('; ')}]`;
}

function mergeMasterTagIntoPrompt(
  prompt: string,
  char: CharacterData,
  sheet: CharacterMasterSheet
): string {
  const cleanPrompt = (prompt || '').trim();
  const block = buildMasterTagBlock(char, sheet);
  const escapedName = char.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const existingPattern = new RegExp(`\\[FICHA MAESTRA v\\d+ · ${escapedName}:[^\\]]*\\]`, 'i');
  if (existingPattern.test(cleanPrompt)) {
    return cleanPrompt.replace(existingPattern, block);
  }
  return cleanPrompt ? `${cleanPrompt}\n${block}` : block;
}

/* -------------------------------------------------------------------------- */
/* MASTER SHEET LIFECYCLE (PROTECTED — CHANGES REQUIRE DANIEL'S APPROVAL)     */
/* -------------------------------------------------------------------------- */

export function getOrInitMasterSheet(char: CharacterData): CharacterMasterSheet {
  if (char.masterSheet) return char.masterSheet;

  const lock = char.lock || {
    locked: false,
    face: '',
    hair: '',
    clothing: '',
    colors: '',
    age: char.age || '',
    voice: '',
    fixedTraits: '',
  };

  const combinedAppearance = `${lock.face} ${char.appearance} ${lock.fixedTraits}`.trim();
  const fields: MasterSheetFields = {
    face: lock.face?.trim() || char.appearance?.trim() || '',
    hair: lock.hair?.trim() || '',
    eyes: extractEyesSnippet(combinedAppearance),
    clothing: lock.clothing?.trim() || '',
    voice: lock.voice?.trim() || char.speechStyle?.trim() || '',
    gestures: lock.fixedTraits?.trim() || '',
  };

  const now = new Date().toISOString();
  return {
    version: 1,
    protected: true,
    updatedAt: now,
    approvedBy: 'Inicializada desde CHARACTER LOCK',
    fields,
    references: [],
    versions: [
      {
        version: 1,
        approvedAt: now,
        approvedBy: 'Sistema (base inicial)',
        summary: 'Versión inicial creada sin borrar ningún dato previo.',
        snapshot: { ...fields },
      },
    ],
    changeHistory: [
      {
        id: uid('mhist'),
        date: now,
        action: 'Ficha maestra creada',
        detail: 'Protegida automáticamente con los rasgos actuales de CHARACTER LOCK.',
        version: 1,
      },
    ],
  };
}

export function proposeMasterSheetChange(
  char: CharacterData,
  proposedFields: MasterSheetFields,
  proposedSummary: string
): CharacterData {
  const sheet = getOrInitMasterSheet(char);
  const now = new Date().toISOString();
  const nextSheet: CharacterMasterSheet = {
    ...sheet,
    pendingChange: {
      id: uid('mchg'),
      createdAt: now,
      proposedSummary: proposedSummary.trim() || 'Actualización propuesta a la ficha maestra',
      proposedFields: { ...proposedFields },
      status: 'pendiente',
    },
    changeHistory: [
      {
        id: uid('mhist'),
        date: now,
        action: 'Cambio propuesto (pendiente)',
        detail: proposedSummary.trim() || 'Esperando aprobación de Daniel antes de modificar la ficha.',
        version: sheet.version,
      },
      ...sheet.changeHistory,
    ],
  };
  return { ...char, masterSheet: nextSheet };
}

export function approveMasterSheetChange(char: CharacterData): CharacterData {
  const sheet = getOrInitMasterSheet(char);
  if (!sheet.pendingChange) return char;

  const now = new Date().toISOString();
  const nextVersion = sheet.version + 1;
  const approvedFields: MasterSheetFields = { ...sheet.pendingChange.proposedFields };
  const summary = sheet.pendingChange.proposedSummary;

  const nextSheet: CharacterMasterSheet = {
    ...sheet,
    version: nextVersion,
    protected: true,
    updatedAt: now,
    approvedBy: 'Daniel',
    fields: approvedFields,
    versions: [
      {
        version: nextVersion,
        approvedAt: now,
        approvedBy: 'Daniel',
        summary,
        snapshot: { ...approvedFields },
      },
      ...sheet.versions,
    ],
    changeHistory: [
      {
        id: uid('mhist'),
        date: now,
        action: `Cambio aprobado → v${nextVersion}`,
        detail: summary,
        version: nextVersion,
      },
      ...sheet.changeHistory,
    ],
    pendingChange: undefined,
  };

  // Sync safely into CHARACTER LOCK without deleting colors/age/locked flags
  const nextLock = {
    ...(char.lock || {
      locked: true,
      face: '',
      hair: '',
      clothing: '',
      colors: '',
      age: char.age || '',
      voice: '',
      fixedTraits: '',
    }),
    locked: true,
    face: approvedFields.face || char.lock?.face || '',
    hair: approvedFields.hair || char.lock?.hair || '',
    clothing: approvedFields.clothing || char.lock?.clothing || '',
    voice: approvedFields.voice || char.lock?.voice || '',
    fixedTraits: approvedFields.gestures || char.lock?.fixedTraits || '',
  };

  return { ...char, lock: nextLock, masterSheet: nextSheet };
}

export function rejectMasterSheetChange(char: CharacterData, reason?: string): CharacterData {
  const sheet = getOrInitMasterSheet(char);
  if (!sheet.pendingChange) return char;

  const now = new Date().toISOString();
  const nextSheet: CharacterMasterSheet = {
    ...sheet,
    changeHistory: [
      {
        id: uid('mhist'),
        date: now,
        action: 'Cambio rechazado',
        detail:
          reason?.trim() ||
          `Se rechazó «${sheet.pendingChange.proposedSummary}». La ficha maestra v${sheet.version} se mantuvo intacta.`,
        version: sheet.version,
      },
      ...sheet.changeHistory,
    ],
    pendingChange: undefined,
  };
  return { ...char, masterSheet: nextSheet };
}

export function proposeRestoreVersion(char: CharacterData, versionNumber: number): CharacterData {
  const sheet = getOrInitMasterSheet(char);
  const target = sheet.versions.find((v) => v.version === versionNumber);
  if (!target) return char;
  return proposeMasterSheetChange(
    char,
    { ...target.snapshot },
    `Restaurar datos de la versión v${target.version} («${target.summary}»)`
  );
}

export function addMasterSheetReference(
  char: CharacterData,
  label: string,
  note: string,
  imageUrl?: string,
  approvedByDaniel = true
): CharacterData {
  const sheet = getOrInitMasterSheet(char);
  const now = new Date().toISOString();
  const ref: MasterSheetReference = {
    id: uid('mref'),
    label: label.trim() || `Referencia #${sheet.references.length + 1}`,
    note: note.trim(),
    imageUrl,
    approvedByDaniel,
    addedAt: now,
  };
  return {
    ...char,
    masterSheet: {
      ...sheet,
      updatedAt: now,
      references: [ref, ...sheet.references],
      changeHistory: [
        {
          id: uid('mhist'),
          date: now,
          action: approvedByDaniel ? 'Referencia aprobada agregada' : 'Referencia agregada (pendiente)',
          detail: `«${ref.label}» vinculada a la ficha v${sheet.version}.`,
          version: sheet.version,
        },
        ...sheet.changeHistory,
      ],
    },
  };
}

export function toggleMasterReferenceApproval(char: CharacterData, refId: string): CharacterData {
  const sheet = getOrInitMasterSheet(char);
  const now = new Date().toISOString();
  const target = sheet.references.find((r) => r.id === refId);
  if (!target) return char;
  const nextApproved = !target.approvedByDaniel;
  return {
    ...char,
    masterSheet: {
      ...sheet,
      references: sheet.references.map((r) =>
        r.id === refId ? { ...r, approvedByDaniel: nextApproved } : r
      ),
      changeHistory: [
        {
          id: uid('mhist'),
          date: now,
          action: nextApproved ? 'Referencia aprobada por Daniel' : 'Referencia marcada pendiente',
          detail: `«${target.label}»`,
          version: sheet.version,
        },
        ...sheet.changeHistory,
      ],
    },
  };
}

export function removeMasterReference(char: CharacterData, refId: string): CharacterData {
  const sheet = getOrInitMasterSheet(char);
  const now = new Date().toISOString();
  const target = sheet.references.find((r) => r.id === refId);
  if (!target) return char;
  return {
    ...char,
    masterSheet: {
      ...sheet,
      references: sheet.references.filter((r) => r.id !== refId),
      changeHistory: [
        {
          id: uid('mhist'),
          date: now,
          action: 'Referencia quitada',
          detail: `Se quitó «${target.label}» de la ficha v${sheet.version}.`,
          version: sheet.version,
        },
        ...sheet.changeHistory,
      ],
    },
  };
}

/* -------------------------------------------------------------------------- */
/* INCONSISTENCY DETECTOR & HONEST ESTIMATED SCORE                            */
/* -------------------------------------------------------------------------- */

function characterAppearsInFrame(char: CharacterData, frame: CanvasFrame): {
  appears: boolean;
  linkedById: boolean;
  speaksHere: boolean;
} {
  const linkedById = (frame.characterIds || []).includes(char.id);
  const firstName = char.name.split(/\s+/)[0].toLowerCase();
  const fullName = char.name.toLowerCase();
  const speakerLower = (frame.speaker || '').toLowerCase();
  const dialogueLower = (frame.dialogue || '').toLowerCase();
  const descAndPrompt = `${frame.imageDescription || ''} ${frame.imagePrompt || ''}`.toLowerCase();

  const speaksHere =
    (Boolean(firstName) && speakerLower.includes(firstName)) ||
    dialogueLower.startsWith(`${firstName}:`) ||
    dialogueLower.startsWith(`${fullName}:`);

  const mentioned =
    Boolean(firstName) &&
    firstName.length >= 3 &&
    (descAndPrompt.includes(firstName) || speaksHere);

  return {
    appears: linkedById || mentioned,
    linkedById,
    speaksHere,
  };
}

export function analyzeProjectConsistency(project: NexoProject): {
  discrepancies: ConsistencyDiscrepancy[];
  summaries: CharacterConsistencySummary[];
  overallEstimatedMatchPct: number;
  totalChecks: number;
  missingVerificationCount: number;
} {
  const discrepancies: ConsistencyDiscrepancy[] = [];
  const summaries: CharacterConsistencySummary[] = [];
  let totalChecks = 0;

  for (const char of project.characters) {
    const sheet = getOrInitMasterSheet(char);
    const f = sheet.fields;
    let checkedFrames = 0;
    let framesWithImage = 0;
    let charDiscrepancies = 0;
    let checksPassed = 0;
    let checksRunForChar = 0;

    for (const frame of project.frames) {
      const presence = characterAppearsInFrame(char, frame);
      if (!presence.appears) continue;

      checkedFrames++;
      totalChecks++;
      if (frame.imageUrl) framesWithImage++;

      const promptText = `${frame.imagePrompt || ''} ${frame.imageDescription || ''}`;
      const promptLower = promptText.toLowerCase();
      const proposedPrompt = mergeMasterTagIntoPrompt(frame.imagePrompt, char, sheet);

      // 1. Hair color contradiction check
      if (f.hair.trim()) {
        checksRunForChar++;
        const masterHairColors = extractColors(f.hair);
        const hairMention = promptText.match(/(?:cabello|pelo)\s+(?:de\s+color\s+)?([a-záéíóúñ]+)/i);
        const promptHairColor = hairMention ? extractColors(hairMention[1]) : [];
        if (
          masterHairColors.length > 0 &&
          promptHairColor.length > 0 &&
          !masterHairColors.some((mc) => promptHairColor.includes(mc))
        ) {
          charDiscrepancies++;
          discrepancies.push({
            id: `disc-${frame.id}-${char.id}-hair-color`,
            frameId: frame.id,
            frameOrder: frame.order,
            frameTitle: frame.title,
            characterId: char.id,
            characterName: char.name,
            field: 'hair',
            fieldLabel: 'Cabello',
            severity: 'alta',
            masterValue: f.hair,
            foundDetail: `El cuadro describe «${hairMention![0]}», distinto a la ficha maestra.`,
            proposedPrompt,
            assignCharacterId: !presence.linkedById,
            missingToVerify: 'Verificar visualmente el color real de cabello en la imagen final.',
          });
        } else {
          const tok = firstMeaningfulToken(f.hair);
          if (tok && !promptLower.includes(tok)) {
            charDiscrepancies++;
            discrepancies.push({
              id: `disc-${frame.id}-${char.id}-hair-miss`,
              frameId: frame.id,
              frameOrder: frame.order,
              frameTitle: frame.title,
              characterId: char.id,
              characterName: char.name,
              field: 'hair',
              fieldLabel: 'Cabello',
              severity: 'media',
              masterValue: f.hair,
              foundDetail: 'El prompt no incluye el detalle de cabello fijado en la ficha maestra.',
              proposedPrompt,
              assignCharacterId: !presence.linkedById,
              missingToVerify: 'Revisar que el cabello coincida con la referencia aprobada.',
            });
          } else {
            checksPassed++;
          }
        }
      }

      // 2. Eyes color contradiction / missing check
      if (f.eyes.trim()) {
        checksRunForChar++;
        const masterEyeColors = extractColors(f.eyes);
        const eyeMention = promptText.match(/ojos\s+(?:de\s+color\s+)?([a-záéíóúñ]+)/i);
        const promptEyeColor = eyeMention ? extractColors(eyeMention[1]) : [];
        if (
          masterEyeColors.length > 0 &&
          promptEyeColor.length > 0 &&
          !masterEyeColors.some((mc) => promptEyeColor.includes(mc))
        ) {
          charDiscrepancies++;
          discrepancies.push({
            id: `disc-${frame.id}-${char.id}-eyes-color`,
            frameId: frame.id,
            frameOrder: frame.order,
            frameTitle: frame.title,
            characterId: char.id,
            characterName: char.name,
            field: 'eyes',
            fieldLabel: 'Ojos',
            severity: 'alta',
            masterValue: f.eyes,
            foundDetail: `El cuadro describe «${eyeMention![0]}», distinto a la ficha maestra.`,
            proposedPrompt,
            assignCharacterId: !presence.linkedById,
            missingToVerify: 'Confirmar el color exacto de ojos en el render o dibujo.',
          });
        } else {
          checksPassed++;
        }
      }

      // 3. Face missing check (only if prompt lacks locked master block and key token)
      if (f.face.trim()) {
        checksRunForChar++;
        const tok = firstMeaningfulToken(f.face);
        const hasMasterBlock = promptLower.includes('ficha maestra') || promptLower.includes('character lock');
        if (tok && !promptLower.includes(tok) && !hasMasterBlock) {
          charDiscrepancies++;
          discrepancies.push({
            id: `disc-${frame.id}-${char.id}-face-miss`,
            frameId: frame.id,
            frameOrder: frame.order,
            frameTitle: frame.title,
            characterId: char.id,
            characterName: char.name,
            field: 'face',
            fieldLabel: 'Rostro',
            severity: 'media',
            masterValue: f.face,
            foundDetail: 'El prompt no incluye los rasgos fijos del rostro de la ficha maestra.',
            proposedPrompt,
            assignCharacterId: !presence.linkedById,
            missingToVerify: 'Sin comparación facial automática: verificar rostro a simple vista.',
          });
        } else {
          checksPassed++;
        }
      }

      // 4. Clothing check
      if (f.clothing.trim()) {
        checksRunForChar++;
        const tok = firstMeaningfulToken(f.clothing);
        const hasMasterBlock = promptLower.includes('ficha maestra');
        if (tok && !promptLower.includes(tok) && !hasMasterBlock) {
          charDiscrepancies++;
          discrepancies.push({
            id: `disc-${frame.id}-${char.id}-clothing-miss`,
            frameId: frame.id,
            frameOrder: frame.order,
            frameTitle: frame.title,
            characterId: char.id,
            characterName: char.name,
            field: 'clothing',
            fieldLabel: 'Vestuario',
            severity: 'media',
            masterValue: f.clothing,
            foundDetail: 'El prompt omite el vestuario protegido de la ficha maestra.',
            proposedPrompt,
            assignCharacterId: !presence.linkedById,
            missingToVerify: 'Confirmar que el vestuario corresponda a esta escena.',
          });
        } else {
          checksPassed++;
        }
      }

      // 5. Voice mismatch check when this character speaks
      if (presence.speaksHere && f.voice.trim()) {
        checksRunForChar++;
        const frameVoiceLower = (frame.voice || '').toLowerCase();
        const masterVoiceToken = firstMeaningfulToken(f.voice);
        if (!frameVoiceLower.trim()) {
          charDiscrepancies++;
          discrepancies.push({
            id: `disc-${frame.id}-${char.id}-voice-empty`,
            frameId: frame.id,
            frameOrder: frame.order,
            frameTitle: frame.title,
            characterId: char.id,
            characterName: char.name,
            field: 'voice',
            fieldLabel: 'Voz',
            severity: 'baja',
            masterValue: f.voice,
            foundDetail: `${char.name} habla aquí, pero el cuadro no tiene voz asignada.`,
            proposedPrompt: frame.imagePrompt,
            proposedVoice: f.voice,
            assignCharacterId: !presence.linkedById,
            missingToVerify: 'Escuchar la voz en NEXO CINEMA o NEXO AUDIO.',
          });
        } else if (masterVoiceToken && !frameVoiceLower.includes(masterVoiceToken) && !frameVoiceLower.includes(char.name.toLowerCase().split(' ')[0])) {
          charDiscrepancies++;
          discrepancies.push({
            id: `disc-${frame.id}-${char.id}-voice-diff`,
            frameId: frame.id,
            frameOrder: frame.order,
            frameTitle: frame.title,
            characterId: char.id,
            characterName: char.name,
            field: 'voice',
            fieldLabel: 'Voz',
            severity: 'media',
            masterValue: f.voice,
            foundDetail: `Voz actual («${frame.voice}») distinta al perfil maestro.`,
            proposedPrompt: frame.imagePrompt,
            proposedVoice: f.voice,
            assignCharacterId: !presence.linkedById,
            missingToVerify: 'Confirmar si el cambio de voz es intencional en esta escena.',
          });
        } else {
          checksPassed++;
        }
      }

      // 6. Gestures hint check (low severity if master gestures defined & frame performance gestures empty)
      if (f.gestures.trim() && presence.linkedById && !frame.performance?.gestures?.trim()) {
        checksRunForChar++;
        discrepancies.push({
          id: `disc-${frame.id}-${char.id}-gestures`,
          frameId: frame.id,
          frameOrder: frame.order,
          frameTitle: frame.title,
          characterId: char.id,
          characterName: char.name,
          field: 'gestures',
          fieldLabel: 'Gestos',
          severity: 'baja',
          masterValue: f.gestures,
          foundDetail: 'Este cuadro aún no anota gestos del personaje en CHARACTER PERFORMANCE.',
          proposedPrompt,
          assignCharacterId: !presence.linkedById,
          missingToVerify: 'Revisar actuación y postura en NEXO CINEMA.',
        });
        charDiscrepancies++;
      } else if (f.gestures.trim()) {
        checksRunForChar++;
        checksPassed++;
      }
    }

    const approvedRefsCount = sheet.references.filter((r) => r.approvedByDaniel).length;
    const missingVerification: string[] = [];

    if (!f.eyes.trim()) missingVerification.push('Falta completar «Ojos» en la ficha maestra.');
    if (!f.hair.trim()) missingVerification.push('Falta completar «Cabello» en la ficha maestra.');
    if (!f.face.trim()) missingVerification.push('Falta completar «Rostro» en la ficha maestra.');
    if (!f.clothing.trim()) missingVerification.push('Falta completar «Vestuario» en la ficha maestra.');
    if (approvedRefsCount === 0) {
      missingVerification.push('No hay referencias visuales aprobadas por Daniel.');
    }
    if (checkedFrames > 0 && framesWithImage < checkedFrames) {
      missingVerification.push(
        `Faltan imágenes subidas en ${checkedFrames - framesWithImage} de ${checkedFrames} cuadro(s).`
      );
    }
    missingVerification.push(
      'Identidad facial real no comprobada automáticamente (requiere revisión visual de Daniel).'
    );

    // Honest estimate capped below 100 when visual verification is missing
    const completenessItems = [f.face, f.hair, f.eyes, f.clothing, f.voice, f.gestures].filter((v) =>
      v.trim()
    ).length;
    const profileScore = (completenessItems / 6) * 35;
    const refBonus = approvedRefsCount > 0 ? 15 : 0;
    const textMatchScore =
      checksRunForChar > 0 ? (checksPassed / checksRunForChar) * 45 : 25;
    const rawEstimate = Math.round(profileScore + refBonus + textMatchScore);
    // Honest cap: never claim 100% identical face without real visual AI check
    const estimatedMatchPct = Math.max(0, Math.min(92, rawEstimate));

    summaries.push({
      characterId: char.id,
      characterName: char.name,
      version: sheet.version,
      checkedFrames,
      framesWithImage,
      approvedRefsCount,
      estimatedMatchPct,
      visualFaceVerified: false,
      missingVerification,
      discrepancyCount: charDiscrepancies,
    });
  }

  const overallEstimatedMatchPct =
    summaries.length > 0
      ? Math.round(summaries.reduce((acc, s) => acc + s.estimatedMatchPct, 0) / summaries.length)
      : 0;

  const missingVerificationCount = summaries.reduce(
    (acc, s) => acc + s.missingVerification.length,
    0
  );

  return {
    discrepancies,
    summaries,
    overallEstimatedMatchPct,
    totalChecks,
    missingVerificationCount,
  };
}

export function applyApprovedConsistencyFixes(
  project: NexoProject,
  approvedIds: string[]
): { updatedProject: NexoProject; appliedCount: number } {
  const { discrepancies } = analyzeProjectConsistency(project);
  const toApply = discrepancies.filter((d) => approvedIds.includes(d.id));
  if (toApply.length === 0) return { updatedProject: project, appliedCount: 0 };

  const now = new Date().toISOString();
  const nextFrames = project.frames.map((frame) => {
    const frameFixes = toApply.filter((d) => d.frameId === frame.id);
    if (frameFixes.length === 0) return frame;

    let nextPrompt = frame.imagePrompt;
    let nextVoice = frame.voice;
    let nextCharIds = [...(frame.characterIds || [])];
    let nextPerf = frame.performance ? { ...frame.performance } : undefined;

    for (const fix of frameFixes) {
      if (fix.assignCharacterId && !nextCharIds.includes(fix.characterId)) {
        nextCharIds.push(fix.characterId);
      }
      if (fix.field === 'voice' && fix.proposedVoice) {
        nextVoice = fix.proposedVoice;
      } else if (fix.field === 'gestures') {
        nextPerf = {
          emotion: nextPerf?.emotion || '',
          expression: nextPerf?.expression || '',
          movement: nextPerf?.movement || '',
          gaze: nextPerf?.gaze || '',
          gestures: fix.masterValue,
        };
      } else {
        const char = project.characters.find((c) => c.id === fix.characterId);
        if (char) {
          const sheet = getOrInitMasterSheet(char);
          nextPrompt = mergeMasterTagIntoPrompt(nextPrompt, char, sheet);
        }
      }
    }

    return {
      ...frame,
      characterIds: nextCharIds,
      imagePrompt: nextPrompt,
      voice: nextVoice,
      performance: nextPerf,
    };
  });

  return {
    updatedProject: {
      ...project,
      updatedAt: now,
      frames: nextFrames,
      memory: [
        {
          id: uid('mem'),
          category: 'decision',
          title: `Consistencia aprobada (${toApply.length} ajuste${toApply.length === 1 ? '' : 's'})`,
          detail: `Daniel aprobó ${toApply.length} corrección(es) de NEXO CHARACTER CONSISTENCY sin borrar ningún cuadro ni texto original.`,
          source: 'NEXO CHARACTER CONSISTENCY',
        },
        ...(project.memory || []),
      ],
    },
    appliedCount: toApply.length,
  };
}
