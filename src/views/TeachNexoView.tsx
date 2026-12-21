import { useState } from 'react';
import {
  BookMarked,
  Check,
  Edit3,
  PauseCircle,
  PlayCircle,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  NEXO_HONESTY_NOTE,
  NavSection,
  NexoProject,
  TeachingCategory,
  TeachingPreference,
} from '../types';
import {
  TEACHING_CATEGORIES,
  applyTeachingsToPrompt,
  getPreferredMusic,
  getPreferredVoice,
} from '../data/learningDefaults';
import { uid } from '../lib/storyGenerator';

interface TeachNexoViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

export function TeachNexoView({ project, onUpdateProject, onNavigate }: TeachNexoViewProps) {
  const teachings = project.teachings || [];
  const [selectedCategory, setSelectedCategory] = useState<TeachingCategory>('estilo');
  const [filterCategory, setFilterCategory] = useState<'all' | TeachingCategory>('all');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [notice, setNotice] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState('');
  const [editContent, setEditContent] = useState('');
  const [editCategory, setEditCategory] = useState<TeachingCategory>('estilo');
  const [pendingTeaching, setPendingTeaching] = useState<TeachingPreference | null>(null);

  const activeCategoryMeta =
    TEACHING_CATEGORIES.find((c) => c.id === selectedCategory) || TEACHING_CATEGORIES[0];

  const visibleTeachings =
    filterCategory === 'all'
      ? teachings
      : teachings.filter((t) => t.category === filterCategory);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanContent = content.trim();
    if (!cleanContent) return;
    const cleanTitle = title.trim() || activeCategoryMeta.label;
    const now = new Date().toISOString();

    const draft: TeachingPreference = {
      id: uid('teach'),
      createdAt: now,
      category: selectedCategory,
      title: cleanTitle,
      content: cleanContent,
      active: true,
    };
    setPendingTeaching(draft);
    setNotice('Revisa la ficha de aprendizaje y confirma antes de guardarla en NEXO.');
  };

  const confirmPendingTeaching = () => {
    if (!pendingTeaching) return;
    const catLabel =
      TEACHING_CATEGORIES.find((c) => c.id === pendingTeaching.category)?.label ||
      pendingTeaching.category;
    const now = new Date().toISOString();

    onUpdateProject((p) => ({
      ...p,
      updatedAt: now,
      teachings: [pendingTeaching, ...(p.teachings || [])],
      memory: [
        {
          id: uid('mem'),
          category: 'decision',
          title: `Gusto enseñado (${catLabel}): ${pendingTeaching.title}`,
          detail: pendingTeaching.content,
          source: 'NEXO LEARNING',
        },
        ...(p.memory || []),
      ],
    }));

    setPendingTeaching(null);
    setTitle('');
    setContent('');
    setNotice(`Ficha confirmada y guardada en «${catLabel}». NEXO la aplicará en tus planes.`);
  };

  const toggleItem = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      teachings: (p.teachings || []).map((t) => (t.id === id ? { ...t, active: !t.active } : t)),
    }));
  };

  const deleteItem = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      teachings: (p.teachings || []).filter((t) => t.id !== id),
    }));
    if (editingId === id) setEditingId(null);
    setNotice('Preferencia eliminada.');
  };

  const startEdit = (item: TeachingPreference) => {
    setEditingId(item.id);
    setEditTitle(item.title);
    setEditContent(item.content);
    setEditCategory(item.category);
  };

  const saveEdit = () => {
    if (!editingId || !editContent.trim()) return;
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      teachings: (p.teachings || []).map((t) =>
        t.id === editingId
          ? {
              ...t,
              category: editCategory,
              title: editTitle.trim() || t.title,
              content: editContent.trim(),
            }
          : t
      ),
    }));
    setEditingId(null);
    setNotice('Ejemplo actualizado.');
  };

  const applyPreferencesToExistingFrames = () => {
    const activeTeachings = teachings.filter((t) => t.active);
    const hasVisual = activeTeachings.some(
      (t) => (t.category === 'imagen' || t.category === 'estilo') && t.content.trim()
    );
    const prefMusic = getPreferredMusic(activeTeachings);
    const prefVoice = getPreferredVoice(activeTeachings);

    if (!hasVisual && !prefMusic && !prefVoice) {
      setNotice('Primero agrega un ejemplo activo de imagen, estilo, música o voz para aplicarlo.');
      return;
    }

    if (project.frames.length === 0) {
      setNotice('No hay cuadros existentes en NEXO INFINITY todavía.');
      return;
    }

    const updatedFields: string[] = [];
    if (hasVisual) updatedFields.push('prompts visuales');
    if (prefMusic) updatedFields.push('música preferida');
    if (prefVoice) updatedFields.push('voz preferida');

    const now = new Date().toISOString();
    onUpdateProject((p) => ({
      ...p,
      updatedAt: now,
      frames: p.frames.map((fr) => ({
        ...fr,
        imagePrompt: hasVisual ? applyTeachingsToPrompt(fr.imagePrompt, activeTeachings) : fr.imagePrompt,
        music: prefMusic || fr.music,
        voice: prefVoice || fr.voice,
      })),
      memory: [
        {
          id: uid('mem'),
          category: 'decision',
          title: 'Gustos aplicados a los cuadros existentes',
          detail: `Se actualizaron ${updatedFields.join(', ')} en los ${p.frames.length} cuadros. No se agregaron cuadros nuevos.`,
          source: 'Enséñale a NEXO',
        },
        ...(p.memory || []),
      ],
    }));

    setNotice(
      `Apliqué tus preferencias (${updatedFields.join(', ')}) en los ${project.frames.length} cuadros existentes. No agregué cuadros nuevos.`
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-8 pb-12">
      {/* Header */}
      <div className="cinema-card relative overflow-hidden rounded-2xl p-6 sm:p-7">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-52 w-52 rounded-full bg-violet-500/20 blur-3xl"
        />
        <div className="relative space-y-3">
          <div className="flex items-center gap-2 text-xs font-medium text-[#C4B5FD]">
            <BookMarked className="h-4 w-4" />
            <span>Tus gustos, estilos y reglas preferidas</span>
          </div>
          <h1 className="font-display text-3xl font-bold text-white sm:text-4xl">
            Enséñale a NEXO
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#AEB7D1]">
            Muéstrale ejemplos de lo que te gusta y lo que quieres evitar. NEXO los usa al armar
            nuevos cuadros, textos, efectos y durante la auto-revisión de planes.
          </p>

          <div className="flex items-start gap-2.5 rounded-xl border border-violet-300/[0.18] bg-[#080B18]/75 px-3.5 py-2.5 text-xs text-[#C4CCE2]">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#C4B5FD]" />
            <span>{NEXO_HONESTY_NOTE}</span>
          </div>
        </div>
      </div>

      {/* Add Teaching Form */}
      <form onSubmit={handleAdd} className="cinema-card space-y-5 rounded-2xl p-5 sm:p-6">
        <div className="space-y-2.5">
          <p className="font-display text-base font-semibold text-white">
            1. Elige qué le quieres enseñar
          </p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {TEACHING_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex min-h-[52px] flex-col items-start justify-center rounded-xl border px-3.5 py-2.5 text-left transition-all active:scale-[0.98] ${
                    active
                      ? 'border-[#EAB44A]/60 bg-gradient-to-r from-[#EAB44A]/18 to-violet-500/20 text-[#FBE1A0]'
                      : 'border-violet-300/[0.14] bg-[#080B18] text-[#D6DDF0] hover:border-violet-300/[0.35]'
                  }`}
                >
                  <span className="text-xs font-semibold leading-tight">{cat.label}</span>
                  <span className="mt-0.5 line-clamp-1 text-[11px] text-[#9EA7C2]">{cat.hint}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="teach-title" className="text-xs font-medium text-[#C4CCE2]">
              Nombre corto de este ejemplo
            </label>
            <input
              id="teach-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={activeCategoryMeta.placeholderTitle}
              className="min-h-[46px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="teach-content" className="text-xs font-medium text-[#C4CCE2]">
              Ejemplo o instrucción clara ({activeCategoryMeta.label})
            </label>
            <textarea
              id="teach-content"
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={activeCategoryMeta.placeholderContent}
              className="w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-3.5 text-sm text-white placeholder:text-[#7480A1] focus:border-[#EAB44A]/70 focus:outline-none"
            />
          </div>
        </div>

        {notice && (
          <div className="rounded-xl border border-[#34A876]/40 bg-[#34A876]/12 px-4 py-3 text-xs text-[#D7F5E8]">
            {notice}
          </div>
        )}

        {pendingTeaching && (
          <div className="space-y-3 rounded-xl border border-[#EAB44A]/55 bg-[#1B150A]/75 p-4 text-sm">
            <div className="flex items-center justify-between gap-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-[#F7CC6B]">
                Ficha de aprendizaje · Confirma antes de guardar
              </p>
              <span className="text-xs text-[#E4DCFF]">
                {TEACHING_CATEGORIES.find((c) => c.id === pendingTeaching.category)?.label}
              </span>
            </div>
            <p className="font-display text-base font-semibold text-white">
              {pendingTeaching.title}
            </p>
            <p className="text-xs leading-relaxed text-[#FDE6A8]">{pendingTeaching.content}</p>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={confirmPendingTeaching}
                className="btn-gold inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-5 text-xs font-bold"
              >
                <Check className="h-4 w-4" />
                Confirmar y guardar ficha
              </button>
              <button
                type="button"
                onClick={() => setPendingTeaching(null)}
                className="btn-violet inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 text-xs font-semibold"
              >
                <X className="h-4 w-4" />
                Cancelar
              </button>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={!content.trim()}
            className="btn-gold inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-6 text-sm font-semibold disabled:opacity-40"
          >
            <Plus className="h-4 w-4" />
            Crear ficha de aprendizaje
          </button>

          <button
            type="button"
            onClick={applyPreferencesToExistingFrames}
            className="btn-violet inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl px-5 text-sm font-semibold"
          >
            <Sparkles className="h-4 w-4 text-[#F7CC6B]" />
            Aplicar mis gustos actuales a todos los cuadros
          </button>
        </div>
      </form>

      {/* Filter & Saved Teachings */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-xl font-semibold text-white">
            Lo que NEXO ya sabe de tus gustos ({teachings.length})
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('lienzo')}
            className="text-xs font-semibold text-[#C4B5FD] hover:text-[#F7CC6B]"
          >
            Ver cuadros en NEXO INFINITY
          </button>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilterCategory('all')}
            className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
              filterCategory === 'all'
                ? 'border-[#EAB44A]/55 bg-[#EAB44A]/18 text-[#FBE1A0]'
                : 'border-violet-300/[0.14] bg-[#0B0E1E] text-[#AEB7D1] hover:text-white'
            }`}
          >
            Todos ({teachings.length})
          </button>
          {TEACHING_CATEGORIES.map((cat) => {
            const count = teachings.filter((t) => t.category === cat.id).length;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setFilterCategory(cat.id)}
                className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                  filterCategory === cat.id
                    ? 'border-[#EAB44A]/55 bg-[#EAB44A]/18 text-[#FBE1A0]'
                    : 'border-violet-300/[0.14] bg-[#0B0E1E] text-[#AEB7D1] hover:text-white'
                }`}
              >
                {cat.label} ({count})
              </button>
            );
          })}
        </div>

        {visibleTeachings.length === 0 ? (
          <div className="cinema-card rounded-2xl p-8 text-center text-sm text-[#9EA7C2]">
            Aún no has agregado ejemplos en esta categoría. Escribe uno arriba para que NEXO
            adapte tus historias a tu estilo.
          </div>
        ) : (
          <div className="space-y-3.5">
            {visibleTeachings.map((item) => {
              const catMeta = TEACHING_CATEGORIES.find((c) => c.id === item.category);
              const isEditing = editingId === item.id;
              return (
                <article
                  key={item.id}
                  className={`cinema-card space-y-3 rounded-2xl p-5 transition-opacity ${
                    item.active ? 'opacity-100' : 'opacity-65'
                  }`}
                >
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <p className="text-sm font-semibold text-[#F7CC6B]">Editar ejemplo</p>
                        <button
                          type="button"
                          aria-label="Cancelar edición"
                          onClick={() => setEditingId(null)}
                          className="flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-white/[0.12] text-[#C4CCE2]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                      <select
                        value={editCategory}
                        onChange={(e) => setEditCategory(e.target.value as TeachingCategory)}
                        className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3 text-sm text-white focus:border-[#EAB44A]/70 focus:outline-none"
                      >
                        {TEACHING_CATEGORIES.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={editTitle}
                        onChange={(e) => setEditTitle(e.target.value)}
                        className="min-h-[44px] w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] px-3.5 text-sm text-white focus:border-[#EAB44A]/70 focus:outline-none"
                      />
                      <textarea
                        rows={3}
                        value={editContent}
                        onChange={(e) => setEditContent(e.target.value)}
                        className="w-full rounded-xl border border-violet-300/[0.2] bg-[#080B18] p-3.5 text-sm text-white focus:border-[#EAB44A]/70 focus:outline-none"
                      />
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
                        <span
                          className={`font-semibold ${
                            item.category === 'no_gusta' ? 'text-[#FCA5A5]' : 'text-[#C4B5FD]'
                          }`}
                        >
                          {catMeta?.label || item.category}
                        </span>
                        <span
                          className={`rounded-lg border px-2.5 py-0.5 text-[11px] font-medium ${
                            item.active
                              ? 'border-[#34A876]/40 bg-[#34A876]/15 text-[#7BE0B2]'
                              : 'border-white/[0.15] bg-white/[0.06] text-[#9EA7C2]'
                          }`}
                        >
                          {item.active ? 'Activa' : 'En pausa'}
                        </span>
                      </div>
                      <h3 className="font-display text-base font-semibold text-white">
                        {item.title}
                      </h3>
                      <p className="text-sm leading-relaxed text-[#C4CCE2]">{item.content}</p>
                      <div className="flex flex-wrap items-center gap-2 border-t border-violet-300/[0.1] pt-3">
                        <button
                          type="button"
                          onClick={() => toggleItem(item.id)}
                          className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                        >
                          {item.active ? (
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
                          onClick={() => startEdit(item)}
                          className="btn-violet inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold"
                        >
                          <Edit3 className="h-3.5 w-3.5 text-[#C4B5FD]" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteItem(item.id)}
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
