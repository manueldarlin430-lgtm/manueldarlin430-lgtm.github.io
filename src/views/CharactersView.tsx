import { useState } from 'react';
import { Copy, Lock, Plus, RefreshCw, ScanFace, Trash2, Unlock } from 'lucide-react';
import { CharacterData, CharacterLock, NavSection, NexoProject } from '../types';
import {
  applyCharacterLockToPrompt,
  createDefaultLock,
} from '../data/exampleProject';
import { getOrInitMasterSheet } from '../lib/characterConsistency';
import { uid } from '../lib/storyGenerator';

interface CharactersViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onNavigate?: (section: NavSection) => void;
}

const CHARACTER_FIELDS: { key: keyof Omit<CharacterData, 'lock' | 'masterSheet'>; label: string; rows?: number }[] = [
  { key: 'appearance', label: 'Apariencia general', rows: 2 },
  { key: 'personality', label: 'Personalidad', rows: 2 },
  { key: 'backstory', label: 'Historia personal', rows: 2 },
  { key: 'motivation', label: 'Motivación', rows: 2 },
  { key: 'relationships', label: 'Relaciones', rows: 2 },
  { key: 'speechStyle', label: 'Forma de hablar', rows: 2 },
  { key: 'evolution', label: 'Evolución en la historia', rows: 2 },
];

const LOCK_FIELDS: { key: keyof Omit<CharacterLock, 'locked'>; label: string }[] = [
  { key: 'face', label: 'Rostro fijo' },
  { key: 'hair', label: 'Pelo fijo' },
  { key: 'clothing', label: 'Ropa fija' },
  { key: 'colors', label: 'Paleta de colores' },
  { key: 'age', label: 'Edad fija' },
  { key: 'voice', label: 'Voz fija' },
  { key: 'fixedTraits', label: 'Rasgos que nunca cambian' },
];

