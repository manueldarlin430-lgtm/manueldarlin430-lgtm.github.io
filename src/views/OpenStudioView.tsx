import { useState } from 'react';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Play,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import {
  FREE_MODE_NOTICE,
  MandatoryTestResult,
  NavSection,
  NexoProject,
} from '../types';
import { runAll10MandatoryTests } from '../lib/advancedStudio';
import { EFFECTS_LIBRARY } from '../data/effectsLibrary';

interface OpenStudioViewProps {
  project: NexoProject;
  onNavigate: (section: NavSection) => void;
}

export function OpenStudioView({ project, onNavigate }: OpenStudioViewProps) {
  const [testResults, setTestResults] = useState<MandatoryTestResult[] | null>(null);

  const handleRunTests = () => {
    const res = runAll10MandatoryTests(project);
    setTestResults(res);
  };

  const passedCount = testResults ? testResults.filter((t) => t.passed).length : 0;
  const approvedStages = (project.productionPlan15 || []).filter((s) => s.approved).length;
  const lockedChars = project.characters.filter((c) => c.lock?.locked).length;
  const activeLessons = (project.lessons || []).filter((l) => l.active).length;

  const realStats = [
    { label: 'Cuadros guardados', value: project.frames.length, section: 'lienzo' as NavSection },
    { label: 'Personajes (Lock)', value: `${lockedChars}/${project.characters.length}`, section: 'personajes' as NavSection },
    { label: 'Capítulos', value: project.chapters.length, section: 'historia' as NavSection },
    { label: 'Lecciones activas', value: activeLessons, section: 'aprendizaje' as NavSection },
    { label: 'Etapas aprobadas', value: `${approvedStages}/15`, section: 'produccion' as NavSection },
    { label: 'Efectos integrados (CC0)', value: EFFECTS_LIBRARY.length, section: 'efectos' as NavSection },
    { label: 'Copias de versión', value: (project.snapshots || []).length, section: 'recursos' as NavSection },
    { label: 'Memoria (Core + Hechos)', value: (project.memoryCore || []).length + (project.memory || []).length, section: 'memoria' as NavSection },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-8 pb-12">
      {/* Header */}
      <div className="cinema-card space-y-3 rounded-2xl p-6 sm:p-7">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#7BE0B2]">
          <Activity className="h-4 w-4" />
          Centro de control real · Sin estadísticas inventadas
        </div>
        <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
          OPEN STUDIO
        </h1>
        <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
          Estado real y comprobable de «{project.title}». Todos los números provienen directamente
          de tus datos guardados en este dispositivo.
        </p>
        <div className="flex items-start gap-2.5 rounded-xl border border-emerald-300/[0.2] bg-[#091817]/75 px-3.5 py-2.5 text-xs text-[#D7F5E8]">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
          <span>{FREE_MODE_NOTICE}</span>
        </div>
      </div>

      {/* Real Project Counts Grid */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {realStats.map((st) => (
          <button
            key={st.label}
            type="button"
            onClick={() => onNavigate(st.section)}
            className="cinema-card cinema-card-interactive flex flex-col justify-between gap-2 rounded-2xl p-4 text-left"
          >
            <p className="text-xs text-[#9EA7C2]">{st.label}</p>
            <div className="flex items-end justify-between gap-2">
              <p className="font-mono-num text-2xl font-bold text-[#FBE1A0]">{st.value}</p>
              <ArrowRight className="h-4 w-4 text-[#C4B5FD]" />
            </div>
          </button>
        ))}
      </section>

      {/* Direct Connections to Existing Quality/Repair/Evolution Modules */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <button
          type="button"
          onClick={() => onNavigate('calidad')}
          className="btn-violet flex min-h-[52px] items-center justify-between rounded-xl px-4 text-sm font-semibold"
        >
          <span>NEXO QUALITY LAB</span>
          <ArrowRight className="h-4 w-4 text-[#F7CC6B]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('aprendizaje')}
          className="btn-violet flex min-h-[52px] items-center justify-between rounded-xl px-4 text-sm font-semibold"
        >
          <span>NEXO EVOLUTION</span>
          <ArrowRight className="h-4 w-4 text-[#F7CC6B]" />
        </button>
        <button
          type="button"
          onClick={() => onNavigate('reparacion')}
          className="btn-violet flex min-h-[52px] items-center justify-between rounded-xl px-4 text-sm font-semibold"
        >
          <span>NEXO REPAIR</span>
          <ArrowRight className="h-4 w-4 text-[#F7CC6B]" />
        </button>
      </section>

      {/* Centro de Pruebas: Las 10 pruebas obligatorias */}
      <section className="cinema-card space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
              <FlaskConical className="h-4 w-4" />
              Centro de pruebas ejecutables
            </div>
            <h2 className="font-display text-2xl font-semibold text-white">
              Las 10 pruebas obligatorias
            </h2>
            <p className="text-xs text-[#9EA7C2]">
              Se ejecutan sobre copias temporales en memoria para verificar todo sin modificar ni
              borrar tu proyecto real.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunTests}
            className="btn-gold inline-flex min-h-[50px] items-center gap-2 rounded-2xl px-6 text-sm font-bold"
          >
            <Play className="h-4 w-4" />
            Ejecutar las 10 pruebas
          </button>
        </div>

        {testResults && (
          <div className="space-y-4">
            <div
              className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
                passedCount === 10
                  ? 'border-[#34A876]/50 bg-[#0D211B]/75 text-[#7BE0B2]'
                  : 'border-amber-300/45 bg-amber-500/12 text-[#FDE68A]'
              }`}
            >
              Resultado real: {passedCount} / 10 pruebas aprobadas
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {testResults.map((t) => (
                <div
                  key={t.id}
                  className={`flex items-start gap-3 rounded-xl border p-4 text-xs ${
                    t.passed
                      ? 'border-[#34A876]/40 bg-[#0D211B]/55 text-[#D7F5E8]'
                      : 'border-[#E05263]/45 bg-[#260D15]/70 text-[#FECACA]'
                  }`}
                >
                  {t.passed ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
                  ) : (
                    <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#FCA5A5]" />
                  )}
                  <div className="space-y-1">
                    <p className="font-semibold text-white">
                      {t.number}. {t.title}
                    </p>
                    <p className="opacity-90 leading-relaxed">{t.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
