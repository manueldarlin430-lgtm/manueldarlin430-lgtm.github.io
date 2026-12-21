import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Globe2,
  History,
  MapPin,
  Plus,
  Scale,
  ShieldAlert,
  Sparkles,
  Trash2,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  NavSection,
  NexoProject,
  WorldConsequenceSimulation,
  WorldEngineSelfTestResult,
  WorldFaction,
  WorldFactionRelation,
  WorldRuleEntry,
} from '../types';
import {
  buildWorldFactions,
  buildWorldLocations,
  buildWorldRules,
  decideWorldChange,
  proposeWorldChange,
  runWorldEngineSelfTests,
  simulateWorldConsequence,
  type WorldPropagationModule,
} from '../lib/worldEngine';

interface WorldEngineViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

type WorldTab = 'lugares' | 'reglas' | 'facciones' | 'cambios' | 'simulador' | 'pruebas';

const RELATION_META: Record<WorldFactionRelation, { label: string; badge: string }> = {
  aliado: { label: 'Aliado', badge: 'bg-[#34A876]/20 text-[#7BE0B2]' },
  neutral: { label: 'Neutral', badge: 'bg-white/[0.1] text-[#C4CCE2]' },
  rival: { label: 'Rival', badge: 'bg-[#EAB44A]/20 text-[#FDE6A8]' },
  conflicto: { label: 'Conflicto activo', badge: 'bg-rose-500/20 text-rose-200' },
};

const MODULE_LABELS: { id: WorldPropagationModule; label: string }[] = [
  { id: 'biblia', label: 'PRODUCTION BIBLE' },
  { id: 'conexiones', label: 'SCENE CONNECTOR' },
  { id: 'produccion', label: 'PRODUCTION MANAGER' },
  { id: 'consistencia', label: 'CHARACTER CONSISTENCY' },
  { id: 'lienzo', label: 'NEXO INFINITY' },
  { id: 'calidad', label: 'QUALITY LAB' },
];

