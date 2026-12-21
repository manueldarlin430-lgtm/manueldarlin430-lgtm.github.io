import { useMemo, useRef, useState } from 'react';
import {
  BookOpenText,
  Check,
  CheckCircle2,
  Clapperboard,
  Copy,
  Download,
  Eye,
  Film,
  FlaskConical,
  HardDrive,
  Headphones,
  History,
  ListChecks,
  Package,
  ShieldAlert,
  Upload,
  X,
} from 'lucide-react';
import {
  ExportMasterSelfTestResult,
  FORMAT_META,
  NavSection,
  NexoProject,
} from '../types';
import {
  copyToClipboard,
  downloadTextFile,
  validateImportedProject,
} from '../lib/exportUtils';
import {
  ExportArtifact,
  appendExportHistory,
  buildAllExportArtifacts,
  formatByteSize,
  runExportMasterSelfTests,
} from '../lib/exportMaster';
import { uid } from '../lib/storyGenerator';
import { QualityGateBar } from '../components/QualityGateBar';
import { HideAiLogoSwitch } from '../components/HideAiLogoSwitch';

type ExportTab = 'exportar' | 'historial' | 'pruebas';

interface ExportViewProps {
  project: NexoProject;
  onImportProject: (imported: NexoProject) => void;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

export function ExportView({
  project,
  onImportProject,
  onApplyProject,
  onNavigate,
}: ExportViewProps) {
  const [tab, setTab] = useState<ExportTab>('exportar');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [previewArtifact, setPreviewArtifact] = useState<ExportArtifact | null>(null);
  const [importText, setImportText] = useState('');
  const [importStatus, setImportStatus] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [selfTests, setSelfTests] = useState<ExportMasterSelfTestResult[] | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const artifacts = useMemo(() => buildAllExportArtifacts(project), [project]);
  const history = project.exportHistory || [];

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1800);
    }
  };

  const handleDownloadArtifact = (art: ExportArtifact) => {
    downloadTextFile(art.filename, art.content, art.mimeType);
    onApplyProject(appendExportHistory(project, art));
    setNotice(`Descargado «${art.filename}» (${formatByteSize(art.bytes)}) y registrado en el historial.`);
  };

  const processJsonString = (raw: string) => {
    try {
      const parsed = JSON.parse(raw);
      const valid = validateImportedProject(parsed);
      if (!valid) {
        setImportStatus({
          type: 'err',
          text: 'El archivo JSON no tiene el formato válido de un proyecto de NexoVerse Studio.',
        });
        return;
      }
      const cloned: NexoProject = {
        ...valid,
        id: uid('proj'),
        title: `${valid.title} (importado)`,
        updatedAt: new Date().toISOString(),
      };
      onImportProject(cloned);
      setImportText('');
      setImportStatus({
        type: 'ok',
        text: `Proyecto «${cloned.title}» importado correctamente y abierto en el estudio.`,
      });
    } catch {
      setImportStatus({
        type: 'err',
        text: 'No se pudo leer el contenido JSON. Revisa que el archivo no esté dañado.',
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') processJsonString(reader.result);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleRunTests = () => {
    const res = runExportMasterSelfTests(project);
    setSelfTests(res);
    setNotice(`Pruebas internas: ${res.filter((r) => r.passed).length}/${res.length} formatos válidos.`);
  };

  const sectionsToCopy: { id: string; title: string; content: string }[] = [
    {
      id: 'universo',
      title: 'Universo y reglas',
      content: `${project.universe.name}\n${project.universe.tagline}\nÉpoca: ${project.universe.era}\n\nLugares:\n${project.universe.locations.map((l) => `- ${l.name}: ${l.description}`).join('\n')}\n\nReglas:\n${project.universe.rules.map((r) => `- ${r}`).join('\n')}`,
    },
    {
      id: 'personajes',
      title: `Personajes y CHARACTER LOCK (${project.characters.length})`,
      content: project.characters
        .map(
          (c) =>
            `${c.name} (${c.role}, ${c.age})\nApariencia: ${c.appearance}\nMotivación: ${c.motivation}\n[CHARACTER LOCK: ${c.lock?.locked ? 'Bloqueado' : 'Editable'}] Rostro: ${c.lock?.face || ''} | Pelo: ${c.lock?.hair || ''} | Ropa: ${c.lock?.clothing || ''} | Colores: ${c.lock?.colors || ''} | Voz: ${c.lock?.voice || ''}`
        )
        .join('\n\n'),
    },
    {
      id: 'memoria',
      title: `Memoria del Universo (${(project.memory || []).length})`,
      content: (project.memory || [])
        .map((m) => `[${m.category.toUpperCase()}] ${m.title}: ${m.detail} (${m.source})`)
        .join('\n'),
    },
    {
      id: 'prompts',
      title: `Prompts NEXO INFINITY (${project.frames.length})`,
      content: project.frames
        .map((f) => `Cuadro ${f.order} — ${f.title}:\n${f.imagePrompt}`)
        .join('\n\n'),
    },
    ...FORMAT_META.map((m) => ({
      id: `fmt-${m.id}`,
      title: `Formato: ${m.label}`,
      content: project.formats[m.id] || '',
    })),
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-12">
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-[#EAB44A]/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-10 h-44 w-44 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F7CC6B]">
              <Package className="h-4 w-4" />
              Actualización 8 · Exportación ordenada y real desde tu navegador
            </span>
            <span className="rounded-lg border border-[#34A876]/40 bg-[#34A876]/14 px-2.5 py-1 text-[11px] font-semibold text-[#7BE0B2]">
              Sin pagos · Sin claves · Datos reales
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO EXPORT MASTER
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Descarga todo lo creado en «{project.title}» ({project.frames.length} cuadros reales):
            proyecto JSON, guion TXT/Markdown, biblia de producción, cuadros con tiempos y ritmo
            visual, subtítulos SRT/VTT, voces y audio, informe de producción y un paquete completo
            en un solo archivo. Revisa la vista previa y el tamaño antes de descargar.
          </p>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('lienzo')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <Film className="h-3.5 w-3.5 text-[#C4B5FD]" />
              INFINITY
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cinema')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <Clapperboard className="h-3.5 w-3.5 text-[#93C5FD]" />
              CINEMA
            </button>
            <button
              type="button"
              onClick={() => onNavigate('biblia')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <BookOpenText className="h-3.5 w-3.5 text-[#F7CC6B]" />
              PRODUCTION BIBLE
            </button>
            <button
              type="button"
              onClick={() => onNavigate('audio')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <Headphones className="h-3.5 w-3.5 text-[#C4B5FD]" />
              AUDIO DIRECTOR
            </button>
            <button
              type="button"
              onClick={() => onNavigate('produccion')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <ListChecks className="h-3.5 w-3.5 text-[#7BE0B2]" />
              PRODUCTION MANAGER
            </button>
            <button
              type="button"
              onClick={() => onNavigate('recovery')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <HardDrive className="h-3.5 w-3.5 text-[#7BE0B2]" />
              RECOVERY
            </button>
          </div>
        </div>
      </div>

      <QualityGateBar
        project={project}
        contextLabel="Antes de exportar"
        onApplyProject={onApplyProject}
        onNavigate={onNavigate}
      />

      {notice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 p-3.5 text-sm text-[#D7F5E8]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
            <X className="h-4 w-4 text-[#7BE0B2]" />
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="grid grid-cols-3 gap-2">
        {(
          [
            { id: 'exportar', label: `Exportar (${artifacts.length})`, icon: Download },
            { id: 'historial', label: `Historial (${history.length})`, icon: History },
            { id: 'pruebas', label: 'Validar formatos', icon: FlaskConical },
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

      {/* TAB 1: EXPORTAR FORMATOS */}
      {tab === 'exportar' && (
        <div className="space-y-6">
          {/* Honest Final Video Card */}
          <div className="space-y-3 rounded-2xl border border-[#EAB44A]/40 bg-[#1B150A]/75 p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#F7CC6B]" />
                <div className="space-y-1 text-xs leading-relaxed">
                  <p className="text-sm font-bold text-[#FDE6A8]">
                    Video final MP4: preparado, aún no exporta video
                  </p>
                  <p className="text-[#E5E7EB]">
                    Para no prometer nada no probado: esta app no genera ni cobra exportación de video
                    MP4 final en la nube. Puedes reproducir tu vista previa animada local con voces y
                    música dentro de NEXO CINEMA y descargar aquí el paquete completo (guion, cuadros,
                    subtítulos SRT/VTT y audio).
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('cinema')}
                className="btn-violet min-h-[42px] shrink-0 rounded-xl px-4 text-xs font-semibold"
              >
                Abrir NEXO CINEMA
              </button>
            </div>
            <HideAiLogoSwitch extraNote="Aplica a nuevas imágenes generadas; NexoVerse no exporta video IA en la nube ni añade marcas propias sobre archivos." />
          </div>

          {/* 10 Real Export Artifacts */}
          <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {artifacts.map((art) => {
              const isBundle = art.id === 'paquete_completo';
              return (
                <div
                  key={art.id}
                  className={`cinema-card flex flex-col justify-between gap-4 rounded-2xl p-5 ${
                    isBundle ? 'border-[#EAB44A]/50 bg-gradient-to-br from-[#191628] to-[#0D1020] md:col-span-2' : ''
                  }`}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="font-display text-lg font-bold text-white">{art.label}</h2>
                      <span className="font-mono-num rounded-md border border-violet-300/25 bg-[#080B18] px-2.5 py-0.5 text-[11px] font-semibold text-[#7BE0B2]">
                        {formatByteSize(art.bytes)}
                      </span>
                    </div>
                    <p className="text-xs leading-relaxed text-[#AEB7D1]">{art.description}</p>
                    <p className="font-mono-num text-[11px] text-[#7E88AD]">{art.filename}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewArtifact(art)}
                      className="btn-violet inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                    >
                      <Eye className="h-4 w-4 text-[#C4B5FD]" />
                      Vista previa
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDownloadArtifact(art)}
                      className="btn-gold inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
                    >
                      <Download className="h-4 w-4" />
                      Descargar
                    </button>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Copy Individual Sections (preserved) */}
          <section className="space-y-4">
            <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Copiar cada sección por separado
            </h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sectionsToCopy.map((sec) => (
                <button
                  key={sec.id}
                  type="button"
                  onClick={() => handleCopy(sec.id, sec.content)}
                  className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border border-white/[0.08] bg-[#12161F] px-4 text-left text-sm font-medium text-[#E6E8EE] transition-colors hover:border-[#E5A93B]/50"
                >
                  <span className="truncate">{sec.title}</span>
                  {copiedId === sec.id ? (
                    <Check className="h-4 w-4 shrink-0 text-[#7BE0B2]" />
                  ) : (
                    <Copy className="h-4 w-4 shrink-0 text-[#E5A93B]" />
                  )}
                </button>
              ))}
            </div>
          </section>

          {/* Import Project (preserved) */}
          <section className="space-y-4 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 sm:p-6">
            <div>
              <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
                Importar un proyecto guardado
              </h2>
              <p className="mt-1 text-sm text-[#98A2B3]">
                Sube un archivo .json exportado anteriormente o pega su contenido abajo.
              </p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={handleFileChange}
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex min-h-[46px] items-center gap-2 rounded-lg border border-white/[0.14] bg-white/[0.05] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-white/[0.1]"
            >
              <Upload className="h-4 w-4 text-[#E5A93B]" />
              Seleccionar archivo .json
            </button>
            <textarea
              rows={4}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
              placeholder="O pega aquí el texto JSON del proyecto..."
              className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] p-3 font-mono text-xs text-[#E6E8EE]"
            />
            <button
              type="button"
              disabled={!importText.trim()}
              onClick={() => processJsonString(importText)}
              className="min-h-[44px] rounded-lg bg-white/[0.1] px-5 text-sm font-medium text-[#F4F1EA] hover:bg-white/[0.16] disabled:opacity-40"
            >
              Importar desde el texto
            </button>
            {importStatus && (
              <p className={`text-sm ${importStatus.type === 'ok' ? 'text-[#7BE0B2]' : 'text-[#F28D99]'}`}>
                {importStatus.text}
              </p>
            )}
          </section>
        </div>
      )}

      {/* TAB 2: HISTORIAL DE EXPORTACIONES */}
      {tab === 'historial' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold text-white">
            Historial de exportaciones ({history.length})
          </h2>
          {history.length === 0 ? (
            <p className="text-sm text-[#9EA7C2]">
              Todavía no has descargado ningún archivo desde NEXO EXPORT MASTER. Cada descarga quedará
              registrada aquí con fecha, nombre y tamaño.
            </p>
          ) : (
            <div className="space-y-2.5">
              {history.map((h) => (
                <div
                  key={h.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-violet-300/[0.14] bg-[#080B18]/80 px-4 py-3 text-xs"
                >
                  <div className="space-y-0.5 min-w-0">
                    <p className="font-semibold text-white">{h.label}</p>
                    <p className="font-mono-num text-[#9EA7C2] truncate">{h.filename}</p>
                  </div>
                  <div className="text-right font-mono-num">
                    <p className="text-[#7BE0B2] font-semibold">{formatByteSize(h.bytes)}</p>
                    <p className="text-[11px] text-[#7E88AD]">
                      {new Date(h.date).toLocaleString('es-ES')}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* TAB 3: PRUEBAS INTERNAS DE ESTRUCTURA */}
      {tab === 'pruebas' && (
        <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-white">
                <FlaskConical className="h-5 w-5 text-[#F7CC6B]" />
                Validación interna de los 10 formatos
              </h2>
              <p className="mt-1 text-xs text-[#AEB7D1]">
                Genera cada formato desde los datos reales de «{project.title}» y comprueba su estructura (JSON, SRT, VTT, Markdown, texto y paquete completo).
              </p>
            </div>
            <button
              type="button"
              onClick={handleRunTests}
              className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
            >
              <FlaskConical className="h-4 w-4" />
              Validar los 10 formatos
            </button>
          </div>
          {selfTests && (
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

      {/* PREVIEW MODAL */}
      {previewArtifact && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setPreviewArtifact(null)}
        >
          <div
            className="cinema-card flex max-h-[86vh] w-full max-w-3xl flex-col gap-4 rounded-2xl border border-[#EAB44A]/45 p-5 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#F7CC6B]">
                  Vista previa · {formatByteSize(previewArtifact.bytes)}
                </p>
                <h3 className="font-display text-xl font-bold text-white truncate">
                  {previewArtifact.label}
                </h3>
                <p className="font-mono-num text-[11px] text-[#9EA7C2]">
                  {previewArtifact.filename}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar vista previa"
                onClick={() => setPreviewArtifact(null)}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/[0.08] text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <pre className="flex-1 overflow-auto rounded-xl border border-violet-300/[0.15] bg-[#070914] p-4 font-mono text-[11px] leading-relaxed text-[#E4DCFF] whitespace-pre-wrap break-words">
              {previewArtifact.content.slice(0, 12000)}
              {previewArtifact.content.length > 12000
                ? `\n\n… (vista previa recortada a 12,000 caracteres; al descargar recibirás los ${formatByteSize(previewArtifact.bytes)} completos)`
                : ''}
            </pre>

            <div className="flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => handleCopy('preview', previewArtifact.content)}
                className="btn-violet inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
              >
                <Copy className="h-4 w-4 text-[#F7CC6B]" />
                {copiedId === 'preview' ? 'Copiado' : 'Copiar texto'}
              </button>
              <button
                type="button"
                onClick={() => {
                  handleDownloadArtifact(previewArtifact);
                  setPreviewArtifact(null);
                }}
                className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
              >
                <Download className="h-4 w-4" />
                Descargar archivo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
