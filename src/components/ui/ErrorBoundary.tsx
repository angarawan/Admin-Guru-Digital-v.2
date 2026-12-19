import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || 'Terjadi kesalahan tidak terduga pada aplikasi.',
    };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    console.error('Application ErrorBoundary caught:', error, errorInfo);
  }

  private getFriendlyMessage(): string {
    const raw = this.state.errorMessage;
    try {
      const parsed = JSON.parse(raw);
      if (parsed?.error) {
        if (String(parsed.error).toLowerCase().includes('permission')) {
          return 'Akses database ditolak. Pastikan Anda sudah masuk dengan akun Google yang benar dan terverifikasi.';
        }
        return `Gangguan sinkronisasi data (${parsed.operationType || 'operasi'}): ${parsed.error}`;
      }
    } catch {
      // Not JSON, use standard message
    }
    if (raw.toLowerCase().includes('quota exceeded')) {
      return 'Batas kuota harian database gratis telah tercapai. Kuota akan otomatis direset esok hari.';
    }
    return raw;
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex items-center justify-center p-4">
          <div className="max-w-md w-full bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <h2 className="text-base font-bold text-slate-900 dark:text-white">
                Terjadi Kendala Aplikasi
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {this.getFriendlyMessage()}
              </p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
