import { useMemo, useState } from 'react';
import { WorldPropagationBanner } from '../components/WorldPropagationBanner';
import {
  AlertTriangle,
  ArrowRight,
  BrainCircuit,
  Check,
  CheckCircle2,
  Clapperboard,
  Film,
  FlaskConical,
  GitBranch,
  HardDrive,
  History,
  Link2,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  NavSection,
  NexoProject,
  SceneContinuityIssue,
  SceneLinkTransition,
  SceneStateSnapshot,
} from '../types';
import {
  CONTINUITY_KIND_LABELS,
  TRANSITION_LABELS,
  analyzeSceneConnections,
  approveContinuityIssueFix,
  rejectContinuityIssueFix,
  runSceneConnectorSelfTests,
  saveFrameSceneState,
  saveSceneLinkUpdate,
} from '../lib/sceneConnector';

type ConnectorTab = 'mapa' | 'estados' | 'detector' | 'historial';

interface SceneConnectorViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

const SEVERITY_STYLE = {
  alta: 'border-[#E05263]/50 bg-[#E05263]/15 text-[#FCA5A5]',
  media: 'border-[#EAB44A]/45 bg-[#EAB44A]/15 text-[#FDE6A8]',
  baja: 'border-sky-300/35 bg-sky-500/12 text-[#BAE6FD]',
};

