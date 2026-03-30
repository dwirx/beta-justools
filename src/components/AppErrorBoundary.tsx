import { Component, ErrorInfo, ReactNode } from 'react';
import { trackRuntimeEvent } from '@/lib/runtimeInfo';

interface AppErrorBoundaryProps {
  children: ReactNode;
  scope?: string;
}

interface AppErrorBoundaryState {
  hasError: boolean;
  message?: string;
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = {
    hasError: false,
  };

  static getDerivedStateFromError(error: Error): AppErrorBoundaryState {
    return {
      hasError: true,
      message: error.message,
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('AppErrorBoundary caught an error:', error, errorInfo);
    trackRuntimeEvent('ui_error', {
      scope: this.props.scope ?? 'app-shell',
      message: error.message,
    });
  }

  handleReload = () => {
    window.location.reload();
  };

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-screen items-center justify-center bg-background px-4">
        <div className="max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-xl">
          <p className="mb-2 text-4xl">⚠️</p>
          <h2 className="text-xl font-semibold text-foreground">Terjadi gangguan di aplikasi</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Kami menangkap error agar halaman utama tidak ikut rusak.
          </p>
          {this.state.message && (
            <p className="mt-3 rounded-lg bg-muted px-3 py-2 text-xs text-muted-foreground">
              {this.state.message}
            </p>
          )}
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            <button
              onClick={this.handleReload}
              className="rounded-lg bg-primary px-3 py-2 text-sm font-medium text-primary-foreground"
            >
              Muat ulang
            </button>
            <a
              href="/"
              className="rounded-lg border border-border px-3 py-2 text-sm font-medium text-foreground"
            >
              Ke beranda
            </a>
          </div>
        </div>
      </div>
    );
  }
}
