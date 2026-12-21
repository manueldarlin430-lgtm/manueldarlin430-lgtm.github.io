import { useMemo, useState } from 'react';
import {
  ArrowRight,
  BookOpenText,
  CheckCircle2,
  Cpu,
  Download,
  FileJson,
  FileText,
  FlaskConical,
  FolderPlus,
  GitBranch,
  Globe2,
  ScanFace,
  ShieldCheck,
  Sparkles,
  Wand2,
  XCircle,
} from 'lucide-react';
import {
  CompilerFormatKey,
  CompilerStepId,
  GENRE_OPTIONS,
  GenreId,
  NavSection,
  NexoProject,
  StoryCompilerDraft,
  StoryCompilerSelfTestResult,
  TONE_OPTIONS,
  ToneId,
} from '../types';
import {
  COMPILER_FORMAT_KEYS,
  COMPILER_FORMAT_LABELS,
  buildCompilerExportMarkdown,
  buildConsistentAdaptations,
  compileDraftFromIdea,
  compileDraftToNewProject,
  getCompilerModelBridgeStatus,
  runStoryCompilerSelfTests,
  verifyDraftConsistency,
} from '../lib/storyCompiler';

interface StoryCompilerViewProps {
  activeProject: NexoProject;
  onCreateCompiledProject: (newProject: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

type CompilerViewTab = CompilerStepId | 'guardar' | 'pruebas';

const EXAMPLE_SEEDS = ['Faro', 'Reloj roto', 'Tren nocturno', 'Llave perdida'];

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function StoryCompilerView({
  activeProject,
  onCreateCompiledProject,
  onNavigate,
}: StoryCompilerViewProps) {
  const [seedInput, setSeedInput] = useState('Faro');
  const [genre, setGenre] = useState<GenreId>('misterio');
  const [tone, setTone] = useState<ToneId>('misterioso_intimo');
  const [draft, setDraft] = useState<StoryCompilerDraft>(() =>
    compileDraftFromIdea('Faro', 'misterio', 'misterioso_intimo')
  );
  const [tab, setTab] = useState<CompilerViewTab>('universo');
  const [activeFormatKey, setActiveFormatKey] = useState<CompilerFormatKey>('novela');
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selfTests, setSelfTests] = useState<StoryCompilerSelfTestResult[] | null>(null);

  const bridgeStatus = useMemo(
    () => getCompilerModelBridgeStatus(activeProject),
    [activeProject]
  );

  const consistency = useMemo(() => verifyDraftConsistency(draft), [draft]);

  const approvedCount = Object.values(draft.approvedSteps).filter(Boolean).length;

  const notify = (msg: string) => {
    setFeedback(msg);
    window.setTimeout(() => setFeedback(null), 5000);
  };

  const handleCompile = () => {
    const compiled = compileDraftFromIdea(seedInput, genre, tone);
    setDraft(compiled);
    setTab('universo');
    notify(
      `Borrador «${compiled.title}» compilado localmente con plantillas y reglas (no toca «${activeProject.title}»).`
    );
  };

  const syncAdaptations = (next: StoryCompilerDraft): StoryCompilerDraft => ({
    ...next,
    adaptations: buildConsistentAdaptations(next),
  });

  const handleApproveStep = (step: CompilerStepId, nextTab: CompilerViewTab) => {
    setDraft((prev) => ({
      ...prev,
      approvedSteps: { ...prev.approvedSteps, [step]: true },
    }));
    setTab(nextTab);
    notify(`Paso «${step}» aprobado por Daniel.`);
  };

  const handleSaveAsNewProject = () => {
    const newProj = compileDraftToNewProject(draft);
    onCreateCompiledProject(newProj);
  };

  const handleExportMd = () => {
    const md = buildCompilerExportMarkdown(draft);
    downloadBlob(
      `${draft.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.md`,
      md,
      'text/markdown;charset=utf-8'
    );
    notify('Resultado compilado exportado en Markdown.');
  };

  const handleExportJson = () => {
    downloadBlob(
      `${draft.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}.json`,
      JSON.stringify(draft, null, 2),
      'application/json;charset=utf-8'
    );
    notify('Resultado compilado exportado en JSON.');
  };

  const handleRunSelfTests = () => {
    const results = runStoryCompilerSelfTests(activeProject);
    setSelfTests(results);
    const passed = results.filter((r) => r.passed).length;
    notify(`Pruebas internas de STORY COMPILER: ${passed} / ${results.length} aprobadas.`);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="cinema-card space-y-4 rounded-2xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#C4B5FD]">
            <Wand2 className="h-4 w-4 text-[#F7CC6B]" />
            NEXO STORY COMPILER · Borrador independiente
          </div>
          <span className="font-mono-num text-xs font-semibold text-[#7BE0B2]">
            {approvedCount} / 4 pasos aprobados
          </span>
        </div>

        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          NEXO STORY COMPILER
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
          Escribe una palabra o idea corta y compila paso a paso universo, personajes, guion con{' '}
          <strong className="text-white">ritmo visual de 2–3 segundos</strong> y adaptaciones a
          novela, manga, anime, película y serie vertical. Todo se guarda como un{' '}
          <strong className="text-[#7BE0B2]">proyecto nuevo separado</strong>: no sobrescribe «
          {activeProject.title}».
        </p>

        {/* Honest Generation + Free Tier Guard Notice */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300/25 bg-[#1B1609]/80 px-3.5 py-2.5 text-xs text-[#FDE6A8]">
            <Cpu className="mt-0.5 h-4 w-4 shrink-0" />
            <span>
              <strong>Origen honesto:</strong> generado localmente con plantillas y reglas (no
              afirma generaciones de IA externa). Motor activo:{' '}
              <strong>{bridgeStatus.activeName}</strong>.
            </span>
          </div>
          <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300/25 bg-[#091817]/80 px-3.5 py-2.5 text-xs text-[#D7F5E8]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
            <span>
              <strong>MODEL BRIDGE + FREE TIER GUARD:</strong> sin pagos, sin claves en el cliente y
              sin facturación. Para prosa más libre haría falta conectar un modelo gratuito en MODEL
              BRIDGE.
            </span>
          </div>
        </div>

        {/* Seed Input Bar */}
        <div className="space-y-3 rounded-xl border border-white/[0.1] bg-[#080B18]/85 p-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <label className="space-y-1 text-xs md:col-span-2">
              <span className="text-[#9EA7C2]">Palabra o idea corta</span>
              <input
                value={seedInput}
                onChange={(e) => setSeedInput(e.target.value)}
                placeholder="Ej: Faro, reloj roto, ciudad sumergida..."
                className="min-h-[42px] w-full rounded-lg border border-white/[0.14] bg-[#0F1224] px-3 text-xs text-white"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#9EA7C2]">Género</span>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value as GenreId)}
                className="min-h-[42px] w-full rounded-lg border border-white/[0.14] bg-[#0F1224] px-2.5 text-xs text-white"
              >
                {GENRE_OPTIONS.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#9EA7C2]">Tono</span>
              <select
                value={tone}
                onChange={(e) => setTone(e.target.value as ToneId)}
                className="min-h-[42px] w-full rounded-lg border border-white/[0.14] bg-[#0F1224] px-2.5 text-xs text-white"
              >
                {TONE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-[#9EA7C2]">Ejemplos:</span>
              {EXAMPLE_SEEDS.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => setSeedInput(ex)}
                  className="rounded-lg border border-white/[0.12] bg-[#12162D] px-2.5 py-1 text-[#C4CCE2] hover:border-[#F7CC6B]/45 hover:text-[#F7CC6B]"
                >
                  {ex}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleCompile}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224] hover:bg-[#fde092]"
            >
              <Sparkles className="h-4 w-4" />
              Compilar borrador local
            </button>
          </div>
        </div>

        {/* Quick Connected Modules Links */}
        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'biblia', label: 'PRODUCTION BIBLE', icon: BookOpenText },
              { id: 'world', label: 'WORLD ENGINE', icon: Globe2 },
              { id: 'consistencia', label: 'CHARACTER CONSISTENCY', icon: ScanFace },
              { id: 'conexiones', label: 'SCENE CONNECTOR', icon: GitBranch },
              { id: 'modelos', label: 'MODEL BRIDGE', icon: Cpu },
            ] as const
          ).map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => onNavigate(m.id)}
                className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/[0.12] bg-[#080B18]/80 px-3 text-[11px] font-semibold text-[#C4CCE2] hover:border-[#F7CC6B]/45 hover:text-[#F7CC6B]"
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
              </button>
            );
          })}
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