export function CharactersView({ project, onUpdateProject, onNavigate }: CharactersViewProps) {
  const [syncedMsg, setSyncedMsg] = useState<string | null>(null);

  const updateChar = (id: string, patch: Partial<CharacterData>) => {
    onUpdateProject((p) => {
      const nextChars = p.characters.map((c) => (c.id === id ? { ...c, ...patch } : c));
      return {
        ...p,
        updatedAt: new Date().toISOString(),
        characters: nextChars,
      };
    });
  };

  const updateLock = (id: string, patch: Partial<CharacterLock>) => {
    onUpdateProject((p) => {
      const nextChars = p.characters.map((c) => {
        if (c.id !== id) return c;
        const current = c.lock || createDefaultLock({ age: c.age });
        return { ...c, lock: { ...current, ...patch } };
      });
      const nextFrames = p.frames.map((f) => ({
        ...f,
        imagePrompt: applyCharacterLockToPrompt(f.imagePrompt, f.characterIds || [], nextChars),
      }));
      return {
        ...p,
        updatedAt: new Date().toISOString(),
        characters: nextChars,
        frames: nextFrames,
      };
    });
  };

  const syncAllFrames = () => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      frames: p.frames.map((f) => ({
        ...f,
        imagePrompt: applyCharacterLockToPrompt(f.imagePrompt, f.characterIds || [], p.characters),
      })),
    }));
    setSyncedMsg(`Rasgos bloqueados sincronizados en los ${project.frames.length} cuadros de NEXO INFINITY.`);
    window.setTimeout(() => setSyncedMsg(null), 2600);
  };

  const addCharacter = () => {
    const c: CharacterData = {
      id: uid('char'),
      name: `Nuevo personaje ${project.characters.length + 1}`,
      role: 'Secundario',
      age: '25 años',
      appearance: '',
      personality: '',
      backstory: '',
      motivation: '',
      relationships: '',
      speechStyle: '',
      evolution: '',
      lock: createDefaultLock({ age: '25 años' }),
    };
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: [...p.characters, c],
    }));
  };

  const duplicateChar = (char: CharacterData) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: [
        ...p.characters,
        {
          ...char,
          id: uid('char'),
          name: `${char.name} (copia)`,
          lock: { ...(char.lock || createDefaultLock({ age: char.age })) },
        },
      ],
    }));
  };

  const removeChar = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: p.characters.filter((c) => c.id !== id),
      frames: p.frames.map((f) => ({
        ...f,
        characterIds: (f.characterIds || []).filter((cid) => cid !== id),
      })),
    }));
  };

  return (
    <div className="space-y-7 pb-12">
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full bg-[#EAB44A]/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-12 left-10 h-44 w-44 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div className="relative flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-medium text-[#C4B5FD]">
              Consistencia visual y de voz en toda la saga
            </p>
            <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
              NEXO CHARACTER LOCK
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
              Cada personaje guarda una ficha fija que se inserta automáticamente en los prompts de
              NEXO INFINITY donde aparece, para conservar rostro, pelo, ropa, colores y edad en
              manga, anime, cómic y video.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('consistencia')}
                className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
              >
                <ScanFace className="h-4 w-4 text-[#F7CC6B]" />
                Ficha maestra · Consistencia
              </button>
            )}
            <button
              type="button"
              onClick={syncAllFrames}
              className="btn-violet flex min-h-[46px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#F7CC6B]" />
              Sincronizar en cuadros
            </button>
            <button
              type="button"
              onClick={addCharacter}
              className="btn-gold flex min-h-[46px] items-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold"
            >
              <Plus className="h-4 w-4" />
              Agregar personaje
            </button>
          </div>
        </div>
      </div>

      {syncedMsg && (
        <div className="rounded-xl border border-[#34A876]/40 bg-[#34A876]/12 px-4 py-3 text-sm text-[#D7F5E8]">
          {syncedMsg}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {project.characters.map((char) => {
          const lock = char.lock || createDefaultLock({ age: char.age });
          return (
            <article
              key={char.id}
              className={`cinema-card space-y-5 rounded-2xl p-5 sm:p-6 ${
                lock.locked ? 'shadow-[0_14px_40px_-20px_rgba(234,180,74,0.28)]' : ''
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-300/[0.12] pb-4">
                <div className="min-w-[200px] flex-1 space-y-2.5">
                  <input
                    value={char.name}
                    onChange={(e) => updateChar(char.id, { name: e.target.value })}
                    className="w-full border-b border-transparent bg-transparent pb-0.5 font-display text-2xl font-semibold text-white transition-colors focus:border-[#EAB44A]/70 focus:outline-none"
                  />
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono-num rounded-md border border-[#EAB44A]/40 bg-[#EAB44A]/12 px-2 py-0.5 text-[10px] font-semibold text-[#F7CC6B]">
                        Ficha maestra v{getOrInitMasterSheet(char).version}
                      </span>
                      {char.masterSheet?.pendingChange && (
                        <span className="rounded-md border border-amber-300/45 bg-amber-500/18 px-2 py-0.5 text-[10px] font-semibold text-[#FDE6A8]">
                          Cambio pendiente
                        </span>
                      )}
                    </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <input
                      value={char.role}
                      onChange={(e) => updateChar(char.id, { role: e.target.value })}
                      placeholder="Rol en la historia"
                      className="min-h-[40px] rounded-xl border border-violet-300/[0.14] bg-[#080B18] px-3 text-xs font-medium text-[#F7CC6B]"
                    />
                    <input
                      value={char.age}
                      onChange={(e) => updateChar(char.id, { age: e.target.value })}
                      placeholder="Edad"
                      className="min-h-[40px] rounded-xl border border-violet-300/[0.14] bg-[#080B18] px-3 text-xs text-[#C4CCE2]"
                    />
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => duplicateChar(char)}
                    aria-label={`Duplicar ${char.name}`}
                    className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-violet-300/[0.16] text-[#C4CCE2] transition-colors hover:border-[#EAB44A]/50 hover:bg-violet-500/15"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => removeChar(char.id)}
                    aria-label={`Borrar ${char.name}`}
                    className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-xl border border-violet-300/[0.16] text-[#C4CCE2] transition-colors hover:border-[#E05263]/60 hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {/* NEXO CHARACTER LOCK Panel */}
              <section
                className={`space-y-3.5 rounded-xl border p-4 transition-colors ${
                  lock.locked
                    ? 'border-[#EAB44A]/38 bg-gradient-to-br from-violet-950/35 via-[#0B0E1D] to-[#1D160B]/65'
                    : 'border-violet-300/[0.14] bg-[#080B18]/75'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-sm font-semibold text-white">
                      Ficha fija · NEXO CHARACTER LOCK
                    </h3>
                    <p className="text-xs text-[#AEB7D1]">
                      {lock.locked
                        ? 'Bloqueado: estos rasgos se insertan automáticamente en cada cuadro.'
                        : 'Desbloqueado: edita libremente y vuelve a bloquear cuando esté listo.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => updateLock(char.id, { locked: !lock.locked })}
                    className={`flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all active:scale-95 ${
                      lock.locked ? 'btn-gold' : 'btn-violet'
                    }`}
                  >
                    {lock.locked ? <Lock className="h-3.5 w-3.5" /> : <Unlock className="h-3.5 w-3.5" />}
                    {lock.locked ? 'Bloqueado' : 'Desbloqueado'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {LOCK_FIELDS.map((lf) => (
                    <div
                      key={lf.key}
                      className={lf.key === 'fixedTraits' ? 'sm:col-span-2 space-y-1' : 'space-y-1'}
                    >
                      <label className="text-[11px] font-medium text-[#C4B5FD]">{lf.label}</label>
                      <input
                        value={lock[lf.key]}
                        onChange={(e) => updateLock(char.id, { [lf.key]: e.target.value })}
                        className={`min-h-[40px] w-full rounded-xl border px-3 text-xs text-white transition-colors ${
                          lock.locked
                            ? 'border-[#EAB44A]/30 bg-[#0A0D1B]/90'
                            : 'border-violet-300/[0.14] bg-[#0F1224]'
                        }`}
                      />
                    </div>
                  ))}
                </div>
              </section>

              {/* Narrative Biography Fields */}
              <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
                {CHARACTER_FIELDS.map((field) => (
                  <div
                    key={field.key}
                    className={field.key === 'evolution' ? 'sm:col-span-2 space-y-1' : 'space-y-1'}
                  >
                    <label className="text-xs font-medium text-[#9EA7C2]">{field.label}</label>
                    <textarea
                      rows={field.rows || 2}
                      value={char[field.key]}
                      onChange={(e) => updateChar(char.id, { [field.key]: e.target.value })}
                      className="w-full rounded-xl border border-violet-300/[0.14] bg-[#080B18] p-3 text-sm leading-relaxed text-[#ECEFF6]"
                    />
                  </div>
                ))}
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
