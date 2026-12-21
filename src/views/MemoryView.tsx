import { useRef, useState } from 'react';
import {
  AlertTriangle,
  Database,
  Download,
  GitBranch,
  Network,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  MemoryCoreBucket,
  MemoryCoreItem,
  MemoryFact,
  NavSection,
  NexoProject,
} from '../types';
import { buildMemoryGraph } from '../lib/advancedStudio';
import {
  isIndexedDbAvailable,
  saveProjectsToIndexedDB,
} from '../lib/indexedDbStore';
import { downloadTextFile, safeSlug } from '../lib/exportUtils';
import { uid } from '../lib/storyGenerator';

interface MemoryViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onNavigate?: (section: NavSection) => void;
}

const CAT_LABELS: Record<MemoryFact['category'], string> = {
  hecho: 'Hecho',
  relacion: 'Relación',
  decision: 'Decisión',
};

const BUCKET_LABELS: Record<MemoryCoreBucket, { label: string; hint: string }> = {
  daniel: { label: 'Daniel (gustos)', hint: 'Tus preferencias personales de estilo, ritmo y voz' },
  proyecto: { label: 'Proyecto', hint: 'Reglas, hechos y secretos de esta historia' },
  tecnica: { label: 'Técnica', hint: 'Formato, FPS, audio, exportación y ajustes locales' },
  produccion: { label: 'Producción', hint: 'Prioridades, entregas y notas por capítulo' },
};

