import React, { Component, ErrorInfo, ReactNode } from 'react';
import { AlertTriangle, RefreshCw, Home } from 'lucide-react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: ErrorInfo | null;
}

/**
 * ErrorBoundary - Captura errores de React y muestra UI de fallback
 * Previene que toda la aplicación crashee por un error en un componente
 */
class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
    };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      error,
      errorInfo: null,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    // Log error (sin exponer tokens o secrets)
    console.error('ErrorBoundary caught an error:', {
      message: error.message,
      stack: error.stack?.split('\n').slice(0, 3).join('\n'), // Solo primeras 3 líneas
      componentStack: errorInfo.componentStack?.split('\n').slice(0, 5).join('\n'),
    });

    this.setState({
      error,
      errorInfo,
    });
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.href = '/';
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#030a07] via-[#071510] to-[#0a1e15] p-6">
          <div className="max-w-2xl w-full">
            <div className="bg-[#071510] border border-red-500/50 rounded-2xl shadow-2xl p-8">
              {/* Icon */}
              <div className="flex justify-center mb-6">
                <div className="bg-red-500/10 border border-red-500/50 rounded-full p-4">
                  <AlertTriangle className="h-12 w-12 text-red-400" />
                </div>
              </div>

              {/* Title */}
              <h1 className="text-2xl font-bold text-white text-center mb-4">
                Algo salió mal
              </h1>

              {/* Description */}
              <p className="text-gray-400 text-center mb-6">
                La aplicación encontró un error inesperado. Esto no debería haber pasado.
              </p>

              {/* Error details (only in development) */}
              {import.meta.env.DEV && this.state.error && (
                <div className="bg-slate-900/50 border border-slate-700 rounded-lg p-4 mb-6">
                  <p className="text-xs font-mono text-red-400 mb-2">
                    {this.state.error.message}
                  </p>
                  {this.state.error.stack && (
                    <pre className="text-xs font-mono text-gray-500 overflow-x-auto">
                      {this.state.error.stack.split('\n').slice(0, 3).join('\n')}
                    </pre>
                  )}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-4 justify-center">
                <button
                  onClick={this.handleReload}
                  className="flex items-center gap-2 bg-[#00ff85] text-[#030a07] font-bold py-3 px-6 rounded-lg hover:bg-[#00cc6a] transition"
                >
                  <RefreshCw className="h-5 w-5" />
                  Recargar página
                </button>
                <button
                  onClick={this.handleGoHome}
                  className="flex items-center gap-2 bg-slate-700 text-white font-bold py-3 px-6 rounded-lg hover:bg-slate-600 transition"
                >
                  <Home className="h-5 w-5" />
                  Ir al inicio
                </button>
              </div>

              {/* Help text */}
              <p className="text-xs text-gray-500 text-center mt-6">
                Si el problema persiste, contacta al administrador del sistema.
              </p>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
