import { useState } from 'react';
import {
  ArrowRight,
  Check,
  Edit3,
  GraduationCap,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import {
  LearnedLesson,
  LessonRuleType,
  NEXO_HONESTY_NOTE,
  NavSection,
  NexoProject,
} from '../types';
import { inferLessonRuleType } from '../data/learningDefaults';
import {
  EvolutionTestResult,
  runEvolutionRegressionTests,
} from '../lib/advancedStudio';
import { uid } from '../lib/storyGenerator';

interface LearningViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

const RULE_LABELS: Record<LessonRuleType, string> = {
  no_add_frames_on_music: 'No agregar cuadros al editar audio/subtítulos',
  always_ask_count: 'Preguntar cantidad exacta de cuadros',
  avoid_phrase: 'Evitar una palabra o estilo',
  prefer_effect: 'Preferir un estilo o efecto',
  custom: 'Regla personalizada',
};

export function LearningView({ project, onUpdateProject, onNavigate }: LearningViewProps) {
  const lessons = project.lessons || [];
  const activeCount = lessons.filter((l) => l.active).length;

  const [mistake, setMistake] = useState('');
  const [correction, setCorrection] = useState('');
  const [triggerKeyword, setTriggerKeyword] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editMistake, setEditMistake] = useState('');
  const [editCorrection, setEditCorrection] = useState('');
  const [editKeyword, setEditKeyword] = useState('');
  const [editRuleType, setEditRuleType] = useState<LessonRuleType>('custom');
  const [evoResults, setEvoResults] = useState<EvolutionTestResult[] | null>(null);

  const handleRunEvolutionTests = () => {
    const res = runEvolutionRegressionTests(project);
    setEvoResults(res);
    const passedCount = res.filter((r) => r.passed).length;
    setNotice(`NEXO EVOLUTION: ${passedCount}/${res.length} pruebas de regresión aprobadas.`);
  };

  const handleAddLesson = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCorrection = correction.trim();
    if (!cleanCorrection) return;
    const cleanMistake = mistake.trim() || 'Preferencia o corrección manual de Daniel';
    const inferred = inferLessonRuleType(cleanMistake, cleanCorrection);
    const now = new Date().toISOString();

    const newLesson: LearnedLesson = {
      id: uid('lesson'),
      createdAt: now,
      mistake: cleanMistake,
      correction: cleanCorrection,
      ruleType: inferred.ruleType,
      triggerKeyword: triggerKeyword.trim() || inferred.triggerKeyword,
      active: true,
    };

    onUpdateProject((p) => ({
      ...p,
      updatedAt: now,
      lessons: [newLesson, ...(p.lessons || [])],
      memory: [
        {
          id: uid('mem'),
          category: 'decision',
          title: `Lección aprendida: ${cleanCorrection.slice(0, 60)}`,
          detail: `Error: ${cleanMistake}. Regla correcta: ${cleanCorrection}`,
          source: 'Aprendizaje NEXO',
        },
        ...(p.memory || []),
      ],
    }));

    setMistake('');
    setCorrection('');
    setTriggerKeyword('');
    setNotice('Lección guardada en Aprendizaje NEXO y Memoria del Universo.');
  };

  const toggleLesson = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      lessons: (p.lessons || []).map((l) => (l.id === id ? { ...l, active: !l.active } : l)),
    }));
  };

  const deleteLesson = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      lessons: (p.lessons || []).filter((l) => l.id !== id),
    }));
    if (editingId === id) setEditingId(null);
    setNotice('Lección eliminada de la lista.');
  };

  const startEdit = (lesson: LearnedLesson) => {
    setEditingId(lesson.id);
    setEditMistake(lesson.mistake);
    setEditCorrection(lesson.correction);
    setEditKeyword(lesson.triggerKeyword || '');
    setEditRuleType(lesson.ruleType);
  };

  const saveEdit = () => {
    if (!editingId || !editCorrection.trim()) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      lessons: (p.lessons || []).map((l) =>
        l.id === editingId
          ? {
              ...l,
              mistake: editMistake.trim() || l.mistake,
              correction: editCorrection.trim(),
              triggerKeyword: editKeyword.trim() || undefined,
              ruleType: editRuleType,
            }
          : l
      ),
    }));
    setEditingId(null);
    setNotice('Lección actualizada correctamente.');
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#EAB44A]/15 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#F7CC6B]">
            <GraduationCap className="h-4 w-4" />
            <span>Registro de errores y correcciones</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Aprendizaje NEXO
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
            Cada vez que corriges un resultado en NEXO MIND o agregas una lección aquí, se guarda
            en Memoria del Universo y NEXO la revisa antes de ejecutar futuras órdenes en
            «{project.title}».
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-violet-300/[0.18] bg-[#080B18]/75 px-3.5 py-2.5 text-xs text-[#C4CCE2]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C4B5FD]" />
            <span>{NEXO_HONESTY_NOTE}</span>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-1 text-xs text-[#D6DDF0]">
            <span>
              <span className="font-mono-num font-semibold text-[#7BE0B2]">{activeCount}</span>{' '}
              lección{activeCount === 1 ? '' : 'es'} activa{activeCount === 1 ? '' : 's'}
            </span>
            <span>
              <span className="font-mono-num font-semibold text-[#F7CC6B]">{lessons.length}</span>{' '}
              en total
            </span>
            <button
              type="button"
              onClick={() => onNavigate('mind')}
              className="inline-flex items-center gap-1 font-semibold text-[#C4B5FD] hover:text-[#F7CC6B]"
            >
              Ir a NEXO MIND
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* NEXO EVOLUTION — Executable Regression Tests */}
      <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
              NEXO EVOLUTION
            </p>
            <h2 className="font-display text-xl font-semibold text-white">
              Pruebas de regresión de reglas aprendidas
            </h2>
            <p className="text-xs text-[#9EA7C2]">
              Comprueba en tiempo real que NEXO no repita errores ya corregidos antes de usarla en
              tu proyecto.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunEvolutionTests}
            className="btn-gold inline-flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold"
          >
            <PlayCircle className="h-4 w-4" />
            Ejecutar pruebas
          </button>
        </div>

        {evoResults && (
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {evoResults.map((t) => (
              <div
                key={t.id}
                className={`rounded-xl border p-3.5 text-xs ${
                  t.passed
                    ? 'border-[#34A876]/45 bg-[#0D211B]/65 text-[#D7F5E8]'
                    : 'border-amber-300/45 bg-amber-500/12 text-[#FDE68A]'
                }`}
              >
                <p className="font-semibold">
                  {t.passed ? 'OK · ' : 'Revisar · '}
                  {t.title}
                </p>
                <p className="mt-1 opacity-90">{t.detail}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add Manual Lesson */}
      <form onSubmit={handleAddLesson} className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-white">
          Agregar una lección nueva
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="lesson-mistake" className="text-xs font-medium text-[#C4CCE2]">
              ¿Qué error no debe repetir?
            </label>
            <input
              id="lesson-mistake"
              type="text"
              value={mistake}
              onChange={(e) => setMistake(e.target.value)}
              placeholder="Ej: Agregar cuadros cuando pido música"
              className="min-h-[46px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="lesson-keyword" className="text-xs font-medium text-[#C4CCE2]">
              Palabra clave (opcional)
            </label>
            <input
              id="lesson-keyword"
              type="text"
              value={triggerKeyword}
              onChange={(e) => setTriggerKeyword(e.target.value)}
              placeholder="Ej: música, humor, subtítulos"
              className="min-h-[46px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="lesson-correction" className="text-xs font-medium text-[#C4CCE2]">
            ¿Qué es lo correcto que debe hacer?
          </label>
          <textarea
            id="lesson-correction"
            rows={2}
            value={correction}
            onChange={(e) => setCorrection(e.target.value)}
            placeholder="Ej: Cuando pida música, no agregues cuadros. Solo cambia la música."
            className="w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-3.5 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
          />
        </div>

        {notice && (
          <div className="rounded-xl border border-[#34A876]/40 bg-[#34A876]/12 px-4 py-3 text-xs text-[#D7F5E8]">
            {notice}
          </div>
        )}

        <button
          type="submit"
          disabled={!correction.trim()}
          className="btn-gold inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
          Guardar lección aprendida
        </button>
      </form>

      {/* Lessons List */}
      <section className="space-y-4">
        <h2 className="font-display text-xl font-semibold text-white">
          Lecciones aprendidas ({lessons.length})
        </h2>

        {lessons.length === 0 ? (
          <div className="cinema-card rounded-2xl p-8 text-center text-sm text-[#9EA7C2]">
            Todavía no hay lecciones guardadas. Agrega una arriba o pulsa «Corregir» en cualquier
            resultado de NEXO MIND.
          </div>
        ) : (
          <div className="space-y-3.5">
            {lessons.map((lesson) => {
              const isEditing = editingId === lesson.id;
              return (
                <article
                  key={lesson.id}
                  className={`cinema-card space-y-3 rounded-2xl p-5 transition-opacity ${
                    lesson.active ? 'opacity-100' : 'opacity-65'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-[#F7CC6B]">Editar lección</p>
                        <button
                          type="button"
                          aria-label="Cancelar edición"
                          onClick={() => setEditingId(null)}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-white/[0.12] text-[#C4CCE2]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#AEB7D1]">Error</label>
                        <input
                          type="text"
                          value={editMistake}
                          onChange={(e) => setEditMistake(e.target.value)}
                          className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white focus:border-[#EAB44A]/70 focus:outline-none"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs text-[#AEB7D1]">Qué hacer en su lugar</label>
                        <textarea
                          rows={2}
                          value={editCorrection}
                          onChange={(e) => setEditCorrection(e.target.value)}
                          className="w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-3.5 text-sm text-white focus:border-[#EAB44A]/70 focus:outline-none"
                        />
                      </div>
                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                        <div className="space-y-1">
                          <label className="text-xs text-[#AEB7D1]">Tipo de regla</label>
                          <select
                            value={editRuleType}
                            onChange={(e) => setEditRuleType(e.target.value as LessonRuleType)}
                            className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white focus:border-[#EAB44A]/70 focus:outline-none"
                          >
                            {(Object.keys(RULE_LABELS) as LessonRuleType[]).map((key) => (
                              <option key={key} value={key}>
                                {RULE_LABELS[key]}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-1">
                          <label className="text-xs text-[#AEB7D1]">Palabra clave</label>
                          <input
                            type="text"
                            value={editKeyword}
                            onChange={(e) => setEditKeyword(e.target.value)}
                            className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white focus:border-[#EAB44A]/70 focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={saveEdit}
                          className="btn-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 text-xs font-semibold"
                        >
                          <Check className="h-4 w-4" />
                          Guardar cambios
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="btn-violet min-h-[44px] rounded-xl px-4 text-xs font-medium"
                        >
                          Cancelar
                        </button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-[#C4B5FD]">
                          {RULE_LABELS[lesson.ruleType]}
                          {lesson.triggerKeyword ? ` · «${lesson.triggerKeyword}»` : ''}
                        </span>
                        <span
                          className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-medium ${
                            lesson.active
                              ? 'border-[#34A876]/40 bg-[#34A876]/15 text-[#7BE0B2]'
                              : 'border-white/[0.15] bg-white/[0.06] text-[#9EA7C2]'
                          }`}
                        >
                          {lesson.active ? 'Activa' : 'En pausa'}
                        </span>
                      </div>

                      <p className="text-xs text-[#AEB7D1]">
                        <span className="font-semibold text-[#F7CC6B]">Error evitado:</span>{' '}
                        {lesson.mistake}
                      </p>
                      <p className="text-sm font-medium leading-relaxed text-white">
                        {lesson.correction}
                      </p>

                      {lesson.originalCommand && (
                        <p className="text-xs text-[#8E98B8]">
                          Origen: orden «{lesson.originalCommand}»
                        </p>
                      )}

                      <div className="flex flex-wrap items-center gap-2 border-t border-violet-300/[0.1] pt-3">
                        <button
                          type="button"
                          onClick={() => toggleLesson(lesson.id)}
                          className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                        >
                          {lesson.active ? (
                            <>
                              <PauseCircle className="h-3.5 w-3.5 text-[#F7CC6B]" />
                              Pausar
                            </>
                          ) : (
                            <>
                              <PlayCircle className="h-3.5 w-3.5 text-[#7BE0B2]" />
                              Activar
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => startEdit(lesson)}
                          className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-[#C4B5FD]" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteLesson(lesson.id)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E05263]/35 bg-[#E05263]/10 px-3.5 text-xs font-semibold text-[#FCA5A5] hover:bg-[#E05263]/20"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          Borrar
                        </button>
                      </div>
                    </>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
