import { useState } from 'react';
import {
  CheckCircle2,
  History,
  Rocket,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import {
  NEXO_HONESTY_NOTE,
  NexoProject,
  ProjectSnapshot,
  UpdateProposal,
} from '../types';
import {
  APP_CHANGELOG,
  createDefaultUpdateProposals,
  createProjectSnapshot,
} from '../data/learningDefaults';

interface UpdatesViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
}

export function UpdatesView({ project, onApplyProject }: UpdatesViewProps) {
  const proposals: UpdateProposal[] =
    project.updateProposals && project.updateProposals.length > 0
      ? project.updateProposals
      : createDefaultUpdateProposals();
  const snapshots: ProjectSnapshot[] = project.snapshots || [];

  const [snapshotLabel, setSnapshotLabel] = useState('');
  const [confirmRestoreId, setConfirmRestoreId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const setProposalStatus = (id: string, status: 'accepted' | 'rejected') => {
    const target = proposals.find((p) => p.id === id);
    const updated: NexoProject = {
      ...project,
      updatedAt: new Date().toISOString(),
      updateProposals: proposals.map((p) => (p.id === id ? { ...p, status } : p)),
    };
    onApplyProject(updated);
    if (target) {
      setNotice(
        status === 'accepted'
          ? target.featureFlag
            ? `Activaste «${target.title}». Ya está funcionando en tu proyecto.`
            : `Guardaste «${target.title}» como actualización deseada.`
          : `Rechazaste «${target.title}». No se aplicará.`
      );
    }
  };

  const handleSaveManualSnapshot = (e: React.FormEvent) => {
    e.preventDefault();
    const label =
      snapshotLabel.trim() ||
      `Copia manual · ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`;
    const snap = createProjectSnapshot(project, label, 'Guardado manual por Daniel');
    const updated: NexoProject = {
      ...project,
      updatedAt: new Date().toISOString(),
      snapshots: [snap, ...snapshots].slice(0, 15),
    };
    onApplyProject(updated);
    setSnapshotLabel('');
    setNotice(`Guardé la copia «${label}» (${snap.frameCount} cuadros).`);
  };

  const handleRestoreSnapshot = (snap: ProjectSnapshot) => {
    // Always save an automatic backup of the current version BEFORE restoring!
    const backup = createProjectSnapshot(
      project,
      `Respaldo automático antes de restaurar «${snap.label}»`,
      'Respaldo automático de seguridad'
    );
    const nextSnapshots = [backup, ...snapshots].slice(0, 15);
    const clonedData = JSON.parse(JSON.stringify(snap.data)) as Omit<NexoProject, 'snapshots'>;
    const restoredProject: NexoProject = {
      ...clonedData,
      id: project.id,
      updatedAt: new Date().toISOString(),
      snapshots: nextSnapshots,
    };
    onApplyProject(restoredProject);
    setConfirmRestoreId(null);
    setNotice(
      `Restauré «${snap.label}» (${snap.frameCount} cuadros). Primero guardé un respaldo automático de tu versión anterior.`
    );
  };

  const handleDeleteSnapshot = (id: string) => {
    const updated: NexoProject = {
      ...project,
      updatedAt: new Date().toISOString(),
      snapshots: snapshots.filter((s) => s.id !== id),
    };
    onApplyProject(updated);
    if (confirmRestoreId === id) setConfirmRestoreId(null);
    setNotice('Copia eliminada del historial.');
  };

  const acceptedCount = proposals.filter((p) => p.status === 'accepted').length;

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-blue-500/20 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F7CC6B]">
            <Rocket className="h-4 w-4" />
            <span>Mejoras avanzables y versiones restaurables</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Actualizaciones
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
            Activa o rechaza mejoras para NEXO con un toque, guarda copias de seguridad de
            «{project.title}» y vuelve a cualquier versión anterior sin perder tu trabajo actual.
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-violet-300/[0.18] bg-[#080B18]/75 px-3.5 py-2.5 text-xs text-[#C4CCE2]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C4B5FD]" />
            <span>{NEXO_HONESTY_NOTE}</span>
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 p-4 text-sm text-[#D7F5E8]">
          {notice}
        </div>
      )}

      {/* Proposed Upgrades */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-white">
            Mejoras propuestas para NEXO
          </h2>
          <span className="text-xs text-[#C4B5FD]">
            {acceptedCount} aceptada{acceptedCount === 1 ? '' : 's'} de {proposals.length}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {proposals.map((prop) => {
            const isActiveReal = prop.status === 'accepted' && Boolean(prop.featureFlag);
            return (
              <article
                key={prop.id}
                className={`cinema-card flex flex-col justify-between gap-4 rounded-2xl p-5 ${
                  prop.status === 'accepted'
                    ? 'border-[#34A876]/35'
                    : prop.status === 'rejected'
                      ? 'opacity-70'
                      : ''
                }`}
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="capitalize font-medium text-[#C4B5FD]">{prop.area}</span>
                    <span
                      className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-medium ${
                        prop.status === 'accepted'
                          ? 'border-[#34A876]/45 bg-[#34A876]/15 text-[#7BE0B2]'
                          : prop.status === 'rejected'
                            ? 'border-[#E05263]/35 bg-[#E05263]/12 text-[#FCA5A5]'
                            : 'border-[#EAB44A]/40 bg-[#EAB44A]/14 text-[#FBE1A0]'
                      }`}
                    >
                      {isActiveReal
                        ? 'Activa ahora'
                        : prop.status === 'accepted'
                          ? 'Deseada (guardada)'
                          : prop.status === 'rejected'
                            ? 'Rechazada'
                            : 'Propuesta'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-semibold text-white">{prop.title}</h3>
                  <p className="text-xs leading-relaxed text-[#AEB7D1]">{prop.description}</p>
                  <p className="text-xs text-[#F7CC6B]">
                    <span className="font-semibold">Ayuda en:</span> {prop.benefit}
                  </p>
                  {prop.activatedNote && (
                    <p className="text-[11px] text-[#8E98B8]">{prop.activatedNote}</p>
                  )}
                </div>

                <div className="flex flex-wrap gap-2 border-t border-violet-300/[0.1] pt-3">
                  <button
                    type="button"
                    onClick={() => setProposalStatus(prop.id, 'accepted')}
                    className={`inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold transition-all active:scale-95 ${
                      prop.status === 'accepted' ? 'btn-gold' : 'btn-violet'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {prop.status === 'accepted' ? 'Aceptada' : 'Aceptar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setProposalStatus(prop.id, 'rejected')}
                    className={`inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-4 text-xs font-semibold transition-all active:scale-95 ${
                      prop.status === 'rejected'
                        ? 'border-[#E05263]/60 bg-[#E05263]/20 text-[#FCA5A5]'
                        : 'border-white/[0.12] bg-[#0B0E1E] text-[#D6DDF0] hover:border-[#E05263]/45 hover:text-[#FCA5A5]'
                    }`}
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Rechazar
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Project Version History (Snapshots) */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-[#F7CC6B]" />
          <h2 className="font-display text-xl font-semibold text-white">
            Historial de versiones de «{project.title}»
          </h2>
        </div>

        <form
          onSubmit={handleSaveManualSnapshot}
          className="cinema-card flex flex-col gap-3 rounded-2xl p-5 sm:flex-row sm:items-end"
        >
          <div className="flex-1 space-y-1.5">
            <label htmlFor="snap-label" className="text-xs font-medium text-[#C4CCE2]">
              Nombre para una copia de seguridad nueva
            </label>
            <input
              id="snap-label"
              type="text"
              value={snapshotLabel}
              onChange={(e) => setSnapshotLabel(e.target.value)}
              placeholder="Ej: Antes de cambiar el final del capítulo 1"
              className="min-h-[46px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="btn-gold inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
          >
            <Save className="h-4 w-4" />
            Guardar versión ahora
          </button>
        </form>

        <p className="text-xs text-[#9EA7C2]">
          Al restaurar una versión anterior, la app guarda automáticamente una copia de tu versión
          actual primero para que nunca pierdas nada. (Se conservan las 15 copias más recientes.)
        </p>

        {snapshots.length === 0 ? (
          <div className="cinema-card rounded-2xl p-7 text-center text-sm text-[#9EA7C2]">
            Aún no hay copias guardadas. Pulsa «Guardar versión ahora» o ejecuta una orden en NEXO
            MIND para crear copias automáticas.
          </div>
        ) : (
          <div className="space-y-3">
            {snapshots.map((snap) => {
              const confirming = confirmRestoreId === snap.id;
              return (
                <article
                  key={snap.id}
                  className="cinema-card space-y-3 rounded-2xl p-4 sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <h3 className="font-display text-sm font-semibold text-white">
                        {snap.label}
                      </h3>
                      <p className="text-xs text-[#9EA7C2]">
                        {snap.reason} ·{' '}
                        <span className="font-mono-num text-[#F7CC6B]">
                          {snap.frameCount} cuadros
                        </span>{' '}
                        · {snap.chapterCount} cap. · {snap.characterCount} personajes
                      </p>
                    </div>
                    <span className="font-mono-num text-[11px] text-[#C4B5FD]">
                      {new Date(snap.createdAt).toLocaleString('es-ES', {
                        day: '2-digit',
                        month: 'short',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                  </div>

                  {confirming ? (
                    <div className="space-y-3 rounded-xl border border-[#EAB44A]/50 bg-[#1B160B]/75 p-3.5">
                      <p className="text-xs leading-relaxed text-[#FBE1A0]">
                        ¿Restaurar «{snap.label}»? Primero se guardará una copia automática de tu
                        versión actual ({project.frames.length} cuadros).
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => handleRestoreSnapshot(snap)}
                          className="btn-gold inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                        >
                          <RotateCcw className="h-3.5 w-3.5" />
                          Sí, respaldar actual y restaurar
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmRestoreId(null)}
                          className="btn-violet min-h-[42px] rounded-xl px-4 text-xs font-medium"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 border-t border-violet-300/[0.1] pt-3">
                      <button
                        type="button"
                        onClick={() => setConfirmRestoreId(snap.id)}
                        className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                      >
                        <RotateCcw className="h-3.5 w-3.5 text-[#F7CC6B]" />
                        Restaurar esta versión
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteSnapshot(snap.id)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E05263]/30 bg-[#E05263]/10 px-3.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#E05263]/20"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        Borrar copia
                      </button>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* App Changelog */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-white">
          Novedades de NexoVerse Studio
        </h2>
        <div className="space-y-3">
          {APP_CHANGELOG.map((entry) => (
            <article key={entry.version} className="cinema-card space-y-2 rounded-2xl p-5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="rounded-lg border border-[#EAB44A]/40 bg-[#EAB44A]/15 px-2.5 py-0.5 font-mono-num text-xs font-semibold text-[#F7CC6B]">
                  v{entry.version}
                </span>
                <h3 className="font-display text-base font-semibold text-white">{entry.title}</h3>
              </div>
              <ul className="space-y-1 text-xs leading-relaxed text-[#C4CCE2] list-disc list-inside">
                {entry.details.map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
