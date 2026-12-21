import { Plus, Trash2 } from 'lucide-react';
import { NexoProject, UniverseData } from '../types';
import { uid } from '../lib/storyGenerator';

interface UniverseViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
}

export function UniverseView({ project, onUpdateProject }: UniverseViewProps) {
  const u = project.universe;

  const setU = (patch: Partial<UniverseData>) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      universe: { ...p.universe, ...patch },
    }));
  };

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F4F1EA]">Universo</h1>
        <p className="mt-1.5 text-sm text-[#98A2B3]">
          Edita el mundo, sus lugares, reglas, secretos, línea de tiempo y dirección musical.
        </p>
      </div>

      {/* Identity */}
      <section className="grid grid-cols-1 gap-5 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 sm:grid-cols-2 sm:p-6">
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#98A2B3]">Nombre del universo</label>
          <input
            value={u.name}
            onChange={(e) => setU({ name: e.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#98A2B3]">Frase o esencia del mundo</label>
          <input
            value={u.tagline}
            onChange={(e) => setU({ tagline: e.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#98A2B3]">Época</label>
          <textarea
            rows={2}
            value={u.era}
            onChange={(e) => setU({ era: e.target.value })}
            className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] p-3 text-sm text-[#F4F1EA]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#98A2B3]">Atmósfera visual</label>
          <textarea
            rows={2}
            value={u.atmosphere}
            onChange={(e) => setU({ atmosphere: e.target.value })}
            className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] p-3 text-sm text-[#F4F1EA]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#98A2B3]">Música del proyecto</label>
          <input
            value={u.musicStyle}
            onChange={(e) => setU({ musicStyle: e.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA]"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs font-medium text-[#98A2B3]">Paleta de sonido y efectos</label>
          <input
            value={u.soundPalette}
            onChange={(e) => setU({ soundPalette: e.target.value })}
            className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA]"
          />
        </div>
      </section>

      {/* Locations */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">Lugares clave</h2>
          <button
            type="button"
            onClick={() =>
              setU({
                locations: [
                  ...u.locations,
                  { id: uid('loc'), name: 'Nuevo lugar', description: 'Describe cómo se ve y qué sucede aquí.' },
                ],
              })
            }
            className="flex min-h-[42px] items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-4 text-sm font-medium text-[#E6E8EE] hover:bg-white/[0.08]"
          >
            <Plus className="h-4 w-4 text-[#E5A93B]" />
            Agregar lugar
          </button>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {u.locations.map((loc, idx) => (
            <div key={loc.id} className="space-y-3 rounded-xl border border-white/[0.08] bg-[#12161F] p-5">
              <div className="flex items-center gap-2">
                <input
                  value={loc.name}
                  onChange={(e) => {
                    const next = [...u.locations];
                    next[idx] = { ...loc, name: e.target.value };
                    setU({ locations: next });
                  }}
                  className="min-h-[42px] flex-1 rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 text-sm font-semibold text-[#F4F1EA]"
                />
                <button
                  type="button"
                  aria-label="Borrar lugar"
                  onClick={() => setU({ locations: u.locations.filter((x) => x.id !== loc.id) })}
                  className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg text-[#98A2B3] hover:bg-white/[0.06] hover:text-[#F28D99]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
              <textarea
                rows={3}
                value={loc.description}
                onChange={(e) => {
                  const next = [...u.locations];
                  next[idx] = { ...loc, description: e.target.value };
                  setU({ locations: next });
                }}
                className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] p-3 text-sm leading-relaxed text-[#C8CFDC]"
              />
            </div>
          ))}
        </div>
      </section>

      {/* Rules & Secrets */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#12161F] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">Reglas del mundo</h2>
            <button
              type="button"
              onClick={() => setU({ rules: [...u.rules, 'Nueva regla importante del universo.'] })}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-white/[0.06] px-3 text-xs font-medium text-[#E5A93B] hover:bg-white/[0.1]"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar
            </button>
          </div>
          <div className="space-y-2.5">
            {u.rules.map((rule, i) => (
              <div key={i} className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={rule}
                  onChange={(e) => {
                    const next = [...u.rules];
                    next[i] = e.target.value;
                    setU({ rules: next });
                  }}
                  className="flex-1 rounded-lg border border-white/[0.08] bg-[#0B0D12] p-2.5 text-sm text-[#E6E8EE]"
                />
                <button
                  type="button"
                  aria-label="Eliminar regla"
                  onClick={() => setU({ rules: u.rules.filter((_, idx) => idx !== i) })}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#98A2B3] hover:text-[#F28D99]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-white/[0.08] bg-[#12161F] p-5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">Secretos ocultos</h2>
            <button
              type="button"
              onClick={() => setU({ secrets: [...u.secrets, 'Nuevo secreto que se revelará más adelante.'] })}
              className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-white/[0.06] px-3 text-xs font-medium text-[#E5A93B] hover:bg-white/[0.1]"
            >
              <Plus className="h-3.5 w-3.5" />
              Agregar
            </button>
          </div>
          <div className="space-y-2.5">
            {u.secrets.map((sec, i) => (
              <div key={i} className="flex items-start gap-2">
                <textarea
                  rows={2}
                  value={sec}
                  onChange={(e) => {
                    const next = [...u.secrets];
                    next[i] = e.target.value;
                    setU({ secrets: next });
                  }}
                  className="flex-1 rounded-lg border border-white/[0.08] bg-[#0B0D12] p-2.5 text-sm text-[#E6E8EE]"
                />
                <button
                  type="button"
                  aria-label="Eliminar secreto"
                  onClick={() => setU({ secrets: u.secrets.filter((_, idx) => idx !== i) })}
                  className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#98A2B3] hover:text-[#F28D99]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Timeline */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">Línea de tiempo</h2>
          <button
            type="button"
            onClick={() =>
              setU({
                timeline: [
                  ...u.timeline,
                  { id: uid('tl'), era: 'Siguiente etapa', title: 'Nuevo suceso', description: 'Describe qué ocurrió en este momento.' },
                ],
              })
            }
            className="flex min-h-[42px] items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-4 text-sm font-medium text-[#E6E8EE] hover:bg-white/[0.08]"
          >
            <Plus className="h-4 w-4 text-[#E5A93B]" />
            Agregar evento
          </button>
        </div>

        <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#12161F]">
          {u.timeline.map((ev, idx) => (
            <div key={ev.id} className="grid grid-cols-1 gap-3 p-5 md:grid-cols-12">
              <div className="md:col-span-3">
                <input
                  value={ev.era}
                  onChange={(e) => {
                    const next = [...u.timeline];
                    next[idx] = { ...ev, era: e.target.value };
                    setU({ timeline: next });
                  }}
                  placeholder="Momento / Fecha"
                  className="font-mono-num min-h-[42px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 text-xs text-[#E5A93B]"
                />
              </div>
              <div className="space-y-2 md:col-span-8">
                <input
                  value={ev.title}
                  onChange={(e) => {
                    const next = [...u.timeline];
                    next[idx] = { ...ev, title: e.target.value };
                    setU({ timeline: next });
                  }}
                  className="min-h-[42px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 text-sm font-semibold text-[#F4F1EA]"
                />
                <textarea
                  rows={2}
                  value={ev.description}
                  onChange={(e) => {
                    const next = [...u.timeline];
                    next[idx] = { ...ev, description: e.target.value };
                    setU({ timeline: next });
                  }}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] p-2.5 text-sm text-[#C8CFDC]"
                />
              </div>
              <div className="flex items-start justify-end md:col-span-1">
                <button
                  type="button"
                  aria-label="Borrar evento"
                  onClick={() => setU({ timeline: u.timeline.filter((x) => x.id !== ev.id) })}
                  className="flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg text-[#98A2B3] hover:text-[#F28D99]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