export function WorldEngineView({
  project,
  onApplyProject,
  onNavigate,
}: WorldEngineViewProps) {
  const [tab, setTab] = useState<WorldTab>('lugares');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selfTests, setSelfTests] = useState<WorldEngineSelfTestResult[] | null>(null);

  // Add extra location form
  const [newLocName, setNewLocName] = useState('');
  const [newLocZone, setNewLocZone] = useState('');
  const [newLocDesc, setNewLocDesc] = useState('');

  // Add rule form
  const [newRuleTitle, setNewRuleTitle] = useState('');
  const [newRuleDetail, setNewRuleDetail] = useState('');
  const [newRuleScope, setNewRuleScope] =
    useState<WorldRuleEntry['impactScope']>('todo_el_mundo');

  // Add faction form
  const [newFacName, setNewFacName] = useState('');
  const [newFacGoal, setNewFacGoal] = useState('');
  const [newFacRelation, setNewFacRelation] = useState<WorldFactionRelation>('neutral');
  const [newFacConflict, setNewFacConflict] = useState('');
  const [newFacMembers, setNewFacMembers] = useState<string[]>([]);

  // Propose world change form
  const [chgTitle, setChgTitle] = useState('');
  const [chgDetail, setChgDetail] = useState('');
  const [chgTimeline, setChgTimeline] = useState('');
  const [chgLocs, setChgLocs] = useState<string[]>([]);
  const [chgChars, setChgChars] = useState<string[]>([]);

  // Simulator
  const [scenarioInput, setScenarioInput] = useState('');
  const [activeSimulation, setActiveSimulation] = useState<WorldConsequenceSimulation | null>(
    () => project.worldSimulations?.[0] || null
  );

  const locations = useMemo(() => buildWorldLocations(project), [project]);
  const rules = useMemo(() => buildWorldRules(project), [project]);
  const factions = useMemo(() => buildWorldFactions(project), [project]);
  const changes = project.worldChanges || [];

  const pendingChangesCount = changes.filter((c) => c.status === 'propuesto').length;
  const approvedChangesCount = changes.filter((c) => c.status === 'aprobado').length;
  const projectLocCount = locations.filter((l) => l.origin === 'proyecto').length;

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 5000);
  };

  const handleUpdateLocation = (
    locId: string,
    patch: { zone?: string; description?: string; statusNote?: string }
  ) => {
    const prev = project.worldLocationOverrides?.[locId] || {};
    onApplyProject({
      ...project,
      updatedAt: new Date().toISOString(),
      worldLocationOverrides: {
        ...(project.worldLocationOverrides || {}),
        [locId]: { ...prev, ...patch },
      },
    });
  };

  const handleAddLocation = () => {
    const name = newLocName.trim();
    if (!name) return;
    const id = `wloc-${Date.now()}`;
    onApplyProject({
      ...project,
      updatedAt: new Date().toISOString(),
      worldExtraLocations: [
        ...(project.worldExtraLocations || []),
        {
          id,
          name,
          zone: newLocZone.trim() || 'Por completar',
          description: newLocDesc.trim(),
        },
      ],
    });
    setNewLocName('');
    setNewLocZone('');
    setNewLocDesc('');
    notify(`Lugar «${name}» agregado como «Por completar».`);
  };

  const handleAddRule = () => {
    const detail = newRuleDetail.trim();
    if (!detail) return;
    const base = project.worldRules && project.worldRules.length > 0 ? project.worldRules : rules;
    const nextRule: WorldRuleEntry = {
      id: `wrule-${Date.now()}`,
      title: newRuleTitle.trim() || `Regla ${base.length + 1}`,
      detail,
      origin: 'por_completar',
      impactScope: newRuleScope,
      updatedAt: new Date().toISOString(),
    };
    onApplyProject({
      ...project,
      updatedAt: nextRule.updatedAt,
      worldRules: [...base, nextRule],
    });
    setNewRuleTitle('');
    setNewRuleDetail('');
    notify(`Regla «${nextRule.title}» guardada en WORLD ENGINE.`);
  };

  const handleUpdateRuleDetail = (ruleId: string, detail: string) => {
    const base = project.worldRules && project.worldRules.length > 0 ? project.worldRules : rules;
    const now = new Date().toISOString();
    onApplyProject({
      ...project,
      updatedAt: now,
      worldRules: base.map((r) => (r.id === ruleId ? { ...r, detail, updatedAt: now } : r)),
    });
  };

  const handleDeleteRule = (ruleId: string) => {
    const base = project.worldRules && project.worldRules.length > 0 ? project.worldRules : rules;
    onApplyProject({
      ...project,
      updatedAt: new Date().toISOString(),
      worldRules: base.filter((r) => r.id !== ruleId),
    });
    notify('Regla quitada de la vista editable (los datos originales del universo siguen intactos).');
  };

  const handleAddFaction = () => {
    const name = newFacName.trim();
    if (!name) return;
    const fac: WorldFaction = {
      id: `wfac-${Date.now()}`,
      name,
      goal: newFacGoal.trim() || 'Por completar',
      origin: 'por_completar',
      memberNames: newFacMembers,
      relationToProtagonists: newFacRelation,
      conflictSummary: newFacConflict.trim() || 'Sin conflicto registrado aún.',
      relatedLocationIds: [],
      updatedAt: new Date().toISOString(),
    };
    onApplyProject({
      ...project,
      updatedAt: fac.updatedAt,
      worldFactions: [...factions, fac],
    });
    setNewFacName('');
    setNewFacGoal('');
    setNewFacConflict('');
    setNewFacMembers([]);
    notify(`Facción «${name}» agregada.`);
  };

  const handleChangeFactionRelation = (facId: string, relation: WorldFactionRelation) => {
    onApplyProject({
      ...project,
      updatedAt: new Date().toISOString(),
      worldFactions: factions.map((f) =>
        f.id === facId ? { ...f, relationToProtagonists: relation, updatedAt: new Date().toISOString() } : f
      ),
    });
  };

  const handleDeleteFaction = (facId: string) => {
    onApplyProject({
      ...project,
      updatedAt: new Date().toISOString(),
      worldFactions: factions.filter((f) => f.id !== facId),
    });
  };

  const handleProposeChange = () => {
    if (!chgTitle.trim()) return;
    const updated = proposeWorldChange(project, {
      title: chgTitle,
      detail: chgDetail,
      timelinePoint: chgTimeline || 'Por ubicar',
      affectedLocations: chgLocs,
      affectedCharacters: chgChars,
    });
    onApplyProject(updated);
    setChgTitle('');
    setChgDetail('');
    setChgTimeline('');
    setChgLocs([]);
    setChgChars([]);
    notify('Cambio propuesto y propagado como aviso (espera aprobación de Daniel).');
  };

  const handleDecideChange = (changeId: string, decision: 'aprobado' | 'rechazado') => {
    const updated = decideWorldChange(project, changeId, decision);
    onApplyProject(updated);
    notify(
      decision === 'aprobado'
        ? 'Cambio aprobado por Daniel. Los avisos quedaron activos en los módulos conectados (sin borrar cuadros).'
        : 'Cambio rechazado. Tus datos y cuadros siguen intactos.'
    );
  };

  const handleRunSimulation = () => {
    const text = scenarioInput.trim();
    if (!text) return;
    const sim = simulateWorldConsequence(project, text);
    setActiveSimulation(sim);
    onApplyProject({
      ...project,
      updatedAt: sim.createdAt,
      worldSimulations: [sim, ...(project.worldSimulations || [])].slice(0, 10),
    });
    notify('Simulación calculada (no es un hecho ni modificó tu historia).');
  };

  const handleRunSelfTests = () => {
    const res = runWorldEngineSelfTests(project);
    setSelfTests(res);
    const passed = res.filter((t) => t.passed).length;
    notify(`Pruebas internas de WORLD ENGINE: ${passed} / ${res.length} aprobadas.`);
  };

  const toggleItem = (list: string[], value: string, setter: (next: string[]) => void) => {
    setter(list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="cinema-card space-y-4 rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#7DD3FC]">
            <Globe2 className="h-4 w-4 text-[#F7CC6B]" />
            NEXO WORLD ENGINE · Mundo vivo
          </div>
          <div className="flex flex-wrap items-center gap-3 font-mono-num text-xs font-semibold">
            <span className="text-[#7BE0B2]">{projectLocCount} del proyecto</span>
            <span className="text-[#FDE6A8]">{pendingChangesCount} por aprobar</span>
            <span className="text-[#93C5FD]">{approvedChangesCount} aprobados</span>
          </div>
        </div>

        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          NEXO WORLD ENGINE
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
          Administra los lugares reales, reglas y facciones de «<strong className="text-white">{project.title}</strong>».
          Todo cambio importante queda registrado y se propaga como aviso a{' '}
          <strong>PRODUCTION BIBLE</strong>, <strong>SCENE CONNECTOR</strong> y{' '}
          <strong>PRODUCTION MANAGER</strong>, sin modificar ni borrar ningún cuadro en silencio.
        </p>

        {/* Quick connected module jumps */}
        <div className="flex flex-wrap gap-2">
          {MODULE_LABELS.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => onNavigate(m.id)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-white/[0.12] bg-[#080B18]/80 px-3 text-[11px] font-semibold text-[#C4CCE2] hover:border-[#F7CC6B]/45 hover:text-[#F7CC6B]"
            >
              {m.label}
              <ArrowRight className="h-3 w-3" />
            </button>
          ))}
        </div>
      </div>

      {feedback && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#34A876]/40 bg-[#091817] px-4 py-3 text-xs font-medium text-[#D7F5E8]"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0 text-[#7BE0B2]" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'lugares', label: `Lugares (${locations.length})`, icon: MapPin },
            { id: 'reglas', label: `Reglas (${rules.length})`, icon: Scale },
            { id: 'facciones', label: `Facciones (${factions.length})`, icon: Users },
            { id: 'cambios', label: `Cambios (${changes.length})`, icon: History },
            { id: 'simulador', label: 'Simulador', icon: Sparkles },
            { id: 'pruebas', label: 'Pruebas internas', icon: FlaskConical },
          ] as { id: WorldTab; label: string; icon: typeof MapPin }[]
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex min-h-[42px] items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition ${
                active
                  ? 'border-[#F7CC6B]/60 bg-[#1B1E38] text-[#F7CC6B]'
                  : 'border-white/[0.1] bg-[#0B0E1E]/80 text-[#AEB7D1] hover:border-white/[0.25] hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: LOCATIONS MAP + LIST */}
      {tab === 'lugares' && (
        <section className="space-y-4">
          {/* Simple Visual Node Map */}
          <div className="cinema-card space-y-3 rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-white">Mapa de conexiones</h2>
            <p className="text-xs text-[#9EA7C2]">
              Vista rápida de los lugares conectados. Cada tarjeta indica si viene de los datos
              reales del proyecto o si falta completar detalles.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              {locations.map((loc, idx) => (
                <div key={loc.id} className="flex items-center gap-3">
                  <div className="rounded-xl border border-violet-300/[0.2] bg-[#080B18]/90 px-4 py-3 text-xs">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-[#F7CC6B]" />
                      <span className="font-semibold text-white">{loc.name}</span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#9EA7C2]">
                      {loc.linkedFrameCount} cuadro{loc.linkedFrameCount === 1 ? '' : 's'} ·{' '}
                      <span
                        className={
                          loc.origin === 'proyecto' ? 'text-[#7BE0B2]' : 'text-[#FDE6A8]'
                        }
                      >
                        {loc.origin === 'proyecto' ? 'Del proyecto' : 'Por completar'}
                      </span>
                    </p>
                  </div>
                  {idx < locations.length - 1 && (
                    <ArrowRight className="hidden h-4 w-4 text-[#7DD3FC] sm:block" />
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Editable Location Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {locations.map((loc) => (
              <article key={loc.id} className="cinema-card space-y-3 rounded-2xl p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-base font-bold text-white">{loc.name}</h3>
                  <span
                    className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                      loc.origin === 'proyecto'
                        ? 'bg-[#34A876]/20 text-[#7BE0B2]'
                        : 'bg-[#EAB44A]/15 text-[#FDE6A8]'
                    }`}
                  >
                    {loc.origin === 'proyecto' ? 'Del proyecto' : 'Por completar'}
                  </span>
                </div>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#9EA7C2]">Zona o región</span>
                  <input
                    value={loc.zone}
                    onChange={(e) => handleUpdateLocation(loc.id, { zone: e.target.value })}
                    className="min-h-[38px] w-full rounded-lg border border-white/[0.12] bg-[#080B18] px-3 text-xs text-white"
                  />
                </label>

                <label className="block space-y-1 text-xs">
                  <span className="text-[#9EA7C2]">Descripción</span>
                  <textarea
                    rows={2}
                    value={loc.description}
                    onChange={(e) => handleUpdateLocation(loc.id, { description: e.target.value })}
                    placeholder="Completa cómo se ve este lugar..."
                    className="w-full rounded-lg border border-white/[0.12] bg-[#080B18] p-2.5 text-xs text-white"
                  />
                </label>

                <div className="flex flex-wrap gap-3 text-[11px] text-[#9EA7C2]">
                  <span>
                    <strong className="text-white">{loc.linkedFrameCount}</strong> cuadro(s)
                    vinculado(s)
                  </span>
                  <span>
                    Personajes:{' '}
                    <strong className="text-white">
                      {loc.linkedCharacterNames.length > 0
                        ? loc.linkedCharacterNames.join(', ')
                        : 'Ninguno detectado'}
                    </strong>
                  </span>
                </div>
              </article>
            ))}
          </div>

          {/* Add new location */}
          <div className="cinema-card space-y-3 rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-white">Agregar nuevo lugar</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                placeholder="Nombre del lugar"
                value={newLocName}
                onChange={(e) => setNewLocName(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
              <input
                placeholder="Zona / región"
                value={newLocZone}
                onChange={(e) => setNewLocZone(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
              <input
                placeholder="Descripción breve"
                value={newLocDesc}
                onChange={(e) => setNewLocDesc(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={handleAddLocation}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224] hover:bg-[#fde092]"
            >
              <Plus className="h-4 w-4" />
              Agregar lugar
            </button>
          </div>
        </section>
      )}

      {/* TAB 2: EDITABLE WORLD RULES */}
      {tab === 'reglas' && (
        <section className="space-y-4">
          <div className="cinema-card space-y-3 rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-white">Reglas del mundo</h2>
            <p className="text-xs text-[#9EA7C2]">
              Si editas una regla, no se borran cuadros existentes. Registra un cambio en la pestaña
              «Cambios» si afecta escenas ya creadas.
            </p>
            <div className="space-y-3">
              {rules.map((r) => (
                <div
                  key={r.id}
                  className="space-y-2 rounded-xl border border-white/[0.08] bg-[#080B18]/85 p-4 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-white">{r.title}</span>
                      <span
                        className={`rounded-lg px-2 py-0.5 text-[11px] font-semibold ${
                          r.origin === 'proyecto'
                            ? 'bg-[#34A876]/20 text-[#7BE0B2]'
                            : 'bg-[#EAB44A]/15 text-[#FDE6A8]'
                        }`}
                      >
                        {r.origin === 'proyecto' ? 'Del proyecto' : 'Editada / nueva'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteRule(r.id)}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-white/[0.1] text-[#9EA7C2] hover:text-rose-300"
                      aria-label={`Quitar ${r.title}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={r.detail}
                    onChange={(e) => handleUpdateRuleDetail(r.id, e.target.value)}
                    className="w-full rounded-lg border border-white/[0.12] bg-[#0F1224] p-2.5 text-xs text-white"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="cinema-card space-y-3 rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-white">Añadir nueva regla</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <input
                placeholder="Título breve"
                value={newRuleTitle}
                onChange={(e) => setNewRuleTitle(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
              <select
                value={newRuleScope}
                onChange={(e) => setNewRuleScope(e.target.value as WorldRuleEntry['impactScope'])}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              >
                <option value="todo_el_mundo">Alcance: Todo el mundo</option>
                <option value="lugares">Alcance: Lugares</option>
                <option value="personajes">Alcance: Personajes</option>
                <option value="escenas">Alcance: Escenas</option>
              </select>
              <input
                placeholder="Explicación de la regla"
                value={newRuleDetail}
                onChange={(e) => setNewRuleDetail(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
            </div>
            <button
              type="button"
              onClick={handleAddRule}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224]"
            >
              <Plus className="h-4 w-4" />
              Guardar regla
            </button>
          </div>
        </section>
      )}

      {/* TAB 3: FACTIONS & CONFLICTS */}
      {tab === 'facciones' && (
        <section className="space-y-4">
          {factions.length === 0 ? (
            <div className="cinema-card rounded-2xl p-6 text-center text-xs text-[#AEB7D1]">
              Aún no hay facciones creadas en este proyecto (NEXO no inventa grupos como si fueran
              reales). Agrega una abajo para seguir relaciones y conflictos.
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {factions.map((fac) => (
                <article key={fac.id} className="cinema-card space-y-3 rounded-2xl p-5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-white">{fac.name}</h3>
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                        RELATION_META[fac.relationToProtagonists].badge
                      }`}
                    >
                      {RELATION_META[fac.relationToProtagonists].label}
                    </span>
                  </div>
                  <p className="text-[#AEB7D1]">
                    <strong className="text-white">Objetivo:</strong> {fac.goal}
                  </p>
                  <p className="text-[#AEB7D1]">
                    <strong className="text-white">Conflicto:</strong> {fac.conflictSummary}
                  </p>
                  {fac.memberNames.length > 0 && (
                    <p className="text-[#93C5FD]">Integrantes: {fac.memberNames.join(', ')}</p>
                  )}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3">
                    <select
                      aria-label={`Relación de ${fac.name}`}
                      value={fac.relationToProtagonists}
                      onChange={(e) =>
                        handleChangeFactionRelation(fac.id, e.target.value as WorldFactionRelation)
                      }
                      className="min-h-[36px] rounded-lg border border-white/[0.14] bg-[#080B18] px-2.5 text-xs text-white"
                    >
                      <option value="aliado">Aliado</option>
                      <option value="neutral">Neutral</option>
                      <option value="rival">Rival</option>
                      <option value="conflicto">Conflicto activo</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleDeleteFaction(fac.id)}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-white/[0.1] px-2.5 text-[11px] text-[#9EA7C2] hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Quitar
                    </button>
                  </div>
                </article>
              ))}
            </div>
          )}

          <div className="cinema-card space-y-3 rounded-2xl p-5">
            <h3 className="font-display text-base font-bold text-white">Crear facción o grupo</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                placeholder="Nombre del grupo o facción"
                value={newFacName}
                onChange={(e) => setNewFacName(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
              <select
                value={newFacRelation}
                onChange={(e) => setNewFacRelation(e.target.value as WorldFactionRelation)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              >
                <option value="aliado">Relación: Aliado</option>
                <option value="neutral">Relación: Neutral</option>
                <option value="rival">Relación: Rival</option>
                <option value="conflicto">Relación: Conflicto activo</option>
              </select>
              <input
                placeholder="Objetivo principal"
                value={newFacGoal}
                onChange={(e) => setNewFacGoal(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
              <input
                placeholder="Conflicto o tensión principal"
                value={newFacConflict}
                onChange={(e) => setNewFacConflict(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
            </div>

            {project.characters.length > 0 && (
              <div className="space-y-1.5">
                <p className="text-[11px] text-[#9EA7C2]">Vincular personajes:</p>
                <div className="flex flex-wrap gap-2">
                  {project.characters.map((ch) => {
                    const selected = newFacMembers.includes(ch.name);
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => toggleItem(newFacMembers, ch.name, setNewFacMembers)}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold ${
                          selected
                            ? 'border-[#F7CC6B]/60 bg-[#F7CC6B]/20 text-[#F7CC6B]'
                            : 'border-white/[0.12] bg-[#080B18] text-[#AEB7D1]'
                        }`}
                      >
                        {ch.name}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={handleAddFaction}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224]"
            >
              <Plus className="h-4 w-4" />
              Agregar facción
            </button>
          </div>
        </section>
      )}

      {/* TAB 4: WORLD CHANGE LOG & DANIEL APPROVAL */}
      {tab === 'cambios' && (
        <section className="space-y-4">
          <div className="cinema-card space-y-3 rounded-2xl p-5">
            <h2 className="font-display text-lg font-bold text-white">
              Registrar cambio del mundo (requiere aprobación)
            </h2>
            <p className="text-xs text-[#9EA7C2]">
              Cada cambio se guarda como <strong>propuesto</strong> y aparece como aviso en
              PRODUCTION BIBLE, SCENE CONNECTOR y PRODUCTION MANAGER. Nada se corrige ni se borra
              sin aprobación de Daniel.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                placeholder="Qué cambia (ej: Se corta la electricidad en el muelle)"
                value={chgTitle}
                onChange={(e) => setChgTitle(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
              <input
                placeholder="Cuándo en la línea de tiempo (ej: Capítulo 2 · noche)"
                value={chgTimeline}
                onChange={(e) => setChgTimeline(e.target.value)}
                className="min-h-[40px] rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Detalle de cómo afecta a la historia o a los personajes..."
              value={chgDetail}
              onChange={(e) => setChgDetail(e.target.value)}
              className="w-full rounded-lg border border-white/[0.14] bg-[#080B18] p-3 text-xs text-white"
            />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <p className="text-[11px] text-[#9EA7C2]">Lugares afectados:</p>
                <div className="flex flex-wrap gap-1.5">
                  {locations.map((loc) => (
                    <button
                      key={loc.id}
                      type="button"
                      onClick={() => toggleItem(chgLocs, loc.name, setChgLocs)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                        chgLocs.includes(loc.name)
                          ? 'border-sky-300/60 bg-sky-500/20 text-[#BAE6FD]'
                          : 'border-white/[0.1] bg-[#080B18] text-[#AEB7D1]'
                      }`}
                    >
                      {loc.name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] text-[#9EA7C2]">Personajes afectados:</p>
                <div className="flex flex-wrap gap-1.5">
                  {project.characters.map((c) => (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => toggleItem(chgChars, c.name, setChgChars)}
                      className={`rounded-lg border px-2.5 py-1 text-[11px] ${
                        chgChars.includes(c.name)
                          ? 'border-[#F7CC6B]/60 bg-[#F7CC6B]/20 text-[#F7CC6B]'
                          : 'border-white/[0.1] bg-[#080B18] text-[#AEB7D1]'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={handleProposeChange}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224]"
            >
              <Plus className="h-4 w-4" />
              Proponer cambio y enviar avisos
            </button>
          </div>

          <div className="space-y-3">
            {changes.length === 0 ? (
              <div className="cinema-card rounded-2xl p-6 text-center text-xs text-[#9EA7C2]">
                Sin cambios registrados aún.
              </div>
            ) : (
              changes.map((c) => (
                <article
                  key={c.id}
                  className="cinema-card space-y-2.5 rounded-2xl p-5 text-xs"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#7DD3FC]">{c.timelinePoint}</span>
                    <span
                      className={`rounded-lg px-2.5 py-0.5 text-[11px] font-semibold ${
                        c.status === 'aprobado'
                          ? 'bg-[#34A876]/20 text-[#7BE0B2]'
                          : c.status === 'rechazado'
                            ? 'bg-rose-500/20 text-rose-200'
                            : 'bg-[#EAB44A]/20 text-[#FDE6A8]'
                      }`}
                    >
                      {c.status === 'aprobado'
                        ? 'Aprobado por Daniel'
                        : c.status === 'rechazado'
                          ? 'Rechazado'
                          : 'Pendiente de aprobación'}
                    </span>
                  </div>
                  <h3 className="font-display text-base font-bold text-white">{c.title}</h3>
                  {c.detail && <p className="text-[#AEB7D1]">{c.detail}</p>}
                  <p className="text-[11px] text-[#9EA7C2]">
                    Lugares: {c.affectedLocations.join(', ') || 'Ninguno'} · Personajes:{' '}
                    {c.affectedCharacters.join(', ') || 'Ninguno'} · Cuadros vinculados:{' '}
                    <strong className="text-white">{c.affectedFrameIds.length}</strong>
                  </p>

                  {c.status === 'propuesto' && (
                    <div className="flex flex-wrap gap-2 border-t border-white/[0.08] pt-3">
                      <button
                        type="button"
                        onClick={() => handleDecideChange(c.id, 'aprobado')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#34A876]/25 px-3.5 text-xs font-semibold text-[#D7F5E8] hover:bg-[#34A876]/35"
                      >
                        <CheckCircle2 className="h-4 w-4" />
                        Aprobar cambio (propagación oficial)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDecideChange(c.id, 'rechazado')}
                        className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-300/30 bg-rose-500/10 px-3.5 text-xs font-semibold text-rose-200"
                      >
                        <XCircle className="h-4 w-4" />
                        Rechazar
                      </button>
                    </div>
                  )}
                </article>
              ))
            )}
          </div>
        </section>
      )}

      {/* TAB 5: SIMPLE CONSEQUENCE SIMULATOR */}
      {tab === 'simulador' && (
        <section className="space-y-4">
          <div className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/35 bg-[#1C1609] p-3.5 text-xs text-[#FDE6A8]">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                <strong>SIMULACIÓN, NO HECHO:</strong> escribe un escenario «¿qué pasa si…?» para
                ver qué lugares, personajes, capítulos y cuadros podrían verse afectados. No cambia
                nada de tu proyecto real.
              </span>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                value={scenarioInput}
                onChange={(e) => setScenarioInput(e.target.value)}
                placeholder="Ej: Si el faro pierde la luz o un personaje traiciona al grupo..."
                className="min-h-[44px] flex-1 rounded-xl border border-white/[0.14] bg-[#080B18] px-3.5 text-xs text-white"
              />
              <button
                type="button"
                onClick={handleRunSimulation}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#F7CC6B] px-5 text-xs font-bold text-[#0F1224] hover:bg-[#fde092]"
              >
                <Sparkles className="h-4 w-4" />
                Simular consecuencias
              </button>
            </div>

            {activeSimulation && (
              <div className="space-y-4 rounded-2xl border border-amber-300/25 bg-[#080B18]/90 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#EAB44A]/20 px-2.5 py-1 text-[11px] font-bold text-[#FDE6A8]">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    RESULTADO DE SIMULACIÓN (NO ES HECHO)
                  </span>
                  <span className="text-[11px] text-[#9EA7C2]">
                    «{activeSimulation.scenario}»
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  <div className="rounded-xl bg-[#0F1224] p-3">
                    <p className="text-[11px] text-[#9EA7C2]">Lugares</p>
                    <p className="font-mono-num text-lg font-bold text-white">
                      {activeSimulation.affectedLocations.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0F1224] p-3">
                    <p className="text-[11px] text-[#9EA7C2]">Personajes</p>
                    <p className="font-mono-num text-lg font-bold text-white">
                      {activeSimulation.affectedCharacters.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0F1224] p-3">
                    <p className="text-[11px] text-[#9EA7C2]">Capítulos</p>
                    <p className="font-mono-num text-lg font-bold text-white">
                      {activeSimulation.affectedChapters.length}
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#0F1224] p-3">
                    <p className="text-[11px] text-[#9EA7C2]">Cuadros</p>
                    <p className="font-mono-num text-lg font-bold text-white">
                      {activeSimulation.affectedFrameCount}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
                  {activeSimulation.impacts.map((imp) => (
                    <button
                      key={imp.moduleLabel}
                      type="button"
                      onClick={() => onNavigate(imp.targetSection)}
                      className="flex flex-col gap-1 rounded-xl border border-white/[0.08] bg-[#0F1224]/90 p-3 text-left hover:border-[#F7CC6B]/40"
                    >
                      <span className="font-semibold text-[#7DD3FC]">{imp.moduleLabel}</span>
                      <span className="text-[11px] text-[#AEB7D1]">{imp.summary}</span>
                    </button>
                  ))}
                </div>

                <p className="text-[11px] text-[#FDE6A8]/90">{activeSimulation.disclaimer}</p>
              </div>
            )}
          </div>
        </section>
      )}

      {/* TAB 6: VISIBLE SELF-TESTS */}
      {tab === 'pruebas' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Pruebas internas de NEXO WORLD ENGINE
              </h2>
              <p className="text-xs text-[#9EA7C2]">
                Verifica el origen honesto, la propagación a los módulos, la aprobación explícita y
                la etiqueta de simulación.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunSelfTests}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224]"
            >
              <Sparkles className="h-4 w-4" />
              Ejecutar pruebas
            </button>
          </div>

          {selfTests && (
            <div className="space-y-2.5">
              {selfTests.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-start gap-3 rounded-xl border p-3.5 text-xs ${
                    t.passed
                      ? 'border-[#34A876]/35 bg-[#091817]/75 text-[#D7F5E8]'
                      : 'border-rose-400/40 bg-[#1B0B12]/75 text-rose-200'
                  }`}
                >
                  {t.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  )}
                  <div className="space-y-0.5">
                    <p className="font-semibold text-white">{t.name}</p>
                    <p className="text-[11px] opacity-90">{t.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
