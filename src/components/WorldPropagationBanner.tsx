import { Globe2, ArrowRight } from 'lucide-react';
import type { NavSection, NexoProject } from '../types';
import { getWorldPropagationNotices, type WorldPropagationModule } from '../lib/worldEngine';

interface WorldPropagationBannerProps {
  project: NexoProject;
  moduleId: WorldPropagationModule;
  onNavigate?: (section: NavSection) => void;
}

export function WorldPropagationBanner({
  project,
  moduleId,
  onNavigate,
}: WorldPropagationBannerProps) {
  const notices = getWorldPropagationNotices(project, moduleId);
  if (notices.length === 0) return null;

  const approvedCount = notices.filter((n) => n.status === 'aprobado').length;
  const pendingCount = notices.filter((n) => n.status === 'propuesto').length;
  const latest = notices[0];

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-sky-300/[0.25] bg-[#0B1426]/85 px-4 py-3 text-xs text-[#DCE8FA]">
      <div className="flex min-w-0 items-start gap-2.5">
        <Globe2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7DD3FC]" />
        <div className="min-w-0 space-y-0.5">
          <p className="font-semibold text-white">
            WORLD ENGINE: {notices.length} aviso{notices.length === 1 ? '' : 's'} del mundo
            {approvedCount > 0 ? ` · ${approvedCount} aprobado${approvedCount === 1 ? '' : 's'}` : ''}
            {pendingCount > 0 ? ` · ${pendingCount} por aprobar` : ''}
          </p>
          <p className="truncate text-[11px] text-[#B8CAE4]">
            Último: «{latest.title}» ({latest.timelinePoint}) — no modifica cuadros ni fichas en silencio.
          </p>
        </div>
      </div>

      {onNavigate && (
        <button
          type="button"
          onClick={() => onNavigate('world')}
          className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-sky-300/30 bg-sky-500/15 px-3 text-[11px] font-semibold text-[#BAE6FD] hover:bg-sky-500/25"
        >
          Ver en WORLD ENGINE
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}
