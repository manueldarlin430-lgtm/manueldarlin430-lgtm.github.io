import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Clapperboard,
  Film,
  Gauge,
  Plus,
  Scissors,
  ShieldCheck,
  Sparkles,
  Trash2,
  Zap,
} from 'lucide-react';
import {
  ActionBeat,
  ActionChoreography,
  ActionMoveType,
  CinemaMotionType,
  CinemaTransitionType,
  NavSection,
  NexoProject,
  SpatialPosition,
  VISUAL_RHYTHM_RULE_NOTE,
} from '../types';
import {
  ACTION_MOVE_LABELS,
  MOTION_CYCLE,
  SHOT_TYPE_CYCLE,
  SPATIAL_POSITION_LABELS,
  TRANSITION_CYCLE,
  applyVisualRhythmToProject,
  computeVisualRhythm,
  createDefaultChoreography,
  detectTeleportations,
  generateStoryboardFromChoreography,
  getLicensedActionEffects,
  getLicensedAudioEffects,
  previewRhythmSubdivision,
} from '../lib/actionDirector';
import { CINEMA_MOTION_OPTIONS, CINEMA_TRANSITION_OPTIONS } from '../lib/cinemaTools';
import { EFFECTS_LIBRARY } from '../data/effectsLibrary';
import { getEffectLicense } from '../lib/advancedStudio';
import { formatDuration, uid } from '../lib/storyGenerator';

type ActionTab = 'coreografia' | 'ritmo' | 'licencias';

interface ActionDirectorViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

const POSITION_GRID: SpatialPosition[] = [
  'izquierda',
  'centro',
  'derecha',
  'fondo',
  'primer_plano',
];

