import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('Application ErrorBoundary caught:', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#0f0f10] text-[#f4f4f5] flex items-center justify-center px-6">
          <div className="max-w-md w-full rounded-3xl border border-white/10 bg-[#12151C] p-6 text-center shadow-2xl space-y-4">
            <h1 className="text-xl font-extrabold text-white">Algo no salió como esperábamos</h1>
            <p className="text-sm text-slate-300 leading-relaxed">
              Ocurrió un error inesperado al cargar los datos. Intenta recargar la página para continuar.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF6B00] px-5 text-sm font-bold text-white cursor-pointer"
            >
              Recargar página
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
