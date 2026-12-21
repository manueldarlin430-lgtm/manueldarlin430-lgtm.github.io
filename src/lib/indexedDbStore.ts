import { NexoProject } from '../types';

const DB_NAME = 'nexoverse_studio_memory_db';
const DB_VERSION = 1;
const STORE_NAME = 'projects_backup';

export function isIndexedDbAvailable(): boolean {
  try {
    return typeof window !== 'undefined' && typeof window.indexedDB !== 'undefined';
  } catch {
    return false;
  }
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!isIndexedDbAvailable()) {
      return reject(new Error('IndexedDB no disponible en este entorno.'));
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('No se pudo abrir IndexedDB.'));
  });
}

export async function saveProjectsToIndexedDB(
  projects: NexoProject[]
): Promise<{ ok: boolean; syncedAt?: string; error?: string }> {
  try {
    const db = await openDb();
    const syncedAt = new Date().toISOString();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put({ key: 'all_projects', value: projects, syncedAt });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error || new Error('Error al escribir en IndexedDB.'));
    });
    db.close();
    return { ok: true, syncedAt };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'No se pudo respaldar en IndexedDB.',
    };
  }
}

export async function loadProjectsFromIndexedDB(): Promise<{
  ok: boolean;
  projects: NexoProject[];
  syncedAt?: string;
  error?: string;
}> {
  try {
    const db = await openDb();
    const record = await new Promise<{ value?: NexoProject[]; syncedAt?: string } | undefined>(
      (resolve, reject) => {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const store = tx.objectStore(STORE_NAME);
        const req = store.get('all_projects');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error || new Error('Error al leer IndexedDB.'));
      }
    );
    db.close();
    return {
      ok: true,
      projects: Array.isArray(record?.value) ? record!.value! : [],
      syncedAt: record?.syncedAt,
    };
  } catch (err) {
    return {
      ok: false,
      projects: [],
      error: err instanceof Error ? err.message : 'No se pudo leer IndexedDB.',
    };
  }
}
