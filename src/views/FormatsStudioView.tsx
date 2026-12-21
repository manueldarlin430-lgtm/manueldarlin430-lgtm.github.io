import { useMemo, useState } from 'react';
import { Check, Copy, Play, RefreshCw } from 'lucide-react';
import { FORMAT_META, FormatId, NexoProject } from '../types';
import { buildFormatsFromProjectData, formatDuration } from '../lib/storyGenerator';
import { copyToClipboard } from '../lib/exportUtils';
import {
  VERTICAL_EPISODE_MUSIC,
  VERTICAL_EPISODE_TITLE,
  buildVerticalEpisodeFormatBlock,
  getCleanSubtitleLine,
  getSpeakerFromFrame,
  getVerticalEpisodeFrames,
} from '../data/verticalEpisode';
import { getVoiceProfileForSpeaker } from '../lib/episodeAudio';
import { StoryboardVisual } from '../components/StoryboardVisual';
import { VideoPlayerModal } from '../components/VideoPlayerModal';
import { HideAiLogoSwitch } from '../components/HideAiLogoSwitch';

interface FormatsStudioViewProps {
  project: NexoProject;
  activeFormat: FormatId;
  onSelectFormat: (fmt: FormatId) => void;
  onUpdateProject: (updater: (p: NexoProject) => NexoProject) => void;
}