export function ActionDirectorView({
  project,
  onUpdateProject,
  onApplyProject,
  onNavigate,
}: ActionDirectorViewProps) {
  const [tab, setTab] = useState<ActionTab>('coreografia');
  const [notice, setNotice] = useState<string | null>(null);
  const [confirmGenOpen, setConfirmGenOpen] = useState(false);
  const [confirmSplitSeq, setConfirmSplitSeq] = useState<string | null>(null);

  const licensedActionFx = useMemo(() => getLicensedActionEffects(), []);
  const licensedAudioFx = useMemo(() => getLicensedAudioEffects(), []);

  const choreos = useMemo(() => {
    const existing = project.actionChoreographies || [];
    if (existing.length > 0) return existing;
    return [createDefaultChoreography(project)];
  }, [project]);

  const [selectedChoreoId, setSelectedChoreoId] = useState<string>(choreos[0]?.id || '');
  const activeChoreo = choreos.find((c) => c.id === selectedChoreoId) || choreos[0];

  const teleportWarnings = useMemo(
    () => (activeChoreo ? detectTeleportations(activeChoreo.beats) : []),
    [activeChoreo]
  );

  const projectRhythm = useMemo(() => computeVisualRhythm(project.frames), [project.frames]);
  const choreoRhythm = useMemo(() => {
    if (!activeChoreo) return null;
    const fakeFrames = activeChoreo.beats.map((b, idx) => ({
      id: b.id,
      order: idx + 1,
      sequence: activeChoreo.sequence,
      title: b.description,
      shotType: b.shotType,
      imageDescription: b.description,
      imagePrompt: '',
      characterIds: [],
      dialogue: '',
      voice: '',
      music: '',
      sfx: '',
      subtitles: '',
      durationSec: b.durationSec,
      status: 'pendiente' as const,
      paletteIndex: idx % 6,
    }));
    return computeVisualRhythm(fakeFrames);
  }, [activeChoreo]);

  const sequences = useMemo(() => {
    const map = new Map<string, typeof project.frames>();
    for (const f of project.frames) {
      const key = f.sequence || 'General';
      const list = map.get(key) || [];
      list.push(f);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([seq, frames]) => ({
      seq,
      rhythm: computeVisualRhythm(frames),
      preview: previewRhythmSubdivision(project, seq),
    }));
  }, [project]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 4500);
  };

  const persistChoreos = (next: ActionChoreography[]) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      actionChoreographies: next,
    }));
  };

  const updateActiveChoreo = (updater: (c: ActionChoreography) => ActionChoreography) => {
    const next = choreos.map((c) =>
      c.id === activeChoreo.id ? updater({ ...c, updatedAt: new Date().toISOString() }) : c
    );
    persistChoreos(next);
  };

  const createNewChoreography = () => {
    const base = createDefaultChoreography(project);
    const created: ActionChoreography = {
      ...base,
      id: uid('choreo'),
      name: `Coreografía #${choreos.length + 1}`,
      sequence: `Escena de acción ${choreos.length + 1}`,
    };
    persistChoreos([...choreos, created]);
    setSelectedChoreoId(created.id);
    showNotice(`Nueva coreografía «${created.name}» lista para editar.`);
  };

  const addBeat = () => {
    const nextOrder = activeChoreo.beats.length + 1;
    const prevBeat = activeChoreo.beats[activeChoreo.beats.length - 1];
    const actor = prevBeat?.targetName || project.characters[0]?.name || 'Protagonista';
    const target = prevBeat?.actorName || project.characters[1]?.name || 'Rival';
    const beat: ActionBeat = {
      id: uid('beat'),
      order: nextOrder,
      moveType: 'bloqueo',
      actorName: actor,
      targetName: target,
      description: `${actor} reacciona al ataque anterior en la secuencia.`,
      shotType: SHOT_TYPE_CYCLE[(nextOrder - 1) % SHOT_TYPE_CYCLE.length],
      cameraMotion: MOTION_CYCLE[(nextOrder - 1) % MOTION_CYCLE.length],
      transition: TRANSITION_CYCLE[(nextOrder - 1) % TRANSITION_CYCLE.length],
      effectId: licensedActionFx[0]?.id,
      audioEffectId: licensedAudioFx[0]?.id,
      durationSec: 2,
      positions: prevBeat?.positions?.length
        ? prevBeat.positions.map((p) => ({ ...p }))
        : [
            { entityName: actor, kind: 'personaje', position: 'centro' },
            { entityName: target, kind: 'personaje', position: 'derecha' },
          ],
    };
    updateActiveChoreo((c) => ({ ...c, beats: [...c.beats, beat] }));
  };

  const updateBeat = (beatId: string, patch: Partial<ActionBeat>) => {
    updateActiveChoreo((c) => ({
      ...c,
      beats: c.beats.map((b) => (b.id === beatId ? { ...b, ...patch } : b)),
    }));
  };

  const moveBeat = (beatId: string, delta: number) => {
    updateActiveChoreo((c) => {
      const idx = c.beats.findIndex((b) => b.id === beatId);
      const targetIdx = idx + delta;
      if (idx < 0 || targetIdx < 0 || targetIdx >= c.beats.length) return c;
      const arr = [...c.beats];
      const [item] = arr.splice(idx, 1);
      arr.splice(targetIdx, 0, item);
      return { ...c, beats: arr.map((b, i) => ({ ...b, order: i + 1 })) };
    });
  };

  const deleteBeat = (beatId: string) => {
    if (activeChoreo.beats.length <= 1) return;
    updateActiveChoreo((c) => ({
      ...c,
      beats: c.beats
        .filter((b) => b.id !== beatId)
        .map((b, i) => ({ ...b, order: i + 1 })),
    }));
  };

  const updateBeatPosition = (beat: ActionBeat, entityName: string, position: SpatialPosition) => {
    const nextPositions = beat.positions.map((p) =>
      p.entityName === entityName ? { ...p, position } : p
    );
    updateBeat(beat.id, { positions: nextPositions });
  };

  const addObjectToBeat = (beat: ActionBeat) => {
    const objName = `Objeto ${beat.positions.filter((p) => p.kind === 'objeto').length + 1}`;
    updateBeat(beat.id, {
      positions: [...beat.positions, { entityName: objName, kind: 'objeto', position: 'centro' }],
    });
  };

  const handleGenerateStoryboard = () => {
    // Also persist choreography if it was the unsaved initial default
    const baseProject: NexoProject = {
      ...project,
      actionChoreographies: choreos,
    };
    const res = generateStoryboardFromChoreography(baseProject, activeChoreo);
    onApplyProject(res.updatedProject);
    setConfirmGenOpen(false);
    showNotice(
      `¡Listo! Se generaron exactamente ${res.generatedCount} plano(s) en NEXO INFINITY (0 cuadros extra innecesarios, solo efectos con licencia conocida).`
    );
  };

  const handleApplyRhythmSubdivision = (sequence?: string) => {
    const res = applyVisualRhythmToProject(project, sequence);
    onApplyProject(res.updatedProject);
    setConfirmSplitSeq(null);
    if (res.subdividedCount === 0) {
      showNotice('Todas las tomas seleccionadas ya cumplen la regla de 2–3 segundos.');
    } else {
      showNotice(
        `¡Ritmo visual aplicado! Se subdividieron ${res.subdividedCount} toma(s) larga(s) en +${res.addedShots} plano(s) de 2–3 s manteniendo intacta la duración total y todos los diálogos.`
      );
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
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
              <Zap className="h-4 w-4" />
              Actualización 2 · Coreografía, cámara, espacio y ritmo 2–3 s
            </span>
            <span className="rounded-lg border border-[#34A876]/40 bg-[#34A876]/14 px-2.5 py-1 text-[11px] font-semibold text-[#7BE0B2]">
              Solo efectos y audio con licencia conocida
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO ACTION DIRECTOR
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Planifica coreografías de acción numeradas con control espacial (para evitar
            teletransportes), genera el storyboard exacto en NEXO INFINITY y cumple la regla
            «Ritmo visual» de Daniel en cada episodio.
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-[#EAB44A]/40 bg-[#1B150A]/75 px-4 py-3 text-xs leading-relaxed text-[#FDE6A8]">
            <Gauge className="mt-0.5 h-4 w-4 shrink-0 text-[#F7CC6B]" />
            <span>{VISUAL_RHYTHM_RULE_NOTE}</span>
          </div>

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
              NEXO QUALITY LAB
            </button>
            <button
              type="button"
              onClick={() => onNavigate('efectos')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#F7CC6B]" />
              Biblioteca de Efectos
            </button>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Ritmo del proyecto</p>
          <p className="font-mono-num mt-1.5 text-2xl font-bold text-[#F7CC6B] sm:text-3xl">
            {projectRhythm.shotsPerMinute} <span className="text-sm font-medium">pl/min</span>
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">Meta ágil: 20–30 planos/min</p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Duración media de plano</p>
          <p
            className={`font-mono-num mt-1.5 text-2xl font-bold sm:text-3xl ${
              projectRhythm.avgShotSec <= 3 ? 'text-[#7BE0B2]' : 'text-[#F7CC6B]'
            }`}
          >
            {projectRhythm.avgShotSec} s
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">Regla Daniel: 2–3 s por plano</p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Tomas largas (&gt;3 s)</p>
          <p
            className={`font-mono-num mt-1.5 text-2xl font-bold sm:text-3xl ${
              projectRhythm.staticLongCount === 0 ? 'text-[#7BE0B2]' : 'text-[#FCA5A5]'
            }`}
          >
            {projectRhythm.staticLongCount}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">
            {projectRhythm.staticLongCount === 0 ? 'Todo cumple el ritmo' : 'Por subdividir en planos cortos'}
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Saltos espaciales</p>
          <p
            className={`font-mono-num mt-1.5 text-2xl font-bold sm:text-3xl ${
              teleportWarnings.length === 0 ? 'text-[#7BE0B2]' : 'text-[#FCA5A5]'
            }`}
          >
            {teleportWarnings.length}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">
            {teleportWarnings.length === 0 ? 'Sin teletransportes' : 'Revisar posiciones'}
          </p>
        </div>
      </section>

      {notice && (
        <div className="rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 px-4 py-3 text-sm text-[#D7F5E8]">
          {notice}
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {(
          [
            { id: 'coreografia', label: 'Coreografía y control espacial', icon: Zap },
            { id: 'ritmo', label: `Ritmo visual (${projectRhythm.staticLongCount} largas)`, icon: Scissors },
            { id: 'licencias', label: `Licencias aprobadas (${licensedActionFx.length + licensedAudioFx.length})`, icon: ShieldCheck },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`flex min-h-[48px] items-center justify-center gap-2 rounded-xl border px-4 text-xs font-semibold transition-all sm:text-sm ${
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

      {/* TAB 1: CHOREOGRAPHY & SPATIAL CONTROL */}
      {tab === 'coreografia' && activeChoreo && (
        <div className="space-y-5">
          {/* Selector & Actions */}
          <div className="cinema-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Elegir coreografía"
                value={activeChoreo.id}
                onChange={(e) => setSelectedChoreoId(e.target.value)}
                className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
              >
                {choreos.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.beats.length} acciones)
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={createNewChoreography}
                className="btn-violet inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
              >
                <Plus className="h-4 w-4" />
                Nueva secuencia
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={addBeat}
                className="btn-violet inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
              >
                <Plus className="h-4 w-4 text-[#F7CC6B]" />
                Agregar acción
              </button>
              <button
                type="button"
                onClick={() => setConfirmGenOpen(true)}
                className="btn-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 text-xs font-semibold"
              >
                <Film className="h-4 w-4" />
                Generar storyboard ({activeChoreo.beats.length} exactos)
              </button>
            </div>
          </div>

          {/* Exact Generation Confirmation */}
          {confirmGenOpen && (
            <div className="rounded-2xl border border-[#EAB44A]/55 bg-[#221909]/90 p-5 space-y-3">
              <h3 className="font-display text-lg font-bold text-[#FBE1A0]">
                Confirmar storyboard en NEXO INFINITY
              </h3>
              <p className="text-sm text-[#FDE6A8]">
                Se agregarán <strong>exactamente {activeChoreo.beats.length} cuadros</strong>{' '}
                (uno por cada acción numerada, <strong>0 cuadros extra innecesarios</strong>),
                usando solo efectos y audio con licencia conocida (`CC0`). Ningún cuadro existente
                se borrará.
              </p>
              {choreoRhythm && (
                <p className="font-mono-num text-xs text-[#C4CCE2]">
                  Ritmo de esta secuencia: {choreoRhythm.shotsPerMinute} planos/min · Media:{' '}
                  {choreoRhythm.avgShotSec} s por plano · Total:{' '}
                  {formatDuration(choreoRhythm.totalDurationSec)}
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGenerateStoryboard}
                  className="btn-gold min-h-[44px] rounded-xl px-5 text-xs font-semibold"
                >
                  Confirmar y agregar {activeChoreo.beats.length} cuadros
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmGenOpen(false)}
                  className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-semibold"
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {/* Teleportation Warnings */}
          {teleportWarnings.length > 0 && (
            <div className="rounded-2xl border border-[#E05263]/50 bg-[#2B1016]/80 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#FCA5A5]">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                Posible teletransportación detectada ({teleportWarnings.length})
              </div>
              <ul className="space-y-1 text-xs text-[#FECACA] list-disc list-inside">
                {teleportWarnings.map((w) => (
                  <li key={w.id}>{w.detail}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Choreography Metadata */}
          <div className="cinema-card grid grid-cols-1 gap-3 rounded-2xl p-4 sm:grid-cols-2">
            <label className="space-y-1 text-xs text-[#C4B5FD]">
              <span>Nombre de la coreografía</span>
              <input
                value={activeChoreo.name}
                onChange={(e) => updateActiveChoreo((c) => ({ ...c, name: e.target.value }))}
                className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
              />
            </label>
            <label className="space-y-1 text-xs text-[#C4B5FD]">
              <span>Escena / secuencia en NEXO INFINITY</span>
              <input
                value={activeChoreo.sequence}
                onChange={(e) => updateActiveChoreo((c) => ({ ...c, sequence: e.target.value }))}
                className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
              />
            </label>
          </div>

          {/* Numbered Action Beats */}
          <div className="space-y-4">
            {activeChoreo.beats.map((beat, idx) => (
              <article key={beat.id} className="cinema-card space-y-4 rounded-2xl p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-300/[0.12] pb-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono-num rounded-lg bg-[#EAB44A]/18 px-2.5 py-1 text-xs font-bold text-[#F7CC6B]">
                      Acción #{beat.order}
                    </span>
                    <select
                      aria-label={`Movimiento acción ${beat.order}`}
                      value={beat.moveType}
                      onChange={(e) =>
                        updateBeat(beat.id, { moveType: e.target.value as ActionMoveType })
                      }
                      className="min-h-[38px] rounded-lg border border-violet-300/[0.2] bg-[#080B18] px-2.5 text-xs font-semibold text-white"
                    >
                      {(Object.keys(ACTION_MOVE_LABELS) as ActionMoveType[]).map((mv) => (
                        <option key={mv} value={mv}>
                          {ACTION_MOVE_LABELS[mv]}
                        </option>
                      ))}
                    </select>
                    <span className="font-mono-num text-xs text-[#7BE0B2]">
                      {beat.durationSec} s
                    </span>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      aria-label="Mover arriba"
                      disabled={idx === 0}
                      onClick={() => moveBeat(beat.id, -1)}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-violet-300/[0.14] text-[#C4CCE2] disabled:opacity-30"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Mover abajo"
                      disabled={idx === activeChoreo.beats.length - 1}
                      onClick={() => moveBeat(beat.id, 1)}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-violet-300/[0.14] text-[#C4CCE2] disabled:opacity-30"
                    >
                      <ArrowDown className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      aria-label="Eliminar acción"
                      disabled={activeChoreo.beats.length <= 1}
                      onClick={() => deleteBeat(beat.id)}
                      className="flex min-h-[38px] min-w-[38px] items-center justify-center rounded-lg border border-violet-300/[0.14] text-[#C4CCE2] hover:text-[#FCA5A5] disabled:opacity-30"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <label className="space-y-1 text-xs text-[#9EA7C2]">
                    <span>Quién ejecuta</span>
                    <input
                      value={beat.actorName}
                      onChange={(e) => updateBeat(beat.id, { actorName: e.target.value })}
                      className="min-h-[40px] w-full rounded-xl border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#9EA7C2]">
                    <span>Hacia quién / objeto</span>
                    <input
                      value={beat.targetName}
                      onChange={(e) => updateBeat(beat.id, { targetName: e.target.value })}
                      className="min-h-[40px] w-full rounded-xl border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
                    />
                  </label>
                  <label className="space-y-1 text-xs text-[#9EA7C2]">
                    <span>Duración (regla: 2–3 s)</span>
                    <select
                      value={beat.durationSec}
                      onChange={(e) => updateBeat(beat.id, { durationSec: Number(e.target.value) })}
                      className="min-h-[40px] w-full rounded-xl border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
                    >
                      <option value={2}>2 segundos (rápido)</option>
                      <option value={3}>3 segundos (máx. recomendado)</option>
                    </select>
                  </label>
                </div>

                <label className="block space-y-1 text-xs text-[#9EA7C2]">
                  <span>Qué ocurre en esta acción</span>
                  <textarea
                    rows={2}
                    value={beat.description}
                    onChange={(e) => updateBeat(beat.id, { description: e.target.value })}
                    className="w-full rounded-xl border border-white/[0.14] bg-[#080B18] p-3 text-xs text-white"
                  />
                </label>

                {/* Camera & Licensed Effects */}
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                  <label className="space-y-1 text-xs text-[#C4B5FD]">
                    <span>Tipo de plano</span>
                    <select
                      value={beat.shotType}
                      onChange={(e) => updateBeat(beat.id, { shotType: e.target.value })}
                      className="min-h-[40px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-2.5 text-xs text-white"
                    >
                      {SHOT_TYPE_CYCLE.map((s) => (
                        <option key={s} value={s}>
                          {s}
                        </option>
                      ))}
                      <option value="Contrapicado">Contrapicado</option>
                      <option value="Sobre el hombro">Sobre el hombro</option>
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-[#C4B5FD]">
                    <span>Cámara</span>
                    <select
                      value={beat.cameraMotion}
                      onChange={(e) =>
                        updateBeat(beat.id, { cameraMotion: e.target.value as CinemaMotionType })
                      }
                      className="min-h-[40px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-2.5 text-xs text-white"
                    >
                      {CINEMA_MOTION_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-[#C4B5FD]">
                    <span>Transición</span>
                    <select
                      value={beat.transition}
                      onChange={(e) =>
                        updateBeat(beat.id, { transition: e.target.value as CinemaTransitionType })
                      }
                      className="min-h-[40px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-2.5 text-xs text-white"
                    >
                      {CINEMA_TRANSITION_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.label}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-[#7BE0B2]">
                    <span>Efecto (CC0)</span>
                    <select
                      value={beat.effectId || ''}
                      onChange={(e) => updateBeat(beat.id, { effectId: e.target.value || undefined })}
                      className="min-h-[40px] w-full rounded-xl border border-[#34A876]/35 bg-[#080B18] px-2.5 text-xs text-white"
                    >
                      <option value="">Ninguno</option>
                      {licensedActionFx.map((ef) => (
                        <option key={ef.id} value={ef.id}>
                          {ef.name} (CC0)
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="space-y-1 text-xs text-[#7BE0B2]">
                    <span>Audio (CC0)</span>
                    <select
                      value={beat.audioEffectId || ''}
                      onChange={(e) =>
                        updateBeat(beat.id, { audioEffectId: e.target.value || undefined })
                      }
                      className="min-h-[40px] w-full rounded-xl border border-[#34A876]/35 bg-[#080B18] px-2.5 text-xs text-white"
                    >
                      <option value="">Música base</option>
                      {licensedAudioFx.map((ef) => (
                        <option key={ef.id} value={ef.id}>
                          {ef.name} (CC0)
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                {/* Spatial Control Grid */}
                <div className="rounded-xl border border-sky-300/25 bg-[#080E1E]/85 p-3.5 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#93C5FD]">
                      Control espacial (posiciones para evitar teletransportes)
                    </span>
                    <button
                      type="button"
                      onClick={() => addObjectToBeat(beat)}
                      className="text-[11px] font-semibold text-[#F7CC6B] hover:underline"
                    >
                      + Agregar objeto
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {beat.positions.map((pos) => (
                      <div
                        key={pos.entityName}
                        className="flex items-center justify-between gap-2 rounded-lg border border-white/[0.1] bg-[#0B1224] px-2.5 py-2 text-xs"
                      >
                        <span className="truncate font-medium text-white">
                          {pos.entityName}
                          <span className="ml-1 text-[10px] text-[#9EA7C2]">
                            ({pos.kind === 'objeto' ? 'obj' : 'pers'})
                          </span>
                        </span>
                        <select
                          aria-label={`Posición de ${pos.entityName}`}
                          value={pos.position}
                          onChange={(e) =>
                            updateBeatPosition(
                              beat,
                              pos.entityName,
                              e.target.value as SpatialPosition
                            )
                          }
                          className="rounded border border-sky-300/25 bg-[#060A15] px-2 py-1 text-[11px] text-[#BAE6FD]"
                        >
                          {POSITION_GRID.map((gp) => (
                            <option key={gp} value={gp}>
                              {SPATIAL_POSITION_LABELS[gp]}
                            </option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: VISUAL RHYTHM BY EPISODE */}
      {tab === 'ritmo' && (
        <div className="space-y-4">
          <div className="cinema-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Ritmo visual por episodio y secuencia
              </h2>
              <p className="text-xs text-[#AEB7D1]">
                Subdivide cualquier toma larga (&gt;3 s) en planos cortos de 2–3 s con variedad de
                encuadres, movimiento de cámara y transiciones, sin borrar diálogos ni cambiar la
                duración total.
              </p>
            </div>
            {projectRhythm.staticLongCount > 0 && (
              <button
                type="button"
                onClick={() => setConfirmSplitSeq('ALL')}
                className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
              >
                <Scissors className="h-4 w-4" />
                Ajustar todo el proyecto a 2–3 s
              </button>
            )}
          </div>

          {confirmSplitSeq && (() => {
            const targetSeq = confirmSplitSeq === 'ALL' ? undefined : confirmSplitSeq;
            const prev = previewRhythmSubdivision(project, targetSeq);
            return (
              <div className="rounded-2xl border border-[#EAB44A]/55 bg-[#221909]/90 p-5 space-y-3">
                <h3 className="font-display text-lg font-bold text-[#FBE1A0]">
                  Confirmar subdivisión de ritmo ({targetSeq || 'Todo el proyecto'})
                </h3>
                <p className="text-sm text-[#FDE6A8]">
                  Se subdividirán <strong>{prev.longShotsCount} toma(s) larga(s)</strong>: los
                  cuadros pasarán de <strong>{prev.beforeCount}</strong> a{' '}
                  <strong>{prev.afterCount}</strong>, pero la duración total seguirá siendo
                  exactamente <strong>{formatDuration(prev.totalDurationAfter)}</strong> y no se
                  borrará ningún diálogo.
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleApplyRhythmSubdivision(targetSeq)}
                    className="btn-gold min-h-[44px] rounded-xl px-5 text-xs font-semibold"
                  >
                    Confirmar y subdividir
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmSplitSeq(null)}
                    className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            );
          })()}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {sequences.map(({ seq, rhythm, preview }) => (
              <article key={seq} className="cinema-card space-y-3 rounded-2xl p-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="truncate font-display text-base font-bold text-white">{seq}</h3>
                    <p className="font-mono-num mt-0.5 text-xs text-[#AEB7D1]">
                      {rhythm.totalFrames} planos · {formatDuration(rhythm.totalDurationSec)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold ${
                      rhythm.meetsRule
                        ? 'border-[#34A876]/50 bg-[#34A876]/15 text-[#7BE0B2]'
                        : 'border-[#EAB44A]/45 bg-[#EAB44A]/15 text-[#FDE6A8]'
                    }`}
                  >
                    {rhythm.meetsRule ? 'Cumple 2–3 s' : rhythm.statusLabel}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center font-mono-num text-xs">
                  <div className="rounded-xl bg-[#080B18]/80 p-2.5">
                    <p className="text-[10px] text-[#9EA7C2]">Planos/min</p>
                    <p className="mt-0.5 font-bold text-[#F7CC6B]">{rhythm.shotsPerMinute}</p>
                  </div>
                  <div className="rounded-xl bg-[#080B18]/80 p-2.5">
                    <p className="text-[10px] text-[#9EA7C2]">Dur. media</p>
                    <p className="mt-0.5 font-bold text-white">{rhythm.avgShotSec} s</p>
                  </div>
                  <div className="rounded-xl bg-[#080B18]/80 p-2.5">
                    <p className="text-[10px] text-[#9EA7C2]">Encuadres</p>
                    <p className="mt-0.5 font-bold text-[#C4B5FD]">{rhythm.varietyCount} tipos</p>
                  </div>
                </div>

                {preview.longShotsCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => setConfirmSplitSeq(seq)}
                    className="btn-violet inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold"
                  >
                    <Scissors className="h-3.5 w-3.5 text-[#F7CC6B]" />
                    Subdividir {preview.longShotsCount} toma(s) larga(s) → {preview.afterCount} cuadros totales
                  </button>
                ) : (
                  <p className="flex items-center gap-1.5 text-xs text-[#7BE0B2]">
                    <CheckCircle2 className="h-4 w-4" />
                    Ritmo dinámico verificado (todos los planos ≤ 3 s).
                  </p>
                )}
              </article>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: LICENSED EFFECTS AUDIT */}
      {tab === 'licencias' && (
        <div className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="space-y-1">
            <h2 className="font-display text-xl font-bold text-white">
              Audio y efectos con licencia conocida
            </h2>
            <p className="text-xs text-[#AEB7D1]">
              NEXO ACTION DIRECTOR solo permite efectos de transición, cámara, partículas y audio
              con licencia verificada (`CC0` o `CC BY`). Cualquier efecto con licencia desconocida
              queda bloqueado automáticamente.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {[...licensedActionFx, ...licensedAudioFx].map((ef) => {
              const info = getEffectLicense(ef);
              return (
                <div
                  key={ef.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-[#34A876]/30 bg-[#0D211B]/45 px-3.5 py-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-white">{ef.name}</p>
                    <p className="text-[11px] text-[#AEB7D1]">{ef.category}</p>
                  </div>
                  <span className="shrink-0 rounded-md border border-[#34A876]/50 bg-[#34A876]/20 px-2 py-0.5 text-[10px] font-bold text-[#7BE0B2]">
                    {info.license}
                  </span>
                </div>
              );
            })}
          </div>
          <p className="text-[11px] text-[#9EA7C2]">
            Total Biblioteca: {EFFECTS_LIBRARY.length} efectos integrados localmente (0 costos, 0
            claves).
          </p>
        </div>
      )}
    </div>
  );
}