function parseList(raw: string): string[] {
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function SceneConnectorView({
  project,
  onApplyProject,
  onNavigate,
}: SceneConnectorViewProps) {
  const [tab, setTab] = useState<ConnectorTab>('mapa');
  const [selectedFrameId, setSelectedFrameId] = useState<string>(project.frames[0]?.id || '');
  const [editingSide, setEditingSide] = useState<'start' | 'end'>('start');
  const [notice, setNotice] = useState<string | null>(null);
  const [selfTestResults, setSelfTestResults] = useState<
    ReturnType<typeof runSceneConnectorSelfTests> | null
  >(null);

  const analysis = useMemo(() => analyzeSceneConnections(project), [project]);
  const frameById = useMemo(
    () => new Map(project.frames.map((f) => [f.id, f])),
    [project.frames]
  );

  const selectedFrame =
    frameById.get(selectedFrameId) || project.frames[0] || undefined;
  const selectedState = selectedFrame ? analysis.states[selectedFrame.id] : undefined;

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 4500);
  };

  const handleStateField = (
    side: 'start' | 'end',
    patch: Partial<SceneStateSnapshot>
  ) => {
    if (!selectedFrame || !selectedState) return;
    const nextSnap: SceneStateSnapshot = { ...selectedState[side], ...patch };
    onApplyProject(saveFrameSceneState(project, selectedFrame.id, side, nextSnap));
  };

  const handleLinkUpdate = (
    linkId: string,
    patch: { transition?: SceneLinkTransition; note?: string; fromFrameId?: string; toFrameId?: string }
  ) => {
    onApplyProject(saveSceneLinkUpdate(project, linkId, patch));
    showNotice('Enlace actualizado y guardado en el historial de versiones.');
  };

  const handleApprove = (issue: SceneContinuityIssue) => {
    onApplyProject(approveContinuityIssueFix(project, issue));
    showNotice(`Corrección aprobada por Daniel: ${issue.title}. Historial actualizado.`);
  };

  const handleReject = (issue: SceneContinuityIssue) => {
    onApplyProject(rejectContinuityIssueFix(project, issue));
    showNotice('Corrección rechazada. Ningún cuadro ni enlace fue modificado.');
  };

  const handleRunSelfTests = () => {
    const res = runSceneConnectorSelfTests();
    setSelfTestResults(res);
    showNotice(`Pruebas internas ejecutadas: ${res.filter((r) => r.passed).length}/${res.length} correctas.`);
  };

  const issuesByLink = useMemo(() => {
    const m = new Map<string, number>();
    for (const i of analysis.issues) m.set(i.linkId, (m.get(i.linkId) || 0) + 1);
    return m;
  }, [analysis.issues]);

  // Visual SVG node coordinates for continuity map (up to 16 readable nodes horizontally wrapped)
  const sortedFrames = useMemo(
    () => [...project.frames].sort((a, b) => a.order - b.order),
    [project.frames]
  );

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <WorldPropagationBanner project={project} moduleId="conexiones" onNavigate={onNavigate} />
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-52 w-52 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 left-12 h-44 w-44 rounded-full bg-[#EAB44A]/14 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F7CC6B]">
              <GitBranch className="h-4 w-4" />
              Actualización 3 · Continuidad entre escenas y cuadros
            </span>
            <span className="rounded-lg border border-[#34A876]/40 bg-[#34A876]/14 px-2.5 py-1 text-[11px] font-semibold text-[#7BE0B2]">
              Aprobación obligatoria · Sin pagos ni claves
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO SCENE CONNECTOR
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Conecta los {project.frames.length} cuadros de «{project.title}» guardando el estado
            inicial y final de cada uno (lugar, hora, personajes, objetos, emoción, vestuario y
            acción). Detecta saltos y contradicciones y nunca corrige nada sin que tú apruebes.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('lienzo')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Film className="h-3.5 w-3.5 text-[#C4B5FD]" />
              NEXO INFINITY
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cinema')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Clapperboard className="h-3.5 w-3.5 text-[#93C5FD]" />
              NEXO CINEMA
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calidad')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#7BE0B2]" />
              QUALITY LAB
            </button>
            <button
              type="button"
              onClick={() => onNavigate('memoria')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <BrainCircuit className="h-3.5 w-3.5 text-[#F7CC6B]" />
              Memoria / Aprendizaje
            </button>
            <button
              type="button"
              onClick={() => onNavigate('recovery')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <HardDrive className="h-3.5 w-3.5 text-[#7BE0B2]" />
              RECOVERY SYSTEM
            </button>
            <button
              type="button"
              onClick={() => onNavigate('produccion')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              PRODUCTION MANAGER
            </button>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Cuadros conectados</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-white">
            {project.frames.length}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">Ninguno borrado</p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Enlaces explícitos</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-[#C4B5FD]">
            {analysis.links.length}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">De origen → destino</p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Avisos de continuidad</p>
          <p
            className={`font-mono-num mt-1.5 text-3xl font-bold ${
              analysis.issues.length === 0 ? 'text-[#7BE0B2]' : 'text-[#F7CC6B]'
            }`}
          >
            {analysis.issues.length}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">Requieren tu aprobación</p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Versiones en historial</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-[#7BE0B2]">
            {analysis.history.length}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">Auditoría de cambios</p>
        </div>
      </section>

      {notice && (
        <div className="rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 px-4 py-3 text-sm text-[#D7F5E8]">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            { id: 'mapa', label: 'Mapa de continuidad', icon: GitBranch },
            { id: 'estados', label: 'Inicio / Fin por cuadro', icon: Link2 },
            { id: 'detector', label: `Detector (${analysis.issues.length})`, icon: AlertTriangle },
            { id: 'historial', label: 'Historial y pruebas', icon: History },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-all sm:text-sm ${
                active
                  ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/22 to-violet-500/20 text-[#FBE1A0]'
                  : 'border-violet-300/[0.14] bg-[#0B0E1E] text-[#C4CCE2] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span className="truncate">{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: CONTINUITY MAP & EXPLICIT LINKS LIST */}
      {tab === 'mapa' && (
        <div className="space-y-5">
          {/* Compact Visual Flow Diagram */}
          <section className="cinema-card space-y-3 rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-white">
              Mapa visual de secuencia ({sortedFrames.length} cuadros)
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {sortedFrames.map((f, idx) => {
                const outgoing = analysis.links.find((l) => l.fromFrameId === f.id);
                const warnCount = outgoing ? issuesByLink.get(outgoing.id) || 0 : 0;
                return (
                  <div key={f.id} className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedFrameId(f.id);
                        setTab('estados');
                      }}
                      className={`min-h-[44px] rounded-xl border px-3 py-2 text-left text-xs transition-all hover:scale-[1.02] ${
                        warnCount > 0
                          ? 'border-[#EAB44A]/60 bg-[#221909]/80 text-[#FDE6A8]'
                          : 'border-[#34A876]/45 bg-[#0D211B]/55 text-[#D7F5E8]'
                      }`}
                    >
                      <span className="font-mono-num font-bold text-[#F7CC6B]">
                        #{String(f.order).padStart(2, '0')}
                      </span>{' '}
                      <span className="max-w-[120px] inline-block truncate align-bottom">
                        {f.title}
                      </span>
                    </button>
                    {idx < sortedFrames.length - 1 && (
                      <ArrowRight
                        className={`h-4 w-4 shrink-0 ${
                          warnCount > 0 ? 'text-[#F7CC6B]' : 'text-[#7BE0B2]'
                        }`}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Ordered Explicit Links List */}
          <section className="space-y-3">
            <h2 className="font-display text-xl font-bold text-white">
              Enlaces explícitos (de dónde viene → a dónde va)
            </h2>
            {analysis.links.map((link) => {
              const fromF = frameById.get(link.fromFrameId);
              const toF = frameById.get(link.toFrameId);
              if (!fromF || !toF) return null;
              const warnCount = issuesByLink.get(link.id) || 0;
              return (
                <article
                  key={link.id}
                  className={`cinema-card flex flex-col gap-3 rounded-2xl p-4 sm:flex-row sm:items-center sm:justify-between ${
                    warnCount > 0 ? 'border-[#EAB44A]/45' : ''
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-mono-num font-bold text-[#F7CC6B]">
                        #{fromF.order} → #{toF.order}
                      </span>
                      <span className="text-[#C4B5FD] font-semibold">
                        v{link.version}
                      </span>
                      {warnCount > 0 ? (
                        <span className="rounded-md border border-[#EAB44A]/45 bg-[#EAB44A]/15 px-2 py-0.5 text-[11px] font-semibold text-[#FDE6A8]">
                          {warnCount} aviso(s)
                        </span>
                      ) : (
                        <span className="rounded-md border border-[#34A876]/45 bg-[#34A876]/15 px-2 py-0.5 text-[11px] font-semibold text-[#7BE0B2]">
                          Coherente
                        </span>
                      )}
                    </div>
                    <p className="text-sm font-semibold text-white truncate">
                      {fromF.title} → {toF.title}
                    </p>
                    <p className="text-xs text-[#9EA7C2]">{link.note}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <select
                      aria-label={`Transición enlace ${fromF.order} a ${toF.order}`}
                      value={link.transition}
                      onChange={(e) =>
                        handleLinkUpdate(link.id, {
                          transition: e.target.value as SceneLinkTransition,
                        })
                      }
                      className="min-h-[42px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white"
                    >
                      {(Object.keys(TRANSITION_LABELS) as SceneLinkTransition[]).map((tr) => (
                        <option key={tr} value={tr}>
                          {TRANSITION_LABELS[tr]}
                        </option>
                      ))}
                    </select>
                  </div>
                </article>
              );
            })}
          </section>
        </div>
      )}

      {/* TAB 2: START & END STATE EDITOR */}
      {tab === 'estados' && selectedFrame && selectedState && (
        <div className="space-y-5">
          <div className="cinema-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
            <select
              aria-label="Seleccionar cuadro"
              value={selectedFrame.id}
              onChange={(e) => setSelectedFrameId(e.target.value)}
              className="min-h-[44px] flex-1 max-w-md rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
            >
              {sortedFrames.map((f) => (
                <option key={f.id} value={f.id}>
                  #{String(f.order).padStart(2, '0')} · {f.title} ({f.sequence})
                </option>
              ))}
            </select>

            <div className="flex rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-1">
              {(
                [
                  { id: 'start', label: 'Estado inicial' },
                  { id: 'end', label: 'Estado final' },
                ] as const
              ).map((side) => (
                <button
                  key={side.id}
                  type="button"
                  onClick={() => setEditingSide(side.id)}
                  className={`min-h-[38px] rounded-lg px-4 text-xs font-semibold ${
                    editingSide === side.id
                      ? 'bg-[#EAB44A] text-[#0B0D12]'
                      : 'text-[#AEB7D1]'
                  }`}
                >
                  {side.label}
                </button>
              ))}
            </div>
          </div>

          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold text-white">
              Cuadro #{String(selectedFrame.order).padStart(2, '0')} ·{' '}
              {editingSide === 'start' ? 'Estado inicial' : 'Estado final'}
            </h2>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="space-y-1 text-xs text-[#C4B5FD]">
                <span>Lugar</span>
                <input
                  value={selectedState[editingSide].location}
                  onChange={(e) => handleStateField(editingSide, { location: e.target.value })}
                  className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-[#C4B5FD]">
                <span>Hora / luz</span>
                <input
                  value={selectedState[editingSide].timeOfDay}
                  onChange={(e) => handleStateField(editingSide, { timeOfDay: e.target.value })}
                  placeholder="Ej: Noche, Amanecer, Día, Atardecer"
                  className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-[#C4B5FD]">
                <span>Personajes presentes (separados por coma)</span>
                <input
                  value={selectedState[editingSide].characters.join(', ')}
                  onChange={(e) =>
                    handleStateField(editingSide, { characters: parseList(e.target.value) })
                  }
                  className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-[#C4B5FD]">
                <span>Objetos importantes (separados por coma)</span>
                <input
                  value={selectedState[editingSide].objects.join(', ')}
                  onChange={(e) =>
                    handleStateField(editingSide, { objects: parseList(e.target.value) })
                  }
                  className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-[#C4B5FD]">
                <span>Emoción</span>
                <input
                  value={selectedState[editingSide].emotion}
                  onChange={(e) => handleStateField(editingSide, { emotion: e.target.value })}
                  className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-[#C4B5FD]">
                <span>Vestuario</span>
                <input
                  value={selectedState[editingSide].wardrobe}
                  onChange={(e) => handleStateField(editingSide, { wardrobe: e.target.value })}
                  className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
                />
              </label>
              <label className="space-y-1 text-xs text-[#C4B5FD] sm:col-span-2">
                <span>Acción en curso</span>
                <input
                  value={selectedState[editingSide].action}
                  onChange={(e) => handleStateField(editingSide, { action: e.target.value })}
                  className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
                />
              </label>
            </div>
          </section>
        </div>
      )}

      {/* TAB 3: DETECTOR & APPROVALS */}
      {tab === 'detector' && (
        <div className="space-y-4">
          {analysis.issues.length === 0 ? (
            <div className="cinema-card flex flex-col items-center gap-2.5 rounded-2xl p-10 text-center">
              <CheckCircle2 className="h-10 w-10 text-[#7BE0B2]" />
              <h2 className="font-display text-xl font-semibold text-white">
                ¡Excelente! Sin saltos ni contradicciones entre escenas
              </h2>
              <p className="max-w-lg text-xs text-[#AEB7D1]">
                Todos los enlaces entre cuadros mantienen coherencia en lugar, hora, personajes,
                objetos, vestuario y emoción.
              </p>
            </div>
          ) : (
            analysis.issues.map((issue) => (
              <article key={issue.id} className="cinema-card space-y-3 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`rounded-md border px-2.5 py-0.5 font-semibold ${SEVERITY_STYLE[issue.severity]}`}>
                      {issue.severity.toUpperCase()}
                    </span>
                    <span className="font-semibold text-[#C4B5FD]">
                      {CONTINUITY_KIND_LABELS[issue.kind]}
                    </span>
                  </div>
                  <span className="font-mono-num text-[#F7CC6B]">
                    #{issue.fromFrameOrder} → #{issue.toFrameOrder}
                  </span>
                </div>

                <h3 className="font-display text-lg font-bold text-white">{issue.title}</h3>
                <p className="text-sm text-[#AEB7D1]">{issue.detail}</p>

                <div className="rounded-xl border border-violet-300/[0.16] bg-[#080B18]/85 p-3 text-xs text-[#D6DDF0]">
                  <strong className="text-[#F7CC6B]">Corrección sugerida:</strong>{' '}
                  {issue.proposedFixDescription}
                </div>

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleApprove(issue)}
                    className="btn-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 text-xs font-semibold"
                  >
                    <Check className="h-4 w-4" />
                    Aprobar corrección
                  </button>
                  <button
                    type="button"
                    onClick={() => handleReject(issue)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E05263]/50 bg-[#E05263]/14 px-4 text-xs font-semibold text-[#FCA5A5]"
                  >
                    <X className="h-4 w-4" />
                    Rechazar
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB 4: VERSION HISTORY & VISIBLE SELF-TESTS */}
      {tab === 'historial' && (
        <div className="space-y-6">
          {/* Visible Internal Self-Tests */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs font-semibold text-[#7BE0B2]">
                  <FlaskConical className="h-4 w-4" />
                  Pruebas internas del detector
                </div>
                <h2 className="mt-1 font-display text-xl font-bold text-white">
                  Comprobar detector de continuidad
                </h2>
              </div>
              <button
                type="button"
                onClick={handleRunSelfTests}
                className="btn-gold min-h-[44px] rounded-xl px-5 text-xs font-semibold"
              >
                Ejecutar pruebas del detector
              </button>
            </div>

            {selfTestResults && (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                {selfTestResults.map((t) => (
                  <div
                    key={t.id}
                    className={`rounded-xl border p-4 text-xs space-y-1 ${
                      t.passed
                        ? 'border-[#34A876]/50 bg-[#0D211B]/55 text-[#D7F5E8]'
                        : 'border-[#E05263]/50 bg-[#2B1016]/70 text-[#FCA5A5]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 font-semibold">
                      <span>{t.name}</span>
                      <span>{t.passed ? 'PASÓ' : 'FALLÓ'}</span>
                    </div>
                    <p className="opacity-90">{t.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Version History */}
          <section className="cinema-card space-y-3 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-xl font-bold text-white">
              Historial de versiones de enlaces y correcciones ({analysis.history.length})
            </h2>
            {analysis.history.length === 0 ? (
              <p className="text-xs text-[#9EA7C2]">
                Aún no hay cambios registrados. Cuando edites un enlace o apruebes/rechaces una
                corrección, aparecerá aquí con su número de versión.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
                {analysis.history.map((h) => (
                  <div
                    key={h.id}
                    className="rounded-xl border border-violet-300/[0.14] bg-[#080B18]/85 p-3.5 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{h.action}</span>
                      <span className="font-mono-num text-[#F7CC6B]">v{h.version}</span>
                    </div>
                    <p className="text-[#AEB7D1]">{h.summary}</p>
                    <p className="text-[10px] text-[#7E88AD]">
                      Por {h.author} · {new Date(h.date).toLocaleString('es-ES')}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
