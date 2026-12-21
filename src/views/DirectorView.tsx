import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  BookMarked,
  CheckCircle2,
  GraduationCap,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import {
  DirectorMessage,
  FormatId,
  LearnedLesson,
  NEXO_HONESTY_NOTE,
  NavSection,
  NexoProject,
} from '../types';
import {
  DIRECTOR_QUICK_COMMANDS,
  DirectorPlanPreview,
  executeDirectorCommand,
  planDirectorCommand,
} from '../lib/directorEngine';
import { inferLessonRuleType, isFeatureEnabled } from '../data/learningDefaults';
import { uid } from '../lib/storyGenerator';
import { useSpeechInput } from '../hooks/useSpeechInput';

interface DirectorViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection, format?: FormatId) => void;
}

const SECTION_LABELS: Record<NavSection, string> = {
  inicio: 'NexoVerse Universe',
  crear: 'Crear historia',
  universo: 'Universo',
  world: 'NEXO WORLD ENGINE',
  compiler: 'NEXO STORY COMPILER',
  memoria: 'Memoria del Universo',
  personajes: 'Personajes',
  consistencia: 'NEXO CHARACTER CONSISTENCY',
  historia: 'Capítulos',
  formatos: 'Formatos',
  lienzo: 'NEXO INFINITY',
  efectos: 'Biblioteca de Efectos',
  accion: 'NEXO ACTION DIRECTOR',
  conexiones: 'NEXO SCENE CONNECTOR',
  mind: 'NEXO MIND',
  aprendizaje: 'Aprendizaje NEXO',
  ensenar: 'Enséñale a NEXO',
  actualizaciones: 'Actualizaciones',
  calidad: 'NEXO QUALITY LAB',
  recovery: 'NEXO RECOVERY SYSTEM',
  biblia: 'NEXO PRODUCTION BIBLE',
  flow: 'NEXO FLOW',
  cinema: 'NEXO CINEMA',
  screening: 'NEXO VIRTUAL SCREENING LAB',
  audio: 'NEXO AUDIO DIRECTOR',
  modelos: 'MODEL BRIDGE',
  recursos: 'Recursos y Versiones',
  reparacion: 'NEXO REPAIR',
  open_studio: 'OPEN STUDIO',
  produccion: 'NEXO PRODUCTION MANAGER',
  publicar: 'Publicar',
  exportar: 'NEXO EXPORT MASTER',
  ayuda: 'Ayuda',
};

