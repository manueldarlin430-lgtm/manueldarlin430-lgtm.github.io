import { useState } from 'react';
import { Mic, MicOff, ArrowRight } from 'lucide-react';
import {
  AUDIENCE_OPTIONS,
  AudienceId,
  DURATION_OPTIONS,
  DurationId,
  GENRE_OPTIONS,
  GenreId,
  StorySeedInput,
  TONE_OPTIONS,
  ToneId,
} from '../types';
import { useSpeechInput } from '../hooks/useSpeechInput';

interface CreateStoryViewProps {
  onCreateUniverse: (seed: StorySeedInput) => void;
}

export function CreateStoryView({ onCreateUniverse }: CreateStoryViewProps) {
  const [idea, setIdea] = useState('');
  const [genres, setGenres] = useState<GenreId[]>(['misterio', 'fantasia']);
  const [audience, setAudience] = useState<AudienceId>('adulto_joven');
  const [tone, setTone] = useState<ToneId>('oscuro_cinematografico');
  const [duration, setDuration] = useState<DurationId>('miniserie');
  const [formNotice, setFormNotice] = useState<string | null>(null);

  const speech = useSpeechInput((text) => {
    setIdea((prev) => (prev ? `${prev} ${text}` : text));
  });

  const toggleGenre = (id: GenreId) => {
    setGenres((prev) =>
      prev.includes(id) ? (prev.length > 1 ? prev.filter((g) => g !== id) : prev) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (idea.trim().length < 8) {
      setFormNotice('Escribe al menos una frase corta con tu idea para construir el universo.');
      return;
    }
    setFormNotice(null);
    onCreateUniverse({ idea: idea.trim(), genres, audience, tone, duration });
  };

  return (
    <form onSubmit={handleSubmit} className="mx-auto max-w-4xl space-y-8 pb-12">
      <div>
        <h1 className="font-display text-3xl font-semibold text-[#F4F1EA]">Crear historia</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#A3ACBD]">
          Escribe o dicta una idea simple. Al pulsar «Crear mi universo», NexoVerse Studio armará
          automáticamente el mundo, Memoria del Universo, personajes con NEXO CHARACTER LOCK,
          estructura, primer capítulo, cuadros en NEXO INFINITY y las adaptaciones a los 7 formatos.
          Todo editable después.
        </p>
      </div>

      {/* Idea + Voice Dictation */}
      <section className="space-y-3 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <label htmlFor="story-idea" className="text-base font-semibold text-[#F4F1EA]">
            Tu idea principal
          </label>
          <button
            type="button"
            onClick={speech.toggle}
            className={`flex min-h-[42px] items-center gap-2 rounded-lg border px-4 py-2 text-sm font-medium transition-colors ${
              speech.isListening
                ? 'border-[#E05263] bg-[#E05263]/15 text-[#F6B2BA]'
                : 'border-white/[0.12] bg-white/[0.04] text-[#E6E8EE] hover:bg-white/[0.08]'
            }`}
          >
            {speech.isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4 text-[#E5A93B]" />}
            {speech.isListening ? 'Detener dictado' : 'Dictar idea'}
          </button>
        </div>

        <textarea
          id="story-idea"
          rows={5}
          value={idea}
          onChange={(e) => {
            setIdea(e.target.value);
            if (formNotice) setFormNotice(null);
          }}
          placeholder="Ejemplo: Una joven mecánico descubre en un pueblo costero un faro abandonado que proyecta recuerdos de personas que aún no han nacido..."
          className="w-full rounded-lg border border-white/[0.1] bg-[#0B0D12] p-4 text-base leading-relaxed text-[#F4F1EA] placeholder:text-[#667085] focus:border-[#E5A93B]/60 focus:outline-none"
        />

        {speech.errorMsg && (
          <p className="text-xs text-[#F5D693]">{speech.errorMsg}</p>
        )}
        {formNotice && (
          <p className="text-sm text-[#F28D99]">{formNotice}</p>
        )}

        <div className="flex flex-wrap gap-2 pt-1">
          <button
            type="button"
            onClick={() =>
              setIdea(
                'Dos hermanos encuentran en el desván de su abuelo un cuaderno cuyos dibujos predicen exactamente lo que ocurrirá al día siguiente en su barrio, pero cada página borra un recuerdo.'
              )
            }
            className="text-xs text-[#E5A93B] underline-offset-4 hover:underline"
          >
            Usar idea de ejemplo: El cuaderno del mañana
          </button>
          <span className="text-xs text-[#4B5568]" aria-hidden="true">·</span>
          <button
            type="button"
            onClick={() =>
              setIdea(
                'En una estación de tren nocturna que no aparece en el mapa, una viajera descubre que solo puede regresar a casa si resuelve el misterio de un pasajero que nunca envejece.'
              )
            }
            className="text-xs text-[#E5A93B] underline-offset-4 hover:underline"
          >
            Usar idea de ejemplo: El tren sin mapa
          </button>
        </div>
      </section>

      {/* Genre Mixer */}
      <section className="space-y-4">
        <div>
          <h2 className="text-base font-semibold text-[#F4F1EA]">Mezcla géneros</h2>
          <p className="mt-1 text-sm text-[#98A2B3]">
            Selecciona uno o varios para combinar el estilo de la historia.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
          {GENRE_OPTIONS.map((g) => {
            const active = genres.includes(g.id);
            return (
              <button
                key={g.id}
                type="button"
                onClick={() => toggleGenre(g.id)}
                className={`flex min-h-[56px] flex-col items-start justify-center rounded-xl border px-4 py-3 text-left transition-colors ${
                  active
                    ? 'border-[#E5A93B] bg-[#E5A93B]/12 text-[#F4F1EA]'
                    : 'border-white/[0.08] bg-[#12161F] text-[#B6BECF] hover:border-white/[0.2]'
                }`}
              >
                <span className="text-sm font-semibold">{g.label}</span>
                <span className="mt-0.5 text-xs text-[#98A2B3]">{g.hint}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Audience, Tone, Duration */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="space-y-2">
          <label htmlFor="select-audience" className="text-sm font-semibold text-[#F4F1EA]">
            Público
          </label>
          <select
            id="select-audience"
            value={audience}
            onChange={(e) => setAudience(e.target.value as AudienceId)}
            className="min-h-[48px] w-full rounded-lg border border-white/[0.1] bg-[#12161F] px-4 text-sm text-[#F4F1EA]"
          >
            {AUDIENCE_OPTIONS.map((a) => (
              <option key={a.id} value={a.id} className="bg-[#12161F]">
                {a.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="select-tone" className="text-sm font-semibold text-[#F4F1EA]">
            Tono
          </label>
          <select
            id="select-tone"
            value={tone}
            onChange={(e) => setTone(e.target.value as ToneId)}
            className="min-h-[48px] w-full rounded-lg border border-white/[0.1] bg-[#12161F] px-4 text-sm text-[#F4F1EA]"
          >
            {TONE_OPTIONS.map((t) => (
              <option key={t.id} value={t.id} className="bg-[#12161F]">
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-2">
          <label htmlFor="select-duration" className="text-sm font-semibold text-[#F4F1EA]">
            Duración / formato principal
          </label>
          <select
            id="select-duration"
            value={duration}
            onChange={(e) => setDuration(e.target.value as DurationId)}
            className="min-h-[48px] w-full rounded-lg border border-white/[0.1] bg-[#12161F] px-4 text-sm text-[#F4F1EA]"
          >
            {DURATION_OPTIONS.map((d) => (
              <option key={d.id} value={d.id} className="bg-[#12161F]">
                {d.label} ({d.detail})
              </option>
            ))}
          </select>
        </div>
      </section>

      <div className="border-t border-white/[0.08] pt-6">
        <button
          type="submit"
          className="flex min-h-[56px] w-full items-center justify-center gap-2.5 rounded-xl bg-[#E5A93B] px-6 py-4 text-base font-semibold text-[#0B0D12] transition-colors hover:bg-[#F0B954] sm:w-auto sm:min-w-[280px]"
        >
          Crear mi universo
          <ArrowRight className="h-5 w-5" />
        </button>
        <p className="mt-3 text-xs text-[#8E96A6]">
          Historias originales generadas al instante dentro de la aplicación, sin claves secretas.
        </p>
      </div>
    </form>
  );
}
