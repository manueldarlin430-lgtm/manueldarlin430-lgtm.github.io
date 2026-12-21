import { Download, Monitor, Smartphone, Tablet, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface InstallGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export function InstallGuideModal({ open, onClose }: InstallGuideModalProps) {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 p-0 sm:items-center sm:p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="install-guide-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-t-2xl border border-white/[0.1] bg-[#12161F] p-6 sm:rounded-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <h2 id="install-guide-title" className="font-display text-xl font-semibold text-[#F4F1EA]">
              Instalar NexoVerse Studio
            </h2>
            <p className="mt-1 text-sm text-[#98A2B3]">
              Úsalo como aplicación en pantalla completa y consulta tus universos guardados sin conexión.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-lg text-[#98A2B3] transition-colors hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {isInstallable && !isInstalled && (
          <div className="mt-5 rounded-xl bg-[#E5A93B]/10 p-4 border border-[#E5A93B]/30">
            <p className="text-sm text-[#F4F1EA]">
              Tu navegador permite instalar NexoVerse Studio directamente con un toque.
            </p>
            <button
              type="button"
              onClick={async () => {
                await install();
                onClose();
              }}
              className="mt-3 flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#E5A93B] px-5 py-2.5 text-sm font-semibold text-[#0B0D12] transition-colors hover:bg-[#F0B954]"
            >
              <Download className="h-4 w-4" />
              Instalar app ahora
            </button>
          </div>
        )}

        {isInstalled && (
          <div className="mt-5 rounded-xl border border-[#34A876]/30 bg-[#34A876]/10 p-4 text-sm text-[#D7F5E8]">
            NexoVerse Studio ya está instalado en este dispositivo y funciona con guardado local automático.
          </div>
        )}

        <div className="mt-6 space-y-5">
          <div className="flex gap-3.5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-[#E5A93B]">
              <Smartphone className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#F4F1EA]">Teléfono Android (Chrome / Edge)</h3>
              <ol className="mt-1.5 space-y-1 text-sm leading-relaxed text-[#B6BECF] list-decimal list-inside">
                <li>Abre esta página en Chrome.</li>
                <li>Toca el menú de tres puntos arriba a la derecha.</li>
                <li>Elige «Instalar aplicación» o «Añadir a pantalla de inicio».</li>
              </ol>
            </div>
          </div>

          <div className="flex gap-3.5 border-t border-white/[0.06] pt-5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-[#E5A93B]">
              <Tablet className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#F4F1EA]">Tablet / iPad (Safari o Chrome)</h3>
              <ol className="mt-1.5 space-y-1 text-sm leading-relaxed text-[#B6BECF] list-decimal list-inside">
                <li>En iPad (Safari), toca el botón «Compartir» (cuadrado con flecha).</li>
                <li>Baja y toca «Añadir a pantalla de inicio».</li>
                <li>En tablet Android (Chrome), abre el menú y pulsa «Instalar app».</li>
              </ol>
            </div>
          </div>

          <div className="flex gap-3.5 border-t border-white/[0.06] pt-5">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-[#E5A93B]">
              <Monitor className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#F4F1EA]">Computadora (Chrome / Edge)</h3>
              <ol className="mt-1.5 space-y-1 text-sm leading-relaxed text-[#B6BECF] list-decimal list-inside">
                <li>Busca el icono de instalación a la derecha de la barra de direcciones.</li>
                <li>También puedes entrar al menú del navegador y elegir «Guardar y compartir → Instalar».</li>
                <li>Si abres esta vista dentro de una ventana incrustada, ábrela primero en una pestaña independiente.</li>
              </ol>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 flex min-h-[44px] w-full items-center justify-center rounded-lg bg-white/[0.08] px-4 py-2.5 text-sm font-medium text-[#F4F1EA] transition-colors hover:bg-white/[0.12]"
        >
          Entendido
        </button>
      </div>
    </div>
  );
}
