import { useMemo, useState } from 'react';
import { WorldPropagationBanner } from '../components/WorldPropagationBanner';
import {
  AlertTriangle,
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  Film,
  FlaskConical,
  GitBranch,
  Headphones,
  ListChecks,
  RefreshCw,
  Search,
  ShieldCheck,
} from 'lucide-react';
import {
  FrameStatus,
  NavSection,
  NexoProject,
  ProductionManagerSelfTestResult,
  ProductionStageId,
  ProductionStageStatus,
  ProductionTaskStatus,
} from '../types';
import { formatDuration } from '../lib/storyGenerator';
import { createDefault15Stages } from '../data/oneWordPlanner';
import {
  TASK_STATUS_META,
  buildProductionTasks,
  computeChapterProgress,
  computeWhatIsMissing,
  runProductionManagerSelfTests,
  updateProductionTaskStatus,
} from '../lib/productionManager';
import { StoryboardVisual } from '../components/StoryboardVisual';
import { QualityGateBar } from '../components/QualityGateBar';

type ManagerTab = 'cola' | 'etapas' | 'portada' | 'pruebas';

interface ProductionViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

export function ProductionView({
  project,
  onUpdateProject,
  onApplyProject,
  onNavigate,
}: ProductionViewProps) {
  const [tab, setTab] = useState<ManagerTab>('cola');
  const [statusFilter, setStatusFilter] = useState<'all' | ProductionTaskStatus>('all');
  const [chapterFilter, setChapterFilter] = useState<string>('all');
  const [onlyBlockers, setOnlyBlockers] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [selfTests, setSelfTests] = useState<ProductionManagerSelfTestResult[] | null>(null);

  const tasks = useMemo(() => buildProductionTasks(project), [project]);
  const chapterProgress = useMemo(() => computeChapterProgress(tasks), [tasks]);
  const missing = useMemo(() => computeWhatIsMissing(tasks), [tasks]);

  const sequences = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.sequence))),
    [tasks]
  );

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((t) => {
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (chapterFilter !== 'all' && t.sequence !== chapterFilter) return false;
      if (onlyBlockers && !t.blockerReason) return false;
      if (
        q &&
        !`${t.frameTitle} ${t.sequence} ${t.areaLabel} ${t.blockerReason || ''} #${t.frameOrder}`
          .toLowerCase()
          .includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, statusFilter, chapterFilter, onlyBlockers, searchQuery]);

  // Existing scene/stage stats preserved
  const total = project.frames.length;
  const approved = project.frames.filter((f) => f.status === 'aprobada').length;
  const ready = project.frames.filter((f) => f.status === 'lista').length;
  const pending = project.frames.filter((f) => f.status === 'pendiente').length;
  const totalDuration = project.frames.reduce((a, f) => a + (Number(f.durationSec) || 0), 0);
  const progressPct = total > 0 ? Math.round(((approved + ready * 0.6) / total) * 100) : 0;

  const setStatus = (frameId: string, status: FrameStatus) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      frames: p.frames.map((f) => (f.id === frameId ? { ...f, status } : f)),
    }));
  };

  const handleTaskStatusChange = (taskId: string, nextStatus: ProductionTaskStatus) => {
    onUpdateProject((p) => updateProductionTaskStatus(p, taskId, nextStatus));
    setNotice(`Estado guardado como «${TASK_STATUS_META[nextStatus].label}» en tu dispositivo.`);
  };

  const stages =
    project.productionPlan15 && project.productionPlan15.length === 15
      ? project.productionPlan15
      : createDefault15Stages(project);
  const approvedStagesCount = stages.filter((s) => s.approved).length;
  const stagePct = Math.round((approvedStagesCount / stages.length) * 100);

  const toggleStageApproval = (stageId: ProductionStageId) => {
    const now = new Date().toISOString();
    onUpdateProject((p) => {
      const current =
        p.productionPlan15 && p.productionPlan15.length === 15
          ? p.productionPlan15
          : createDefault15Stages(p);
      return {
        ...p,
        updatedAt: now,
        productionPlan15: current.map((s) => {
          if (s.id !== stageId) return s;
          const nextApproved = !s.approved;
          return {
            ...s,
            approved: nextApproved,
            status: nextApproved ? 'aprobada' : 'lista',
            approvedAt: nextApproved ? now : undefined,
          };
        }),
      };
    });
  };

  const setStageStatus = (stageId: ProductionStageId, status: ProductionStageStatus) => {
    const now = new Date().toISOString();
    onUpdateProject((p) => {
      const current =
        p.productionPlan15 && p.productionPlan15.length === 15
          ? p.productionPlan15
          : createDefault15Stages(p);
      return {
        ...p,
        updatedAt: now,
        productionPlan15: current.map((s) =>
          s.id === stageId
            ? {
                ...s,
                status,
                approved: status === 'aprobada',
                approvedAt: status === 'aprobada' ? now : undefined,
              }
            : s
        ),
      };
    });
  };

  const recalculateStages = () => {
    onUpdateProject((p) => {
      const fresh = createDefault15Stages(p);
      const prevMap = new Map((p.productionPlan15 || []).map((s) => [s.id, s]));
      return {
        ...p,
        updatedAt: new Date().toISOString(),
        productionPlan15: fresh.map((f) => {
          const prev = prevMap.get(f.id);
          if (prev?.approved) {
            return { ...f, approved: true, status: 'aprobada', approvedAt: prev.approvedAt };
          }
          return f;
        }),
      };
    });
  };

  const handleRunTests = () => {
    const res = runProductionManagerSelfTests(project);
    setSelfTests(res);
    setNotice(
      `Pruebas internas de Production Manager: ${res.filter((r) => r.passed).length}/${res.length} correctas.`
    );
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <WorldPropagationBanner project={project} moduleId="produccion" onNavigate={onNavigate} />
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-[#EAB44A]/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 left-12 h-44 w-44 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F7CC6B]">
              <ListChecks className="h-4 w-4" />
              Actualización 7 · Gestor real de producción y bloqueos
            </span>
            <span className="rounded-lg border border-[#34A876]/40 bg-[#34A876]/14 px-2.5 py-1 text-[11px] font-semibold text-[#7BE0B2]">
              Avance real calculado · Sin pagos ni claves
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO PRODUCTION MANAGER
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Cola de tareas generada desde los datos reales de «{project.title}» ({project.frames.length}{' '}
            cuadros × 7 áreas: guion, imagen, continuidad, voz, música, subtítulos y calidad). Tus
            cambios de estado se guardan localmente y sobreviven al recargar la app.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('lienzo')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <Film className="h-3.5 w-3.5 text-[#C4B5FD]" />
              NEXO INFINITY
            </button>
            <button
              type="button"
              onClick={() => onNavigate('conexiones')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <GitBranch className="h-3.5 w-3.5 text-[#7BE0B2]" />
              SCENE CONNECTOR
            </button>
            <button
              type="button"
              onClick={() => onNavigate('audio')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <Headphones className="h-3.5 w-3.5 text-[#C4B5FD]" />
              AUDIO DIRECTOR
            </button>
            <button
              type="button"
              onClick={() => onNavigate('biblia')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <BookOpenText className="h-3.5 w-3.5 text-[#F7CC6B]" />
              PRODUCTION BIBLE
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calidad')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#7BE0B2]" />
              QUALITY LAB
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exportar')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              EXPORT MASTER
            </button>
          </div>
        </div>
      </div>

      <QualityGateBar
        project={project}
        contextLabel="NEXO PRODUCTION MANAGER"
        onApplyProject={onApplyProject}
        onNavigate={onNavigate}
      />

      {notice && (
        <div className="rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 px-4 py-3 text-sm text-[#D7F5E8]">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            { id: 'cola', label: `Cola de tareas (${missing.total})` },
            { id: 'etapas', label: `Plan 15 etapas (${approvedStagesCount}/15)` },
            { id: 'portada', label: `Portada y escenas (${total})` },
            { id: 'pruebas', label: 'Pruebas internas' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`flex min-h-[48px] items-center justify-center rounded-xl border px-3 text-xs font-semibold transition-all sm:text-sm ${
              tab === t.id
                ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/22 to-violet-500/20 text-[#FBE1A0]'
                : 'border-violet-300/[0.14] bg-[#0B0E1E] text-[#C4CCE2] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* TAB 1: COLA DE TAREAS REAL */}
      {tab === 'cola' && (
        <div className="space-y-6">
          {/* KPIs */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="cinema-card rounded-2xl p-4">
              <p className="text-xs text-[#9EA7C2]">Progreso real</p>
              <p className="font-mono-num mt-1 text-3xl font-bold text-[#7BE0B2]">
                {missing.overallPct}%
              </p>
              <p className="mt-0.5 text-[11px] text-[#7E88AD]">
                {missing.done}/{missing.total} listas
              </p>
            </div>
            <div className="cinema-card rounded-2xl p-4">
              <p className="text-xs text-[#9EA7C2]">En curso</p>
              <p className="font-mono-num mt-1 text-3xl font-bold text-[#93C5FD]">
                {missing.inProgress}
              </p>
              <p className="mt-0.5 text-[11px] text-[#7E88AD]">Trabajándose ahora</p>
            </div>
            <div className="cinema-card rounded-2xl p-4">
              <p className="text-xs text-[#9EA7C2]">Pendientes</p>
              <p className="font-mono-num mt-1 text-3xl font-bold text-[#FDE6A8]">
                {missing.pending}
              </p>
              <p className="mt-0.5 text-[11px] text-[#7E88AD]">Sin completar aún</p>
            </div>
            <div className="cinema-card rounded-2xl p-4">
              <p className="text-xs text-[#9EA7C2]">Revisar / bloqueos</p>
              <p className={`font-mono-num mt-1 text-3xl font-bold ${missing.blockers > 0 ? 'text-[#FCA5A5]' : 'text-[#7BE0B2]'}`}>
                {missing.blockers}
              </p>
              <p className="mt-0.5 text-[11px] text-[#7E88AD]">{missing.review} en revisar</p>
            </div>
          </div>

          {/* Qué falta para terminar */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Qué falta para terminar (datos reales)
                </h2>
                <p className="text-xs text-[#9EA7C2]">
                  Calculado en vivo desde los estados reales de cada cuadro y módulo conectado.
                </p>
              </div>
              <span className="font-mono-num text-xs font-semibold text-[#F7CC6B]">
                {missing.overallPct}% completado
              </span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#EAB44A] via-violet-400 to-[#7BE0B2] transition-all duration-300"
                style={{ width: `${missing.overallPct}%` }}
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {missing.byArea.map((a) => (
                <div
                  key={a.area}
                  className={`rounded-xl border p-3 text-xs ${
                    a.remaining === 0
                      ? 'border-[#34A876]/40 bg-[#0D211B]/50'
                      : a.blockers > 0
                        ? 'border-[#E05263]/40 bg-[#251018]/50'
                        : 'border-violet-300/[0.15] bg-[#080B18]/80'
                  }`}
                >
                  <p className="font-semibold text-white">{a.label}</p>
                  <p className={`mt-1 font-mono-num font-bold ${a.remaining === 0 ? 'text-[#7BE0B2]' : 'text-[#FDE6A8]'}`}>
                    {a.remaining === 0 ? 'Completo' : `Faltan ${a.remaining}`}
                  </p>
                  {a.blockers > 0 && (
                    <p className="text-[10px] text-[#FCA5A5]">{a.blockers} bloqueo(s)</p>
                  )}
                </div>
              ))}
            </div>
          </section>

          {/* Progress bars per chapter / sequence */}
          <section className="cinema-card space-y-3 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-lg font-semibold text-white">
              Progreso por capítulo / episodio
            </h2>
            <div className="space-y-3">
              {chapterProgress.map((cp) => (
                <div key={cp.sequence} className="space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-white">{cp.sequence}</span>
                    <span className="font-mono-num text-[#AEB7D1]">
                      {cp.doneTasks}/{cp.totalTasks} listas ({cp.pct}%)
                      {cp.blockerCount > 0 && (
                        <span className="ml-2 text-[#FCA5A5]">· {cp.blockerCount} bloqueo(s)</span>
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#EAB44A] to-[#7BE0B2] transition-all duration-300"
                      style={{ width: `${cp.pct}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Filters */}
          <section className="cinema-card space-y-3 rounded-2xl p-4 sm:p-5">
            <div className="grid gap-3 md:grid-cols-4">
              <div className="relative md:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9EA7C2]" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar cuadro, área o bloqueo..."
                  className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] pl-9 pr-3 text-sm text-white placeholder-[#7E88AD]"
                />
              </div>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'all' | ProductionTaskStatus)}
                className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white"
              >
                <option value="all">Todos los estados</option>
                <option value="revisar">Revisar</option>
                <option value="pendiente">Pendiente</option>
                <option value="en_curso">En curso</option>
                <option value="listo">Listo</option>
              </select>
              <select
                value={chapterFilter}
                onChange={(e) => setChapterFilter(e.target.value)}
                className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white"
              >
                <option value="all">Todos los capítulos</option>
                {sequences.map((seq) => (
                  <option key={seq} value={seq}>
                    {seq}
                  </option>
                ))}
              </select>
            </div>
            <label className="inline-flex cursor-pointer items-center gap-2 text-xs text-[#D6DDF0]">
              <input
                type="checkbox"
                checked={onlyBlockers}
                onChange={(e) => setOnlyBlockers(e.target.checked)}
                className="h-4 w-4 accent-[#EAB44A]"
              />
              Mostrar solo tareas con bloqueo o aviso activo ({missing.blockers})
            </label>
          </section>

          {/* Task Queue ordered by priority */}
          <section className="space-y-2.5">
            <p className="text-xs text-[#9EA7C2]">
              Mostrando <strong className="text-white">{filteredTasks.length}</strong> de {tasks.length} tareas (ordenadas por prioridad).
            </p>
            {filteredTasks.length === 0 ? (
              <div className="cinema-card rounded-2xl p-6 text-center text-sm text-[#9EA7C2]">
                No hay tareas que coincidan con esos filtros.
              </div>
            ) : (
              filteredTasks.slice(0, 80).map((t) => (
                <div
                  key={t.id}
                  className="cinema-card flex flex-col gap-3 rounded-xl p-4 lg:flex-row lg:items-center lg:justify-between"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-num font-bold text-[#F7CC6B]">
                        #{t.frameOrder}
                      </span>
                      <span className="rounded-md border border-violet-300/30 bg-violet-500/16 px-2 py-0.5 font-semibold text-[#E4DCFF]">
                        {t.areaLabel}
                      </span>
                      <span className="text-[#9EA7C2]">{t.sequence}</span>
                      {t.priority === 1 && (
                        <span className="rounded-md border border-[#E05263]/45 bg-[#E05263]/16 px-2 py-0.5 text-[10px] font-semibold text-[#FCA5A5]">
                          Prioridad alta
                        </span>
                      )}
                    </div>
                    <p className="font-semibold text-white truncate">{t.frameTitle}</p>
                    {t.blockerReason && (
                      <p className="inline-flex items-center gap-1.5 text-xs text-[#FDE6A8]">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-[#F7CC6B]" />
                        <span>{t.blockerReason}</span>
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {(['pendiente', 'en_curso', 'listo', 'revisar'] as ProductionTaskStatus[]).map((st) => {
                      const active = t.status === st;
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => handleTaskStatusChange(t.id, st)}
                          className={`min-h-[38px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                            active
                              ? TASK_STATUS_META[st].badgeClass
                              : 'border-white/[0.1] bg-[#080B18] text-[#9EA7C2] hover:text-white'
                          }`}
                        >
                          {TASK_STATUS_META[st].label}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => onNavigate(t.targetSection)}
                      className="btn-violet inline-flex min-h-[38px] items-center gap-1 rounded-lg px-3 text-xs font-semibold"
                    >
                      Abrir
                      <ArrowRight className="h-3 w-3 text-[#F7CC6B]" />
                    </button>
                  </div>
                </div>
              ))
            )}
            {filteredTasks.length > 80 && (
              <p className="text-center text-xs text-[#9EA7C2]">
                Usa los filtros o búsqueda para ver las {filteredTasks.length - 80} tareas restantes.
              </p>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: PLAN DE PRODUCCIÓN EN 15 ETAPAS (preservado) */}
      {tab === 'etapas' && (
        <section className="cinema-card space-y-5 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-1">
              <h2 className="font-display text-xl font-semibold text-white sm:text-2xl">
                Plan de producción en 15 etapas
              </h2>
              <p className="text-sm text-[#9EA7C2]">
                Avanza etapa por etapa, abre el módulo correspondiente y aprueba cada parte con tu
                firma.
              </p>
            </div>
            <button
              type="button"
              onClick={recalculateStages}
              className="btn-violet inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#F7CC6B]" />
              Actualizar estados
            </button>
          </div>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-[#C4CCE2]">
              <span>Etapas aprobadas por Daniel</span>
              <span className="font-mono-num font-semibold text-[#F7CC6B]">
                {approvedStagesCount} / {stages.length} ({stagePct}%)
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-400 via-[#EAB44A] to-[#7BE0B2] transition-all duration-300"
                style={{ width: `${stagePct}%` }}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {stages.map((st) => (
              <div
                key={st.id}
                className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
                  st.approved
                    ? 'border-[#34A876]/45 bg-[#0D211B]/55'
                    : 'border-violet-300/[0.14] bg-[#0B0E1E]/85'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-mono-num font-semibold text-[#F7CC6B]">
                      Etapa {String(st.order).padStart(2, '0')}
                    </span>
                    <select
                      aria-label={`Estado de ${st.label}`}
                      value={st.status}
                      onChange={(e) => setStageStatus(st.id, e.target.value as ProductionStageStatus)}
                      className="rounded-lg border border-white/[0.12] bg-[#080B18] px-2 py-1 text-[11px] font-medium text-[#E4DCFF]"
                    >
                      <option value="pendiente">Pendiente</option>
                      <option value="en_proceso">En proceso</option>
                      <option value="lista">Lista</option>
                      <option value="aprobada">Aprobada</option>
                    </select>
                  </div>
                  <h3 className="text-sm font-semibold text-white">{st.label}</h3>
                  <p className="text-xs leading-relaxed text-[#9EA7C2]">{st.description}</p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => toggleStageApproval(st.id)}
                    className={`flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl px-3 text-xs font-semibold transition-all active:scale-95 ${
                      st.approved
                        ? 'border border-[#34A876]/55 bg-[#34A876]/22 text-[#7BE0B2]'
                        : 'btn-gold'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    {st.approved ? 'Aprobada' : 'Aprobar etapa'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate(st.targetSection)}
                    className="btn-violet inline-flex min-h-[40px] items-center justify-center gap-1 rounded-xl px-3 text-xs font-medium"
                    title={`Abrir ${st.label}`}
                  >
                    Abrir
                    <ArrowRight className="h-3 w-3 text-[#F7CC6B]" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: PORTADA Y ESCENAS (preservado) */}
      {tab === 'portada' && (
        <div className="space-y-6">
          <section className="grid grid-cols-1 items-stretch gap-6 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 sm:p-6 lg:grid-cols-12">
            <div className="relative overflow-hidden rounded-xl border border-white/[0.1] lg:col-span-5">
              <StoryboardVisual
                imageUrl={
                  project.verticalCoverImage ||
                  project.coverImage ||
                  project.frames.find((f) => f.imageUrl)?.imageUrl
                }
                alt={project.publish.coverTitle}
                aspectClass="aspect-[3/4] max-h-[420px] w-full"
                shotType="Portada del proyecto"
              />
              <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/60 to-transparent p-6 text-center">
                <p className="text-xs font-medium text-[#E5A93B]">{project.universe.name}</p>
                <h2 className="mt-2 font-display text-3xl font-bold leading-tight text-white drop-shadow">
                  {project.publish.coverTitle || project.title}
                </h2>
                <p className="mt-2 text-xs text-[#E5E7EB]">
                  {project.publish.coverSubtitle || project.subtitle}
                </p>
              </div>
            </div>

            <div className="flex flex-col justify-between gap-6 lg:col-span-7">
              <div className="space-y-4">
                <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
                  Portada y resumen de avance
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#98A2B3]">Título grande de portada</label>
                    <input
                      value={project.publish.coverTitle}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          updatedAt: new Date().toISOString(),
                          publish: { ...p.publish, coverTitle: e.target.value },
                        }))
                      }
                      className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA]"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs text-[#98A2B3]">Subtítulo de portada</label>
                    <input
                      value={project.publish.coverSubtitle}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          updatedAt: new Date().toISOString(),
                          publish: { ...p.publish, coverSubtitle: e.target.value },
                        }))
                      }
                      className="min-h-[44px] w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] px-3.5 text-sm text-[#F4F1EA]"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4 border-t border-white/[0.08] pt-5">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                  <div>
                    <p className="text-xs text-[#98A2B3]">Pendientes</p>
                    <p className="font-mono-num mt-1 text-xl font-semibold text-[#F5D693]">{pending}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#98A2B3]">Listas</p>
                    <p className="font-mono-num mt-1 text-xl font-semibold text-[#93C5FD]">{ready}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#98A2B3]">Aprobadas</p>
                    <p className="font-mono-num mt-1 text-xl font-semibold text-[#7BE0B2]">{approved}</p>
                  </div>
                  <div>
                    <p className="text-xs text-[#98A2B3]">Duración total</p>
                    <p className="font-mono-num mt-1 text-xl font-semibold text-[#F4F1EA]">
                      {formatDuration(totalDuration)}
                    </p>
                  </div>
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs text-[#98A2B3]">
                    <span>Progreso general de escenas</span>
                    <span className="font-mono-num text-[#E5A93B]">{progressPct}%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      className="h-full rounded-full bg-[#E5A93B] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Lista de escenas para producir ({total})
            </h2>
            <div className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#12161F]">
              {project.frames.map((frame) => (
                <div
                  key={frame.id}
                  className="grid grid-cols-1 gap-4 p-4 sm:p-5 lg:grid-cols-12 lg:items-center"
                >
                  <div className="lg:col-span-2">
                    <div className="overflow-hidden rounded-lg">
                      <StoryboardVisual
                        imageUrl={frame.imageUrl}
                        alt={frame.title}
                        order={frame.order}
                        paletteIndex={frame.paletteIndex}
                        aspectClass="aspect-video"
                      />
                    </div>
                  </div>
                  <div className="space-y-1.5 lg:col-span-7">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#98A2B3]">
                      <span className="font-mono-num text-[#E5A93B]">
                        Escena {String(frame.order).padStart(2, '0')}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{frame.sequence}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num">{frame.durationSec}s</span>
                    </div>
                    <h3 className="text-base font-semibold text-[#F4F1EA]">{frame.title}</h3>
                    <p className="text-xs text-[#A3ACBD]">
                      Diálogo: {frame.dialogue || '—'} · Voz: {frame.voice}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 lg:col-span-3 lg:justify-end">
                    {(['pendiente', 'lista', 'aprobada'] as FrameStatus[]).map((st) => {
                      const active = frame.status === st;
                      const label = st === 'pendiente' ? 'Pendiente' : st === 'lista' ? 'Lista' : 'Aprobada';
                      return (
                        <button
                          key={st}
                          type="button"
                          onClick={() => setStatus(frame.id, st)}
                          className={`min-h-[38px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                            active
                              ? st === 'aprobada'
                                ? 'border-[#34A876] bg-[#34A876]/20 text-[#A7F3D0]'
                                : st === 'lista'
                                  ? 'border-[#60A5FA] bg-[#60A5FA]/20 text-[#DBEAFE]'
                                  : 'border-[#E5A93B] bg-[#E5A93B]/20 text-[#FDE68A]'
                              : 'border-white/[0.08] bg-white/[0.03] text-[#98A2B3] hover:text-white'
                          }`}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: PRUEBAS INTERNAS VISIBLES */}
      {tab === 'pruebas' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-semibold text-white">
                <FlaskConical className="h-5 w-5 text-[#F7CC6B]" />
                Pruebas internas de NEXO PRODUCTION MANAGER
              </h2>
              <p className="mt-1 text-xs text-[#AEB7D1]">
                Se ejecutan sobre una copia aislada: nunca alteran el estado real de «{project.title}» ni sus {project.frames.length} cuadros.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunTests}
              className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
            >
              <FlaskConical className="h-4 w-4" />
              Ejecutar las 4 pruebas
            </button>
          </div>
          {selfTests && (
            <div className="grid gap-3 sm:grid-cols-2">
              {selfTests.map((t) => (
                <div
                  key={t.id}
                  className={`rounded-xl border p-4 text-xs ${
                    t.passed
                      ? 'border-[#34A876]/45 bg-[#34A876]/12 text-[#D7F5E8]'
                      : 'border-[#E05263]/55 bg-[#E05263]/14 text-[#FECACA]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-white">{t.name}</span>
                    <span className="font-semibold">{t.passed ? 'PASÓ' : 'FALLÓ'}</span>
                  </div>
                  <p className="mt-1.5 leading-relaxed">{t.detail}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
