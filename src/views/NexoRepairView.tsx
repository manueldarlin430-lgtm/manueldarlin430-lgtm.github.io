import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
  Wrench,
} from 'lucide-react';
import { NavSection, NexoProject, RepairSeverity } from '../types';
import { applyProjectRepairs, diagnoseProjectRepair } from '../lib/advancedStudio';

interface NexoRepairViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

const SEV_META: Record<RepairSeverity, { label: string; cls: string }> = {
  leve: { label: 'Leve', cls: 'border-sky-300/40 bg-sky-500/15 text-[#BAE6FD]' },
  serio: { label: 'Serio', cls: 'border-amber-300/45 bg-amber-500/15 text-[#FDE68A]' },
  critico: { label: 'Crítico', cls: 'border-[#E05263]/50 bg-[#E05263]/16 text-[#FCA5A5]' },
};

export function NexoRepairView({
  project,
  onApplyProject,
  onNavigate,
}: NexoRepairViewProps) {
  const issues = useMemo(() => diagnoseProjectRepair(project), [project]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [authorizedRiskyIds, setAuthorizedRiskyIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleRiskyAuth = (id: string) => {
    setAuthorizedRiskyIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleApplySelected = (idsToRun?: string[]) => {
    const targetIds = idsToRun ?? selectedIds;
    if (targetIds.length === 0) {
      setNotice('Selecciona al menos un diagnóstico para reparar.');
      return;
    }
    const res = applyProjectRepairs(project, targetIds, authorizedRiskyIds);
    onApplyProject(res.updatedProject);
    setSelectedIds([]);
    if (res.blockedRisky.length > 0 && res.applied.length === 0) {
      setNotice(
        `Reparación bloqueada por seguridad: debes autorizar explícitamente «${res.blockedRisky[0]}». No se modificó ningún dato.`
      );
    } else if (res.blockedRisky.length > 0) {
      setNotice(
        `Apliqué ${res.applied.length} reparación(es) segura(s). Bloqueé ${res.blockedRisky.length} riesgosa(s) por falta de autorización explícita.`
      );
    } else {
      setNotice(`Reparaciones aplicadas con seguridad (${res.applied.length}): ${res.applied.join(' · ')}. Ningún dato fue borrado.`);
    }
  };

  const safeIds = issues.filter((i) => !i.risky).map((i) => i.id);

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      {/* Header */}
      <div className="cinema-card space-y-3 rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
            <Wrench className="h-4 w-4" />
            Diagnóstico y reparación segura
          </div>
          <button
            type="button"
            onClick={() => onNavigate('calidad')}
            className="text-xs font-semibold text-[#C4B5FD] underline underline-offset-2"
          >
            Ir a NEXO QUALITY LAB
          </button>
        </div>
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          NEXO REPAIR
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
          Clasifica los problemas de «{project.title}» por gravedad (leve, serio, crítico). Repara
          solo lo que tú apruebes, nunca borra datos y exige autorización explícita para cualquier
          reparación riesgosa.
        </p>

        <div className="flex flex-wrap gap-3 pt-1">
          <button
            type="button"
            disabled={safeIds.length === 0}
            onClick={() => handleApplySelected(safeIds)}
            className="btn-gold inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-40"
          >
            <ShieldCheck className="h-4 w-4" />
            Aplicar solo reparaciones seguras ({safeIds.length})
          </button>
          <button
            type="button"
            disabled={selectedIds.length === 0}
            onClick={() => handleApplySelected()}
            className="btn-violet inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-40"
          >
            Ejecutar seleccionadas ({selectedIds.length})
          </button>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 p-4 text-sm text-[#D7F5E8]">
          {notice}
        </div>
      )}

      {/* Diagnostics List */}
      <div className="space-y-3">
        {issues.length === 0 ? (
          <div className="cinema-card flex items-center gap-3 rounded-2xl p-6 text-sm text-[#7BE0B2]">
            <CheckCircle2 className="h-5 w-5 shrink-0" />
            <span>No se detectaron problemas pendientes.</span>
          </div>
        ) : (
          issues.map((issue) => {
            const sev = SEV_META[issue.severity];
            const selected = selectedIds.includes(issue.id);
            const authOk = authorizedRiskyIds.includes(issue.id);
            return (
              <article
                key={issue.id}
                className={`cinema-card space-y-3 rounded-2xl p-5 ${
                  issue.risky ? 'border-[#E05263]/45' : 'border-violet-300/[0.14]'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <label className="flex flex-1 cursor-pointer items-start gap-3">
                    <input
                      type="checkbox"
                      checked={selected}
                      onChange={() => toggleSelect(issue.id)}
                      className="mt-1 h-4 w-4 accent-[#EAB44A]"
                    />
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${sev.cls}`}>
                          {sev.label}
                        </span>
                        {issue.risky && (
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#E05263]/55 bg-[#E05263]/20 px-2 py-0.5 text-[11px] font-semibold text-[#FCA5A5]">
                            <ShieldAlert className="h-3 w-3" />
                            Riesgosa · requiere autorización
                          </span>
                        )}
                      </div>
                      <h2 className="font-display text-base font-semibold text-white">
                        {issue.title}
                      </h2>
                      <p className="text-xs leading-relaxed text-[#AEB7D1]">{issue.detail}</p>
                      <p className="text-xs text-[#F7CC6B]">
                        Acción sugerida: {issue.suggestedAction}
                      </p>
                    </div>
                  </label>
                </div>

                {issue.risky && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#E05263]/40 bg-[#260D15]/75 p-3 text-xs text-[#FECACA]">
                    <input
                      type="checkbox"
                      checked={authOk}
                      onChange={() => toggleRiskyAuth(issue.id)}
                      className="mt-0.5 h-4 w-4 accent-[#E05263]"
                    />
                    <span>
                      <AlertTriangle className="mr-1 inline h-3.5 w-3.5" />
                      Autorizo explícitamente ejecutar esta reparación riesgosa sabiendo qué datos
                      cambiarán.
                    </span>
                  </label>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