      {/* Stepper Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { id: 'universo', label: '1. Universo', done: draft.approvedSteps.universo },
            { id: 'personajes', label: '2. Personajes', done: draft.approvedSteps.personajes },
            { id: 'guion', label: '3. Guion 2–3 s', done: draft.approvedSteps.guion },
            { id: 'adaptaciones', label: '4. 5 Adaptaciones', done: draft.approvedSteps.adaptaciones },
            { id: 'guardar', label: '5. Guardar / Exportar', done: false },
            { id: 'pruebas', label: 'Pruebas internas', done: false },
          ] as { id: CompilerViewTab; label: string; done: boolean }[]
        ).map((step) => (
          <button
            key={step.id}
            type="button"
            onClick={() => setTab(step.id)}
            className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition ${
              tab === step.id
                ? 'border-[#F7CC6B]/60 bg-[#1B1E38] text-[#F7CC6B]'
                : 'border-white/[0.1] bg-[#0B0E1E]/80 text-[#AEB7D1] hover:text-white'
            }`}
          >
            {step.done && <CheckCircle2 className="h-3.5 w-3.5 text-[#7BE0B2]" />}
            {step.label}
          </button>
        ))}
      </div>

      {/* STEP 1: UNIVERSE */}
      {tab === 'universo' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">Paso 1 · Universo</h2>
            <span className="rounded-lg bg-[#EAB44A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#FDE6A8]">
              Plantillas locales · editable
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-xs">
              <span className="text-[#9EA7C2]">Título de la obra</span>
              <input
                value={draft.title}
                onChange={(e) =>
                  setDraft((prev) => syncAdaptations({ ...prev, title: e.target.value }))
                }
                className="min-h-[40px] w-full rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
            </label>
            <label className="space-y-1 text-xs">
              <span className="text-[#9EA7C2]">Nombre del universo</span>
              <input
                value={draft.universe.name}
                onChange={(e) =>
                  setDraft((prev) =>
                    syncAdaptations({
                      ...prev,
                      universe: { ...prev.universe, name: e.target.value },
                    })
                  )
                }
                className="min-h-[40px] w-full rounded-lg border border-white/[0.14] bg-[#080B18] px-3 text-xs text-white"
              />
            </label>
          </div>

          <label className="block space-y-1 text-xs">
            <span className="text-[#9EA7C2]">Premisa breve</span>
            <textarea
              rows={2}
              value={draft.universe.tagline}
              onChange={(e) =>
                setDraft((prev) => ({
                  ...prev,
                  universe: { ...prev.universe, tagline: e.target.value },
                }))
              }
              className="w-full rounded-lg border border-white/[0.14] bg-[#080B18] p-2.5 text-xs text-white"
            />
          </label>

          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#93C5FD]">Reglas del mundo (se propagan a las 5 adaptaciones)</p>
            {draft.universe.rules.map((rule, idx) => (
              <input
                key={idx}
                value={rule}
                onChange={(e) =>
                  setDraft((prev) => {
                    const rules = [...prev.universe.rules];
                    rules[idx] = e.target.value;
                    return syncAdaptations({
                      ...prev,
                      universe: { ...prev.universe, rules },
                    });
                  })
                }
                className="min-h-[40px] w-full rounded-lg border border-white/[0.12] bg-[#080B18] px-3 text-xs text-white"
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleApproveStep('universo', 'personajes')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#34A876]/30 px-4 text-xs font-bold text-[#D7F5E8] hover:bg-[#34A876]/40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Aprobar universo y seguir a Personajes
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* STEP 2: CHARACTERS */}
      {tab === 'personajes' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">Paso 2 · Personajes</h2>
            <span className="rounded-lg bg-[#EAB44A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#FDE6A8]">
              Mismos nombres en los 5 formatos
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            {draft.characters.map((ch, idx) => (
              <div
                key={ch.id}
                className="space-y-2.5 rounded-xl border border-white/[0.1] bg-[#080B18]/85 p-4 text-xs"
              >
                <span className="font-semibold text-[#F7CC6B]">{ch.role}</span>
                <input
                  value={ch.name}
                  aria-label={`Nombre de personaje ${idx + 1}`}
                  onChange={(e) =>
                    setDraft((prev) => {
                      const nextName = e.target.value;
                      const oldName = prev.characters[idx].name;
                      const characters = prev.characters.map((item, i) =>
                        i === idx ? { ...item, name: nextName } : item
                      );
                      const shots = prev.shots.map((s) => ({
                        ...s,
                        characters: s.characters.map((cn) => (cn === oldName ? nextName : cn)),
                      }));
                      return syncAdaptations({ ...prev, characters, shots });
                    })
                  }
                  className="min-h-[38px] w-full rounded-lg border border-white/[0.14] bg-[#0F1224] px-2.5 text-xs font-semibold text-white"
                />
                <textarea
                  rows={2}
                  value={ch.wardrobe}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      characters: prev.characters.map((item, i) =>
                        i === idx ? { ...item, wardrobe: e.target.value } : item
                      ),
                    }))
                  }
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0F1224] p-2 text-[11px] text-[#DCE2F2]"
                />
                <p className="text-[11px] text-[#9EA7C2]">
                  <strong className="text-white">Voz:</strong> {ch.voiceStyle}
                </p>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleApproveStep('personajes', 'guion')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#34A876]/30 px-4 text-xs font-bold text-[#D7F5E8] hover:bg-[#34A876]/40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Aprobar personajes y seguir al Guion
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* STEP 3: SCRIPT WITH 2-3S VISUAL RHYTHM */}
      {tab === 'guion' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Paso 3 · Guion por escenas (Ritmo visual 2–3 s)
              </h2>
              <p className="text-xs text-[#9EA7C2]">
                Cada plano cambia de encuadre y dura entre 2 y 3 segundos para evitar tomas largas
                y estáticas.
              </p>
            </div>
            <span
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                consistency.allShotsWithin2To3s
                  ? 'bg-[#34A876]/20 text-[#7BE0B2]'
                  : 'bg-rose-500/20 text-rose-200'
              }`}
            >
              {consistency.allShotsWithin2To3s ? 'Ritmo 2–3 s OK' : 'Revisar duración'}
            </span>
          </div>

          <div className="space-y-3">
            {draft.shots.map((shot, idx) => (
              <div
                key={shot.id}
                className="space-y-2 rounded-xl border border-white/[0.1] bg-[#080B18]/85 p-4 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#7DD3FC]">
                    Plano {shot.order} · Escena {shot.sceneNumber} · {shot.shotType}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="text-[#9EA7C2]">Duración (s):</span>
                    <input
                      type="number"
                      min={1}
                      max={6}
                      step={0.5}
                      value={shot.durationSec}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 2;
                        setDraft((prev) =>
                          syncAdaptations({
                            ...prev,
                            shots: prev.shots.map((s, i) =>
                              i === idx ? { ...s, durationSec: val } : s
                            ),
                          })
                        );
                      }}
                      className="w-16 rounded-lg border border-white/[0.14] bg-[#0F1224] px-2 py-1 font-mono-num text-xs text-white"
                    />
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={shot.action}
                  onChange={(e) =>
                    setDraft((prev) =>
                      syncAdaptations({
                        ...prev,
                        shots: prev.shots.map((s, i) =>
                          i === idx ? { ...s, action: e.target.value } : s
                        ),
                      })
                    )
                  }
                  className="w-full rounded-lg border border-white/[0.12] bg-[#0F1224] p-2 text-xs text-white"
                />
                <input
                  placeholder="Diálogo opcional..."
                  value={shot.dialogue}
                  onChange={(e) =>
                    setDraft((prev) =>
                      syncAdaptations({
                        ...prev,
                        shots: prev.shots.map((s, i) =>
                          i === idx ? { ...s, dialogue: e.target.value } : s
                        ),
                      })
                    )
                  }
                  className="min-h-[36px] w-full rounded-lg border border-white/[0.1] bg-[#0F1224] px-2.5 text-xs text-[#DCE2F2]"
                />
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => handleApproveStep('guion', 'adaptaciones')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#34A876]/30 px-4 text-xs font-bold text-[#D7F5E8] hover:bg-[#34A876]/40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Aprobar guion y revisar las 5 adaptaciones
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* STEP 4: 5 CONSISTENT ADAPTATIONS */}
      {tab === 'adaptaciones' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display text-xl font-bold text-white">
              Paso 4 · Las 5 adaptaciones consistentes
            </h2>
            <span
              className={`rounded-lg px-2.5 py-1 text-[11px] font-semibold ${
                consistency.passed
                  ? 'bg-[#34A876]/20 text-[#7BE0B2]'
                  : 'bg-[#EAB44A]/20 text-[#FDE6A8]'
              }`}
            >
              {consistency.passed ? 'Continuidad 100% alineada' : 'Revisar diferencias'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {COMPILER_FORMAT_KEYS.map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFormatKey(key)}
                className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold ${
                  activeFormatKey === key
                    ? 'border-[#F7CC6B]/60 bg-[#1B1E38] text-[#F7CC6B]'
                    : 'border-white/[0.1] bg-[#080B18] text-[#AEB7D1]'
                }`}
              >
                {COMPILER_FORMAT_LABELS[key]}
              </button>
            ))}
          </div>

          <textarea
            rows={12}
            value={draft.adaptations[activeFormatKey]}
            onChange={(e) =>
              setDraft((prev) => ({
                ...prev,
                adaptations: { ...prev.adaptations, [activeFormatKey]: e.target.value },
              }))
            }
            className="w-full rounded-xl border border-white/[0.14] bg-[#080B18] p-4 font-mono text-xs leading-relaxed text-[#E2E8F0]"
          />

          <ul className="space-y-1 text-[11px] text-[#AEB7D1]">
            {consistency.details.map((d, i) => (
              <li key={i} className="flex items-center gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-[#7BE0B2]" />
                {d}
              </li>
            ))}
          </ul>

          <button
            type="button"
            onClick={() => handleApproveStep('adaptaciones', 'guardar')}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#34A876]/30 px-4 text-xs font-bold text-[#D7F5E8] hover:bg-[#34A876]/40"
          >
            <CheckCircle2 className="h-4 w-4" />
            Aprobar adaptaciones e ir a Guardar / Exportar
            <ArrowRight className="h-4 w-4" />
          </button>
        </section>
      )}

      {/* STEP 5: SAVE AS SEPARATE PROJECT & EXPORT */}
      {tab === 'guardar' && (
        <section className="cinema-card space-y-5 rounded-2xl p-5 sm:p-6">
          <div>
            <h2 className="font-display text-xl font-bold text-white">
              Guardar como proyecto nuevo y exportar
            </h2>
            <p className="text-xs text-[#9EA7C2]">
              Al guardar se crea un proyecto separado con su propio ID.{' '}
              <strong className="text-white">«{activeProject.title}»</strong> y sus cuadros no se
              modifican ni sobrescriben nunca.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 text-xs">
            <div className="rounded-xl bg-[#080B18] p-3">
              <p className="text-[#9EA7C2]">Pasos aprobados</p>
              <p className="font-mono-num text-lg font-bold text-[#7BE0B2]">{approvedCount}/4</p>
            </div>
            <div className="rounded-xl bg-[#080B18] p-3">
              <p className="text-[#9EA7C2]">Personajes</p>
              <p className="font-mono-num text-lg font-bold text-white">
                {draft.characters.length}
              </p>
            </div>
            <div className="rounded-xl bg-[#080B18] p-3">
              <p className="text-[#9EA7C2]">Planos (2–3 s)</p>
              <p className="font-mono-num text-lg font-bold text-white">{draft.shots.length}</p>
            </div>
            <div className="rounded-xl bg-[#080B18] p-3">
              <p className="text-[#9EA7C2]">Formatos</p>
              <p className="font-mono-num text-lg font-bold text-[#F7CC6B]">5</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleSaveAsNewProject}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-5 text-xs font-bold text-[#0F1224] hover:bg-[#fde092]"
            >
              <FolderPlus className="h-4 w-4" />
              Guardar como proyecto nuevo
            </button>
            <button
              type="button"
              onClick={handleExportMd}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.15] bg-[#12162D] px-4 text-xs font-semibold text-white hover:border-[#F7CC6B]/45"
            >
              <FileText className="h-4 w-4" />
              Exportar Markdown (.md)
            </button>
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.15] bg-[#12162D] px-4 text-xs font-semibold text-white hover:border-[#F7CC6B]/45"
            >
              <FileJson className="h-4 w-4" />
              Exportar JSON (.json)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exportar')}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/[0.12] bg-[#080B18] px-4 text-xs font-semibold text-[#C4CCE2]"
            >
              <Download className="h-4 w-4" />
              Ir a EXPORT MASTER
            </button>
          </div>
        </section>
      )}

      {/* TAB 6: VISIBLE SELF-TESTS */}
      {tab === 'pruebas' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white">
                Pruebas internas de NEXO STORY COMPILER
              </h2>
              <p className="text-xs text-[#9EA7C2]">
                Prueba automáticamente con la palabra de ejemplo «Faro» la coherencia de los 5
                formatos, el ritmo visual 2–3 s y que no se sobrescriba «El Último Recuerdo».
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunSelfTests}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#F7CC6B] px-4 text-xs font-bold text-[#0F1224]"
            >
              <FlaskConical className="h-4 w-4" />
              Ejecutar pruebas con «Faro»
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
