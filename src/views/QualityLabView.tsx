import { useState } from 'react';
import { WorldPropagationBanner } from '../components/WorldPropagationBanner';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Wrench,
} from 'lucide-react';
import {
  NavSection,
  NexoProject,
  QUALITY_LAB_HONESTY_NOTE,
} from '../types';
import {
  QUALITY_CATEGORY_LABELS,
  approveQualityDelivery,
  runQualityLabAudit,
  toggleSceneApproval,
} from '../lib/qualityLab';
import { analyzeProjectConsistency } from '../lib/characterConsistency';
import { applyVisualRhythmToProject, computeVisualRhythm } from '../lib/actionDirector';
import { analyzeSceneConnections } from '../lib/sceneConnector';
import { formatDuration } from '../lib/storyGenerator';

interface QualityLabViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

export function QualityLabView({
  project,
  onApplyProject,
  onNavigate,
}: QualityLabViewProps) {
  const [filter, setFilter] = useState<'all' | 'auto_fixed' | 'needs_decision'>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const report = project.qualityReport;
  const qualityEnabled = project.qualityTotalEnabled !== false;
  const consistency = analyzeProjectConsistency(project);
  const projectRhythm = computeVisualRhythm(project.frames);
  const sceneContinuity = analyzeSceneConnections(project);

  const handleToggleMode = () => {
    const next = !qualityEnabled;
    onApplyProject({
      ...project,
      updatedAt: new Date().toISOString(),
      qualityTotalEnabled: next,
    });
    setNotice(
      next
        ? 'Modo Calidad Total / Sin Errores ACTIVADO. NEXO MIND revisará automáticamente al terminar órdenes grandes.'
        : 'Modo Calidad Total en pausa. Puedes seguir ejecutando revisiones manuales cuando quieras.'
    );
  };

  const handleRunAudit = (autoFix: boolean) => {
    const { updatedProject, report: next } = runQualityLabAudit(project, {
      autoFix,
      triggeredBy: autoFix ? 'NEXO QUALITY LAB (auto-corrección)' : 'NEXO QUALITY LAB (solo revisión)',
    });
    onApplyProject(updatedProject);
    setNotice(
      autoFix
        ? `Revisión terminada: ${next.overallScore}/100. Encontré ${next.issuesFound} punto(s), corregí ${next.autoFixedCount} automáticamente y quedan ${next.pendingCount} para tu decisión. Aún requiere tu aprobación final.`
        : `Revisión sin cambios terminada: ${next.overallScore}/100. Encontré ${next.issuesFound} punto(s) por revisar.`
    );
  };

  const handleApproveDelivery = () => {
    const updated = approveQualityDelivery(project);
    onApplyProject(updated);
    setNotice('¡Entrega aprobada por Daniel! Todas las partes quedaron marcadas como revisadas y aprobadas.');
  };

  const handleToggleScene = (sequence: string) => {
    const updated = toggleSceneApproval(project, sequence);
    onApplyProject(updated);
  };

  const filteredIssues = (report?.issues || []).filter((item) => {
    if (filter === 'all') return true;
    return item.severity === filter;
  });

  const approvedScenesCount = report
    ? report.scenes.filter((s) => s.approvedByUser).length
    : (project.approvedScenes || []).length;
  const totalScenesCount = report ? report.scenes.length : 0;
  const stagedPct =
    totalScenesCount > 0 ? Math.round((approvedScenesCount / totalScenesCount) * 100) : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-8 pb-12">
      <WorldPropagationBanner project={project} moduleId="calidad" onNavigate={onNavigate} />
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#EAB44A]/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-10 h-44 w-44 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs font-medium text-[#F7CC6B]">
              <ShieldCheck className="h-4 w-4" />
              <span>Modo Calidad Total / Sin Errores</span>
            </div>
            <button
              type="button"
              onClick={handleToggleMode}
              className={`min-h-[40px] rounded-xl border px-4 text-xs font-semibold transition-all active:scale-95 ${
                qualityEnabled
                  ? 'border-[#34A876]/55 bg-[#34A876]/20 text-[#7BE0B2]'
                  : 'border-white/[0.16] bg-[#0B0E1E] text-[#C4CCE2]'
              }`}
            >
              {qualityEnabled ? 'Calidad Total: ACTIVA' : 'Calidad Total: EN PAUSA'}
            </button>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO QUALITY LAB
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Revisa «{project.title}» escena por escena: continuidad con Memoria del Universo,
            personajes y CHARACTER LOCK, diálogos, voces, música, subtítulos, cuadros faltantes,
            duración y orden. Corrige automáticamente lo seguro y espera tu aprobación antes de dar
            la entrega por lista.
          </p>

          {/* Required Honesty Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#EAB44A]/35 bg-[#1B150A]/70 px-4 py-3 text-xs leading-relaxed text-[#FDE6A8]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F7CC6B]" />
            <span>{QUALITY_LAB_HONESTY_NOTE}</span>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('aprendizaje')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              Conectar con NEXO EVOLUTION
            </button>
            <button
              type="button"
              onClick={() => onNavigate('reparacion')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              Abrir NEXO REPAIR
            </button>
            <button
              type="button"
              onClick={() => onNavigate('consistencia')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              NEXO CONSISTENCY (~{consistency.overallEstimatedMatchPct}% est. · {consistency.discrepancies.length} dif.)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('accion')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              ACTION DIRECTOR ({projectRhythm.shotsPerMinute} pl/min · {projectRhythm.avgShotSec} s)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('conexiones')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              SCENE CONNECTOR ({sceneContinuity.issues.length} aviso{sceneContinuity.issues.length === 1 ? '' : 's'})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('recovery')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              RECOVERY SYSTEM ({(project.snapshots || []).length} copia{(project.snapshots || []).length === 1 ? '' : 's'})
            </button>
            <button
              type="button"
              onClick={() => onNavigate('biblia')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              PRODUCTION BIBLE
            </button>
            <button
              type="button"
              onClick={() => onNavigate('audio')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              AUDIO DIRECTOR
            </button>
            <button
              type="button"
              onClick={() => onNavigate('produccion')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              PRODUCTION MANAGER
            </button>
            <button
              type="button"
              onClick={() => onNavigate('open_studio')}
              className="btn-violet min-h-[38px] rounded-xl px-3.5 text-xs font-semibold"
            >
              Centro de pruebas (OPEN STUDIO)
            </button>
          </div>

          {/* Primary Action Buttons */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => handleRunAudit(true)}
              className="btn-gold inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold"
            >
              <Sparkles className="h-4 w-4" />
              Revisar ahora
            </button>
            <button
              type="button"
              onClick={() => handleRunAudit(false)}
              className="btn-violet inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              <SearchCheck className="h-4 w-4 text-[#C4B5FD]" />
              Solo revisar sin cambiar
            </button>
            {report && (
              <button
                type="button"
                onClick={handleApproveDelivery}
                className={`inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-5 text-sm font-semibold transition-all active:scale-95 ${
                  report.approved
                    ? 'border-[#34A876]/60 bg-[#34A876]/25 text-[#A7F3D0]'
                    : 'border-[#EAB44A]/55 bg-[#EAB44A]/16 text-[#FDE6A8] hover:bg-[#EAB44A]/25'
                }`}
              >
                <ClipboardCheck className="h-4 w-4" />
                {report.approved ? 'Entrega aprobada' : 'Aprobar entrega'}
              </button>
            )}
          </div>
        </div>
      </div>

      {notice && (
        <div className="rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 p-4 text-sm text-[#D7F5E8]">
          {notice}
        </div>
      )}

      {!report ? (
        <section className="cinema-card space-y-4 rounded-2xl p-8 text-center">
          <ShieldCheck className="mx-auto h-10 w-10 text-[#F7CC6B]" />
          <h2 className="font-display text-xl font-semibold text-white">
            Aún no has ejecutado una revisión de calidad
          </h2>
          <p className="mx-auto max-w-lg text-sm text-[#AEB7D1]">
            Pulsa «Revisar ahora» para auditar los {project.frames.length} cuadros guardados,
            corregir automáticamente detalles seguros (subtítulos vacíos, voz sin asignar,
            música faltante, orden o CHARACTER LOCK) y obtener tu informe por escenas.
          </p>
          <button
            type="button"
            onClick={() => handleRunAudit(true)}
            className="btn-gold mx-auto inline-flex min-h-[48px] items-center gap-2 rounded-xl px-6 text-sm font-semibold"
          >
            <Sparkles className="h-4 w-4" />
            Revisar ahora
          </button>
        </section>
      ) : (
        <>
          {/* KPI Scoreboard */}
          <section className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <div className="cinema-card rounded-2xl p-5">
              <p className="text-xs text-[#9EA7C2]">Puntuación total</p>
              <p
                className={`font-mono-num mt-1.5 text-3xl font-bold ${
                  report.overallScore >= 90
                    ? 'text-[#7BE0B2]'
                    : report.overallScore >= 70
                      ? 'text-[#F7CC6B]'
                      : 'text-[#FCA5A5]'
                }`}
              >
                {report.overallScore}/100
              </p>
              <p className="mt-1 text-[11px] text-[#AEB7D1]">
                {report.approved ? 'Aprobada por Daniel' : 'Pendiente de aprobación'}
              </p>
            </div>
            <div className="cinema-card rounded-2xl p-5">
              <p className="text-xs text-[#9EA7C2]">Errores encontrados</p>
              <p className="font-mono-num mt-1.5 text-3xl font-bold text-white">
                {report.issuesFound}
              </p>
              <p className="mt-1 text-[11px] text-[#AEB7D1]">
                En {report.totalFrames} cuadros ({formatDuration(report.totalDurationSec)})
              </p>
            </div>
            <div className="cinema-card rounded-2xl p-5">
              <p className="text-xs text-[#9EA7C2]">Corregidos automáticamente</p>
              <p className="font-mono-num mt-1.5 text-3xl font-bold text-[#7BE0B2]">
                {report.autoFixedCount}
              </p>
              <p className="mt-1 text-[11px] text-[#AEB7D1]">
                Sin borrar ningún cuadro
              </p>
            </div>
            <div className="cinema-card rounded-2xl p-5">
              <p className="text-xs text-[#9EA7C2]">Pendientes para ti</p>
              <p
                className={`font-mono-num mt-1.5 text-3xl font-bold ${
                  report.pendingCount === 0 ? 'text-[#7BE0B2]' : 'text-[#F7CC6B]'
                }`}
              >
                {report.pendingCount}
              </p>
              <p className="mt-1 text-[11px] text-[#AEB7D1]">
                Requieren tu decisión
              </p>
            </div>
          </section>

          {/* Staged Production Progress by Scenes / Episodes */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Producción por escenas y capítulos revisados
                </h2>
                <p className="mt-0.5 text-xs text-[#AEB7D1]">
                  {report.expectedDurationNote} · Última revisión: {report.triggeredBy}
                </p>
              </div>
              <span className="font-mono-num text-sm font-semibold text-[#F7CC6B]">
                {approvedScenesCount}/{totalScenesCount} partes aprobadas ({stagedPct}%)
              </span>
            </div>

            <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-violet-500 via-[#EAB44A] to-[#34A876] transition-all duration-300"
                style={{ width: `${stagedPct}%` }}
              />
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {report.scenes.map((scene) => (
                <article
                  key={scene.sequence}
                  className={`rounded-xl border p-4 space-y-3 transition-colors ${
                    scene.approvedByUser
                      ? 'border-[#34A876]/45 bg-[#0D211B]/55'
                      : scene.pendingDecision > 0
                        ? 'border-[#EAB44A]/40 bg-[#1B150A]/50'
                        : 'border-violet-300/[0.16] bg-[#080B18]/80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="truncate font-display text-sm font-semibold text-white">
                        {scene.sequence}
                      </h3>
                      <p className="font-mono-num mt-0.5 text-xs text-[#AEB7D1]">
                        {scene.frameCount} cuadros · {formatDuration(scene.durationSec)}
                        {scene.shotsPerMinute !== undefined && scene.avgShotSec !== undefined && (
                          <span className="ml-1.5 text-[#F7CC6B]">
                            · {scene.shotsPerMinute} pl/min ({scene.avgShotSec} s/plano)
                          </span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`font-mono-num shrink-0 rounded-lg border px-2.5 py-0.5 text-xs font-bold ${
                        scene.score >= 90
                          ? 'border-[#34A876]/45 bg-[#34A876]/15 text-[#7BE0B2]'
                          : scene.score >= 70
                            ? 'border-[#EAB44A]/45 bg-[#EAB44A]/15 text-[#F7CC6B]'
                            : 'border-[#E05263]/45 bg-[#E05263]/15 text-[#FCA5A5]'
                      }`}
                    >
                      {scene.score}/100
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#C4CCE2]">
                    <span>
                      {scene.autoFixed} corregido(s) · {scene.pendingDecision} pendiente(s)
                    </span>
                    <button
                      type="button"
                      onClick={() => handleToggleScene(scene.sequence)}
                      className={`min-h-[36px] rounded-lg border px-3 text-xs font-semibold transition-all active:scale-95 ${
                        scene.approvedByUser
                          ? 'border-[#34A876]/55 bg-[#34A876]/20 text-[#A7F3D0]'
                          : 'border-violet-300/[0.22] bg-[#0F1224] text-[#FBE1A0] hover:border-[#EAB44A]/55'
                      }`}
                    >
                      {scene.approvedByUser ? 'Parte aprobada' : 'Aprobar esta parte'}
                    </button>
                  </div>
                </article>
              ))}
            </div>
          </section>

          {/* Detailed Issues Report */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-xl font-semibold text-white">
                Informe detallado de calidad
              </h2>
              <div className="flex flex-wrap gap-2">
                {(
                  [
                    { id: 'all', label: `Todos (${report.issues.length})` },
                    { id: 'auto_fixed', label: `Corregidos (${report.autoFixedCount})` },
                    { id: 'needs_decision', label: `Pendientes (${report.pendingCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setFilter(tab.id)}
                    className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                      filter === tab.id
                        ? 'border-[#EAB44A]/55 bg-[#EAB44A]/18 text-[#FBE1A0]'
                        : 'border-violet-300/[0.14] bg-[#0B0E1E] text-[#AEB7D1] hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {filteredIssues.length === 0 ? (
              <div className="cinema-card flex flex-col items-center gap-2 rounded-2xl p-8 text-center">
                <CheckCircle2 className="h-8 w-8 text-[#7BE0B2]" />
                <p className="text-sm font-semibold text-white">
                  {filter === 'needs_decision'
                    ? 'No hay puntos pendientes para tu decisión en este filtro.'
                    : filter === 'auto_fixed'
                      ? 'No hubo errores que necesitaran corrección automática.'
                      : '¡Excelente! Todas las escenas pasaron la revisión sin errores detectados.'}
                </p>
                {!report.approved && (
                  <button
                    type="button"
                    onClick={handleApproveDelivery}
                    className="btn-gold mt-2 inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
                  >
                    <ClipboardCheck className="h-4 w-4" />
                    Aprobar entrega ahora
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {filteredIssues.map((issue) => (
                  <article
                    key={issue.id}
                    className={`cinema-card space-y-2 rounded-2xl p-4 sm:p-5 ${
                      issue.severity === 'auto_fixed'
                        ? 'border-[#34A876]/30'
                        : 'border-[#EAB44A]/40'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-semibold text-[#C4B5FD]">
                        {issue.severity === 'auto_fixed' ? (
                          <Wrench className="h-3.5 w-3.5 text-[#7BE0B2]" />
                        ) : (
                          <AlertTriangle className="h-3.5 w-3.5 text-[#F7CC6B]" />
                        )}
                        {QUALITY_CATEGORY_LABELS[issue.category]}
                        {issue.frameOrder ? ` · Cuadro #${issue.frameOrder}` : ''}
                      </span>
                      <span
                        className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-medium ${
                          issue.severity === 'auto_fixed'
                            ? 'border-[#34A876]/45 bg-[#34A876]/15 text-[#7BE0B2]'
                            : 'border-[#EAB44A]/45 bg-[#EAB44A]/15 text-[#FDE6A8]'
                        }`}
                      >
                        {issue.severity === 'auto_fixed'
                          ? 'Corregido automáticamente'
                          : 'Necesita tu decisión'}
                      </span>
                    </div>

                    <p className="text-xs text-[#9EA7C2]">Escena: {issue.sceneLabel}</p>
                    <p className="text-sm font-medium text-white">{issue.description}</p>

                    {issue.actionTaken && (
                      <p className="rounded-lg bg-[#0D211B]/70 px-3 py-2 text-xs text-[#A7F3D0]">
                        Acción tomada: {issue.actionTaken}
                      </p>
                    )}
                    {issue.suggestedFix && (
                      <p className="rounded-lg bg-[#1B150A]/75 px-3 py-2 text-xs text-[#FDE6A8]">
                        Sugerencia: {issue.suggestedFix}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          onNavigate(
                            issue.category === 'personajes'
                              ? 'consistencia'
                              : issue.category === 'ritmo'
                                ? 'accion'
                                : issue.category === 'continuidad'
                                  ? 'memoria'
                                  : 'lienzo'
                          )
                        }
                        className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                      >
                        Abrir{' '}
                        {issue.category === 'personajes'
                          ? 'NEXO CONSISTENCY'
                          : issue.category === 'ritmo'
                            ? 'ACTION DIRECTOR'
                            : issue.category === 'continuidad'
                              ? 'Memoria'
                              : 'NEXO INFINITY'}
                        <ArrowRight className="h-3.5 w-3.5 text-[#F7CC6B]" />
                      </button>
                      {issue.category === 'ritmo' && (
                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              const res = applyVisualRhythmToProject(project, issue.sceneLabel);
                              if (res.subdividedCount > 0) {
                                onApplyProject(res.updatedProject);
                                setNotice(
                                  `Ritmo visual aplicado en «${issue.sceneLabel}»: ${res.subdividedCount} toma(s) subdividida(s) en +${res.addedShots} plano(s) de 2–3 s manteniendo la duración total.`
                                );
                              }
                            }}
                            className="btn-gold inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                          >
                            Aplicar ritmo 2–3 s (escena)
                          </button>
                          <span className="text-[11px] text-[#9EA7C2]">
                            Solo propuesta: no se subdivide ni agrega nada sin tu decisión.
                          </span>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}
