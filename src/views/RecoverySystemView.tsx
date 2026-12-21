import { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Download,
  Film,
  FlaskConical,
  GitBranch,
  GraduationCap,
  HardDrive,
  History,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldAlert,
  ShieldCheck,
  Upload,
  Wrench,
  X,
} from 'lucide-react';
import {
  AutosaveStatus,
  NavSection,
  NexoProject,
  ProjectSnapshot,
  RecoveryIntegrityReport,
  RecoveryRestoreSection,
  RecoverySelfTestResult,
} from '../types';
import {
  buildRecoveryExportPayload,
  createProjectBackup,
  detectDataIntegrityIssues,
  findLatestHealthySnapshot,
  parseRecoveryImportPayload,
  recordRecoveryError,
  repairProjectFromLatestGoodBackup,
  restoreProjectFromBackup,
  retryFailedOperationSafely,
  runRecoverySelfTests,
} from '../lib/recoverySystem';
import { isIndexedDbAvailable } from '../lib/indexedDbStore';
import { downloadTextFile, safeSlug } from '../lib/exportUtils';

type RecoveryTab = 'respaldos' | 'errores' | 'integridad' | 'pruebas';

interface RecoverySystemViewProps {
  project: NexoProject;
  autosaveStatus: AutosaveStatus;
  lastAutosaveAt: string | null;
  onApplyProject: (updated: NexoProject) => void;
  onImportProject: (imported: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

const SECTION_OPTIONS: { id: RecoveryRestoreSection; label: string }[] = [
  { id: 'completo', label: 'Proyecto completo' },
  { id: 'cuadros', label: 'Solo cuadros' },
  { id: 'personajes', label: 'Solo personajes' },
  { id: 'universo', label: 'Solo universo' },
  { id: 'enlaces', label: 'Solo enlaces (Scene Connector)' },
  { id: 'memoria', label: 'Solo Memoria' },
];

const SEVERITY_BADGE: Record<string, string> = {
  critico: 'border-[#E05263]/55 bg-[#E05263]/16 text-[#FCA5A5]',
  alta: 'border-[#E05263]/55 bg-[#E05263]/16 text-[#FCA5A5]',
  serio: 'border-[#EAB44A]/50 bg-[#EAB44A]/16 text-[#FDE6A8]',
  media: 'border-[#EAB44A]/50 bg-[#EAB44A]/16 text-[#FDE6A8]',
  leve: 'border-sky-300/40 bg-sky-500/14 text-[#BAE6FD]',
};

const AUTOSAVE_META: Record<AutosaveStatus, { label: string; className: string }> = {
  guardado: {
    label: 'Guardado',
    className: 'border-[#34A876]/50 bg-[#34A876]/16 text-[#7BE0B2]',
  },
  guardando: {
    label: 'Guardando…',
    className: 'border-[#EAB44A]/50 bg-[#EAB44A]/16 text-[#FDE6A8]',
  },
  error: {
    label: 'Error al guardar',
    className: 'border-[#E05263]/55 bg-[#E05263]/16 text-[#FCA5A5]',
  },
};

function formatDateTime(iso?: string | null): string {
  if (!iso) return 'Sin registro aún';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

export function RecoverySystemView({
  project,
  autosaveStatus,
  lastAutosaveAt,
  onApplyProject,
  onImportProject,
  onNavigate,
}: RecoverySystemViewProps) {
  const [tab, setTab] = useState<RecoveryTab>('respaldos');
  const [backupName, setBackupName] = useState('');
  const [backupReason, setBackupReason] = useState('');
  const [notice, setNotice] = useState<string | null>(null);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Restore confirmation dialog state
  const [pendingRestore, setPendingRestore] = useState<{
    snapshot: ProjectSnapshot;
    section: RecoveryRestoreSection;
  } | null>(null);

  // Repair confirmation dialog state
  const [pendingRepairConfirm, setPendingRepairConfirm] = useState(false);

  // JSON import preview confirmation state
  const [pendingImport, setPendingImport] = useState<{
    project: NexoProject;
    integrity: RecoveryIntegrityReport;
  } | null>(null);
  const importInputRef = useRef<HTMLInputElement | null>(null);

  // Self-test state
  const [selfTests, setSelfTests] = useState<RecoverySelfTestResult[] | null>(null);

  const snapshots = project.snapshots || [];
  const errors = project.recoveryErrors || [];
  const log = project.recoveryLog || [];
  const integrity = useMemo(() => detectDataIntegrityIssues(project), [project]);
  const latestGoodSnap = useMemo(() => findLatestHealthySnapshot(project), [project]);
  const pendingErrorsCount = errors.filter((e) => e.status === 'pendiente' || e.status === 'reintentado_fallo').length;
  const idbOk = isIndexedDbAvailable();
  const autosaveMeta = AUTOSAVE_META[autosaveStatus];

  const flash = (msg: string) => {
    setErrorNotice(null);
    setNotice(msg);
  };

  const flashErr = (msg: string) => {
    setNotice(null);
    setErrorNotice(msg);
  };

  const handleCreateBackup = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const label = backupName.trim() || `Copia ${snapshots.length + 1} · ${new Date().toLocaleDateString('es-ES')}`;
    const reason = backupReason.trim() || 'Copia manual segura';
    const { updatedProject, snapshot } = createProjectBackup(project, label, reason);
    onApplyProject(updatedProject);
    setBackupName('');
    setBackupReason('');
    flash(`Copia «${snapshot.label}» creada con ${snapshot.frameCount} cuadros y ${snapshot.chapterCount} capítulos.`);
  };

  const handleConfirmRestore = () => {
    if (!pendingRestore) return;
    const { updatedProject, summary } = restoreProjectFromBackup(
      project,
      pendingRestore.snapshot,
      pendingRestore.section
    );
    onApplyProject(updatedProject);
    setPendingRestore(null);
    flash(summary);
  };

  const handleSimulateError = () => {
    const { updatedProject, errorRecord } = recordRecoveryError(project, {
      module: 'NEXO INFINITY',
      operation: 'Guardado de prueba (simulación)',
      cause: 'Fallo simulado al escribir un cuadro para comprobar recuperación segura.',
      lessonLearned: 'Crear copia de seguridad antes de cambios masivos y usar reintento idempotente.',
      severity: 'media',
      simulated: true,
    });
    onApplyProject(updatedProject);
    flash(
      `Error simulado registrado (${errorRecord.module}) y conectado como lección en Aprendizaje NEXO y Memoria.`
    );
  };

  const handleRetryError = (errorId: string) => {
    const res = retryFailedOperationSafely(project, errorId);
    onApplyProject(res.updatedProject);
    flash(res.message);
  };

  const handleConfirmRepair = () => {
    const { updatedProject, summary } = repairProjectFromLatestGoodBackup(project);
    onApplyProject(updatedProject);
    setPendingRepairConfirm(false);
    flash(summary);
  };

  const handleExportJson = () => {
    const payload = buildRecoveryExportPayload(project);
    downloadTextFile(
      `${safeSlug(project.title)}-respaldo-recovery.json`,
      payload,
      'application/json;charset=utf-8'
    );
    flash(`Respaldo local JSON exportado sin claves ni datos de pago (${project.frames.length} cuadros).`);
  };

  const handleImportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const res = parseRecoveryImportPayload(String(reader.result || ''));
      if (!res.ok || !res.project || !res.integrity) {
        flashErr(res.error || 'Archivo JSON inválido.');
        return;
      }
      setPendingImport({ project: res.project, integrity: res.integrity });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleApplyImportAsNew = () => {
    if (!pendingImport) return;
    const copy: NexoProject = {
      ...pendingImport.project,
      id: `${pendingImport.project.id}-import-${Date.now()}`,
      title: `${pendingImport.project.title} (importado)`,
      updatedAt: new Date().toISOString(),
    };
    onImportProject(copy);
    flash(`Respaldo «${copy.title}» importado como proyecto nuevo sin sobrescribir «${project.title}».`);
    setPendingImport(null);
  };

  const handleApplyImportReplaceActive = () => {
    if (!pendingImport) return;
    // Save safety backup of current project first
    const { updatedProject: withSafety, snapshot: safetySnap } = createProjectBackup(
      project,
      `Respaldo automático antes de importar «${pendingImport.project.title}»`,
      'Protección previa a importación JSON'
    );
    const merged: NexoProject = {
      ...pendingImport.project,
      id: project.id,
      updatedAt: new Date().toISOString(),
      snapshots: withSafety.snapshots,
      recoveryLog: [
        {
          id: `rlog-imp-${Date.now()}`,
          date: new Date().toISOString(),
          action: 'Importación JSON',
          detail: `Proyecto actualizado desde archivo JSON. Respaldo previo: «${safetySnap.label}».`,
        },
        ...(withSafety.recoveryLog || []),
      ].slice(0, 60),
    };
    onApplyProject(merged);
    flash(
      `Respaldo «${pendingImport.project.title}» restaurado en el proyecto actual (${merged.frames.length} cuadros). Se guardó una copia previa automática.`
    );
    setPendingImport(null);
  };

  const handleRunSelfTests = () => {
    const res = runRecoverySelfTests(project);
    setSelfTests(res);
    const passedCount = res.filter((r) => r.passed).length;
    flash(`Pruebas internas terminadas: ${passedCount}/${res.length} correctas (tu proyecto real no fue alterado).`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#34A876]/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-10 h-44 w-44 rounded-full bg-[#EAB44A]/14 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#7BE0B2]">
              <HardDrive className="h-4 w-4" />
              Actualización 4 · Protección, copias y recuperación segura
            </span>
            <div className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold ${autosaveMeta.className}`}>
              {autosaveStatus === 'guardando' ? (
                <RefreshCw className="h-3.5 w-3.5 animate-spin" />
              ) : autosaveStatus === 'error' ? (
                <AlertTriangle className="h-3.5 w-3.5" />
              ) : (
                <CheckCircle2 className="h-3.5 w-3.5" />
              )}
              <span>Autoguardado: {autosaveMeta.label}</span>
              <span className="font-mono-num opacity-85">· {formatDateTime(lastAutosaveAt || project.lastAutosaveAt || project.updatedAt)}</span>
            </div>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO RECOVERY SYSTEM
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Protege «{project.title}» y sus {project.frames.length} cuadros con autoguardado local
            ({idbOk ? 'localStorage + IndexedDB' : 'localStorage'}), copias con nombre y fecha,
            restauración con confirmación obligatoria, registro de errores conectado a Aprendizaje
            NEXO y reintentos seguros sin duplicar cuadros.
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
              onClick={() => onNavigate('conexiones')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <GitBranch className="h-3.5 w-3.5 text-[#7BE0B2]" />
              SCENE CONNECTOR
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calidad')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#F7CC6B]" />
              QUALITY LAB
            </button>
            <button
              type="button"
              onClick={() => onNavigate('aprendizaje')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#93C5FD]" />
              Aprendizaje NEXO
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exportar')}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5 text-[#F7CC6B]" />
              EXPORT MASTER
            </button>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Autoguardado local</p>
          <p className={`mt-1 text-lg font-bold ${autosaveStatus === 'error' ? 'text-[#FCA5A5]' : autosaveStatus === 'guardando' ? 'text-[#F7CC6B]' : 'text-[#7BE0B2]'}`}>
            {autosaveMeta.label}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7E88AD]">Sin claves ni pagos</p>
        </div>
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Copias guardadas</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#F7CC6B]">{snapshots.length}</p>
          <p className="mt-0.5 text-[11px] text-[#7E88AD]">{project.frames.length} cuadros activos</p>
        </div>
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Errores registrados</p>
          <p className={`font-mono-num mt-1 text-2xl font-bold ${pendingErrorsCount > 0 ? 'text-[#FCA5A5]' : 'text-[#7BE0B2]'}`}>
            {errors.length}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7E88AD]">{pendingErrorsCount} pendiente(s)</p>
        </div>
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Salud de datos</p>
          <p className={`mt-1 text-lg font-bold ${integrity.healthy ? 'text-[#7BE0B2]' : 'text-[#FCA5A5]'}`}>
            {integrity.healthy ? 'Datos sanos' : `${integrity.issues.length} alerta(s)`}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7E88AD]">IndexedDB: {idbOk ? 'activo' : 'local'}</p>
        </div>
      </div>

      {notice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 p-3.5 text-sm text-[#D7F5E8]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
            <X className="h-4 w-4 text-[#7BE0B2]" />
          </button>
        </div>
      )}

      {errorNotice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#E05263]/50 bg-[#E05263]/16 p-3.5 text-sm text-[#FECACA]">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" />
          <span className="flex-1">{errorNotice}</span>
          <button type="button" onClick={() => setErrorNotice(null)} aria-label="Cerrar error">
            <X className="h-4 w-4 text-[#FCA5A5]" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {(
          [
            { id: 'respaldos', label: `Copias (${snapshots.length})`, icon: Save },
            { id: 'errores', label: `Errores (${errors.length})`, icon: ShieldAlert },
            { id: 'integridad', label: integrity.healthy ? 'Salud OK' : `Salud (${integrity.issues.length})`, icon: Wrench },
            { id: 'pruebas', label: 'Pruebas internas', icon: FlaskConical },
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

      {/* TAB 1: COPIAS Y RESTAURACIÓN */}
      {tab === 'respaldos' && (
        <div className="space-y-5">
          {/* Create Backup + Export/Import JSON */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-semibold text-white">
                  Crear copia de seguridad y respaldo JSON
                </h2>
                <p className="mt-1 text-xs text-[#9EA7C2]">
                  Guarda una versión con nombre y fecha dentro del dispositivo, o exporta/importa un archivo JSON local sin claves ni pagos.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="btn-violet inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
                >
                  <Download className="h-4 w-4 text-[#F7CC6B]" />
                  Exportar respaldo JSON
                </button>
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".json,application/json"
                  className="hidden"
                  onChange={handleImportFileChange}
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  className="btn-violet inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
                >
                  <Upload className="h-4 w-4 text-[#7BE0B2]" />
                  Importar respaldo JSON
                </button>
              </div>
            </div>

            <form onSubmit={handleCreateBackup} className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                value={backupName}
                onChange={(e) => setBackupName(e.target.value)}
                placeholder="Nombre (ej: Antes de editar Episodio 1)"
                className="min-h-[46px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white placeholder-[#7E88AD]"
              />
              <input
                type="text"
                value={backupReason}
                onChange={(e) => setBackupReason(e.target.value)}
                placeholder="Motivo o nota corta (opcional)"
                className="min-h-[46px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white placeholder-[#7E88AD]"
              />
              <button
                type="submit"
                className="btn-gold inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
              >
                <Save className="h-4 w-4" />
                Crear copia ahora
              </button>
            </form>
          </section>

          {/* Backups List */}
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <h2 className="font-display text-xl font-semibold text-white">
              Copias guardadas ({snapshots.length})
            </h2>
            {snapshots.length === 0 ? (
              <div className="rounded-xl border border-violet-300/[0.15] bg-[#080B18]/70 p-6 text-center text-sm text-[#9EA7C2]">
                Todavía no has creado una copia manual. Pulsa «Crear copia ahora» para proteger los {project.frames.length} cuadros actuales.
              </div>
            ) : (
              <div className="space-y-3">
                {snapshots.map((snap) => (
                  <div
                    key={snap.id}
                    className="flex flex-col gap-3 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="font-semibold text-white break-words">{snap.label}</p>
                      <p className="text-xs text-[#AEB7D1]">{snap.reason}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-[#9EA7C2]">
                        <span className="inline-flex items-center gap-1 font-mono-num">
                          <Clock className="h-3.5 w-3.5 text-[#F7CC6B]" />
                          {formatDateTime(snap.createdAt)}
                        </span>
                        <span className="font-mono-num text-[#7BE0B2]">
                          {snap.frameCount} cuadros · {snap.chapterCount} cap. · {snap.characterCount} pers.
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setPendingRestore({ snapshot: snap, section: 'completo' })}
                        className="btn-gold inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        Restaurar proyecto
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingRestore({ snapshot: snap, section: 'cuadros' })}
                        className="btn-violet inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                      >
                        Solo una parte
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Activity Log */}
          {log.length > 0 && (
            <section className="cinema-card space-y-3 rounded-2xl p-5 sm:p-6">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#C4B5FD]">
                <History className="h-4 w-4" />
                Historial de recuperación
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                {log.map((item) => (
                  <div
                    key={item.id}
                    className="rounded-xl border border-violet-300/[0.12] bg-[#080B18]/65 px-3.5 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#F7CC6B]">{item.action}</span>
                      <span className="font-mono-num text-[11px] text-[#7E88AD]">
                        {formatDateTime(item.date)}
                      </span>
                    </div>
                    <p className="mt-1 text-[#C4CCE2]">{item.detail}</p>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      {/* TAB 2: ERRORES Y REINTENTO SEGURO */}
      {tab === 'errores' && (
        <div className="space-y-5">
          <section className="cinema-card flex flex-wrap items-center justify-between gap-3 rounded-2xl p-5 sm:p-6">
            <div className="max-w-2xl">
              <h2 className="font-display text-xl font-semibold text-white">
                Registro de errores y reintento idempotente
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#AEB7D1]">
                Cada error guarda causa, módulo afectado y crea una lección conectada con
                Aprendizaje NEXO y Memoria. Al reintentar, el sistema nunca duplica cuadros ni borra
                datos existentes.
              </p>
            </div>
            <button
              type="button"
              onClick={handleSimulateError}
              className="btn-violet inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
            >
              <AlertTriangle className="h-4 w-4 text-[#F7CC6B]" />
              Simular error de prueba
            </button>
          </section>

          {errors.length === 0 ? (
            <div className="cinema-card rounded-2xl p-8 text-center text-sm text-[#7BE0B2]">
              No hay errores registrados en este proyecto. Todo funciona con normalidad.
            </div>
          ) : (
            <div className="space-y-3">
              {errors.map((err) => (
                <div
                  key={err.id}
                  className="cinema-card space-y-3 rounded-2xl p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${SEVERITY_BADGE[err.severity] || SEVERITY_BADGE.media}`}>
                          {err.module}
                        </span>
                        {err.simulated && (
                          <span className="rounded-lg border border-violet-300/35 bg-violet-500/16 px-2 py-0.5 text-[11px] font-semibold text-[#DDD6FE]">
                            Simulado
                          </span>
                        )}
                        <span
                          className={`rounded-lg border px-2 py-0.5 text-[11px] font-semibold ${
                            err.status === 'reintentado_ok' || err.status === 'resuelto'
                              ? 'border-[#34A876]/45 bg-[#34A876]/14 text-[#7BE0B2]'
                              : 'border-[#EAB44A]/45 bg-[#EAB44A]/14 text-[#FDE6A8]'
                          }`}
                        >
                          {err.status === 'reintentado_ok'
                            ? `Reintentado OK (${err.retryCount}x)`
                            : err.status === 'resuelto'
                              ? 'Resuelto'
                              : 'Pendiente'}
                        </span>
                      </div>
                      <h3 className="font-semibold text-white">{err.operation}</h3>
                    </div>
                    <span className="font-mono-num text-[11px] text-[#7E88AD]">
                      {formatDateTime(err.timestamp)}
                    </span>
                  </div>

                  <div className="grid gap-2.5 sm:grid-cols-2 text-xs">
                    <div className="rounded-xl border border-white/[0.08] bg-[#080B18]/75 p-3">
                      <p className="font-semibold text-[#FCA5A5]">Causa</p>
                      <p className="mt-1 text-[#C4CCE2]">{err.cause}</p>
                    </div>
                    <div className="rounded-xl border border-[#34A876]/25 bg-[#0A1814]/65 p-3">
                      <p className="font-semibold text-[#7BE0B2]">Lección aprendida (Aprendizaje NEXO / Memoria)</p>
                      <p className="mt-1 text-[#D7F5E8]">{err.lessonLearned}</p>
                    </div>
                  </div>

                  {err.lastRetryMessage && (
                    <p className="rounded-xl border border-sky-300/30 bg-sky-500/12 px-3 py-2 text-xs text-[#BAE6FD]">
                      {err.lastRetryMessage}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => handleRetryError(err.id)}
                      className="btn-gold inline-flex min-h-[42px] items-center gap-2 rounded-xl px-4 text-xs font-semibold"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      Reintentar sin duplicar
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('aprendizaje')}
                      className="btn-violet inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                    >
                      <GraduationCap className="h-3.5 w-3.5 text-[#93C5FD]" />
                      Ver en Aprendizaje NEXO
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DETECCIÓN DE INTEGRIDAD Y REPARACIÓN */}
      {tab === 'integridad' && (
        <div className="space-y-5">
          <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="max-w-2xl">
                <h2 className="font-display text-xl font-semibold text-white">
                  Detección de datos dañados o incompletos
                </h2>
                <p className="mt-1 text-sm text-[#AEB7D1]">{integrity.summary}</p>
              </div>
              <button
                type="button"
                disabled={integrity.healthy}
                onClick={() => setPendingRepairConfirm(true)}
                className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-xs font-semibold disabled:opacity-40"
              >
                <Wrench className="h-4 w-4" />
                Reparar desde copia buena
              </button>
            </div>

            {latestGoodSnap && (
              <p className="text-xs text-[#9EA7C2]">
                Última copia buena disponible:{' '}
                <strong className="text-[#F7CC6B]">{latestGoodSnap.label}</strong> ({latestGoodSnap.frameCount} cuadros ·{' '}
                {formatDateTime(latestGoodSnap.createdAt)}).
              </p>
            )}

            {integrity.healthy ? (
              <div className="flex items-center gap-3 rounded-xl border border-[#34A876]/40 bg-[#34A876]/12 p-4 text-sm text-[#D7F5E8]">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-[#7BE0B2]" />
                <span>
                  Todos los cuadros, personajes, duraciones y enlaces de «{project.title}» están completos y sin duplicados.
                </span>
              </div>
            ) : (
              <div className="space-y-2.5">
                {integrity.issues.map((iss) => (
                  <div
                    key={iss.id}
                    className={`rounded-xl border p-4 text-xs ${SEVERITY_BADGE[iss.severity]}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-sm">{iss.title}</span>
                      <span className="uppercase font-semibold">{iss.severity}</span>
                    </div>
                    <p className="mt-1 opacity-95">{iss.detail}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {/* TAB 4: PRUEBAS INTERNAS VISIBLES */}
      {tab === 'pruebas' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="max-w-2xl">
              <h2 className="font-display text-xl font-semibold text-white">
                Pruebas internas de NEXO RECOVERY SYSTEM
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-[#AEB7D1]">
                Se ejecutan sobre una copia aislada en memoria: nunca alteran ni borran «{project.title}» ni sus {project.frames.length} cuadros reales.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunSelfTests}
              className="btn-gold inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold"
            >
              <FlaskConical className="h-4 w-4" />
              Ejecutar las 4 pruebas
            </button>
          </div>

          {!selfTests ? (
            <div className="rounded-xl border border-violet-300/[0.15] bg-[#080B18]/70 p-6 text-center text-sm text-[#9EA7C2]">
              Pulsa «Ejecutar las 4 pruebas» para verificar: crear copia, simular error, reintentar sin duplicar y restaurar en modo seguro.
            </div>
          ) : (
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

      {/* CONFIRMATION MODAL: RESTORE */}
      {pendingRestore && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPendingRestore(null)}
        >
          <div
            className="cinema-card w-full max-w-lg space-y-4 rounded-2xl border border-[#EAB44A]/50 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold text-[#F7CC6B]">Confirmación obligatoria</p>
                <h3 className="mt-1 font-display text-xl font-bold text-white">
                  Restaurar desde «{pendingRestore.snapshot.label}»
                </h3>
              </div>
              <button
                type="button"
                aria-label="Cancelar"
                onClick={() => setPendingRestore(null)}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/[0.08] text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-[#C4CCE2]">
              No se sobrescribirá nada sin aviso. Antes de restaurar, NEXO guardará
              automáticamente una copia de seguridad de tu estado actual ({project.frames.length} cuadros).
            </p>

            <label className="block space-y-1.5 text-xs">
              <span className="font-semibold text-[#F7CC6B]">¿Qué deseas restaurar?</span>
              <select
                value={pendingRestore.section}
                onChange={(e) =>
                  setPendingRestore({
                    ...pendingRestore,
                    section: e.target.value as RecoveryRestoreSection,
                  })
                }
                className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white"
              >
                {SECTION_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id} className="bg-[#080B18]">
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setPendingRestore(null)}
                className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmRestore}
                className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
              >
                <RotateCcw className="h-4 w-4" />
                Confirmar restauración segura
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: REPAIR */}
      {pendingRepairConfirm && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPendingRepairConfirm(false)}
        >
          <div
            className="cinema-card w-full max-w-md space-y-4 rounded-2xl border border-[#EAB44A]/50 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold text-white">
              Confirmar reparación segura
            </h3>
            <p className="text-xs leading-relaxed text-[#C4CCE2]">
              Se creará primero una copia automática de tu estado actual. Luego se repararán{' '}
              <strong>{integrity.issues.length}</strong> problema(s) de integridad sin borrar cuadros válidos.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingRepairConfirm(false)}
                className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleConfirmRepair}
                className="btn-gold min-h-[44px] rounded-xl px-5 text-xs font-semibold"
              >
                Reparar ahora
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CONFIRMATION MODAL: IMPORT JSON */}
      {pendingImport && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPendingImport(null)}
        >
          <div
            className="cinema-card w-full max-w-lg space-y-4 rounded-2xl border border-[#34A876]/50 p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="font-display text-xl font-bold text-white">
              Respaldo JSON listo para importar
            </h3>
            <div className="rounded-xl border border-violet-300/[0.18] bg-[#080B18]/80 p-3.5 text-xs space-y-1">
              <p className="font-semibold text-white">{pendingImport.project.title}</p>
              <p className="text-[#AEB7D1]">
                {pendingImport.project.frames.length} cuadros · {pendingImport.project.characters.length} personajes ·{' '}
                {pendingImport.project.chapters.length} capítulos
              </p>
              <p className={pendingImport.integrity.healthy ? 'text-[#7BE0B2]' : 'text-[#FDE6A8]'}>
                {pendingImport.integrity.summary}
              </p>
            </div>
            <div className="flex flex-wrap justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPendingImport(null)}
                className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-semibold"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleApplyImportAsNew}
                className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-semibold"
              >
                Abrir como proyecto nuevo
              </button>
              <button
                type="button"
                onClick={handleApplyImportReplaceActive}
                className="btn-gold min-h-[44px] rounded-xl px-4 text-xs font-semibold"
              >
                Restaurar aquí (con copia previa)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
