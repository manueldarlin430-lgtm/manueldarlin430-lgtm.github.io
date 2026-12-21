import { ArrowDown, ArrowUp, Plus, Trash2 } from 'lucide-react';
import { ChapterData, NexoProject, StoryStructure } from '../types';
import { uid } from '../lib/storyGenerator';

interface StoryChaptersViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
}

const STRUCTURE_ITEMS: { key: keyof StoryStructure; label: string; hint: string }[] = [
  { key: 'inicio', label: '01. Inicio', hint: 'Presentación del mundo y el detonante' },
  { key: 'conflicto', label: '02. Conflicto', hint: 'Problema central y primer choque' },
  { key: 'desarrollo', label: '03. Desarrollo', hint: 'Pruebas, alianzas y revelaciones' },
  { key: 'climax', label: '04. Clímax', hint: 'Decisión decisiva de máxima tensión' },
  { key: 'desenlace', label: '05. Desenlace', hint: 'Resultado y puerta abierta' },
];

export function StoryChaptersView({ project, onUpdateProject }: StoryChaptersViewProps) {
  const updateStructure = (key: keyof StoryStructure, value: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      structure: { ...p.structure, [key]: value },
    }));
  };

  const updateChapter = (id: string, patch: Partial<ChapterData>) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      chapters: p.chapters.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    }));
  };

  const addChapter = () => {
    const nextNum = project.chapters.length + 1;
    const ch: ChapterData = {
      id: uid('ch'),
      number: nextNum,
      title: `Capítulo ${nextNum}`,
      summary: 'Resume qué ocurre en este episodio.',
      scenes: ['Escena de apertura con gancho.', 'Escena principal de avance.'],
      cliffhanger: 'Termina con una pregunta o revelación que invite a seguir.',
    };
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      chapters: [...p.chapters, ch],
    }));
  };

  const moveChapter = (index: number, delta: number) => {
    const target = index + delta;
    if (target < 0 || target >= project.chapters.length) return;
    onUpdateProject((p) => {
      const list = [...p.chapters];
      const [item] = list.splice(index, 1);
      list.splice(target, 0, item);
      return {
        ...p,
        updatedAt: new Date().toISOString(),
        chapters: list.map((c, idx) => ({ ...c, number: idx + 1 })),
      };
    });
  };

  const deleteChapter = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      chapters: p.chapters.filter((c) => c.id !== id).map((c, idx) => ({ ...c, number: idx + 1 })),
    }));
  };

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F4F1EA]">Historia y capítulos</h1>
        <p className="mt-1.5 text-sm text-[#98A2B3]">
          Estructura clásica en cinco partes y episodios editables con resumen, escenas y final con suspenso.
        </p>
      </div>

      {/* 5-Part Structure */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">Estructura narrativa</h2>
        <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#12161F]">
          {STRUCTURE_ITEMS.map((item) => (
            <div key={item.key} className="grid grid-cols-1 gap-3 p-5 md:grid-cols-12">
              <div className="md:col-span-3">
                <p className="text-sm font-semibold text-[#E5A93B]">{item.label}</p>
                <p className="mt-0.5 text-xs text-[#98A2B3]">{item.hint}</p>
              </div>
              <div className="md:col-span-9">
                <textarea
                  rows={2}
                  value={project.structure[item.key]}
                  onChange={(e) => updateStructure(item.key, e.target.value)}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] p-3 text-sm leading-relaxed text-[#E6E8EE]"
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Chapters List */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">Capítulos y episodios</h2>
          <button
            type="button"
            onClick={addChapter}
            className="flex min-h-[44px] items-center gap-2 rounded-lg bg-[#E5A93B] px-5 py-2.5 text-sm font-semibold text-[#0B0D12] hover:bg-[#F0B954]"
          >
            <Plus className="h-4 w-4" />
            Agregar capítulo
          </button>
        </div>

        <div className="space-y-5">
          {project.chapters.map((ch, idx) => (
            <article key={ch.id} className="space-y-4 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-3 border-b border-white/[0.06] pb-4">
                <span className="font-mono-num text-sm font-medium text-[#E5A93B]">
                  Capítulo {String(ch.number).padStart(2, '0')}
                </span>
                <input
                  value={ch.title}
                  onChange={(e) => updateChapter(ch.id, { title: e.target.value })}
                  className="min-h-[42px] flex-1 rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 text-sm font-semibold text-[#F4F1EA] min-w-[200px]"
                />
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label="Subir capítulo"
                    disabled={idx === 0}
                    onClick={() => moveChapter(idx, -1)}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/[0.08] text-[#C8CFDC] disabled:opacity-30"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Bajar capítulo"
                    disabled={idx === project.chapters.length - 1}
                    onClick={() => moveChapter(idx, 1)}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/[0.08] text-[#C8CFDC] disabled:opacity-30"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label="Eliminar capítulo"
                    onClick={() => deleteChapter(ch.id)}
                    className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-white/[0.08] text-[#C8CFDC] hover:text-[#F28D99]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs text-[#98A2B3]">Resumen del episodio</label>
                <textarea
                  rows={2}
                  value={ch.summary}
                  onChange={(e) => updateChapter(ch.id, { summary: e.target.value })}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] p-3 text-sm leading-relaxed text-[#E6E8EE]"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs text-[#98A2B3]">Escenas principales</label>
                  <button
                    type="button"
                    onClick={() => updateChapter(ch.id, { scenes: [...ch.scenes, 'Nueva escena.'] })}
                    className="text-xs font-medium text-[#E5A93B] hover:underline"
                  >
                    + Agregar escena
                  </button>
                </div>
                <div className="space-y-2">
                  {ch.scenes.map((sc, sIdx) => (
                    <div key={sIdx} className="flex items-start gap-2">
                      <span className="font-mono-num mt-2.5 text-xs text-[#8E96A6]">
                        {sIdx + 1}.
                      </span>
                      <input
                        value={sc}
                        onChange={(e) => {
                          const next = [...ch.scenes];
                          next[sIdx] = e.target.value;
                          updateChapter(ch.id, { scenes: next });
                        }}
                        className="min-h-[40px] flex-1 rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 text-sm text-[#E6E8EE]"
                      />
                      <button
                        type="button"
                        aria-label="Eliminar escena"
                        onClick={() => updateChapter(ch.id, { scenes: ch.scenes.filter((_, i) => i !== sIdx) })}
                        className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#98A2B3] hover:text-[#F28D99]"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-[#E5A93B]">Final con suspenso</label>
                <textarea
                  rows={2}
                  value={ch.cliffhanger}
                  onChange={(e) => updateChapter(ch.id, { cliffhanger: e.target.value })}
                  className="w-full rounded-lg border border-[#E5A93B]/25 bg-[#0B0D12] p-3 text-sm leading-relaxed text-[#F4F1EA]"
                />
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