export function DirectorView({ project, onApplyProject, onNavigate }: DirectorViewProps) {
  const [command, setCommand] = useState('');
  const [pendingPlan, setPendingPlan] = useState<DirectorPlanPreview | null>(null);
  const [massConfirmed, setMassConfirmed] = useState(false);
  const [lastSummary, setLastSummary] = useState<string | null>(null);

  // Feedback & correction state
  const [correctingId, setCorrectingId] = useState<string | null>(null);
  const [mistakeText, setMistakeText] = useState('');
  const [correctionText, setCorrectionText] = useState('');
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);

  const speech = useSpeechInput((text) => {
    setCommand((prev) => (prev ? `${prev} ${text}` : text));
  });

  const activeLessonsCount = (project.lessons || []).filter((l) => l.active).length;
  const activeTeachingsCount = (project.teachings || []).filter((t) => t.active).length;
  const showTips = isFeatureEnabled(project, 'show_director_tips');

  const preparePlan = (text: string) => {
    const clean = text.trim();
    if (!clean) return;
    setLastSummary(null);
    setFeedbackNotice(null);
    const preview = planDirectorCommand(project, clean);
    setPendingPlan(preview);
    setMassConfirmed(false);
    setCommand(clean);
  };

  const confirmAndExecute = () => {
    if (!pendingPlan || pendingPlan.ambiguous || !pendingPlan.intent) return;
    if (pendingPlan.requiresMassConfirm && !massConfirmed) return;
    const { updatedProject, message } = executeDirectorCommand(
      project,
      pendingPlan.command,
      pendingPlan.intent
    );
    onApplyProject(updatedProject);
    setLastSummary(message.summary);
    setPendingPlan(null);
    setMassConfirmed(false);
    setCommand('');
  };

  const markGood = (item: DirectorMessage) => {
    const updated: NexoProject = {
      ...project,
      updatedAt: new Date().toISOString(),
      directorHistory: project.directorHistory.map((m) =>
        m.id === item.id ? { ...m, feedback: 'good', feedbackNote: 'Aprobado por Daniel' } : m
      ),
    };
    onApplyProject(updated);
    setCorrectingId(null);
    setFeedbackNotice(`Marcaste «${item.command}» como bien hecho.`);
  };

  const openCorrection = (item: DirectorMessage) => {
    setCorrectingId(item.id);
    setMistakeText(item.feedback === 'corrected' ? '' : `Al ejecutar «${item.command}», no hizo exactamente lo esperado.`);
    setCorrectionText('');
    setFeedbackNotice(null);
  };

  const submitCorrection = (item: DirectorMessage) => {
    const cleanCorrection = correctionText.trim();
    if (!cleanCorrection) return;
    const cleanMistake = mistakeText.trim() || `Error en la orden «${item.command}»`;
    const { ruleType, triggerKeyword } = inferLessonRuleType(cleanMistake, cleanCorrection);
    const now = new Date().toISOString();

    const newLesson: LearnedLesson = {
      id: uid('lesson'),
      createdAt: now,
      originalCommand: item.command,
      mistake: cleanMistake,
      correction: cleanCorrection,
      ruleType,
      triggerKeyword,
      active: true,
    };

    const updated: NexoProject = {
      ...project,
      updatedAt: now,
      lessons: [newLesson, ...(project.lessons || [])],
      memory: [
        {
          id: uid('mem'),
          category: 'decision',
          title: `Lección aprendida: ${cleanCorrection.slice(0, 60)}`,
          detail: `Corrección de NEXO MIND sobre «${item.command}». Error: ${cleanMistake}. Regla correcta: ${cleanCorrection}`,
          source: 'Aprendizaje NEXO',
        },
        ...(project.memory || []),
      ],
      directorHistory: project.directorHistory.map((m) =>
        m.id === item.id ? { ...m, feedback: 'corrected', feedbackNote: cleanCorrection } : m
      ),
    };

    onApplyProject(updated);
    setCorrectingId(null);
    setMistakeText('');
    setCorrectionText('');
    setFeedbackNotice('¡Lección guardada en Aprendizaje NEXO y Memoria del Universo! Se revisará en futuras órdenes.');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      {/* Futuristic Command Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 left-12 h-40 w-40 rounded-full bg-[#EAB44A]/15 blur-3xl"
        />
        <div className="relative space-y-2.5">
          <p className="text-xs font-medium text-[#C4B5FD]">
            Centro de comando · Inteligencia creativa interna
          </p>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO MIND
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
            Pídele cualquier tarea en español simple: primero revisa tus lecciones y gustos, te
            muestra el plan exacto y solo ejecuta cambios en «{project.title}» cuando tú confirmas.
          </p>

          {/* Honesty Notice */}
          <div className="flex items-start gap-2.5 rounded-xl border border-violet-300/[0.18] bg-[#080B18]/75 px-3.5 py-2.5 text-xs text-[#C4CCE2]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C4B5FD]" />
            <span>{NEXO_HONESTY_NOTE}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-xs text-[#C4CCE2]">
            <span>
              <span className="font-mono-num font-semibold text-[#F7CC6B]">{project.frames.length}</span> cuadros listos
            </span>
            <span aria-hidden="true" className="text-violet-300/40">·</span>
            <span>
              <span className="font-mono-num font-semibold text-[#C4B5FD]">{project.characters.length}</span> personajes
            </span>
            <span aria-hidden="true" className="text-violet-300/40">·</span>
            <span>
              <span className="font-mono-num font-semibold text-[#7BE0B2]">{project.directorHistory.length}</span> planes ejecutados
            </span>
          </div>
        </div>
      </div>

      {/* Active Learning & Preferences Bar */}
      {showTips && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-300/[0.18] bg-[#0D1124]/85 px-4 py-3 sm:px-5">
          <p className="text-xs text-[#D6DDF0]">
            Aplicando{' '}
            <span className="font-mono-num font-semibold text-[#F7CC6B]">{activeLessonsCount}</span>{' '}
            lección{activeLessonsCount === 1 ? '' : 'es'} aprendida{activeLessonsCount === 1 ? '' : 's'} y{' '}
            <span className="font-mono-num font-semibold text-[#C4B5FD]">{activeTeachingsCount}</span>{' '}
            gusto{activeTeachingsCount === 1 ? '' : 's'} enseñado{activeTeachingsCount === 1 ? '' : 's'} en este proyecto.
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onNavigate('aprendizaje')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <GraduationCap className="h-3.5 w-3.5 text-[#F7CC6B]" />
              Aprendizaje NEXO
            </button>
            <button
              type="button"
              onClick={() => onNavigate('ensenar')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <BookMarked className="h-3.5 w-3.5 text-[#C4B5FD]" />
              Enséñale a NEXO
            </button>
          </div>
        </div>
      )}

      {/* Command Composer */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          preparePlan(command);
        }}
        className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <label htmlFor="mind-input" className="font-display text-base font-semibold text-white">
            ¿Qué quieres que planifique NEXO MIND?
          </label>
          <span className="hidden text-xs text-[#C4B5FD] sm:inline">Voz o texto</span>
        </div>

        <textarea
          id="mind-input"
          rows={3}
          value={command}
          onChange={(e) => {
            setCommand(e.target.value);
            if (pendingPlan) setPendingPlan(null);
          }}
          placeholder="Ejemplo: ponle música triste a todos los cuadros, quita los subtítulos, cambia la voz a grave, créame 20 cuadros de esta escena..."
          className="w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-4 text-base text-white placeholder:text-[#7480A1] transition-colors focus:border-[#EAB44A]/70 focus:outline-none"
        />

        <div className="luminous-line h-[2px] w-full rounded-full opacity-55" aria-hidden="true" />

        {speech.errorMsg && <p className="text-xs text-[#F7CC6B]">{speech.errorMsg}</p>}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!command.trim()}
            className="btn-gold flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:opacity-40"
          >
            <Send className="h-4 w-4" />
            Ver plan antes de ejecutar
          </button>
          <button
            type="button"
            onClick={speech.toggle}
            className={`flex min-h-[48px] items-center gap-2 rounded-xl border px-4 text-sm font-medium transition-all active:scale-95 ${
              speech.isListening
                ? 'border-[#E05263] bg-[#E05263]/18 text-[#FCA5A5]'
                : 'btn-violet'
            }`}
          >
            {speech.isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-[#F7CC6B]" />}
            {speech.isListening ? 'Detener voz' : 'Dictar orden'}
          </button>
        </div>

        {/* Plan Preview & Self-Review Card */}
        {pendingPlan && (
          <div
            className={`space-y-4 rounded-xl border p-4 sm:p-5 ${
              pendingPlan.ambiguous || pendingPlan.selfReviewConflict
                ? 'border-[#EAB44A]/55 bg-[#1B160B]/70'
                : 'border-violet-300/[0.3] bg-[#080B18]/90'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  {pendingPlan.ambiguous ? (
                    <AlertCircle className="h-4 w-4 shrink-0 text-[#F7CC6B]" />
                  ) : pendingPlan.selfReviewConflict ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#F7CC6B]" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-[#C4B5FD]" />
                  )}
                  <h3 className="font-display text-base font-semibold text-white">
                    {pendingPlan.title}
                  </h3>
                </div>
                <p className="text-xs text-[#AEB7D1]">Orden: «{pendingPlan.command}»</p>
              </div>
              <button
                type="button"
                aria-label="Cerrar plan"
                onClick={() => setPendingPlan(null)}
                className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-white/[0.12] text-[#C4CCE2] hover:bg-white/[0.08]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <div className="rounded-lg border border-violet-300/[0.14] bg-[#0F1224] px-3.5 py-2.5">
                <p className="text-[11px] text-[#9EA7C2]">Campo(s) que cambiarán</p>
                <p className="mt-0.5 text-sm font-medium text-white">{pendingPlan.fieldLabel}</p>
              </div>
              <div className="rounded-lg border border-violet-300/[0.14] bg-[#0F1224] px-3.5 py-2.5">
                <p className="text-[11px] text-[#9EA7C2]">Nuevo valor</p>
                <p className="mt-0.5 text-sm font-medium text-[#F7CC6B]">{pendingPlan.valueLabel}</p>
              </div>
              <div className="rounded-lg border border-violet-300/[0.14] bg-[#0F1224] px-3.5 py-2.5">
                <p className="text-[11px] text-[#9EA7C2]">Cuadros afectados</p>
                <p className="mt-0.5 text-sm font-medium text-white">{pendingPlan.frameScope}</p>
              </div>
              <div className="rounded-lg border border-violet-300/[0.14] bg-[#0F1224] px-3.5 py-2.5">
                <p className="text-[11px] text-[#9EA7C2]">Cuadros nuevos por agregar</p>
                <p
                  className={`mt-0.5 font-mono-num text-sm font-semibold ${
                    pendingPlan.framesAdded === 0 ? 'text-[#7BE0B2]' : 'text-[#F7CC6B]'
                  }`}
                >
                  {pendingPlan.framesAdded === 0
                    ? '0 (no se agregarán cuadros)'
                    : `+${pendingPlan.framesAdded} cuadro${pendingPlan.framesAdded === 1 ? '' : 's'}`}
                </p>
              </div>
            </div>

            {/* COMMAND ROUTER Classification */}
            <div className="rounded-xl border border-sky-300/[0.25] bg-[#0B1426]/80 p-3.5 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#93C5FD]">
                  COMMAND ROUTER · Módulo destino
                </span>
                <span className="font-medium text-[#F7CC6B]">
                  {pendingPlan.moduleLabel || 'Por clasificar'}
                </span>
              </div>
              <p className="text-[#CBD5E1]">
                <span className="font-semibold text-[#7BE0B2]">Qué NO cambiará:</span>{' '}
                {pendingPlan.whatWillNotChange || 'Ningún otro módulo fuera de la orden.'}
              </p>
            </div>

            {/* Auto-revisión antes de ejecutar */}
            {pendingPlan.selfReviewNotes && pendingPlan.selfReviewNotes.length > 0 && (
              <div
                className={`space-y-2 rounded-xl border p-3.5 ${
                  pendingPlan.selfReviewConflict
                    ? 'border-[#EAB44A]/55 bg-[#2A1E0A]/75 text-[#FDE6A8]'
                    : 'border-[#34A876]/35 bg-[#0D211B]/65 text-[#D7F5E8]'
                }`}
              >
                <div className="flex items-center gap-2 text-xs font-semibold">
                  {pendingPlan.selfReviewConflict ? (
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#F7CC6B]" />
                  ) : (
                    <ShieldCheck className="h-4 w-4 shrink-0 text-[#7BE0B2]" />
                  )}
                  <span>
                    {pendingPlan.selfReviewConflict
                      ? 'Auto-revisión: encontré un choque con tus lecciones o gustos'
                      : 'Auto-revisión antes de ejecutar'}
                  </span>
                </div>
                <ul className="space-y-1 text-xs leading-relaxed list-disc list-inside">
                  {pendingPlan.selfReviewNotes.map((note, idx) => (
                    <li key={idx}>{note}</li>
                  ))}
                </ul>
              </div>
            )}

            <div className="space-y-1.5">
              <p className="text-xs font-medium text-[#C4B5FD]">Pasos del plan</p>
              <ul className="space-y-1 text-xs text-[#D6DDF0] list-disc list-inside">
                {pendingPlan.steps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ul>
            </div>

            {pendingPlan.ambiguous ? (
              <div className="space-y-3 border-t border-white/[0.1] pt-3">
                <p className="text-sm font-medium text-[#FBE1A0]">{pendingPlan.question}</p>
                {pendingPlan.suggestedOptions && pendingPlan.suggestedOptions.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {pendingPlan.suggestedOptions.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => preparePlan(opt)}
                        className="btn-violet min-h-[42px] rounded-xl px-4 text-xs font-semibold"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3 border-t border-white/[0.1] pt-3">
                {pendingPlan.requiresMassConfirm && (
                  <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-[#EAB44A]/45 bg-[#2A1E0A]/65 p-3 text-xs text-[#FDE6A8]">
                    <input
                      type="checkbox"
                      checked={massConfirmed}
                      onChange={(e) => setMassConfirmed(e.target.checked)}
                      className="mt-0.5 h-4 w-4 accent-[#EAB44A]"
                    />
                    <span>
                      <strong className="font-semibold">Confirmación de operación masiva:</strong>{' '}
                      {pendingPlan.massConfirmReason} Confirmo que deseo aplicar este cambio.
                    </span>
                  </label>
                )}
                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    disabled={Boolean(pendingPlan.requiresMassConfirm && !massConfirmed)}
                    onClick={confirmAndExecute}
                    className="btn-gold flex min-h-[46px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:opacity-40"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    {pendingPlan.selfReviewConflict ? 'Ejecutar de todos modos' : 'Confirmar y ejecutar'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setPendingPlan(null);
                      setMassConfirmed(false);
                    }}
                    className="btn-violet min-h-[46px] rounded-xl px-4 text-sm font-medium"
                  >
                    Cancelar
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {lastSummary && (
          <div className="rounded-xl border border-[#34A876]/40 bg-[#34A876]/12 p-4 text-sm text-[#D7F5E8]">
            {lastSummary}
          </div>
        )}

        {feedbackNotice && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-300/[0.25] bg-violet-500/12 p-4 text-xs text-[#E4DCFF]">
            <span>{feedbackNotice}</span>
            <button
              type="button"
              onClick={() => onNavigate('aprendizaje')}
              className="font-semibold text-[#F7CC6B] underline underline-offset-2"
            >
              Ver lecciones
            </button>
          </div>
        )}
      </form>

      {/* Quick Tap Command Tiles */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-display text-lg font-semibold text-white">Órdenes rápidas de un toque</h2>
          <span className="text-xs text-[#9EA7C2]">Muestra el plan antes de ejecutar</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {DIRECTOR_QUICK_COMMANDS.map((cmd) => (
            <button
              key={cmd}
              type="button"
              onClick={() => preparePlan(cmd)}
              className="cinema-card cinema-card-interactive flex min-h-[52px] items-center justify-between gap-3 rounded-xl px-4 py-3.5 text-left text-sm font-medium text-[#ECEFF6]"
            >
              <span>{cmd}</span>
              <ArrowRight className="h-4 w-4 shrink-0 text-[#F7CC6B]" />
            </button>
          ))}
        </div>
      </section>

      {/* Execution History with Plans & Feedback Buttons */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-xl font-semibold text-white">
            Planes ejecutados y aprendizaje
          </h2>
          <span className="text-xs text-[#9EA7C2]">
            Usa «Bien hecho» o «Corregir» para enseñarle
          </span>
        </div>
        <div className="space-y-4">
          {project.directorHistory.map((item) => {
            const isCorrecting = correctingId === item.id;
            return (
              <article
                key={item.id}
                className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9EA7C2]">
                  <span className="font-semibold text-[#F7CC6B]">NEXO MIND</span>
                  <div className="flex items-center gap-2.5">
                    {item.feedback === 'good' && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#34A876]/40 bg-[#34A876]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#7BE0B2]">
                        <ThumbsUp className="h-3 w-3" />
                        Bien hecho
                      </span>
                    )}
                    {item.feedback === 'corrected' && (
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#EAB44A]/45 bg-[#EAB44A]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#F7CC6B]">
                        <GraduationCap className="h-3 w-3" />
                        Corregido y aprendido
                      </span>
                    )}
                    <span className="font-mono-num text-[#C4B5FD]">
                      {new Date(item.timestamp).toLocaleString('es-ES', {
                        hour: '2-digit',
                        minute: '2-digit',
                        day: '2-digit',
                        month: 'short',
                      })}
                    </span>
                  </div>
                </div>

                <p className="font-display text-base font-semibold text-white">«{item.command}»</p>

                {item.plan && item.plan.length > 0 && (
                  <div className="rounded-xl border border-violet-300/[0.14] bg-[#080B18]/85 p-4">
                    <p className="mb-2.5 text-xs font-medium text-[#C4B5FD]">Plan de pasos ejecutado</p>
                    <ul className="space-y-1.5 text-xs text-[#D6DDF0]">
                      {item.plan.map((step, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#7BE0B2]" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <p className="text-sm leading-relaxed text-[#C4CCE2]">{item.summary}</p>
                {item.metrics && (
                  <div className="rounded-xl border border-emerald-300/[0.2] bg-[#091817]/70 p-3.5 text-xs space-y-1.5">
                    <p className="font-semibold text-[#7BE0B2]">
                      Comprobación real después de ejecutar · {item.metrics.moduleLabel}
                    </p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 font-mono-num text-[#E2E8F0]">
                      <span>Cuadros: {item.metrics.beforeFrames} → {item.metrics.afterFrames}</span>
                      <span>Personajes: {item.metrics.beforeCharacters} → {item.metrics.afterCharacters}</span>
                      <span>Capítulos: {item.metrics.beforeChapters} → {item.metrics.afterChapters}</span>
                      <span>Memoria: {item.metrics.beforeMemory} → {item.metrics.afterMemory}</span>
                    </div>
                  </div>
                )}
                <ul className="space-y-1 text-xs text-[#9EA7C2] list-disc list-inside">
                  {item.actions.map((act, idx) => (
                    <li key={idx}>{act}</li>
                  ))}
                </ul>

                {item.feedback === 'corrected' && item.feedbackNote && (
                  <div className="rounded-xl border border-[#EAB44A]/35 bg-[#1B160B]/60 px-3.5 py-2.5 text-xs text-[#FBE1A0]">
                    <span className="font-semibold">Lección guardada:</span> {item.feedbackNote}
                  </div>
                )}

                {/* Feedback buttons + navigate action */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-violet-300/[0.1] pt-3.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => markGood(item)}
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-all active:scale-95 ${
                        item.feedback === 'good'
                          ? 'border-[#34A876]/60 bg-[#34A876]/22 text-[#7BE0B2]'
                          : 'border-white/[0.12] bg-[#0B0E1E] text-[#D6DDF0] hover:border-[#34A876]/50 hover:text-[#7BE0B2]'
                      }`}
                    >
                      <ThumbsUp className="h-3.5 w-3.5" />
                      Bien hecho
                    </button>
                    <button
                      type="button"
                      onClick={() => (isCorrecting ? setCorrectingId(null) : openCorrection(item))}
                      className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-all active:scale-95 ${
                        isCorrecting || item.feedback === 'corrected'
                          ? 'border-[#EAB44A]/60 bg-[#EAB44A]/18 text-[#F7CC6B]'
                          : 'border-white/[0.12] bg-[#0B0E1E] text-[#D6DDF0] hover:border-[#EAB44A]/50 hover:text-[#F7CC6B]'
                      }`}
                    >
                      <ThumbsDown className="h-3.5 w-3.5" />
                      Corregir
                    </button>
                  </div>

                  {item.targetSection && (
                    <button
                      type="button"
                      onClick={() => onNavigate(item.targetSection!, item.targetFormat)}
                      className="btn-violet inline-flex min-h-[42px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                    >
                      Abrir {SECTION_LABELS[item.targetSection]}
                      <ArrowRight className="h-3.5 w-3.5 text-[#F7CC6B]" />
                    </button>
                  )}
                </div>

                {/* Inline Correction Form */}
                {isCorrecting && (
                  <div className="space-y-3 rounded-xl border border-[#EAB44A]/45 bg-[#080B18]/95 p-4">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-[#F7CC6B]">
                        ¿Qué estuvo mal y cómo debe hacerlo NEXO?
                      </p>
                      <button
                        type="button"
                        aria-label="Cerrar corrección"
                        onClick={() => setCorrectingId(null)}
                        className="flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-white/[0.12] text-[#C4CCE2]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#AEB7D1]">¿Qué error cometió?</label>
                      <input
                        type="text"
                        value={mistakeText}
                        onChange={(e) => setMistakeText(e.target.value)}
                        placeholder="Ej: Agregó cuadros cuando solo pedí música"
                        className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#0F1224] px-3.5 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs text-[#AEB7D1]">
                        ¿Qué es lo correcto para futuras órdenes?
                      </label>
                      <textarea
                        rows={2}
                        value={correctionText}
                        onChange={(e) => setCorrectionText(e.target.value)}
                        placeholder="Ej: Cuando pida música, no agregues cuadros. Solo cambia la música."
                        className="w-full rounded-xl border border-violet-300/[0.2] bg-[#0F1224] p-3.5 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
                      />
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={!correctionText.trim()}
                        onClick={() => submitCorrection(item)}
                        className="btn-gold min-h-[44px] rounded-xl px-5 text-xs font-semibold disabled:opacity-40"
                      >
                        Guardar lección en Memoria del Universo
                      </button>
                      <button
                        type="button"
                        onClick={() => setCorrectingId(null)}
                        className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-medium"
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}

