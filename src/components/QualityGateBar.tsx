import { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { NavSection, NexoProject } from '../types';
import { runQualityLabAudit } from '../lib/qualityLab';

interface QualityGateBarProps {
  project: NexoProject;
  contextLabel: string;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate?: (section: NavSection) => void;
}

export function QualityGateBar({
  project,
  contextLabel,
  onApplyProject,
  onNavigate,
}: QualityGateBarProps) {
  const [justChecked, setJustChecked] = useState<string | null>(null);
  const report = project.qualityReport;

  const handleCheckNow = () => {
    const { updatedProject, report: next } = runQualityLabAudit(project, {
      autoFix: true,
      triggeredBy: contextLabel,
    });
    onApplyProject(updatedProject);
    setJustChecked(
      `Revisión lista: ${next.overallScore}/100 · ${next.autoFixedCount} corregido(s) automáticamente · ${next.pendingCount} pendiente(s) para tu decisión.`
    );
  };

  return (
    <section
      className={`cinema-card rounded-2xl p-4 sm:p-5 ${
        report?.approved
          ? 'border-[#34A876]/45'
          : report && report.pendingCount > 0
            ? 'border-[#EAB44A]/45'
            : 'border-violet-300/[0.2]'
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
            {report?.approved ? (
              <span className="inline-flex items-center gap-1.5 text-[#7BE0B2]">
                <CheckCircle2 className="h-4 w-4" />
                Entrega aprobada por Daniel
              </span>
            ) : report && report.pendingCount > 0 ? (
              <span className="inline-flex items-center gap-1.5 text-[#F7CC6B]">
                <AlertTriangle className="h-4 w-4" />
                Revisión pendiente ({report.pendingCount} punto{report.pendingCount === 1 ? '' : 's'})
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-[#C4B5FD]">
                <ShieldCheck className="h-4 w-4" />
                NEXO QUALITY LAB · {contextLabel}
              </span>
            )}

            {report && (
              <span className="font-mono-num rounded-md border border-violet-300/[0.2] bg-[#080B18] px-2 py-0.5 text-[11px] text-[#FDE6A8]">
                {report.overallScore}/100
              </span>
            )}
          </div>
          <p className="text-xs leading-relaxed text-[#AEB7D1]">
            {justChecked
              ? justChecked
              : report
                ? `${report.issuesFound} detectado(s) · ${report.autoFixedCount} corregido(s) automáticamente · ${report.pendingCount} por decidir. ${
                    report.approved ? 'Aprobado para entrega.' : 'No está marcado como listo hasta que apruebes la entrega.'
                  }`
                : 'Ejecuta una revisión escena por escena antes de entregar, publicar o exportar.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleCheckNow}
            className="btn-gold inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            <ShieldCheck className="h-4 w-4" />
            Revisar ahora
          </button>
          {onNavigate && (
            <button
              type="button"
              onClick={() => onNavigate('calidad')}
              className="btn-violet inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
            >
              Ver informe
              <ArrowRight className="h-3.5 w-3.5 text-[#F7CC6B]" />
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
