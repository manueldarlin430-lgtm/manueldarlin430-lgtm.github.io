import { useMemo, useRef, useState } from 'react';
import { WorldPropagationBanner } from '../components/WorldPropagationBanner';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Eye,
  Film,
  History,
  ImagePlus,
  Lock,
  ScanFace,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Undo2,
  Users,
  X,
} from 'lucide-react';
import {
  CHARACTER_CONSISTENCY_HONESTY_NOTE,
  MasterSheetFields,
  NavSection,
  NexoProject,
} from '../types';
import {
  MASTER_FIELD_LABELS,
  addMasterSheetReference,
  analyzeProjectConsistency,
  applyApprovedConsistencyFixes,
  approveMasterSheetChange,
  getOrInitMasterSheet,
  proposeMasterSheetChange,
  proposeRestoreVersion,
  rejectMasterSheetChange,
  removeMasterReference,
  toggleMasterReferenceApproval,
} from '../lib/characterConsistency';

type ConsistencyTab = 'fichas' | 'detector' | 'verificacion';

interface CharacterConsistencyViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

const SEVERITY_META = {
  alta: {
    label: 'Alta',
    cls: 'border-[#E05263]/50 bg-[#E05263]/16 text-[#FCA5A5]',
  },
  media: {
    label: 'Media',
    cls: 'border-[#EAB44A]/45 bg-[#EAB44A]/15 text-[#FDE6A8]',
  },
  baja: {
    label: 'Baja',
    cls: 'border-sky-300/35 bg-sky-500/12 text-[#BAE6FD]',
  },
};

