import { useState } from 'react';
import {
  CheckCircle2,
  Edit3,
  Layers,
  ShieldCheck,
  Sparkles,
  Users,
  XCircle,
} from 'lucide-react';
import {
  FREE_MODE_NOTICE,
  NexoProject,
  OneWordCreativePlan,
} from '../types';
import {
  buildProjectFromCreativePlan,
  generateCreativePlanFromWord,
  ONE_WORD_EXAMPLES,
} from '../data/oneWordPlanner';

interface OneWordStudioProps {
  onCreateProjectFromPlan: (project: NexoProject) => void;
}

export function OneWordStudio({ onCreateProjectFromPlan }: OneWordStudioProps) {
  const [word, setWord] = useState('');
  const [plan, setPlan] = useState<OneWordCreativePlan | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleGeneratePlan = (customWord?: string) => {
    const input = (customWord ?? word).trim();
    if (!input) return;
    setWord(input);
    const nextPlan = generateCreativePlanFromWord(input);
    setPlan(nextPlan);
    setIsEditing(false);
    setNotice(null);
  };

  const handleApprove = () => {
    if (!plan) return;
    const project = buildProjectFromCreativePlan(plan);
    onCreateProjectFromPlan(project);
    setPlan(null);
    setIsEditing(false);
    setWord('');
  };

  const handleReject = () => {
    setPlan(null);
    setIsEditing(false);
    setNotice('Plan rechazado. No se creó ningún archivo ni se modificó tu proyecto actual.');
  };

  const updatePlan = (patch: Partial<OneWordCreativePlan>) => {
    setPlan((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  return (
    <section className="cinema-card relative overflow-hidden rounded-3xl border border-[#EAB44A]/30 p-6 sm:p-8 lg:p-10 space-y-6">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-60 w-60 rounded-full bg-violet-500/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-12 h-52 w-52 rounded-full bg-[#EAB44A]/15 blur-3xl"
      />

      <div className="relative space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
            <Sparkles className="h-4 w-4" />
            UNA PALABRA
          </span>
          <span className="inline-flex items-center gap-1.5 text-xs text-[#7BE0B2]">
            <ShieldCheck className="h-3.5 w-3.5" />
            Modo gratuito · Plan con tu aprobación
          </span>
        </div>

        <h2 className="font-display text-2xl font-bold text-white sm:text-4xl">
          ¿Qué quieres crear?
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-[#C4CCE2] sm:text-base">
          Escribe una sola palabra o una idea corta. Primero verás un plan creativo completo para
          que lo apruebes, edites o rechaces — nunca se crean archivos sin tu permiso.
        </p>
      </div>

      {/* Input + Main Button */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleGeneratePlan();
        }}
        className="relative flex flex-col gap-3 sm:flex-row"
      >
        <input
          type="text"
          value={word}
          onChange={(e) => setWord(e.target.value)}
          placeholder="Escribe una palabra o idea corta (ej: Farero, Dragón, Eclipse...)"
          aria-label="¿Qué quieres crear?"
          className="min-h-[58px] flex-1 rounded-2xl border border-violet-300/[0.28] bg-[#080B18]/90 px-5 text-base font-medium text-white placeholder:text-[#7D89AC] focus:border-[#EAB44A] focus:outline-none sm:text-lg"
        />
        <button
          type="submit"
          disabled={!word.trim()}
          className="btn-gold flex min-h-[58px] shrink-0 items-center justify-center gap-2 rounded-2xl px-7 text-base font-bold disabled:opacity-40"
        >
          <Sparkles className="h-5 w-5" />
          CREAR MI UNIVERSO
        </button>
      </form>

      {/* Touchable Example Words */}
      <div className="relative space-y-2">
        <p className="text-xs font-medium text-[#9EA7C2]">O toca una palabra para empezar:</p>
        <div className="flex flex-wrap gap-2.5">
          {ONE_WORD_EXAMPLES.map((ex) => {
            const active = plan?.sourceWord.toLowerCase() === ex.toLowerCase();
            return (
              <button
                key={ex}
                type="button"
                onClick={() => handleGeneratePlan(ex)}
                className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold transition-all active:scale-95 ${
                  active
                    ? 'border-[#EAB44A] bg-[#EAB44A]/20 text-[#FBE1A0]'
                    : 'border-violet-300/[0.22] bg-[#0B0E1E]/85 text-[#E4DCFF] hover:border-[#EAB44A]/60 hover:text-white'
                }`}
              >
                {ex}
              </button>
            );
          })}
        </div>
      </div>

      {notice && (
        <div className="relative rounded-xl border border-violet-300/[0.25] bg-[#0C1022]/85 px-4 py-3 text-sm text-[#D6DDF0]">
          {notice}
        </div>
      )}

      {/* Creative Plan Approval Sheet */}
      {plan && (
        <div className="relative space-y-6 rounded-2xl border border-[#EAB44A]/45 bg-[#070A16]/95 p-5 sm:p-7">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-violet-300/[0.15] pb-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
                Plan creativo pendiente de tu aprobación · Idea: «{plan.sourceWord}»
              </p>
              {isEditing ? (
                <input
                  value={plan.title}
                  onChange={(e) => updatePlan({ title: e.target.value })}
                  className="min-h-[44px] w-full rounded-xl border border-[#EAB44A]/50 bg-[#0F1224] px-3 font-display text-xl font-bold text-white"
                />
              ) : (
                <h3 className="font-display text-2xl font-bold text-white sm:text-3xl">
                  {plan.title}
                </h3>
              )}
              <p className="text-sm text-[#AEB7D1]">
                {plan.genreLabels.join(' · ')} — Tono: {plan.toneLabel}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="btn-violet inline-flex min-h-[44px] items-center gap-2 rounded-xl px-4 text-sm font-semibold"
            >
              <Edit3 className="h-4 w-4 text-[#F7CC6B]" />
              {isEditing ? 'Ver resumen' : 'Editar plan'}
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {/* Concepto & Premisa */}
            <div className="space-y-3 rounded-xl border border-violet-300/[0.14] bg-[#0D1124]/80 p-4">
              <h4 className="font-display text-base font-semibold text-[#FBE1A0]">
                Concepto, premisa y sinopsis
              </h4>
              {isEditing ? (
                <div className="space-y-2.5 text-sm">
                  <label className="block text-xs text-[#9EA7C2]">
                    Concepto
                    <textarea
                      rows={2}
                      value={plan.concept}
                      onChange={(e) => updatePlan({ concept: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/[0.15] bg-[#080B18] p-2.5 text-white"
                    />
                  </label>
                  <label className="block text-xs text-[#9EA7C2]">
                    Premisa
                    <textarea
                      rows={2}
                      value={plan.premise}
                      onChange={(e) => updatePlan({ premise: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/[0.15] bg-[#080B18] p-2.5 text-white"
                    />
                  </label>
                  <label className="block text-xs text-[#9EA7C2]">
                    Sinopsis
                    <textarea
                      rows={3}
                      value={plan.synopsis}
                      onChange={(e) => updatePlan({ synopsis: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/[0.15] bg-[#080B18] p-2.5 text-white"
                    />
                  </label>
                  <label className="block text-xs text-[#9EA7C2]">
                    Conflicto central
                    <textarea
                      rows={2}
                      value={plan.conflict}
                      onChange={(e) => updatePlan({ conflict: e.target.value })}
                      className="mt-1 w-full rounded-lg border border-white/[0.15] bg-[#080B18] p-2.5 text-white"
                    />
                  </label>
                </div>
              ) : (
                <div className="space-y-2 text-sm leading-relaxed text-[#D6DDF0]">
                  <p><strong className="text-white">Concepto:</strong> {plan.concept}</p>
                  <p><strong className="text-white">Premisa:</strong> {plan.premise}</p>
                  <p><strong className="text-white">Sinopsis:</strong> {plan.synopsis}</p>
                  <p><strong className="text-[#F7CC6B]">Conflicto:</strong> {plan.conflict}</p>
                </div>
              )}
            </div>

            {/* Mundo, reglas y lugares */}
            <div className="space-y-3 rounded-xl border border-violet-300/[0.14] bg-[#0D1124]/80 p-4">
              <h4 className="font-display text-base font-semibold text-[#C4B5FD]">
                Mundo y reglas · {plan.worldName}
              </h4>
              <p className="text-xs text-[#9EA7C2]">{plan.worldEra}</p>
              <div className="space-y-1.5 text-sm text-[#D6DDF0]">
                <p className="text-xs font-semibold text-white">Reglas del mundo</p>
                <ul className="list-disc list-inside space-y-1 text-xs leading-relaxed">
                  {plan.worldRules.map((rule, i) => (
                    <li key={i}>{rule}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5 pt-1">
                <p className="text-xs font-semibold text-white">Lugares principales</p>
                <ul className="space-y-1 text-xs text-[#AEB7D1]">
                  {plan.locations.map((loc, i) => (
                    <li key={i}>
                      <strong className="text-[#E4DCFF]">{loc.name}:</strong> {loc.description}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Personajes y relaciones */}
            <div className="space-y-3 rounded-xl border border-violet-300/[0.14] bg-[#0D1124]/80 p-4">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#F7CC6B]" />
                <h4 className="font-display text-base font-semibold text-white">
                  Personajes, relaciones y secretos
                </h4>
              </div>
              <ul className="space-y-2 text-xs text-[#D6DDF0]">
                {plan.characters.map((c, i) => (
                  <li key={i} className="rounded-lg bg-[#080B18]/80 p-2.5">
                    <strong className="text-[#FBE1A0]">{c.name}</strong> ({c.role}, {c.age}) — {c.trait}
                  </li>
                ))}
              </ul>
              <div className="space-y-1 text-xs text-[#AEB7D1]">
                <p className="font-semibold text-white">Relaciones</p>
                {plan.relationships.map((rel, i) => (
                  <p key={i}>· {rel}</p>
                ))}
              </div>
              <div className="space-y-1 text-xs text-[#AEB7D1]">
                <p className="font-semibold text-[#F7CC6B]">Secretos</p>
                {plan.secrets.map((sec, i) => (
                  <p key={i}>· {sec}</p>
                ))}
              </div>
            </div>

            {/* Cronología, temporadas, capítulos y adaptaciones */}
            <div className="space-y-3 rounded-xl border border-violet-300/[0.14] bg-[#0D1124]/80 p-4">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#C4B5FD]" />
                <h4 className="font-display text-base font-semibold text-white">
                  Cronología, temporadas, capítulos y adaptaciones
                </h4>
              </div>
              <div className="space-y-1 text-xs text-[#AEB7D1]">
                <p className="font-semibold text-white">Cronología</p>
                {plan.timeline.map((ev, i) => (
                  <p key={i}>
                    <strong className="text-[#C4B5FD]">{ev.era}:</strong> {ev.title} — {ev.description}
                  </p>
                ))}
              </div>
              <div className="space-y-1 text-xs text-[#AEB7D1]">
                <p className="font-semibold text-white">Temporadas</p>
                <p>{plan.seasons.join(' · ')}</p>
              </div>
              <div className="space-y-1 text-xs text-[#D6DDF0]">
                <p className="font-semibold text-white">Capítulos iniciales</p>
                {plan.chapters.map((ch) => (
                  <p key={ch.number}>
                    <strong className="text-[#F7CC6B]">Cap. {ch.number} — {ch.title}:</strong> {ch.summary}
                  </p>
                ))}
              </div>
              <div className="space-y-1 text-xs text-[#9EA7C2]">
                <p className="font-semibold text-white">Adaptaciones previstas (7)</p>
                <p>{plan.adaptations.map((a) => a.label).join(' · ')}</p>
              </div>
            </div>
          </div>

          <p className="text-xs text-[#9EA7C2]">{FREE_MODE_NOTICE}</p>

          {/* Approval Actions */}
          <div className="flex flex-wrap items-center gap-3 border-t border-violet-300/[0.15] pt-4">
            <button
              type="button"
              onClick={handleApprove}
              className="btn-gold flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-7 text-base font-bold"
            >
              <CheckCircle2 className="h-5 w-5" />
              Aprobar y crear proyecto
            </button>
            <button
              type="button"
              onClick={() => setIsEditing((prev) => !prev)}
              className="btn-violet flex min-h-[52px] items-center justify-center gap-2 rounded-2xl px-5 text-sm font-semibold"
            >
              <Edit3 className="h-4 w-4 text-[#F7CC6B]" />
              {isEditing ? 'Listo de editar' : 'Editar plan'}
            </button>
            <button
              type="button"
              onClick={handleReject}
              className="flex min-h-[52px] items-center justify-center gap-2 rounded-2xl border border-[#E05263]/45 bg-[#E05263]/14 px-5 text-sm font-semibold text-[#FCA5A5] transition-colors hover:bg-[#E05263]/24"
            >
              <XCircle className="h-4 w-4" />
              Rechazar plan
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