export function MemoryView({ project, onUpdateProject, onNavigate }: MemoryViewProps) {
  const [filter, setFilter] = useState<'all' | MemoryFact['category']>('all');
  const [newTitle, setNewTitle] = useState('');
  const [newDetail, setNewDetail] = useState('');
  const [newCategory, setNewCategory] = useState<MemoryFact['category']>('hecho');

  // MEMORY CORE state
  const [coreBucket, setCoreBucket] = useState<MemoryCoreBucket>('daniel');
  const [coreTitle, setCoreTitle] = useState('');
  const [coreDetail, setCoreDetail] = useState('');
  const [coreNotice, setCoreNotice] = useState<string | null>(null);
  const coreFileRef = useRef<HTMLInputElement | null>(null);

  const memory = project.memory || [];
  const memoryCore = project.memoryCore || [];
  const filtered = filter === 'all' ? memory : memory.filter((m) => m.category === filter);
  const filteredCore = memoryCore.filter((m) => m.bucket === coreBucket);
  const graph = buildMemoryGraph(project);
  const idbOk = isIndexedDbAvailable();

  const addCoreItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!coreTitle.trim()) return;
    const item: MemoryCoreItem = {
      id: uid('mc'),
      bucket: coreBucket,
      title: coreTitle.trim(),
      detail: coreDetail.trim() || 'Guardado en MEMORY CORE.',
      createdAt: new Date().toISOString(),
      source: 'MEMORY CORE',
    };
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      memoryCore: [item, ...(p.memoryCore || [])],
    }));
    setCoreTitle('');
    setCoreDetail('');
    setCoreNotice(`Guardado en memoria «${BUCKET_LABELS[coreBucket].label}».`);
  };

  const removeCoreItem = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      memoryCore: (p.memoryCore || []).filter((m) => m.id !== id),
    }));
  };

  const syncIndexedDb = async () => {
    const res = await saveProjectsToIndexedDB([project]);
    if (res.ok && res.syncedAt) {
      onUpdateProject((p) => ({ ...p, lastIndexedDbSyncAt: res.syncedAt }));
      setCoreNotice('Respaldo de MEMORY CORE guardado en IndexedDB además de localStorage.');
    } else {
      setCoreNotice(res.error || 'No se pudo respaldar en IndexedDB.');
    }
  };

  const exportMemoryJson = () => {
    const payload = JSON.stringify(
      {
        projectTitle: project.title,
        exportedAt: new Date().toISOString(),
        memory: project.memory || [],
        memoryCore: project.memoryCore || [],
      },
      null,
      2
    );
    downloadTextFile(`${safeSlug(project.title)}-memory-core.json`, payload, 'application/json;charset=utf-8');
    setCoreNotice('MEMORY CORE exportado en JSON.');
  };

  const importMemoryJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        const incomingCore = Array.isArray(parsed.memoryCore) ? parsed.memoryCore : [];
        const incomingMem = Array.isArray(parsed.memory) ? parsed.memory : [];
        onUpdateProject((p) => ({
          ...p,
          updatedAt: new Date().toISOString(),
          memoryCore: [...incomingCore, ...(p.memoryCore || [])],
          memory: [...incomingMem, ...(p.memory || [])],
        }));
        setCoreNotice(`Importados ${incomingCore.length} registros de MEMORY CORE y ${incomingMem.length} hechos.`);
      } catch {
        setCoreNotice('El archivo JSON no es válido para MEMORY CORE.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const addFact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const fact: MemoryFact = {
      id: uid('mem'),
      category: newCategory,
      title: newTitle.trim(),
      detail: newDetail.trim() || 'Registrado manualmente para mantener coherencia.',
      source: 'Edición manual',
    };
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      memory: [fact, ...(p.memory || [])],
    }));
    setNewTitle('');
    setNewDetail('');
  };

  const updateFact = (id: string, patch: Partial<MemoryFact>) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      memory: (p.memory || []).map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));
  };

  const removeFact = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      memory: (p.memory || []).filter((m) => m.id !== id),
    }));
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-14 -top-14 h-44 w-44 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div className="relative space-y-1.5">
          <p className="text-xs font-medium text-[#C4B5FD]">
            Continuidad viva · Coherencia de toda la saga
          </p>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Memoria del Universo
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
            Guarda hechos, reglas, secretos, relaciones, línea de tiempo y decisiones de «{project.title}»
            para que cada capítulo, cuadro y formato sea coherente. Se actualiza automáticamente con
            NEXO MIND y NEXO FLOW.
          </p>
        </div>
      </div>

      {/* MEMORY CORE — 4 Separate Memories + IndexedDB + Export/Import */}
      <section className="cinema-card space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#7BE0B2]">
              <Database className="h-4 w-4" />
              MEMORY CORE · IndexedDB + localStorage
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              4 memorias separadas
            </h2>
            <p className="text-xs text-[#9EA7C2]">
              IndexedDB: <strong className={idbOk ? 'text-[#7BE0B2]' : 'text-[#F7CC6B]'}>{idbOk ? 'Disponible' : 'No disponible'}</strong>
              {project.lastIndexedDbSyncAt
                ? ` · Último respaldo: ${new Date(project.lastIndexedDbSyncAt).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
                : ''}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={syncIndexedDb}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Database className="h-3.5 w-3.5 text-[#7BE0B2]" />
              Guardar en IndexedDB
            </button>
            <button
              type="button"
              onClick={exportMemoryJson}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Download className="h-3.5 w-3.5 text-[#F7CC6B]" />
              Exportar JSON
            </button>
            <input
              ref={coreFileRef}
              type="file"
              accept=".json,application/json"
              className="hidden"
              onChange={importMemoryJson}
            />
            <button
              type="button"
              onClick={() => coreFileRef.current?.click()}
              className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
            >
              <Upload className="h-3.5 w-3.5 text-[#C4B5FD]" />
              Importar JSON
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {(['daniel', 'proyecto', 'tecnica', 'produccion'] as MemoryCoreBucket[]).map((b) => (
            <button
              key={b}
              type="button"
              onClick={() => setCoreBucket(b)}
              className={`min-h-[44px] rounded-xl border px-3 text-left text-xs font-semibold transition-all ${
                coreBucket === b
                  ? 'border-[#EAB44A]/65 bg-[#EAB44A]/18 text-[#FBE1A0]'
                  : 'border-violet-300/[0.15] bg-[#0B0E1E] text-[#C4CCE2]'
              }`}
            >
              {BUCKET_LABELS[b].label}{' '}
              <span className="font-mono-num opacity-80">
                ({memoryCore.filter((m) => m.bucket === b).length})
              </span>
            </button>
          ))}
        </div>

        {coreNotice && (
          <p className="rounded-xl border border-[#34A876]/40 bg-[#34A876]/12 px-3.5 py-2 text-xs text-[#D7F5E8]">
            {coreNotice}
          </p>
        )}

        <form onSubmit={addCoreItem} className="grid grid-cols-1 gap-2.5 sm:grid-cols-12">
          <input
            value={coreTitle}
            onChange={(e) => setCoreTitle(e.target.value)}
            placeholder={`Nuevo dato para ${BUCKET_LABELS[coreBucket].label}...`}
            className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white sm:col-span-4"
          />
          <input
            value={coreDetail}
            onChange={(e) => setCoreDetail(e.target.value)}
            placeholder={BUCKET_LABELS[coreBucket].hint}
            className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white sm:col-span-5"
          />
          <button
            type="submit"
            disabled={!coreTitle.trim()}
            className="btn-gold min-h-[44px] rounded-xl px-4 text-xs font-semibold disabled:opacity-40 sm:col-span-3"
          >
            Guardar aquí
          </button>
        </form>

        {filteredCore.length > 0 && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filteredCore.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-2 rounded-xl border border-violet-300/[0.14] bg-[#0B0E1E] p-3.5 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-semibold text-white">{item.title}</p>
                  <p className="text-[#AEB7D1]">{item.detail}</p>
                </div>
                <button
                  type="button"
                  aria-label="Eliminar de MEMORY CORE"
                  onClick={() => removeCoreItem(item.id)}
                  className="text-[#9EA7C2] hover:text-[#FCA5A5]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* CONTINUITY & MEMORY GRAPH */}
      <section className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#C4B5FD]">
              <Network className="h-4 w-4 text-[#F7CC6B]" />
              CONTINUITY & MEMORY GRAPH
            </div>
            <h2 className="mt-1 font-display text-xl font-semibold text-white">
              Mapa visual de relaciones y detector de contradicciones
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="font-mono-num text-xs text-[#F7CC6B]">
              {graph.nodes.length} nodos · {graph.edges.length} enlaces · {graph.contradictions.length} alerta(s)
            </span>
            {onNavigate && (
              <>
                <button
                  type="button"
                  onClick={() => onNavigate('conexiones')}
                  className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                >
                  <GitBranch className="h-3.5 w-3.5 text-[#7BE0B2]" />
                  Abrir NEXO SCENE CONNECTOR
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('biblia')}
                  className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                >
                  Abrir PRODUCTION BIBLE
                </button>
              </>
            )}
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-violet-300/[0.15] bg-[#070914] p-3">
          <svg viewBox="0 0 900 420" className="min-w-[680px] h-auto w-full">
            {graph.edges.map((ed, i) => {
              const a = graph.nodes.find((n) => n.id === ed.from);
              const b = graph.nodes.find((n) => n.id === ed.to);
              if (!a || !b) return null;
              return (
                <line
                  key={i}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="rgba(167,139,250,0.28)"
                  strokeWidth="1.5"
                />
              );
            })}
            {graph.nodes.map((node) => {
              const color =
                node.kind === 'personaje'
                  ? '#EAB44A'
                  : node.kind === 'lugar'
                    ? '#60A5FA'
                    : node.kind === 'secreto'
                      ? '#F472B6'
                      : '#7BE0B2';
              return (
                <g key={node.id}>
                  <rect
                    x={node.x - 76}
                    y={node.y - 18}
                    width={152}
                    height={36}
                    rx={10}
                    fill="#11152A"
                    stroke={color}
                    strokeWidth="1.5"
                  />
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#F4F1EA"
                  >
                    {node.label}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>

        {graph.contradictions.length === 0 ? (
          <p className="text-xs text-[#7BE0B2]">
            Sin contradicciones detectadas entre personajes, capítulos y escenas.
          </p>
        ) : (
          <div className="space-y-2">
            {graph.contradictions.map((c) => (
              <div
                key={c.id}
                className="flex items-start gap-2.5 rounded-xl border border-amber-300/40 bg-amber-500/12 p-3 text-xs text-[#FDE68A]"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">{c.title}</p>
                  <p className="opacity-90">{c.detail}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add new continuity entry */}
      <form
        onSubmit={addFact}
        className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6"
      >
        <h2 className="font-display text-base font-semibold text-white">
          Registrar nuevo dato de continuidad
        </h2>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
          <div className="sm:col-span-3">
            <select
              aria-label="Tipo de registro"
              value={newCategory}
              onChange={(e) => setNewCategory(e.target.value as MemoryFact['category'])}
              className="min-h-[46px] w-full rounded-xl border border-violet-300/[0.18] bg-[#080B18] px-3 text-sm text-white"
            >
              <option value="hecho" className="bg-[#0F1224]">Hecho</option>
              <option value="relacion" className="bg-[#0F1224]">Relación</option>
              <option value="decision" className="bg-[#0F1224]">Decisión</option>
            </select>
          </div>
          <div className="sm:col-span-9">
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Título breve (ej: Clara no recuerda el último eclipse)"
              className="min-h-[46px] w-full rounded-xl border border-violet-300/[0.18] bg-[#080B18] px-3.5 text-sm text-white placeholder:text-[#7480A1]"
            />
          </div>
        </div>
        <textarea
          rows={2}
          value={newDetail}
          onChange={(e) => setNewDetail(e.target.value)}
          placeholder="Detalle que no debe contradecirse en ningún formato ni capítulo..."
          className="w-full rounded-xl border border-violet-300/[0.18] bg-[#080B18] p-3.5 text-sm text-[#ECEFF6] placeholder:text-[#7480A1]"
        />
        <button
          type="submit"
          disabled={!newTitle.trim()}
          className="btn-gold flex min-h-[46px] items-center gap-2 rounded-xl px-5 text-sm font-semibold disabled:opacity-40"
        >
          <Plus className="h-4 w-4" />
          Guardar en Memoria
        </button>
      </form>

      {/* Filter & Memory Facts */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-white">
            Hechos, relaciones y decisiones{' '}
            <span className="font-mono-num text-[#F7CC6B]">({filtered.length})</span>
          </h2>
          <div className="flex items-center rounded-xl border border-violet-300/[0.16] bg-[#0F1224] p-1">
            {(['all', 'hecho', 'relacion', 'decision'] as const).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setFilter(cat)}
                className={`min-h-[36px] rounded-lg px-3 text-xs font-medium whitespace-nowrap transition-all ${
                  filter === cat
                    ? 'bg-gradient-to-r from-[#EAB44A]/25 to-violet-500/25 text-[#FBE1A0]'
                    : 'text-[#9EA7C2] hover:text-white'
                }`}
              >
                {cat === 'all' ? 'Todo' : CAT_LABELS[cat]}
              </button>
            ))}
          </div>
        </div>

        <div className="cinema-card divide-y divide-violet-300/[0.1] overflow-hidden rounded-2xl">
          {filtered.length === 0 ? (
            <p className="p-6 text-sm text-[#9EA7C2]">
              Aún no hay registros en esta categoría.
            </p>
          ) : (
            filtered.map((item) => (
              <div
                key={item.id}
                className="space-y-2.5 p-5 transition-colors hover:bg-violet-500/[0.04]"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#9EA7C2]">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-[#F7CC6B]">{CAT_LABELS[item.category]}</span>
                    <span aria-hidden="true">·</span>
                    <span className="text-[#C4B5FD]">{item.source}</span>
                  </div>
                  <button
                    type="button"
                    aria-label="Eliminar registro"
                    onClick={() => removeFact(item.id)}
                    className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-xl border border-transparent text-[#9EA7C2] transition-colors hover:border-[#E05263]/50 hover:text-[#FCA5A5]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <input
                  value={item.title}
                  onChange={(e) => updateFact(item.id, { title: e.target.value })}
                  className="w-full border-b border-transparent bg-transparent pb-0.5 font-display text-base font-semibold text-white transition-colors focus:border-[#EAB44A]/70 focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={item.detail}
                  onChange={(e) => updateFact(item.id, { detail: e.target.value })}
                  className="w-full rounded-xl border border-violet-300/[0.12] bg-[#080B18] p-3 text-sm leading-relaxed text-[#C4CCE2]"
                />
              </div>
            ))
          )}
        </div>
      </section>

      {/* Live linked summary from Universe: Rules, Secrets, Timeline */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="cinema-card space-y-3 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white">Reglas vigentes</h3>
            <span className="font-mono-num text-xs font-semibold text-[#F7CC6B]">
              {project.universe.rules.length}
            </span>
          </div>
          <div className="luminous-line h-[1px] w-full opacity-45" aria-hidden="true" />
          <ul className="space-y-2 text-sm leading-relaxed text-[#C4CCE2] list-disc list-inside">
            {project.universe.rules.map((r, i) => (
              <li key={i}>{r}</li>
            ))}
          </ul>
        </div>
        <div className="cinema-card space-y-3 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white">Secretos activos</h3>
            <span className="font-mono-num text-xs font-semibold text-[#C4B5FD]">
              {project.universe.secrets.length}
            </span>
          </div>
          <div className="luminous-line h-[1px] w-full opacity-45" aria-hidden="true" />
          <ul className="space-y-2 text-sm leading-relaxed text-[#C4CCE2] list-disc list-inside">
            {project.universe.secrets.map((s, i) => (
              <li key={i}>{s}</li>
            ))}
          </ul>
        </div>
        <div className="cinema-card space-y-3 rounded-2xl p-5">
          <div className="flex items-center justify-between gap-2">
            <h3 className="font-display text-base font-semibold text-white">Línea de tiempo</h3>
            <span className="font-mono-num text-xs font-semibold text-[#93C5FD]">
              {project.universe.timeline.length}
            </span>
          </div>
          <div className="luminous-line h-[1px] w-full opacity-45" aria-hidden="true" />
          <ul className="space-y-2.5 text-sm leading-relaxed text-[#C4CCE2]">
            {project.universe.timeline.map((t) => (
              <li key={t.id}>
                <span className="font-mono-num text-xs font-semibold text-[#F7CC6B]">{t.era}</span>
                <span className="text-[#9EA7C2]"> · </span>
                <span className="text-white">{t.title}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
    </div>
  );
}
