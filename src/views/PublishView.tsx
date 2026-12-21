import { useState } from 'react';
import { Check, CheckSquare, Copy, Square } from 'lucide-react';
import { NavSection, NexoProject, PublishPlatformPost } from '../types';
import { copyToClipboard } from '../lib/exportUtils';
import { QualityGateBar } from '../components/QualityGateBar';

interface PublishViewProps {
  project: NexoProject;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
  onApplyProject: (updated: NexoProject) => void;
  onNavigate: (section: NavSection) => void;
}

type PlatformKey = 'facebook' | 'tiktok' | 'youtube';

const PLATFORMS: { key: PlatformKey; label: string; hint: string }[] = [
  { key: 'facebook', label: 'Facebook', hint: 'Publicación con historia y llamado a comentar' },
  { key: 'tiktok', label: 'TikTok', hint: 'Texto ágil vertical con gancho y hashtags' },
  { key: 'youtube', label: 'YouTube', hint: 'Título claro, descripción y capítulos' },
];

export function PublishView({
  project,
  onUpdateProject,
  onApplyProject,
  onNavigate,
}: PublishViewProps) {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const updatePost = (key: PlatformKey, patch: Partial<PublishPlatformPost>) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      publish: {
        ...p.publish,
        [key]: { ...p.publish[key], ...patch },
      },
    }));
  };

  const toggleCheck = (id: string) => {
    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      publish: {
        ...p.publish,
        checklist: p.publish.checklist.map((item) =>
          item.id === id ? { ...item, done: !item.done } : item
        ),
      },
    }));
  };

  const handleCopy = async (key: PlatformKey) => {
    const post = project.publish[key];
    const full = `${post.title}\n\n${post.description}\n\n${post.cta}\n\n${post.hashtags}\n\n${project.publish.aiNotice}`;
    const ok = await copyToClipboard(full);
    if (ok) {
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey(null), 1800);
    }
  };

  const completedChecks = project.publish.checklist.filter((c) => c.done).length;

  return (
    <div className="space-y-8 pb-12">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F4F1EA]">Publicar</h1>
        <p className="mt-1.5 text-sm text-[#98A2B3]">
          Textos listos para Facebook, TikTok y YouTube, lista de revisión y aviso transparente de
          contenido generado con IA.
        </p>
      </div>

      <QualityGateBar
        project={project}
        contextLabel="Antes de publicar"
        onApplyProject={onApplyProject}
        onNavigate={onNavigate}
      />

      {/* AI Disclosure Banner */}
      <section className="space-y-2 rounded-xl border border-[#E5A93B]/35 bg-[#1B170F] p-5">
        <label htmlFor="ai-notice-field" className="text-sm font-semibold text-[#F5D693]">
          Aviso obligatorio de transparencia (IA)
        </label>
        <p className="text-xs text-[#C9BA96]">
          Se agrega automáticamente al copiar cada publicación. Sin promesas de ingresos y
          respetando siempre historias 100 % originales.
        </p>
        <textarea
          id="ai-notice-field"
          rows={2}
          value={project.publish.aiNotice}
          onChange={(e) =>
            onUpdateProject((p) => ({
              ...p,
              updatedAt: new Date().toISOString(),
              publish: { ...p.publish, aiNotice: e.target.value },
            }))
          }
          className="mt-1 w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] p-3 text-xs leading-relaxed text-[#E6E8EE]"
        />
      </section>

      {/* Platforms */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        {PLATFORMS.map((pl) => {
          const post = project.publish[pl.key];
          return (
            <article
              key={pl.key}
              className="flex flex-col space-y-4 rounded-xl border border-white/[0.08] bg-[#12161F] p-5"
            >
              <div className="flex items-start justify-between gap-2 border-b border-white/[0.06] pb-3">
                <div>
                  <h2 className="font-display text-lg font-semibold text-[#F4F1EA]">{pl.label}</h2>
                  <p className="text-xs text-[#98A2B3]">{pl.hint}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(pl.key)}
                  className="flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#E5A93B] px-3 text-xs font-semibold text-[#0B0D12] hover:bg-[#F0B954]"
                >
                  {copiedKey === pl.key ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Copiado
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copiar
                    </>
                  )}
                </button>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#98A2B3]">Título</label>
                <input
                  value={post.title}
                  onChange={(e) => updatePost(pl.key, { title: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 text-sm text-[#F4F1EA]"
                />
              </div>

              <div className="space-y-1 flex-1">
                <label className="text-xs text-[#98A2B3]">Descripción</label>
                <textarea
                  rows={6}
                  value={post.description}
                  onChange={(e) => updatePost(pl.key, { description: e.target.value })}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] p-3 text-sm leading-relaxed text-[#E6E8EE]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#98A2B3]">Llamado a la acción</label>
                <input
                  value={post.cta}
                  onChange={(e) => updatePost(pl.key, { cta: e.target.value })}
                  className="min-h-[40px] w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] px-3 text-xs text-[#E6E8EE]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[#98A2B3]">Hashtags</label>
                <textarea
                  rows={2}
                  value={post.hashtags}
                  onChange={(e) => updatePost(pl.key, { hashtags: e.target.value })}
                  className="w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] p-2.5 text-xs text-[#E5A93B]"
                />
              </div>
            </article>
          );
        })}
      </section>

      {/* Pre-publish Checklist */}
      <section className="space-y-4 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Lista de revisión antes de publicar
            </h2>
            <p className="text-xs text-[#98A2B3]">
              Marca cada punto antes de compartir tu historia en redes.
            </p>
          </div>
          <span className="font-mono-num text-sm text-[#E5A93B]">
            {completedChecks} / {project.publish.checklist.length} completados
          </span>
        </div>

        <div className="divide-y divide-white/[0.06]">
          {project.publish.checklist.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => toggleCheck(item.id)}
              className="flex min-h-[48px] w-full items-center gap-3 py-3 text-left text-sm transition-colors hover:text-white"
            >
              {item.done ? (
                <CheckSquare className="h-5 w-5 shrink-0 text-[#7BE0B2]" />
              ) : (
                <Square className="h-5 w-5 shrink-0 text-[#667085]" />
              )}
              <span className={item.done ? 'text-[#98A2B3] line-through' : 'text-[#E6E8EE]'}>
                {item.label}
              </span>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
