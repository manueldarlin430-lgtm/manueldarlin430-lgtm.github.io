import { NexoProject } from '../types';
import {
  applyCharacterLockToPrompt,
  createDefaultLock,
  createExampleProject,
} from '../data/exampleProject';
import {
  createDefaultLessons,
  createDefaultUpdateProposals,
} from '../data/learningDefaults';
import { ensureVerticalTestEpisode } from '../data/verticalEpisode';
import { createDefault15Stages } from '../data/oneWordPlanner';

const STORAGE_KEY = 'nexoverse_studio_projects_v1';
const ACTIVE_KEY = 'nexoverse_studio_active_id_v1';

function migrateProject(raw: NexoProject): NexoProject {
  // Seamlessly replace old unedited example id with "El Último Recuerdo"
  if (raw.id === 'proyecto-ejemplo-reloj-sumergido') {
    const fresh = ensureVerticalTestEpisode(createExampleProject());
    return { ...fresh, productionPlan15: createDefault15Stages(fresh) };
  }

  const characters = (raw.characters || []).map((c) => ({
    ...c,
    lock: c.lock || createDefaultLock({ age: c.age }),
  }));

  const frames = (raw.frames || []).map((f) => {
    const charIds = Array.isArray(f.characterIds) ? f.characterIds : [];
    const effects = Array.isArray(f.effects) ? f.effects : [];
    return {
      ...f,
      characterIds: charIds,
      effects,
      imagePrompt: f.imagePrompt
        ? applyCharacterLockToPrompt(f.imagePrompt, charIds, characters)
        : '',
    };
  });

  const memory = Array.isArray(raw.memory)
    ? raw.memory
    : [
        {
          id: 'mem-migrated-1',
          category: 'hecho' as const,
          title: `Continuidad de ${raw.universe?.name || raw.title}`,
          detail: raw.subtitle || raw.seed?.idea || 'Proyecto guardado en NexoVerse Universe.',
          source: 'Migración automática',
        },
      ];

  const directorHistory = (raw.directorHistory || []).map((m) => ({
    ...m,
    plan: Array.isArray(m.plan)
      ? m.plan
      : ['Analizar pedido en español', 'Ejecutar cambios en el proyecto', 'Guardar resumen en el historial'],
  }));

  const favoriteEffects = Array.isArray(raw.favoriteEffects) ? raw.favoriteEffects : [];
  const lessons = Array.isArray(raw.lessons) ? raw.lessons : createDefaultLessons();
  const teachings = Array.isArray(raw.teachings) ? raw.teachings : [];
  const updateProposals = Array.isArray(raw.updateProposals)
    ? raw.updateProposals
    : createDefaultUpdateProposals();
  const snapshots = Array.isArray(raw.snapshots) ? raw.snapshots : [];
  const qualityTotalEnabled =
    typeof raw.qualityTotalEnabled === 'boolean' ? raw.qualityTotalEnabled : true;
  const approvedScenes = Array.isArray(raw.approvedScenes) ? raw.approvedScenes : [];

  const withEpisode = ensureVerticalTestEpisode({
    ...raw,
    characters,
    frames,
    memory,
    directorHistory,
    favoriteEffects,
    lessons,
    teachings,
    updateProposals,
    snapshots,
    qualityTotalEnabled,
    approvedScenes,
  });

  const productionPlan15 =
    Array.isArray(raw.productionPlan15) && raw.productionPlan15.length === 15
      ? raw.productionPlan15
      : createDefault15Stages(withEpisode);

  return {
    ...withEpisode,
    productionPlan15,
  };
}

export function loadProjects(): NexoProject[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const ex = ensureVerticalTestEpisode(createExampleProject());
      saveProjects([ex]);
      return [ex];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      const ex = ensureVerticalTestEpisode(createExampleProject());
      saveProjects([ex]);
      return [ex];
    }
    const validEntries = parsed.filter(
      (item): item is NexoProject => Boolean(item) && typeof item === 'object' && typeof item.id === 'string'
    );
    if (validEntries.length === 0) {
      const ex = ensureVerticalTestEpisode(createExampleProject());
      saveProjects([ex]);
      return [ex];
    }
    const migrated = validEntries.map(migrateProject);
    saveProjects(migrated);
    return migrated;
  } catch {
    return [ensureVerticalTestEpisode(createExampleProject())];
  }
}

export function saveProjects(projects: NexoProject[]): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(projects));
    return true;
  } catch {
    return false;
  }
}

export function loadActiveProjectId(projects: NexoProject[]): string {
  try {
    const saved = window.localStorage.getItem(ACTIVE_KEY);
    if (saved && projects.some((p) => p.id === saved)) return saved;
  } catch {
    // ignore storage errors
  }
  return projects[0]?.id ?? '';
}

export function saveActiveProjectId(id: string): void {
  try {
    window.localStorage.setItem(ACTIVE_KEY, id);
  } catch {
    // ignore
  }
}
