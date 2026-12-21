import { useState } from 'react';
import {
  ArrowRight,
  Download,
  History,
  Layers,
  RotateCcw,
  Save,
  Sparkles,
} from 'lucide-react';
import {
  FREE_MODE_NOTICE,
  NavSection,
  NexoProject,
  ProjectSnapshot,
} from '../types';
import { EFFECTS_LIBRARY } from '../data/effectsLibrary';
import { ONE_WORD_EXAMPLES } from '../data/oneWordPlanner';
import { createProjectSnapshot } from '../data/learningDefaults';

interface ResourcesCenterViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

export function ResourcesCenterView({
  project,
  onApplyProject,
  onNavigate,
}: ResourcesCenterViewProps) {
  const [snapLabel, setSnapLabel] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const snapshots: ProjectSnapshot[] = project.snapshots || [];

  const handleSaveVersion = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      snapLabel.trim() ||
      `Versión · ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
    const snap = createProjectSnapshot(project, label, 'Guardado desde Centro de Recursos');
    onApplyProject({
      ...project,
      updatedAt: new Date().toISOString(),
      snapshots: [snap, ...snapshots].slice(0, 15),
    });
    setSnapLabel('');
    setNotice(`Versión «${label}» guardada (${snap.frameCount} cuadros).`);
  };

  const handleRestoreVersion = (snap: ProjectSnapshot) => {
    const backup = createProjectSnapshot(
      project,
      `Respaldo automático antes de restaurar «${snap.label}»`,
      'Respaldo automático de seguridad'
    );
    const cloned = JSON.parse(JSON.stringify(snap.data)) as Omit<NexoProject, 'snapshots'>;
    onApplyProject({
      ...cloned,
      id: project.id,
      updatedAt: new Date().toISOString(),
      snapshots: [backup, ...snapshots].slice(0, 15),
    });
    setNotice(`Restauré «${snap.label}» y guardé un respaldo automático previo.`);
  };

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      {/* Header */}
      <div className="cinema-card space-y-3 rounded-2xl p-6 sm:p-7">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
          <Layers className="h-4 w-4" />
          Efectos, plantillas, ejemplos y versiones
        </div>
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          Centro de Recursos y Versiones
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
          Todo lo que ya tienes en NexoVerse Studio reunido en un solo lugar: efectos integrados,
          palabras de ejemplo, historial de versiones restaurables y exportación/importación.
        </p>
        <p className="text-xs text-[#7BE0B2]">{FREE_MODE_NOTICE}</p>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#34A876]/40 bg-[#34A876]/14 p-4 text-sm text-[#D7F5E8]">
          {notice}
        </div>
      )}

      {/* Quick Resource Hub */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <article className="cinema-card flex flex-col justify-between gap-4 rounded-2xl p-5">
          <div className="space-y-2">
            <Sparkles className="h-5 w-5 text-[#F7CC6B]" />
            <h2 className="font-display text-lg font-semibold text-white">
              Biblioteca de Efectos ({EFFECTS_LIBRARY.length})
            </h2>
            <p className="text-xs leading-relaxed text-[#AEB7D1]">
              Transiciones, cámaras, luces, partículas, filtros de color, títulos y audio integrados
              gratis sin claves.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('efectos')}
            className="btn-violet inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            Abrir biblioteca
            <ArrowRight className="h-3.5 w-3.5 text-[#F7CC6B]" />
          </button>
        </article>

        <article className="cinema-card flex flex-col justify-between gap-4 rounded-2xl p-5">
          <div className="space-y-2">
            <Layers className="h-5 w-5 text-[#C4B5FD]" />
            <h2 className="font-display text-lg font-semibold text-white">
              Plantillas «Una Palabra» ({ONE_WORD_EXAMPLES.length})
            </h2>
            <p className="text-xs leading-relaxed text-[#AEB7D1]">
              {ONE_WORD_EXAMPLES.join(', ')} — listas en la portada para crear un plan completo antes
              de aprobarlo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('inicio')}
            className="btn-violet inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            Ir a «Una Palabra»
            <ArrowRight className="h-3.5 w-3.5 text-[#F7CC6B]" />
          </button>
        </article>

        <article className="cinema-card flex flex-col justify-between gap-4 rounded-2xl p-5">
          <div className="space-y-2">
            <Download className="h-5 w-5 text-[#7BE0B2]" />
            <h2 className="font-display text-lg font-semibold text-white">
              Exportar e importar
            </h2>
            <p className="text-xs leading-relaxed text-[#AEB7D1]">
              Descarga «{project.title}» en JSON o TXT y vuelve a cargarlo en cualquier dispositivo.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('exportar')}
            className="btn-gold inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            Exportar / Importar
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </article>
      </section>

      {/* Project Versions (Reusing Snapshot System) */}
      <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[#F7CC6B]" />
          <h2 className="font-display text-xl font-semibold text-white">
            Versiones guardadas de «{project.title}» ({snapshots.length})
          </h2>
        </div>

        <form onSubmit={handleSaveVersion} className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={snapLabel}
            onChange={(e) => setSnapLabel(e.target.value)}
            placeholder="Nombre para esta versión (ej: Antes del capítulo 3)"
            className="min-h-[46px] flex-1 rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-4 text-sm text-white placeholder:text-[#7480A1]"
          />
          <button
            type="submit"
            className="btn-gold inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
          >
            <Save className="h-4 w-4" />
            Guardar versión
          </button>
        </form>

        {snapshots.length === 0 ? (
          <p className="text-sm text-[#9EA7C2]">
            Aún no has guardado versiones manuales. Usa el botón de arriba para crear un punto de
            restauración seguro.
          </p>
        ) : (
          <div className="space-y-2.5">
            {snapshots.map((snap) => (
              <div
                key={snap.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-300/[0.14] bg-[#0B0E1E]/85 p-4"
              >
                <div className="space-y-0.5">
                  <p className="text-sm font-semibold text-white">{snap.label}</p>
                  <p className="text-xs text-[#9EA7C2]">
                    {snap.frameCount} cuadros · {snap.chapterCount} capítulos ·{' '}
                    {new Date(snap.createdAt).toLocaleString('es-ES', {
                      day: '2-digit',
                      month: 'short',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleRestoreVersion(snap)}
                  className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-[#F7CC6B]" />
                  Restaurar
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
