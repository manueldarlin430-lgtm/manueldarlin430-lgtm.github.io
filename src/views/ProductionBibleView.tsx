import { useMemo, useState } from 'react';
import { WorldPropagationBanner } from '../components/WorldPropagationBanner';
import {
  AlertTriangle,
  BookOpenText,
  BrainCircuit,
  CheckCircle2,
  Clapperboard,
  Clock,
  Download,
  Film,
  FlaskConical,
  GitBranch,
  History,
  MapPin,
  Mic2,
  Palette,
  Plus,
  ScanFace,
  ScrollText,
  Search,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import {
  BibleContradictionWarning,
  BibleSelfTestResult,
  BibleVisualStyle,
  CharacterData,
  NavSection,
  NexoProject,
  TimelineEvent,
  WorldLocation,
} from '../types';
import {
  appendBibleHistory,
  buildBibleVoicesSummary,
  countCharacterFrameAppearances,
  detectBibleContradictionsOnEdit,
  exportBibleAsJson,
  exportBibleAsMarkdown,
  exportBibleAsText,
  getBibleCompletionStats,
  getVisualStyleFromProject,
  isFieldFilled,
  runProductionBibleSelfTests,
} from '../lib/productionBible';
import { computeVisualRhythm } from '../lib/actionDirector';
import { analyzeSceneConnections } from '../lib/sceneConnector';
import { downloadTextFile, safeSlug } from '../lib/exportUtils';
import { uid } from '../lib/storyGenerator';

interface ProductionBibleViewProps {
  project: NexoProject;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

function StatusBadge({ filled }: { filled: boolean }) {
  return filled ? (
    <span className="rounded-md border border-[#34A876]/40 bg-[#34A876]/14 px-2 py-0.5 text-[10px] font-semibold text-[#7BE0B2]">
      Del proyecto
    </span>
  ) : (
    <span className="rounded-md border border-[#EAB44A]/45 bg-[#EAB44A]/14 px-2 py-0.5 text-[10px] font-semibold text-[#FDE6A8]">
      Por completar
    </span>
  );
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('es-ES', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function ProductionBibleView({
  project,
  onApplyProject,
  onNavigate,
}: ProductionBibleViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [warnings, setWarnings] = useState<BibleContradictionWarning[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const [selfTests, setSelfTests] = useState<BibleSelfTestResult[] | null>(null);

  // Add item form states
  const [newLocName, setNewLocName] = useState('');
  const [newLocDesc, setNewLocDesc] = useState('');
  const [newRule, setNewRule] = useState('');
  const [newEventEra, setNewEventEra] = useState('');
  const [newEventTitle, setNewEventTitle] = useState('');
  const [newEventDesc, setNewEventDesc] = useState('');

  const style = useMemo(() => getVisualStyleFromProject(project), [project]);
  const rhythm = useMemo(() => computeVisualRhythm(project.frames || []), [project.frames]);
  const continuity = useMemo(() => analyzeSceneConnections(project), [project]);
  const voices = useMemo(() => buildBibleVoicesSummary(project), [project]);
  const stats = useMemo(() => getBibleCompletionStats(project), [project]);
  const history = project.bibleHistory || [];

  const q = searchQuery.trim().toLowerCase();
  const matches = (...texts: (string | undefined | null)[]) => {
    if (!q) return true;
    return texts.some((t) => (t || '').toLowerCase().includes(q));
  };

  const filteredChars = useMemo(
    () =>
      project.characters.filter((c) =>
        matches(c.name, c.role, c.appearance, c.personality, c.relationships, c.speechStyle, c.lock?.voice)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.characters, q]
  );

  const filteredLocations = useMemo(
    () => project.universe.locations.filter((l) => matches(l.name, l.description)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.universe.locations, q]
  );

  const filteredRules = useMemo(
    () =>
      project.universe.rules
        .map((text, idx) => ({ text, idx }))
        .filter((r) => matches(r.text)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.universe.rules, q]
  );

  const filteredVoices = useMemo(
    () =>
      voices.filter((v) => matches(v.characterName, v.role, v.voiceDesc, v.speechStyle)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [voices, q]
  );

  const filteredTimeline = useMemo(
    () => project.universe.timeline.filter((e) => matches(e.era, e.title, e.description)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.universe.timeline, q]
  );

  const filteredChapters = useMemo(
    () => project.chapters.filter((ch) => matches(ch.title, ch.summary, ch.cliffhanger)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [project.chapters, q]
  );

  const commitChange = (
    section: string,
    field: string,
    previousValue: string,
    newValue: string,
    updater: (p: NexoProject) => NexoProject
  ) => {
    if (previousValue === newValue) return;
    const foundWarnings = detectBibleContradictionsOnEdit(
      project,
      section,
      field,
      previousValue,
      newValue
    );
    const updatedBase = updater(project);
    const nextProject: NexoProject = {
      ...updatedBase,
      updatedAt: new Date().toISOString(),
      bibleHistory: appendBibleHistory(
        project,
        section,
        field,
        previousValue,
        newValue,
        foundWarnings
      ),
    };
    onApplyProject(nextProject);
    if (foundWarnings.length > 0) {
      setWarnings((prev) => [...foundWarnings, ...prev].slice(0, 6));
      setNotice(`Guardado en «${section}» con ${foundWarnings.length} aviso(s) de contradicción (sin bloquear ni corregir en silencio).`);
    } else {
      setNotice(`Cambio guardado en la Biblia (${section} · ${field}).`);
    }
  };

  const handleUpdateChar = (
    char: CharacterData,
    field: 'appearance' | 'personality' | 'relationships' | 'speechStyle' | 'voice',
    newValue: string
  ) => {
    const prevValue = field === 'voice' ? char.lock?.voice || '' : char[field] || '';
    commitChange('Personajes', `${char.name} · ${field}`, prevValue, newValue, (p) => ({
      ...p,
      characters: p.characters.map((c) => {
        if (c.id !== char.id) return c;
        if (field === 'voice') {
          return { ...c, lock: { ...c.lock, voice: newValue } };
        }
        return { ...c, [field]: newValue };
      }),
    }));
  };

  const handleUpdateVoiceSettings = (charId: string, charName: string, pitch: number, rate: number) => {
    const prev = project.characterVoiceSettings?.[charId];
    const prevStr = prev ? `tono ${prev.pitch}, vel ${prev.rate}` : 'predeterminada';
    const nextStr = `tono ${pitch}, vel ${rate}`;
    commitChange('Voces', `${charName} · síntesis`, prevStr, nextStr, (p) => ({
      ...p,
      characterVoiceSettings: {
        ...(p.characterVoiceSettings || {}),
        [charId]: { pitch, rate },
      },
    }));
  };

  const handleUpdateLocation = (loc: WorldLocation, patch: Partial<WorldLocation>) => {
    const prev = patch.name !== undefined ? loc.name : loc.description;
    const next = patch.name !== undefined ? patch.name : patch.description || '';
    commitChange('Lugares', loc.name, prev, next, (p) => ({
      ...p,
      universe: {
        ...p.universe,
        locations: p.universe.locations.map((l) => (l.id === loc.id ? { ...l, ...patch } : l)),
      },
    }));
  };

  const handleAddLocation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLocName.trim()) return;
    const loc: WorldLocation = {
      id: uid('loc'),
      name: newLocName.trim(),
      description: newLocDesc.trim(),
    };
    commitChange('Lugares', `Nuevo lugar: ${loc.name}`, '(no existía)', loc.name, (p) => ({
      ...p,
      universe: {
        ...p.universe,
        locations: [...p.universe.locations, loc],
      },
    }));
    setNewLocName('');
    setNewLocDesc('');
  };

  const handleUpdateRule = (idx: number, prevText: string, newText: string) => {
    commitChange('Reglas', `Regla #${idx + 1}`, prevText, newText, (p) => ({
      ...p,
      universe: {
        ...p.universe,
        rules: p.universe.rules.map((r, i) => (i === idx ? newText : r)),
      },
    }));
  };

  const handleAddRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRule.trim()) return;
    const clean = newRule.trim();
    commitChange('Reglas', 'Nueva regla del universo', '(no existía)', clean, (p) => ({
      ...p,
      universe: {
        ...p.universe,
        rules: [...p.universe.rules, clean],
      },
    }));
    setNewRule('');
  };

  const handleUpdateStyle = (field: keyof BibleVisualStyle, label: string, newValue: string) => {
    const prevValue = style[field] || '';
    commitChange('Estilo visual', label, prevValue, newValue, (p) => ({
      ...p,
      productionBibleStyle: {
        ...style,
        [field]: newValue,
      },
    }));
  };

  const handleUpdateEvent = (ev: TimelineEvent, patch: Partial<TimelineEvent>) => {
    const prev = patch.title !== undefined ? ev.title : patch.era !== undefined ? ev.era : ev.description;
    const next = patch.title !== undefined ? patch.title : patch.era !== undefined ? patch.era : patch.description || '';
    commitChange('Línea de tiempo', ev.title, prev, next, (p) => ({
      ...p,
      universe: {
        ...p.universe,
        timeline: p.universe.timeline.map((t) => (t.id === ev.id ? { ...t, ...patch } : t)),
      },
    }));
  };

  const handleAddEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEventTitle.trim()) return;
    const ev: TimelineEvent = {
      id: uid('tl'),
      era: newEventEra.trim() || 'Presente',
      title: newEventTitle.trim(),
      description: newEventDesc.trim(),
    };
    commitChange('Línea de tiempo', `Nuevo evento: ${ev.title}`, '(no existía)', `${ev.era} · ${ev.title}`, (p) => ({
      ...p,
      universe: {
        ...p.universe,
        timeline: [...p.universe.timeline, ev],
      },
    }));
    setNewEventEra('');
    setNewEventTitle('');
    setNewEventDesc('');
  };

  const handleExport = (fmt: 'txt' | 'md' | 'json') => {
    const slug = safeSlug(project.title);
    if (fmt === 'txt') {
      downloadTextFile(`${slug}-biblia-produccion.txt`, exportBibleAsText(project), 'text/plain;charset=utf-8');
      setNotice('Biblia exportada en texto (.txt) localmente.');
    } else if (fmt === 'md') {
      downloadTextFile(`${slug}-biblia-produccion.md`, exportBibleAsMarkdown(project), 'text/markdown;charset=utf-8');
      setNotice('Biblia exportada en Markdown (.md) localmente.');
    } else {
      downloadTextFile(`${slug}-biblia-produccion.json`, exportBibleAsJson(project), 'application/json;charset=utf-8');
      setNotice('Biblia exportada en JSON (.json) sin claves ni pagos.');
    }
  };

  const handleRunTests = () => {
    const res = runProductionBibleSelfTests(project);
    setSelfTests(res);
    setNotice(`Pruebas internas de la Biblia: ${res.filter((r) => r.passed).length}/${res.length} correctas.`);
  };

  const jumpTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="mx-auto max-w-6xl space-y-6 pb-14">
      <WorldPropagationBanner project={project} moduleId="biblia" onNavigate={onNavigate} />
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full bg-[#EAB44A]/14 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-16 left-12 h-44 w-44 rounded-full bg-violet-500/18 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-2 text-xs font-semibold text-[#F7CC6B]">
              <BookOpenText className="h-4 w-4" />
              Actualización 5 · Biblia viva de producción en un solo documento
            </span>
            <span className="rounded-lg border border-[#34A876]/40 bg-[#34A876]/14 px-2.5 py-1 text-[11px] font-semibold text-[#7BE0B2]">
              Sin pagos · Sin claves · Sin inventar datos
            </span>
          </div>

          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            NEXO PRODUCTION BIBLE
          </h1>
          <p className="max-w-3xl text-sm leading-relaxed text-[#AEB7D1]">
            Documento vivo de «{project.title}» alimentado directamente por tus{' '}
            <strong className="text-white">{project.characters.length}</strong> personajes,{' '}
            <strong className="text-white">{project.chapters.length}</strong> capítulos y{' '}
            <strong className="text-white">{project.frames.length}</strong> cuadros reales. Cada
            campo marca con honestidad si viene <strong className="text-[#7BE0B2]">Del proyecto</strong> o está{' '}
            <strong className="text-[#FDE6A8]">Por completar</strong>.
          </p>

          {/* Search + Exports */}
          <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9EA7C2]" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar personaje, lugar, regla, voz, evento..."
                className="min-h-[46px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] pl-10 pr-4 text-sm text-white placeholder-[#7E88AD]"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => handleExport('txt')}
                className="btn-violet inline-flex min-h-[46px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5 text-[#F7CC6B]" />
                TXT
              </button>
              <button
                type="button"
                onClick={() => handleExport('md')}
                className="btn-violet inline-flex min-h-[46px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5 text-[#7BE0B2]" />
                Markdown
              </button>
              <button
                type="button"
                onClick={() => handleExport('json')}
                className="btn-gold inline-flex min-h-[46px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" />
                JSON
              </button>
            </div>
          </div>

          {/* Module connections */}
          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('consistencia')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <ScanFace className="h-3.5 w-3.5 text-[#7BE0B2]" />
              CHARACTER CONSISTENCY
            </button>
            <button
              type="button"
              onClick={() => onNavigate('lienzo')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <Film className="h-3.5 w-3.5 text-[#C4B5FD]" />
              NEXO INFINITY
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cinema')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <Clapperboard className="h-3.5 w-3.5 text-[#93C5FD]" />
              NEXO CINEMA
            </button>
            <button
              type="button"
              onClick={() => onNavigate('calidad')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <ShieldCheck className="h-3.5 w-3.5 text-[#F7CC6B]" />
              QUALITY LAB
            </button>
            <button
              type="button"
              onClick={() => onNavigate('conexiones')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <GitBranch className="h-3.5 w-3.5 text-[#7BE0B2]" />
              SCENE CONNECTOR
            </button>
            <button
              type="button"
              onClick={() => onNavigate('memoria')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              <BrainCircuit className="h-3.5 w-3.5 text-[#C4B5FD]" />
              Memoria
            </button>
            <button
              type="button"
              onClick={() => onNavigate('produccion')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              PRODUCTION MANAGER
            </button>
            <button
              type="button"
              onClick={() => onNavigate('exportar')}
              className="btn-violet inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold"
            >
              EXPORT MASTER
            </button>
          </div>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Datos reales completos</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#7BE0B2]">
            {stats.filled}/{stats.total}
          </p>
          <p className="mt-0.5 text-[11px] text-[#7E88AD]">{stats.missing} por completar</p>
        </div>
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Universo real</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#F7CC6B]">
            {project.characters.length} pers.
          </p>
          <p className="mt-0.5 text-[11px] text-[#7E88AD]">
            {project.universe.locations.length} lugares · {project.universe.rules.length} reglas
          </p>
        </div>
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Ritmo visual medido</p>
          <p className="font-mono-num mt-1 text-2xl font-bold text-[#C4B5FD]">
            {rhythm.shotsPerMinute} pl/m
          </p>
          <p className="mt-0.5 text-[11px] text-[#7E88AD]">{rhythm.avgShotSec} s/plano (meta 2–3 s)</p>
        </div>
        <div className="cinema-card rounded-2xl p-4">
          <p className="text-xs text-[#9EA7C2]">Continuidad en vivo</p>
          <p className={`font-mono-num mt-1 text-2xl font-bold ${continuity.issues.length > 0 ? 'text-[#FDE6A8]' : 'text-[#7BE0B2]'}`}>
            {continuity.links.length} enl.
          </p>
          <p className="mt-0.5 text-[11px] text-[#7E88AD]">{continuity.issues.length} aviso(s) en Connector</p>
        </div>
      </div>

      {/* Notices & Non-blocking Contradiction Warnings */}
      {notice && (
        <div className="flex items-start gap-2.5 rounded-xl border border-[#34A876]/45 bg-[#34A876]/14 p-3.5 text-sm text-[#D7F5E8]">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#7BE0B2]" />
          <span className="flex-1">{notice}</span>
          <button type="button" onClick={() => setNotice(null)} aria-label="Cerrar aviso">
            <X className="h-4 w-4 text-[#7BE0B2]" />
          </button>
        </div>
      )}

      {warnings.length > 0 && (
        <div className="space-y-2 rounded-2xl border border-[#EAB44A]/50 bg-[#1B150A]/80 p-4">
          <div className="flex items-center justify-between gap-2">
            <p className="inline-flex items-center gap-2 text-xs font-semibold text-[#FDE6A8]">
              <AlertTriangle className="h-4 w-4 text-[#F7CC6B]" />
              Avisos de contradicción al editar (no bloquean ni corrigen en silencio)
            </p>
            <button
              type="button"
              onClick={() => setWarnings([])}
              className="text-xs text-[#F7CC6B] underline"
            >
              Limpiar avisos
            </button>
          </div>
          {warnings.map((w) => (
            <div
              key={w.id}
              className="rounded-xl border border-[#EAB44A]/35 bg-[#080B18]/75 p-3 text-xs text-[#FDE6A8]"
            >
              <p className="font-semibold">[{w.section}] {w.title}</p>
              <p className="mt-0.5 text-[#E5E7EB]">{w.detail}</p>
            </div>
          ))}
        </div>
      )}

      {/* Document Table of Contents */}
      <nav aria-label="Índice de la Biblia" className="flex flex-wrap gap-2">
        {[
          { id: 'biblia-personajes', label: '1. Personajes' },
          { id: 'biblia-lugares', label: '2. Lugares' },
          { id: 'biblia-reglas', label: '3. Reglas' },
          { id: 'biblia-voces', label: '4. Voces' },
          { id: 'biblia-estilo', label: '5. Estilo visual' },
          { id: 'biblia-timeline', label: '6. Línea de tiempo' },
          { id: 'biblia-continuidad', label: '7. Continuidad' },
          { id: 'biblia-historial', label: `Historial (${history.length})` },
          { id: 'biblia-pruebas', label: 'Pruebas internas' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => jumpTo(item.id)}
            className="min-h-[38px] rounded-xl border border-violet-300/[0.18] bg-[#0B0E1E] px-3.5 text-xs font-semibold text-[#D6DDF0] hover:border-[#EAB44A]/55 hover:text-white"
          >
            {item.label}
          </button>
        ))}
      </nav>

      {/* SECTION 1: PERSONAJES */}
      <section id="biblia-personajes" className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-violet-300/[0.12] pb-3">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
            <Users className="h-5 w-5 text-[#F7CC6B]" />
            1. Personajes ({filteredChars.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('consistencia')}
            className="text-xs font-semibold text-[#7BE0B2] underline underline-offset-2"
          >
            Revisar fichas protegidas
          </button>
        </div>

        <div className="space-y-4">
          {filteredChars.length === 0 ? (
            <p className="text-sm text-[#9EA7C2]">Sin personajes que coincidan con tu búsqueda.</p>
          ) : (
            filteredChars.map((c) => {
              const count = countCharacterFrameAppearances(project, c.id, c.name);
              return (
                <article
                  key={c.id}
                  className="space-y-3 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-lg font-bold text-white">{c.name}</h3>
                      <p className="text-xs text-[#AEB7D1]">
                        {c.role} · {c.age || 'Edad por completar'} ·{' '}
                        <span className="font-mono-num text-[#F7CC6B]">{count} cuadro(s) reales</span>
                      </p>
                    </div>
                    <StatusBadge filled={isFieldFilled(c.appearance) && isFieldFilled(c.lock?.voice)} />
                  </div>

                  <div className="grid gap-3 md:grid-cols-2">
                    {(
                      [
                        { key: 'appearance', label: 'Apariencia física', val: c.appearance },
                        { key: 'voice', label: 'Voz (CHARACTER LOCK)', val: c.lock?.voice || '' },
                        { key: 'personality', label: 'Personalidad', val: c.personality },
                        { key: 'relationships', label: 'Relaciones', val: c.relationships },
                      ] as const
                    ).map((f) => (
                      <label key={f.key} className="block space-y-1 text-xs">
                        <span className="flex items-center justify-between gap-2 font-semibold text-[#D6DDF0]">
                          <span>{f.label}</span>
                          <StatusBadge filled={isFieldFilled(f.val)} />
                        </span>
                        <textarea
                          rows={2}
                          defaultValue={f.val}
                          key={`${c.id}-${f.key}-${f.val}`}
                          onBlur={(e) => handleUpdateChar(c, f.key, e.target.value)}
                          placeholder="Por completar..."
                          className="w-full rounded-xl border border-violet-300/[0.18] bg-[#0E1226] px-3 py-2 text-xs text-white placeholder-[#6B7496]"
                        />
                      </label>
                    ))}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </section>

      {/* SECTION 2: LUGARES */}
      <section id="biblia-lugares" className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
          <MapPin className="h-5 w-5 text-[#93C5FD]" />
          2. Lugares ({filteredLocations.length})
        </h2>

        <div className="grid gap-3 md:grid-cols-2">
          {filteredLocations.map((loc) => (
            <div
              key={loc.id}
              className="space-y-2 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  defaultValue={loc.name}
                  key={`${loc.id}-n-${loc.name}`}
                  onBlur={(e) => handleUpdateLocation(loc, { name: e.target.value })}
                  className="w-full rounded-lg border border-transparent bg-transparent text-sm font-bold text-white focus:border-violet-300/40 focus:bg-[#0E1226] focus:px-2"
                />
                <StatusBadge filled={isFieldFilled(loc.description)} />
              </div>
              <textarea
                rows={2}
                defaultValue={loc.description}
                key={`${loc.id}-d-${loc.description}`}
                onBlur={(e) => handleUpdateLocation(loc, { description: e.target.value })}
                placeholder="Descripción por completar..."
                className="w-full rounded-xl border border-violet-300/[0.16] bg-[#0E1226] px-3 py-2 text-xs text-[#E5E7EB]"
              />
            </div>
          ))}
        </div>

        <form onSubmit={handleAddLocation} className="grid gap-2.5 sm:grid-cols-3">
          <input
            type="text"
            value={newLocName}
            onChange={(e) => setNewLocName(e.target.value)}
            placeholder="Nuevo lugar..."
            className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white placeholder-[#7E88AD]"
          />
          <input
            type="text"
            value={newLocDesc}
            onChange={(e) => setNewLocDesc(e.target.value)}
            placeholder="Descripción breve (opcional)"
            className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white placeholder-[#7E88AD]"
          />
          <button
            type="submit"
            className="btn-violet inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            <Plus className="h-4 w-4 text-[#F7CC6B]" />
            Agregar lugar
          </button>
        </form>
      </section>

      {/* SECTION 3: REGLAS DEL UNIVERSO */}
      <section id="biblia-reglas" className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
          <ScrollText className="h-5 w-5 text-[#C4B5FD]" />
          3. Reglas del universo ({filteredRules.length})
        </h2>

        <div className="space-y-2.5">
          {filteredRules.map(({ text, idx }) => (
            <div key={idx} className="flex items-start gap-2.5">
              <span className="mt-2 font-mono-num text-xs font-bold text-[#F7CC6B]">#{idx + 1}</span>
              <div className="flex-1 space-y-1">
                <input
                  type="text"
                  defaultValue={text}
                  key={`rule-${idx}-${text}`}
                  onBlur={(e) => handleUpdateRule(idx, text, e.target.value)}
                  className="min-h-[42px] w-full rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 px-3 text-xs text-white"
                />
              </div>
              <StatusBadge filled={isFieldFilled(text)} />
            </div>
          ))}
        </div>

        <form onSubmit={handleAddRule} className="flex flex-col gap-2.5 sm:flex-row">
          <input
            type="text"
            value={newRule}
            onChange={(e) => setNewRule(e.target.value)}
            placeholder="Agregar nueva regla del universo..."
            className="min-h-[44px] flex-1 rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white placeholder-[#7E88AD]"
          />
          <button
            type="submit"
            className="btn-violet inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-5 text-xs font-semibold"
          >
            <Plus className="h-4 w-4 text-[#F7CC6B]" />
            Agregar regla
          </button>
        </form>
      </section>

      {/* SECTION 4: VOCES */}
      <section id="biblia-voces" className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
            <Mic2 className="h-5 w-5 text-[#7BE0B2]" />
            4. Voces ({filteredVoices.length})
          </h2>
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('audio')}
              className="text-xs font-semibold text-[#7BE0B2] underline underline-offset-2"
            >
              Biblioteca de Voces (Audio Director)
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cinema')}
              className="text-xs font-semibold text-[#93C5FD] underline underline-offset-2"
            >
              Probar en NEXO CINEMA
            </button>
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {filteredVoices.map((v) => (
            <div
              key={v.characterId}
              className="space-y-2.5 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-white text-sm">{v.characterName}</p>
                  <p className="text-[#9EA7C2]">
                    {v.dialogueFramesCount} cuadro(s) con diálogo real
                  </p>
                </div>
                <StatusBadge filled={v.hasRealData} />
              </div>
              <p className="text-[#D6DDF0]">{v.voiceDesc || 'Por completar: define tono o timbre en la ficha de personaje.'}</p>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <label className="space-y-1">
                  <span className="text-[#9EA7C2]">Tono ({(v.pitch ?? 1).toFixed(2)})</span>
                  <input
                    type="range"
                    min="0.6"
                    max="1.5"
                    step="0.05"
                    value={v.pitch ?? 1}
                    onChange={(e) =>
                      handleUpdateVoiceSettings(v.characterId, v.characterName, Number(e.target.value), v.rate ?? 1)
                    }
                    className="w-full accent-[#EAB44A]"
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-[#9EA7C2]">Velocidad ({(v.rate ?? 1).toFixed(2)}x)</span>
                  <input
                    type="range"
                    min="0.7"
                    max="1.4"
                    step="0.05"
                    value={v.rate ?? 1}
                    onChange={(e) =>
                      handleUpdateVoiceSettings(v.characterId, v.characterName, v.pitch ?? 1, Number(e.target.value))
                    }
                    className="w-full accent-[#7BE0B2]"
                  />
                </label>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* SECTION 5: ESTILO VISUAL & RITMO 2-3 s */}
      <section id="biblia-estilo" className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
            <Palette className="h-5 w-5 text-[#F7CC6B]" />
            5. Estilo visual y ritmo (2–3 segundos)
          </h2>
          <span className="font-mono-num text-xs text-[#7BE0B2]">
            Medición real: {rhythm.shotsPerMinute} planos/min · {rhythm.avgShotSec} s/plano
          </span>
        </div>

        <div className="grid gap-3 md:grid-cols-2">
          {(
            [
              { key: 'palette', label: 'Paleta de colores', val: style.palette, placeholder: 'Ej: Azul abisal, ámbar dorado, reflejos cian' },
              { key: 'cameraStyle', label: 'Cámara y encuadres', val: style.cameraStyle, placeholder: 'Ej: Alternancia de general, medio, primer plano y detalle' },
              { key: 'lightingMood', label: 'Iluminación y atmósfera', val: style.lightingMood, placeholder: 'Por completar...' },
              { key: 'rhythmTarget', label: 'Ritmo visual objetivo', val: style.rhythmTarget, placeholder: 'Cambio de plano cada 2–3 segundos' },
            ] as const
          ).map((item) => (
            <label key={item.key} className="block space-y-1 text-xs">
              <span className="flex items-center justify-between font-semibold text-[#D6DDF0]">
                <span>{item.label}</span>
                <StatusBadge filled={isFieldFilled(item.val)} />
              </span>
              <textarea
                rows={2}
                defaultValue={item.val}
                key={`style-${item.key}-${item.val}`}
                onBlur={(e) => handleUpdateStyle(item.key, item.label, e.target.value)}
                placeholder={item.placeholder}
                className="w-full rounded-xl border border-violet-300/[0.18] bg-[#080B18] px-3 py-2 text-xs text-white placeholder-[#6B7496]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* SECTION 6: LÍNEA DE TIEMPO */}
      <section id="biblia-timeline" className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
          <Clock className="h-5 w-5 text-[#93C5FD]" />
          6. Línea de tiempo de eventos ({filteredTimeline.length + filteredChapters.length})
        </h2>

        <div className="space-y-3">
          {filteredTimeline.map((ev) => (
            <div
              key={ev.id}
              className="grid gap-2 rounded-xl border border-violet-300/[0.16] bg-[#080B18]/80 p-3.5 sm:grid-cols-12"
            >
              <input
                type="text"
                defaultValue={ev.era}
                key={`${ev.id}-era-${ev.era}`}
                onBlur={(e) => handleUpdateEvent(ev, { era: e.target.value })}
                className="rounded-lg border border-violet-300/[0.14] bg-[#0E1226] px-2.5 py-1.5 text-xs font-semibold text-[#F7CC6B] sm:col-span-3"
              />
              <div className="space-y-1 sm:col-span-9">
                <div className="flex items-center justify-between gap-2">
                  <input
                    type="text"
                    defaultValue={ev.title}
                    key={`${ev.id}-t-${ev.title}`}
                    onBlur={(e) => handleUpdateEvent(ev, { title: e.target.value })}
                    className="w-full rounded-lg border border-transparent bg-transparent text-sm font-bold text-white focus:border-violet-300/30 focus:bg-[#0E1226] focus:px-2"
                  />
                  <StatusBadge filled={isFieldFilled(ev.description)} />
                </div>
                <textarea
                  rows={2}
                  defaultValue={ev.description}
                  key={`${ev.id}-d-${ev.description}`}
                  onBlur={(e) => handleUpdateEvent(ev, { description: e.target.value })}
                  placeholder="Descripción del evento por completar..."
                  className="w-full rounded-lg border border-violet-300/[0.14] bg-[#0E1226] px-2.5 py-1.5 text-xs text-[#E5E7EB]"
                />
              </div>
            </div>
          ))}

          {filteredChapters.length > 0 && (
            <div className="space-y-2 pt-2">
              <p className="text-xs font-semibold text-[#C4B5FD]">
                Capítulos reales del proyecto (sincronizados automáticamente)
              </p>
              {filteredChapters.map((ch) => (
                <div
                  key={ch.id}
                  className="flex flex-wrap items-start justify-between gap-2 rounded-xl border border-[#34A876]/25 bg-[#0A1814]/45 p-3 text-xs"
                >
                  <div className="space-y-0.5 flex-1 min-w-0">
                    <p className="font-bold text-white">Capítulo {ch.number}: {ch.title}</p>
                    <p className="text-[#C4CCE2]">{ch.summary}</p>
                  </div>
                  <StatusBadge filled={true} />
                </div>
              ))}
            </div>
          )}
        </div>

        <form onSubmit={handleAddEvent} className="grid gap-2.5 sm:grid-cols-4">
          <input
            type="text"
            value={newEventEra}
            onChange={(e) => setNewEventEra(e.target.value)}
            placeholder="Época / fecha"
            className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white placeholder-[#7E88AD]"
          />
          <input
            type="text"
            value={newEventTitle}
            onChange={(e) => setNewEventTitle(e.target.value)}
            placeholder="Título del evento"
            className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white placeholder-[#7E88AD]"
          />
          <input
            type="text"
            value={newEventDesc}
            onChange={(e) => setNewEventDesc(e.target.value)}
            placeholder="Descripción corta"
            className="min-h-[44px] rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-xs text-white placeholder-[#7E88AD]"
          />
          <button
            type="submit"
            className="btn-violet inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
          >
            <Plus className="h-4 w-4 text-[#F7CC6B]" />
            Agregar evento
          </button>
        </form>
      </section>

      {/* SECTION 7: CONTINUIDAD (SCENE CONNECTOR) */}
      <section id="biblia-continuidad" className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="inline-flex items-center gap-2 font-display text-2xl font-bold text-white">
            <GitBranch className="h-5 w-5 text-[#7BE0B2]" />
            7. Continuidad (conectada con SCENE CONNECTOR)
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('conexiones')}
            className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
          >
            <GitBranch className="h-3.5 w-3.5 text-[#7BE0B2]" />
            Abrir SCENE CONNECTOR
          </button>
        </div>

        <p className="text-xs text-[#AEB7D1]">
          <strong className="text-white">{continuity.links.length}</strong> enlace(s) explícito(s) entre los{' '}
          <strong className="text-white">{project.frames.length}</strong> cuadros reales ·{' '}
          <strong className={continuity.issues.length > 0 ? 'text-[#FDE6A8]' : 'text-[#7BE0B2]'}>
            {continuity.issues.length} aviso(s) de continuidad
          </strong>.
        </p>

        {continuity.issues.length === 0 ? (
          <p className="rounded-xl border border-[#34A876]/35 bg-[#34A876]/12 p-3 text-xs text-[#D7F5E8]">
            Sin saltos ni contradicciones detectadas en SCENE CONNECTOR.
          </p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {continuity.issues.slice(0, 12).map((iss) => (
              <div
                key={iss.id}
                className="rounded-xl border border-[#EAB44A]/35 bg-[#080B18]/80 px-3.5 py-2.5 text-xs"
              >
                <p className="font-semibold text-[#FDE6A8]">
                  Cuadro #{iss.fromFrameOrder} → #{iss.toFrameOrder}: {iss.title}
                </p>
                <p className="mt-0.5 text-[#C4CCE2]">{iss.detail}</p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* HISTORIAL DE CAMBIOS */}
      <section id="biblia-historial" className="cinema-card space-y-3 rounded-2xl p-5 sm:p-6">
        <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-white">
          <History className="h-5 w-5 text-[#C4B5FD]" />
          Historial de cambios ({history.length})
        </h2>
        {history.length === 0 ? (
          <p className="text-xs text-[#9EA7C2]">
            Aún no hay ediciones registradas en esta sesión. Cada cambio que hagas en la Biblia quedará anotado con fecha y valor anterior/nuevo.
          </p>
        ) : (
          <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
            {history.map((h) => (
              <div
                key={h.id}
                className="rounded-xl border border-violet-300/[0.14] bg-[#080B18]/75 px-3.5 py-2.5 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-[#F7CC6B]">
                    {h.section} · {h.field}
                  </span>
                  <span className="font-mono-num text-[11px] text-[#7E88AD]">{formatDate(h.date)}</span>
                </div>
                <p className="mt-1 text-[#AEB7D1]">
                  Antes: <span className="text-[#FCA5A5]">{h.previousValue}</span> → Ahora:{' '}
                  <span className="text-[#7BE0B2]">{h.newValue}</span>
                </p>
                {h.contradictionWarning && (
                  <p className="mt-1 text-[11px] text-[#FDE6A8]">Aviso: {h.contradictionWarning}</p>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* PRUEBAS INTERNAS VISIBLES */}
      <section id="biblia-pruebas" className="cinema-card space-y-4 rounded-2xl p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="inline-flex items-center gap-2 font-display text-xl font-bold text-white">
              <FlaskConical className="h-5 w-5 text-[#F7CC6B]" />
              Pruebas internas de NEXO PRODUCTION BIBLE
            </h2>
            <p className="mt-1 text-xs text-[#AEB7D1]">
              Se ejecutan sobre una copia aislada: nunca modifican «{project.title}» ni sus {project.frames.length} cuadros.
            </p>
          </div>
          <button
            type="button"
            onClick={handleRunTests}
            className="btn-gold inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 text-xs font-semibold"
          >
            <FlaskConical className="h-4 w-4" />
            Ejecutar pruebas de la Biblia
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
    </div>
  );
}
