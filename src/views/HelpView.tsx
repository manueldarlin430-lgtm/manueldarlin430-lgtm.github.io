import { Monitor, Smartphone, Tablet } from 'lucide-react';
import { STUDIO_MOTTO } from '../types';
import { PWAInstallButton } from '../components/PWAInstallButton';

interface HelpViewProps {
  onOpenInstallGuide: () => void;
}

const STEPS = [
  {
    num: '01',
    title: 'NexoVerse Universe y proyecto de ejemplo',
    desc: 'Al abrir NexoVerse Studio encontrarás el proyecto «El Último Recuerdo» (misterio, fantasía, romance, acción y drama) listo para explorar, o puedes crear tu propia historia con «Crear mi universo».',
  },
  {
    num: '02',
    title: 'NEXO CHARACTER LOCK',
    desc: 'En «Personajes», cada personaje tiene una ficha fija (rostro, pelo, ropa, colores, edad, voz y rasgos). Cuando está bloqueada, esos rasgos se insertan automáticamente en cada cuadro de NEXO INFINITY donde aparece.',
  },
  {
    num: '03',
    title: 'Memoria del Universo',
    desc: 'Reúne hechos, reglas, secretos, relaciones, línea de tiempo y decisiones para mantener total coherencia en toda la historia. Se actualiza automáticamente al crear contenido con NEXO MIND o NEXO FLOW.',
  },
  {
    num: '04',
    title: 'NEXO INFINITY y Vista Video',
    desc: 'Agrega cuadros conectados sin límite práctico. Cada uno tiene descripción, prompt de imagen, diálogo, voz, música, efectos, subtítulos y duración. Pulsa «Vista Video» para ver la secuencia como video.',
  },
  {
    num: '05',
    title: 'NEXO MIND y NEXO FLOW',
    desc: 'En NEXO MIND pides cambios en español simple («créame 20 cuadros», «ponle música triste», «agrega un villano»), ves el plan y se ejecuta. En NEXO FLOW corres flujos automáticos de un solo toque.',
  },
  {
    num: '06',
    title: 'Producción, Publicar y Exportar',
    desc: 'Controla el estado de cada escena, copia publicaciones para Facebook, TikTok y YouTube con el aviso de IA, y descarga o importa tu respaldo completo en .txt y .json.',
  },
];

export function HelpView({ onOpenInstallGuide }: HelpViewProps) {
  return (
    <div className="mx-auto max-w-4xl space-y-10 pb-12">
      <div>
        <p className="text-sm font-medium text-[#E5A93B]">{STUDIO_MOTTO}</p>
        <h1 className="mt-1 font-display text-3xl font-semibold text-[#F4F1EA]">
          Ayuda paso a paso
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-[#A3ACBD]">
          Guía rápida de todos los módulos de NexoVerse Studio en teléfono Android, tablet y
          computadora.
        </p>
      </div>

      {/* Step-by-step Workflow */}
      <section className="divide-y divide-white/[0.06] rounded-xl border border-white/[0.08] bg-[#12161F]">
        {STEPS.map((st) => (
          <div key={st.num} className="grid grid-cols-1 gap-2 p-5 sm:grid-cols-12 sm:gap-4">
            <span className="font-mono-num text-sm font-medium text-[#E5A93B] sm:col-span-1">
              {st.num}
            </span>
            <div className="sm:col-span-11">
              <h2 className="font-display text-base font-semibold text-[#F4F1EA]">{st.title}</h2>
              <p className="mt-1 text-sm leading-relaxed text-[#A3ACBD]">{st.desc}</p>
            </div>
          </div>
        ))}
      </section>

      {/* Install PWA Section */}
      <section className="space-y-5 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.06] pb-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#F4F1EA]">
              Cómo instalar la app en tu dispositivo
            </h2>
            <p className="mt-1 text-sm text-[#98A2B3]">
              Instálala en tu pantalla de inicio para abrirla en pantalla completa y usar tus
              proyectos guardados incluso sin conexión.
            </p>
          </div>
          <PWAInstallButton onOpenGuide={onOpenInstallGuide} />
        </div>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div className="space-y-2">
            <Smartphone className="h-5 w-5 text-[#E5A93B]" />
            <h3 className="text-sm font-semibold text-[#F4F1EA]">Teléfono Android</h3>
            <p className="text-xs leading-relaxed text-[#A3ACBD]">
              Abre NexoVerse Studio en Chrome, pulsa el menú de tres puntos arriba a la derecha y
              elige «Instalar aplicación» o «Añadir a pantalla de inicio».
            </p>
          </div>
          <div className="space-y-2">
            <Tablet className="h-5 w-5 text-[#E5A93B]" />
            <h3 className="text-sm font-semibold text-[#F4F1EA]">Tablet / iPad</h3>
            <p className="text-xs leading-relaxed text-[#A3ACBD]">
              En iPad (Safari), pulsa «Compartir» y luego «Añadir a pantalla de inicio». En tablet
              Android (Chrome), usa el menú de opciones y selecciona «Instalar app».
            </p>
          </div>
          <div className="space-y-2">
            <Monitor className="h-5 w-5 text-[#E5A93B]" />
            <h3 className="text-sm font-semibold text-[#F4F1EA]">Computadora</h3>
            <p className="text-xs leading-relaxed text-[#A3ACBD]">
              En Chrome o Edge, haz clic en el icono de instalación a la derecha de la barra de
              direcciones. Si estás en una vista incrustada, ábrela en una pestaña nueva.
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-2 rounded-xl border border-white/[0.08] bg-[#12161F] p-5 text-sm leading-relaxed text-[#A3ACBD]">
        <h2 className="font-display text-base font-semibold text-[#F4F1EA]">
          Reglas claras del estudio
        </h2>
        <p>• Cuadros, capítulos y proyectos sin límite práctico dentro de la aplicación.</p>
        <p>
          • La generación de imágenes, video o música con IA externa depende de los límites de cada
          herramienta; cada cuadro queda listo con su prompt y NEXO CHARACTER LOCK.
        </p>
        <p>
          • Historias 100 % originales, sin promesas de ingresos y con aviso de contenido generado
          con IA al publicar.
        </p>
      </section>
    </div>
  );
}