export function FormatsStudioView({
  project,
  activeFormat,
  onSelectFormat,
  onUpdateProject,
}: FormatsStudioViewProps) {
  const [copied, setCopied] = useState(false);
  const [regeneratedMsg, setRegeneratedMsg] = useState(false);
  const [episodePlayerOpen, setEpisodePlayerOpen] = useState(false);

  const meta = FORMAT_META.find((m) => m.id === activeFormat) || FORMAT_META[0];
  const content = project.formats[activeFormat] || '';

  const verticalEpisodeFrames = useMemo(
    () => getVerticalEpisodeFrames(project),
    [project]
  );
  const verticalEpisodeDuration = useMemo(
    () => verticalEpisodeFrames.reduce((acc, f) => acc + Math.max(1, Number(f.durationSec) || 6), 0),
    [verticalEpisodeFrames]
  );

  const handleCopy = async () => {
    const ok = await copyToClipboard(content);
    if (ok) {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleRegenerate = () => {
    const nextFormats = buildFormatsFromProjectData(
      project.title,
      project.seed,
      project.universe,
      project.characters,
      project.structure,
      project.chapters
    );
    const updatedText =
      activeFormat === 'serie_vertical' && verticalEpisodeFrames.length > 0
        ? `${buildVerticalEpisodeFormatBlock()}\n\n${nextFormats.serie_vertical}`
        : nextFormats[activeFormat];

    onUpdateProject((p) => ({
      ...p,
      updatedAt: new Date().toISOString(),
      formats: {
        ...p.formats,
        [activeFormat]: updatedText,
      },
    }));
    setRegeneratedMsg(true);
    window.setTimeout(() => setRegeneratedMsg(false), 2200);
  };

  return (
    <div className="space-y-6 pb-12">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F4F1EA]">Estudio de formatos</h1>
        <p className="mt-1.5 text-sm text-[#98A2B3]">
          Cada pestaña adapta la misma historia y los mismos personajes al lenguaje propio de ese
          formato. Edita libremente o vuelve a regenerar desde tu universo actual.
        </p>
      </div>

      {/* Format Tabs */}
      <div className="overflow-x-auto pb-1">
        <div className="inline-flex min-w-full gap-1.5 rounded-xl border border-white/[0.08] bg-[#12161F] p-1.5 sm:min-w-0">
          {FORMAT_META.map((item) => {
            const active = item.id === activeFormat;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectFormat(item.id)}
                className={`min-h-[42px] whitespace-nowrap shrink-0 rounded-lg px-4 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-[#E5A93B] text-[#0B0D12]'
                    : 'text-[#B6BECF] hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {activeFormat === 'serie_vertical' && (
        <HideAiLogoSwitch extraNote="Aplica a nuevas imágenes generadas para tu serie vertical; la reproducción local no dibuja logos de IA propios." />
      )}

      {/* Vertical Episode 1 Showcase inside Formatos -> Serie vertical */}
      {activeFormat === 'serie_vertical' && verticalEpisodeFrames.length > 0 && (
        <section className="cinema-card space-y-5 rounded-2xl border-[#EAB44A]/35 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-lg border border-[#EAB44A]/45 bg-[#EAB44A]/18 px-2.5 py-0.5 font-semibold text-[#FDE6A8]">
                  Episodio listo para reproducir
                </span>
                <span className="font-mono-num text-[#C4B5FD]">
                  {verticalEpisodeFrames.length} cuadros · {formatDuration(verticalEpisodeDuration)} exacto
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-white">
                {VERTICAL_EPISODE_TITLE}
              </h2>
              <p className="text-xs leading-relaxed text-[#AEB7D1]">
                Formato vertical 9:16 con 6 segundos por cuadro · Diálogos entre Narradora, Elian,
                Clara y Noah · Música: {VERTICAL_EPISODE_MUSIC}.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setEpisodePlayerOpen(true)}
              className="btn-gold inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-6 text-sm font-semibold"
            >
              <Play className="h-4 w-4" />
              Reproducir episodio {formatDuration(verticalEpisodeDuration)}
            </button>
          </div>

          {/* 10 Vertical Frames Strip */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {verticalEpisodeFrames.map((fr, idx) => {
              const speaker = getSpeakerFromFrame(fr);
              const profile = getVoiceProfileForSpeaker(speaker);
              const line = getCleanSubtitleLine(fr);
              const startSec = idx * 6;
              const endSec = startSec + (Number(fr.durationSec) || 6);
              return (
                <article
                  key={fr.id}
                  onClick={() => setEpisodePlayerOpen(true)}
                  className="group cursor-pointer overflow-hidden rounded-xl border border-violet-300/[0.16] bg-[#080B18] transition-all hover:border-[#EAB44A]/55"
                >
                  <div className="relative aspect-[9/16] w-full overflow-hidden">
                    <StoryboardVisual
                      imageUrl={fr.imageUrl}
                      alt={fr.title}
                      order={idx + 1}
                      aspectClass="h-full w-full"
                    />
                    <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between bg-gradient-to-b from-black/80 to-transparent p-2">
                      <span className="font-mono-num rounded bg-black/70 px-1.5 py-0.5 text-[10px] font-semibold text-[#F7CC6B]">
                        #{idx + 1}
                      </span>
                      <span className="font-mono-num rounded bg-black/70 px-1.5 py-0.5 text-[10px] text-[#E6E8EE]">
                        {startSec}–{endSec}s
                      </span>
                    </div>
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-2.5 pt-8">
                      <span
                        className={`inline-flex rounded border px-1.5 py-0.5 text-[10px] font-bold ${profile.badgeClass}`}
                      >
                        {speaker}
                      </span>
                      <p className="mt-1 line-clamp-3 text-[11px] leading-snug text-white">
                        «{line}»
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Active Format Workspace */}
      <section className="space-y-4 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.06] pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">{meta.label}</h2>
            <p className="text-xs text-[#98A2B3]">
              {meta.subtitle}
              {activeFormat === 'serie_vertical' ? ' · Incluye gancho en los primeros 2 segundos' : ''}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleRegenerate}
              className="flex min-h-[42px] items-center gap-2 rounded-lg border border-white/[0.12] bg-white/[0.04] px-4 text-xs font-medium text-[#E6E8EE] hover:bg-white/[0.08]"
            >
              <RefreshCw className="h-3.5 w-3.5 text-[#E5A93B]" />
              Adaptar desde la historia
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="flex min-h-[42px] items-center gap-2 rounded-lg bg-[#E5A93B] px-4 text-xs font-semibold text-[#0B0D12] hover:bg-[#F0B954]"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              {copied ? 'Copiado' : 'Copiar formato'}
            </button>
          </div>
        </div>

        {regeneratedMsg && (
          <p className="text-xs text-[#7BE0B2]">
            Formato «{meta.label}» actualizado con los datos actuales del universo, personajes y capítulos.
          </p>
        )}

        <textarea
          rows={18}
          value={content}
          onChange={(e) =>
            onUpdateProject((p) => ({
              ...p,
              updatedAt: new Date().toISOString(),
              formats: {
                ...p.formats,
                [activeFormat]: e.target.value,
              },
            }))
          }
          className={`w-full rounded-lg border border-white/[0.08] bg-[#0B0D12] p-5 leading-relaxed text-[#E6E8EE] focus:border-[#E5A93B]/60 focus:outline-none ${
            activeFormat === 'novela'
              ? 'font-editorial text-base sm:text-lg leading-8'
              : activeFormat === 'pelicula'
                ? 'font-mono text-sm leading-7'
                : 'text-sm sm:text-[15px] leading-7'
          }`}
        />
      </section>

      <VideoPlayerModal
        open={episodePlayerOpen}
        frames={verticalEpisodeFrames}
        projectTitle={project.title}
        musicStyle={VERTICAL_EPISODE_MUSIC}
        initialAspectMode="9:16"
        autoStartAudio
        episodeTitle={VERTICAL_EPISODE_TITLE}
        onClose={() => setEpisodePlayerOpen(false)}
      />
    </div>
  );
}