export function CharacterConsistencyView({
  project,
  onUpdateProject,
  onApplyProject,
  onNavigate,
}: CharacterConsistencyViewProps) {
  const [tab, setTab] = useState<ConsistencyTab>('fichas');
  const [selectedCharId, setSelectedCharId] = useState<string>(project.characters[0]?.id || '');
  const [filterCharId, setFilterCharId] = useState<string>('all');
  const [filterSeverity, setFilterSeverity] = useState<'all' | 'alta' | 'media' | 'baja'>('all');
  const [selectedFixIds, setSelectedFixIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);

  // Proposal form state
  const [proposing, setProposing] = useState(false);
  const [draftFields, setDraftFields] = useState<MasterSheetFields>({
    face: '',
    hair: '',
    eyes: '',
    clothing: '',
    voice: '',
    gestures: '',
  });
  const [draftSummary, setDraftSummary] = useState('');

  // Reference form state
  const [refLabel, setRefLabel] = useState('');
  const [refNote, setRefNote] = useState('');
  const refFileInput = useRef<HTMLInputElement | null>(null);

  const selectedChar =
    project.characters.find((c) => c.id === selectedCharId) || project.characters[0];
  const activeSheet = selectedChar ? getOrInitMasterSheet(selectedChar) : null;

  const analysis = useMemo(() => analyzeProjectConsistency(project), [project]);

  const approvedRefsTotal = useMemo(
    () =>
      project.characters.reduce((sum, c) => {
        const s = getOrInitMasterSheet(c);
        return sum + s.references.filter((r) => r.approvedByDaniel).length;
      }, 0),
    [project.characters]
  );

  const pendingProposalsTotal = useMemo(
    () => project.characters.filter((c) => Boolean(c.masterSheet?.pendingChange)).length,
    [project.characters]
  );

  const filteredDiscrepancies = useMemo(() => {
    return analysis.discrepancies.filter((d) => {
      if (filterCharId !== 'all' && d.characterId !== filterCharId) return false;
      if (filterSeverity !== 'all' && d.severity !== filterSeverity) return false;
      return true;
    });
  }, [analysis.discrepancies, filterCharId, filterSeverity]);

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 4000);
  };

  const openProposalEditor = () => {
    if (!activeSheet) return;
    setDraftFields({ ...activeSheet.fields });
    setDraftSummary('');
    setProposing(true);
  };

  const submitProposal = () => {
    if (!selectedChar) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: p.characters.map((c) =>
        c.id === selectedChar.id
          ? proposeMasterSheetChange(
              c,
              draftFields,
              draftSummary.trim() || `Actualización propuesta para ${c.name}`
            )
          : c
      ),
    }));
    setProposing(false);
    setDraftSummary('');
    showNotice(
      `Propuesta creada para ${selectedChar.name}. La ficha protegida v${activeSheet?.version ?? 1} NO cambió hasta que Daniel la apruebe.`
    );
  };

  const handleApproveChange = () => {
    if (!selectedChar) return;
    const nextVer = (activeSheet?.version ?? 1) + 1;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: p.characters.map((c) =>
        c.id === selectedChar.id ? approveMasterSheetChange(c) : c
      ),
    }));
    showNotice(
      `¡Cambio aprobado por Daniel! ${selectedChar.name} ahora usa la ficha maestra protegida v${nextVer} y se sincronizó con CHARACTER LOCK.`
    );
  };

  const handleRejectChange = () => {
    if (!selectedChar) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: p.characters.map((c) =>
        c.id === selectedChar.id ? rejectMasterSheetChange(c) : c
      ),
    }));
    showNotice(
      `Cambio rechazado. La ficha maestra v${activeSheet?.version ?? 1} de ${selectedChar.name} se conservó intacta.`
    );
  };

  const handleProposeRestore = (versionNumber: number) => {
    if (!selectedChar) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: p.characters.map((c) =>
        c.id === selectedChar.id ? proposeRestoreVersion(c, versionNumber) : c
      ),
    }));
    showNotice(
      `Se creó una propuesta para restaurar la versión v${versionNumber}. Revísala y apruébala antes de aplicar.`
    );
  };

  const handleAddNoteReference = () => {
    if (!selectedChar || (!refLabel.trim() && !refNote.trim())) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: p.characters.map((c) =>
        c.id === selectedChar.id
          ? addMasterSheetReference(c, refLabel.trim(), refNote.trim(), undefined, true)
          : c
      ),
    }));
    setRefLabel('');
    setRefNote('');
    showNotice(`Referencia aprobada añadida a la ficha maestra de ${selectedChar.name}.`);
  };

  const handleUploadReferenceImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChar) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        const dataUrl = reader.result;
        onUpdateProject((p) => ({
          ...p,
          updatedAt: new Date().toISOString(),
          characters: p.characters.map((c) =>
            c.id === selectedChar.id
              ? addMasterSheetReference(
                  c,
                  refLabel.trim() || file.name,
                  refNote.trim() || 'Imagen de referencia local aprobada por Daniel',
                  dataUrl,
                  true
                )
              : c
          ),
        }));
        setRefLabel('');
        setRefNote('');
        showNotice(`Imagen «${file.name}» guardada como referencia aprobada de ${selectedChar.name}.`);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleToggleRef = (refId: string) => {
    if (!selectedChar) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: p.characters.map((c) =>
        c.id === selectedChar.id ? toggleMasterReferenceApproval(c, refId) : c
      ),
    }));
  };

  const handleRemoveRef = (refId: string) => {
    if (!selectedChar) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      characters: p.characters.map((c) =>
        c.id === selectedChar.id ? removeMasterReference(c, refId) : c
      ),
    }));
  };

  const handleApproveSingleFix = (id: string) => {
    const { updatedProject, appliedCount } = applyApprovedConsistencyFixes(project, [id]);
    if (appliedCount > 0) {
      onApplyProject(updatedProject);
      setSelectedFixIds((prev) => prev.filter((x) => x !== id));
      showNotice('Corrección aprobada y aplicada sin borrar el texto ni los cuadros originales.');
    }
  };

  const handleApproveSelectedFixes = () => {
    if (selectedFixIds.length === 0) return;
    const { updatedProject, appliedCount } = applyApprovedConsistencyFixes(project, selectedFixIds);
    if (appliedCount > 0) {
      onApplyProject(updatedProject);
      setSelectedFixIds([]);
      showNotice(
        `¡Listo! Se aplicaron ${appliedCount} corrección(es) aprobadas por Daniel en NEXO INFINITY.`
      );
    }
  };

  const toggleSelectFix = (id: string) => {
    setSelectedFixIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAllFiltered = () => {
    const ids = filteredDiscrepancies.map((d) => d.id);
    const allSelected = ids.length > 0 && ids.every((id) => selectedFixIds.includes(id));
    if (allSelected) {
      setSelectedFixIds((prev) => prev.filter((id) => !ids.includes(id)));
    } else {
      setSelectedFixIds(Array.from(new Set([...selectedFixIds, ...ids])));
    }
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      <WorldPropagationBanner project={project} moduleId="consistencia" onNavigate={onNavigate} />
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
              <ScanFace className="h-4 w-4" />
              Actualización 1 · Protección de identidad de personajes
            </span>
            <span className="rounded-lg border border-sky-300/35 bg-sky-500/12 px-2.5 py-1 text-[11px] font-semibold text-[#BAE6FD]">
              Modo local · Sin pagos ni claves
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO CHARACTER CONSISTENCY
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Fichas maestras protegidas para cada personaje de «{project.title}» (rostro, cabello,
            ojos, vestuario, voz, gestos, referencias y versiones). Ningún cambio se guarda ni se
            aplica a un cuadro sin tu aprobación.
          </p>

          {/* Required Honesty Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-[#EAB44A]/40 bg-[#1B150A]/75 px-4 py-3 text-xs leading-relaxed text-[#FDE6A8]">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F7CC6B]" />
            <span>{CHARACTER_CONSISTENCY_HONESTY_NOTE}</span>
          </div>

          {/* Direct Module Connections */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('personajes')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Lock className="h-3.5 w-3.5 text-[#F7CC6B]" />
              CHARACTER LOCK
            </button>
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
              <Users className="h-3.5 w-3.5 text-[#93C5FD]" />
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
              onClick={() => onNavigate('biblia')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              PRODUCTION BIBLE
            </button>
          </div>
        </div>
      </div>

      {/* KPI Row (Honest Estimates) */}
      <section className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Coincidencia estimada</p>
          <p
            className={`font-mono-num mt-1.5 text-3xl font-bold ${
              analysis.overallEstimatedMatchPct >= 75
                ? 'text-[#7BE0B2]'
                : analysis.overallEstimatedMatchPct >= 50
                  ? 'text-[#F7CC6B]'
                  : 'text-[#FCA5A5]'
            }`}
          >
            {analysis.overallEstimatedMatchPct}%
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">Estimada por texto (no facial)</p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Fichas maestras protegidas</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-white">
            {project.characters.length}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">
            {pendingProposalsTotal > 0
              ? `${pendingProposalsTotal} cambio(s) pendiente(s)`
              : 'Sin cambios pendientes'}
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Diferencias detectadas</p>
          <p
            className={`font-mono-num mt-1.5 text-3xl font-bold ${
              analysis.discrepancies.length === 0 ? 'text-[#7BE0B2]' : 'text-[#F7CC6B]'
            }`}
          >
            {analysis.discrepancies.length}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">
            En {analysis.totalChecks} apariciones revisadas
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-4 sm:p-5">
          <p className="text-xs text-[#9EA7C2]">Referencias aprobadas</p>
          <p className="font-mono-num mt-1.5 text-3xl font-bold text-[#C4B5FD]">
            {approvedRefsTotal}
          </p>
          <p className="mt-1 text-[11px] text-[#AEB7D1]">Guardadas en el dispositivo</p>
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
            { id: 'fichas', label: 'Fichas maestras protegidas', icon: Lock },
            {
              id: 'detector',
              label: `Detector (${analysis.discrepancies.length})`,
              icon: AlertTriangle,
            },
            { id: 'verificacion', label: 'Coincidencia y qué falta verificar', icon: Eye },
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

      {/* TAB 1: FICHAS MAESTRAS PROTEGIDAS */}
      {tab === 'fichas' && (
        <div className="space-y-6">
          {project.characters.length === 0 ? (
            <div className="cinema-card rounded-2xl p-8 text-center space-y-3">
              <Users className="mx-auto h-9 w-9 text-[#C4B5FD]" />
              <p className="text-sm text-[#AEB7D1]">
                Aún no hay personajes en este proyecto. Créalos en CHARACTER LOCK.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('personajes')}
                className="btn-gold min-h-[44px] rounded-xl px-5 text-sm font-semibold"
              >
                Abrir Personajes · Lock
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Character Selector List */}
              <aside className="space-y-2.5 lg:col-span-4">
                <p className="text-xs font-semibold text-[#C4B5FD]">
                  Elige un personaje ({project.characters.length})
                </p>
                {project.characters.map((ch) => {
                  const sheet = getOrInitMasterSheet(ch);
                  const sum = analysis.summaries.find((s) => s.characterId === ch.id);
                  const isActive = selectedChar?.id === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => {
                        setSelectedCharId(ch.id);
                        setProposing(false);
                      }}
                      className={`w-full rounded-2xl border p-4 text-left transition-all ${
                        isActive
                          ? 'border-[#EAB44A]/65 bg-gradient-to-r from-[#EAB44A]/16 via-violet-500/16 to-[#0B0E1E]'
                          : 'border-violet-300/[0.14] bg-[#0B0E1E]/85 hover:border-violet-300/35'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-base font-semibold text-white truncate">
                          {ch.name}
                        </span>
                        <span className="font-mono-num shrink-0 rounded-md border border-[#EAB44A]/40 bg-[#EAB44A]/12 px-2 py-0.5 text-[11px] font-semibold text-[#F7CC6B]">
                          v{sheet.version}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#9EA7C2]">{ch.role}</p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="text-[#7BE0B2] font-mono-num">
                          ~{sum?.estimatedMatchPct ?? 0}% est.
                        </span>
                        <span className="text-[#848FB5]">·</span>
                        <span className="text-[#C4CCE2]">
                          {sheet.references.filter((r) => r.approvedByDaniel).length} ref. aprob.
                        </span>
                        {sheet.pendingChange && (
                          <span className="rounded bg-[#EAB44A]/20 px-1.5 py-0.5 text-[#FDE6A8] font-semibold">
                            Cambio pendiente
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </aside>

              {/* Selected Master Sheet Panel */}
              {selectedChar && activeSheet && (
                <section className="space-y-5 lg:col-span-8">
                  <div className="cinema-card space-y-5 rounded-2xl p-5 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-violet-300/[0.12] pb-4">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex items-center gap-1 rounded-lg border border-[#EAB44A]/45 bg-[#EAB44A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#FBE1A0]">
                            <Lock className="h-3 w-3" />
                            Ficha maestra protegida v{activeSheet.version}
                          </span>
                          <span className="text-[11px] text-[#9EA7C2]">
                            Aprobada por: {activeSheet.approvedBy}
                          </span>
                        </div>
                        <h2 className="mt-2 font-display text-2xl font-bold text-white">
                          {selectedChar.name}
                        </h2>
                      </div>
                      {!proposing && (
                        <button
                          type="button"
                          onClick={openProposalEditor}
                          className="btn-gold min-h-[44px] rounded-xl px-4 text-xs font-semibold"
                        >
                          Proponer cambio
                        </button>
                      )}
                    </div>

                    {/* Pending Change Approval Banner */}
                    {activeSheet.pendingChange && (
                      <div className="space-y-3 rounded-xl border border-[#EAB44A]/55 bg-[#221909]/85 p-4">
                        <div className="flex items-start gap-2 text-xs text-[#FDE6A8]">
                          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#F7CC6B]" />
                          <div>
                            <p className="font-semibold">
                              Hay un cambio esperando aprobación de Daniel
                            </p>
                            <p className="mt-0.5 text-[#E5D5B2]">
                              Resumen: «{activeSheet.pendingChange.proposedSummary}»
                            </p>
                          </div>
                        </div>
                        <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-2">
                          {(Object.keys(MASTER_FIELD_LABELS) as (keyof MasterSheetFields)[]).map(
                            (key) => {
                              const prev = activeSheet.fields[key];
                              const next = activeSheet.pendingChange!.proposedFields[key];
                              if (prev === next) return null;
                              return (
                                <div
                                  key={key}
                                  className="rounded-lg border border-white/[0.12] bg-[#0B0E1E]/85 p-2.5"
                                >
                                  <p className="font-semibold text-[#F7CC6B]">
                                    {MASTER_FIELD_LABELS[key]}
                                  </p>
                                  <p className="mt-0.5 text-[#9EA7C2] line-through">
                                    {prev || '(vacío)'}
                                  </p>
                                  <p className="mt-0.5 text-[#7BE0B2]">
                                    {next || '(vacío)'}
                                  </p>
                                </div>
                              );
                            }
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={handleApproveChange}
                            className="btn-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 text-xs font-semibold"
                          >
                            <Check className="h-4 w-4" />
                            Aprobar cambio (crear v{activeSheet.version + 1})
                          </button>
                          <button
                            type="button"
                            onClick={handleRejectChange}
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E05263]/50 bg-[#E05263]/14 px-4 text-xs font-semibold text-[#FCA5A5]"
                          >
                            <X className="h-4 w-4" />
                            Rechazar cambio
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Proposal Form */}
                    {proposing ? (
                      <div className="space-y-4 rounded-xl border border-violet-300/[0.25] bg-[#080B18]/90 p-4">
                        <p className="text-sm font-semibold text-[#FBE1A0]">
                          Proponer actualización (no se aplicará hasta que apruebes)
                        </p>
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          {(Object.keys(MASTER_FIELD_LABELS) as (keyof MasterSheetFields)[]).map(
                            (key) => (
                              <label key={key} className="space-y-1">
                                <span className="text-xs font-medium text-[#C4B5FD]">
                                  {MASTER_FIELD_LABELS[key]}
                                </span>
                                <textarea
                                  rows={2}
                                  value={draftFields[key]}
                                  onChange={(e) =>
                                    setDraftFields((prev) => ({ ...prev, [key]: e.target.value }))
                                  }
                                  className="w-full rounded-xl border border-violet-300/[0.2] bg-[#0F1224] p-2.5 text-xs text-white focus:border-[#EAB44A]/70 focus:outline-none"
                                />
                              </label>
                            )
                          )}
                        </div>
                        <label className="block space-y-1">
                          <span className="text-xs font-medium text-[#C4B5FD]">
                            Motivo del cambio (para el historial)
                          </span>
                          <input
                            type="text"
                            value={draftSummary}
                            onChange={(e) => setDraftSummary(e.target.value)}
                            placeholder="Ej: Precisar ojos verdes y abrigo impermeable azul oscuro"
                            className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.2] bg-[#0F1224] px-3 text-xs text-white"
                          />
                        </label>
                        <div className="flex flex-wrap gap-2">
                          <button
                            type="button"
                            onClick={submitProposal}
                            className="btn-gold min-h-[44px] rounded-xl px-5 text-xs font-semibold"
                          >
                            Guardar propuesta para aprobación
                          </button>
                          <button
                            type="button"
                            onClick={() => setProposing(false)}
                            className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-semibold"
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      /* Read-only Protected Master Fields */
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {(Object.keys(MASTER_FIELD_LABELS) as (keyof MasterSheetFields)[]).map(
                          (key) => {
                            const val = activeSheet.fields[key];
                            return (
                              <div
                                key={key}
                                className="rounded-xl border border-violet-300/[0.14] bg-[#080B18]/80 p-3.5"
                              >
                                <p className="text-[11px] font-semibold text-[#C4B5FD]">
                                  {MASTER_FIELD_LABELS[key]}
                                </p>
                                <p
                                  className={`mt-1 text-xs leading-relaxed ${
                                    val.trim() ? 'text-[#ECEFF6]' : 'italic text-[#F7CC6B]'
                                  }`}
                                >
                                  {val.trim() || 'Por completar y verificar'}
                                </p>
                              </div>
                            );
                          }
                        )}
                      </div>
                    )}
                  </div>

                  {/* Approved Visual References */}
                  <div className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <h3 className="font-display text-lg font-semibold text-white">
                          Referencias aprobadas ({activeSheet.references.length})
                        </h3>
                        <p className="text-xs text-[#9EA7C2]">
                          Guarda imágenes locales o descripciones de referencia aprobadas por Daniel.
                        </p>
                      </div>
                      <input
                        ref={refFileInput}
                        type="file"
                        accept="image/*"
                        className="hidden"
                        onChange={handleUploadReferenceImage}
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                      <input
                        type="text"
                        value={refLabel}
                        onChange={(e) => setRefLabel(e.target.value)}
                        placeholder="Nombre de la referencia (ej: Vista frontal)"
                        className="min-h-[42px] rounded-xl border border-violet-300/[0.18] bg-[#080B18] px-3 text-xs text-white"
                      />
                      <input
                        type="text"
                        value={refNote}
                        onChange={(e) => setRefNote(e.target.value)}
                        placeholder="Nota breve (iluminación, ángulo, ropa...)"
                        className="min-h-[42px] rounded-xl border border-violet-300/[0.18] bg-[#080B18] px-3 text-xs text-white"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => refFileInput.current?.click()}
                        className="btn-gold inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                      >
                        <ImagePlus className="h-4 w-4" />
                        Subir imagen de referencia
                      </button>
                      <button
                        type="button"
                        disabled={!refLabel.trim() && !refNote.trim()}
                        onClick={handleAddNoteReference}
                        className="btn-violet inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold disabled:opacity-40"
                      >
                        Agregar nota de referencia
                      </button>
                    </div>

                    {activeSheet.references.length > 0 && (
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        {activeSheet.references.map((ref) => (
                          <div
                            key={ref.id}
                            className={`space-y-2.5 rounded-xl border p-3 ${
                              ref.approvedByDaniel
                                ? 'border-[#34A876]/45 bg-[#0D211B]/45'
                                : 'border-violet-300/[0.16] bg-[#080B18]/80'
                            }`}
                          >
                            {ref.imageUrl && (
                              <img
                                src={ref.imageUrl}
                                alt={ref.label}
                                className="h-36 w-full rounded-lg object-cover"
                              />
                            )}
                            <div>
                              <p className="text-xs font-semibold text-white">{ref.label}</p>
                              {ref.note && (
                                <p className="mt-0.5 text-[11px] text-[#AEB7D1]">{ref.note}</p>
                              )}
                            </div>
                            <div className="flex items-center justify-between gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleRef(ref.id)}
                                className={`min-h-[34px] rounded-lg border px-2.5 text-[11px] font-semibold ${
                                  ref.approvedByDaniel
                                    ? 'border-[#34A876]/55 bg-[#34A876]/20 text-[#7BE0B2]'
                                    : 'border-[#EAB44A]/45 bg-[#EAB44A]/14 text-[#FDE6A8]'
                                }`}
                              >
                                {ref.approvedByDaniel ? 'Aprobada' : 'Marcar aprobada'}
                              </button>
                              <button
                                type="button"
                                aria-label={`Quitar referencia ${ref.label}`}
                                onClick={() => handleRemoveRef(ref.id)}
                                className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-white/[0.12] text-[#C4CCE2] hover:text-[#FCA5A5]"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Versions & Change History */}
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div className="cinema-card space-y-3 rounded-2xl p-5">
                      <div className="flex items-center gap-2">
                        <History className="h-4 w-4 text-[#F7CC6B]" />
                        <h3 className="font-display text-base font-semibold text-white">
                          Versiones ({activeSheet.versions.length})
                        </h3>
                      </div>
                      <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                        {activeSheet.versions.map((ver) => (
                          <div
                            key={ver.version}
                            className="rounded-xl border border-violet-300/[0.14] bg-[#080B18]/80 p-3 text-xs space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono-num font-bold text-[#F7CC6B]">
                                v{ver.version}
                              </span>
                              <span className="text-[11px] text-[#9EA7C2]">
                                {new Date(ver.approvedAt).toLocaleDateString('es-ES')}
                              </span>
                            </div>
                            <p className="text-[#D6DDF0]">{ver.summary}</p>
                            {ver.version !== activeSheet.version && (
                              <button
                                type="button"
                                onClick={() => handleProposeRestore(ver.version)}
                                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#C4B5FD] hover:text-[#FBE1A0]"
                              >
                                <Undo2 className="h-3 w-3" />
                                Proponer restaurar v{ver.version}
                              </button>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="cinema-card space-y-3 rounded-2xl p-5">
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4 text-[#C4B5FD]" />
                        <h3 className="font-display text-base font-semibold text-white">
                          Historial de cambios
                        </h3>
                      </div>
                      <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                        {activeSheet.changeHistory.map((h) => (
                          <div
                            key={h.id}
                            className="rounded-xl border border-violet-300/[0.12] bg-[#080B18]/75 p-3 text-xs space-y-1"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-white">{h.action}</span>
                              <span className="font-mono-num text-[10px] text-[#F7CC6B]">
                                v{h.version}
                              </span>
                            </div>
                            <p className="text-[#AEB7D1]">{h.detail}</p>
                            <p className="text-[10px] text-[#7E88AD]">
                              {new Date(h.date).toLocaleString('es-ES')}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: DETECTOR DE INCONSISTENCIAS */}
      {tab === 'detector' && (
        <div className="space-y-5">
          <div className="cinema-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-4 sm:p-5">
            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filtrar por personaje"
                value={filterCharId}
                onChange={(e) => setFilterCharId(e.target.value)}
                className="min-h-[42px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white"
              >
                <option value="all">Todos los personajes</option>
                {project.characters.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filtrar por gravedad"
                value={filterSeverity}
                onChange={(e) =>
                  setFilterSeverity(e.target.value as 'all' | 'alta' | 'media' | 'baja')
                }
                className="min-h-[42px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white"
              >
                <option value="all">Todas las gravedades</option>
                <option value="alta">Alta (contradicción)</option>
                <option value="media">Media (rasgo ausente)</option>
                <option value="baja">Baja (voz o gesto)</option>
              </select>
            </div>

            {filteredDiscrepancies.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={toggleSelectAllFiltered}
                  className="btn-violet min-h-[42px] rounded-xl px-3.5 text-xs font-semibold"
                >
                  {filteredDiscrepancies.every((d) => selectedFixIds.includes(d.id))
                    ? 'Quitar selección'
                    : 'Seleccionar visibles'}
                </button>
                <button
                  type="button"
                  disabled={selectedFixIds.length === 0}
                  onClick={handleApproveSelectedFixes}
                  className="btn-gold inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold disabled:opacity-40"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  Aprobar y aplicar ({selectedFixIds.length})
                </button>
              </div>
            )}
          </div>

          {filteredDiscrepancies.length === 0 ? (
            <div className="cinema-card flex flex-col items-center gap-2.5 rounded-2xl p-10 text-center">
              <CheckCircle2 className="h-10 w-10 text-[#7BE0B2]" />
              <h2 className="font-display text-xl font-semibold text-white">
                Sin diferencias de texto detectadas en este filtro
              </h2>
              <p className="max-w-lg text-xs leading-relaxed text-[#AEB7D1]">
                Recuerda: esto solo verifica texto, prompts y voces. Revisa la pestaña
                «Coincidencia y qué falta verificar» para ver las comprobaciones visuales pendientes.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredDiscrepancies.map((disc) => {
                const sev = SEVERITY_META[disc.severity];
                const checked = selectedFixIds.includes(disc.id);
                return (
                  <article
                    key={disc.id}
                    className={`cinema-card space-y-3 rounded-2xl p-4 sm:p-5 ${
                      disc.severity === 'alta' ? 'border-[#E05263]/40' : ''
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <label className="flex min-w-0 cursor-pointer items-start gap-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleSelectFix(disc.id)}
                          className="mt-1 h-4 w-4 accent-[#EAB44A]"
                        />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span className="font-mono-num font-bold text-[#F7CC6B]">
                              Cuadro #{String(disc.frameOrder).padStart(2, '0')}
                            </span>
                            <span className="text-[#C4B5FD] font-semibold">
                              {disc.characterName} · {disc.fieldLabel}
                            </span>
                            <span className={`rounded-md border px-2 py-0.5 text-[11px] font-semibold ${sev.cls}`}>
                              {sev.label}
                            </span>
                          </div>
                          <p className="mt-1 font-display text-base font-semibold text-white">
                            {disc.frameTitle}
                          </p>
                        </div>
                      </label>
                      <button
                        type="button"
                        onClick={() => handleApproveSingleFix(disc.id)}
                        className="btn-gold inline-flex min-h-[42px] shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                      >
                        <Check className="h-3.5 w-3.5" />
                        Aprobar corrección
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2.5 text-xs sm:grid-cols-2">
                      <div className="rounded-xl border border-[#34A876]/30 bg-[#0D211B]/50 p-3">
                        <p className="font-semibold text-[#7BE0B2]">Ficha maestra</p>
                        <p className="mt-1 text-[#D7F5E8]">{disc.masterValue}</p>
                      </div>
                      <div className="rounded-xl border border-[#EAB44A]/35 bg-[#1B150A]/60 p-3">
                        <p className="font-semibold text-[#F7CC6B]">Diferencia encontrada</p>
                        <p className="mt-1 text-[#FDE6A8]">{disc.foundDetail}</p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-violet-300/[0.16] bg-[#080B18]/85 p-3 text-xs space-y-1">
                      <p className="font-semibold text-[#C4B5FD]">
                        Corrección propuesta (espera tu aprobación)
                      </p>
                      <p className="text-[#CBD5E1] whitespace-pre-line">
                        {disc.proposedVoice
                          ? `Asignar voz: «${disc.proposedVoice}»`
                          : disc.field === 'gestures'
                            ? `Añadir gestos en CHARACTER PERFORMANCE: «${disc.masterValue}»`
                            : disc.proposedPrompt}
                      </p>
                    </div>

                    <p className="text-[11px] text-[#93C5FD]">
                      Qué falta verificar: {disc.missingToVerify}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: VERIFICACIÓN HONESTA POR PERSONAJE */}
      {tab === 'verificacion' && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {analysis.summaries.map((sum) => (
            <article key={sum.characterId} className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-display text-xl font-bold text-white">
                    {sum.characterName}
                  </h2>
                  <p className="text-xs text-[#9EA7C2]">
                    Ficha maestra v{sum.version} · {sum.checkedFrames} cuadros revisados ·{' '}
                    {sum.approvedRefsCount} ref. aprobada(s)
                  </p>
                </div>
                <span className="font-mono-num text-2xl font-bold text-[#F7CC6B]">
                  ~{sum.estimatedMatchPct}%
                </span>
              </div>

              <div className="space-y-1.5">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-violet-500 via-[#EAB44A] to-[#34A876]"
                    style={{ width: `${sum.estimatedMatchPct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[11px] text-[#AEB7D1]">
                  <span>Coincidencia estimada (máx. 92% sin verificación visual IA)</span>
                  <span className="font-semibold text-[#FDE6A8]">Rostro visual pendiente</span>
                </div>
              </div>

              <div className="space-y-1.5 rounded-xl border border-amber-300/30 bg-[#1B150A]/55 p-3.5 text-xs">
                <p className="font-semibold text-[#F7CC6B]">Qué falta verificar</p>
                <ul className="list-disc list-inside space-y-1 text-[#FDE6A8]">
                  {sum.missingVerification.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCharId(sum.characterId);
                    setTab('fichas');
                  }}
                  className="btn-violet min-h-[40px] rounded-xl px-3.5 text-xs font-semibold"
                >
                  Ver ficha maestra
                </button>
                {sum.discrepancyCount > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      setFilterCharId(sum.characterId);
                      setTab('detector');
                    }}
                    className="btn-gold min-h-[40px] rounded-xl px-3.5 text-xs font-semibold"
                  >
                    Revisar {sum.discrepancyCount} diferencia(s)
                  </button>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
