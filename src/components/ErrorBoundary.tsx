import { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

/**
 * Protección contra pantallas en blanco: captura errores inesperados de renderizado
 * sin borrar los proyectos ni los datos guardados en el navegador.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Error inesperado al mostrar la interfaz.',
    };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('[NexoVerse ErrorBoundary]', error, info.componentStack);
  }

  private handleRetry = (): void => {
    this.setState({ hasError: false, errorMessage: '' });
  };

  private handleReload = (): void => {
    if (typeof window !== 'undefined') {
      window.location.reload();
    }
  };

  public render(): ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-[#060711] p-6 text-[#ECEFF6]">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-[#EAB44A]/35 bg-[#0D1021] p-6 shadow-2xl">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAB44A]/15 text-[#F7CC6B]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-display text-lg font-bold text-white">
                Ocurrió un error al cargar la vista
              </h1>
              <p className="text-xs text-[#AEB7D1]">
                Tus proyectos y «El Último Recuerdo» siguen intactos.
              </p>
            </div>
          </div>
          <p className="rounded-xl border border-white/[0.08] bg-[#070914] p-3 font-mono text-xs text-[#FDE6A8]">
            {this.state.errorMessage}
          </p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={this.handleRetry}
              className="btn-gold inline-flex min-h-[42px] flex-1 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold"
            >
              <RefreshCw className="h-4 w-4" />
              Reintentar
            </button>
            <button
              type="button"
              onClick={this.handleReload}
              className="btn-violet inline-flex min-h-[42px] flex-1 items-center justify-center rounded-xl px-4 text-xs font-semibold"
            >
              Recargar página
            </button>
          </div>
        </div>
      </div>
    );
  }
}
