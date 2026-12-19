import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from '../components/ui/Modal';

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'primary';
}

interface ConfirmContextValue {
  confirmAction: (options: string | ConfirmOptions) => Promise<boolean>;
}

const ConfirmContext = createContext<ConfirmContextValue | undefined>(undefined);

export const ConfirmProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [dialog, setDialog] = useState<ConfirmOptions | null>(null);
  const resolverRef = useRef<((value: boolean) => void) | null>(null);

  const confirmAction = useCallback((options: string | ConfirmOptions): Promise<boolean> => {
    const normalized: ConfirmOptions =
      typeof options === 'string'
        ? {
            title: 'Konfirmasi Hapus',
            message: options,
            confirmLabel: 'Ya, Hapus',
            cancelLabel: 'Batal',
            variant: 'danger',
          }
        : {
            title: options.title || 'Konfirmasi',
            message: options.message,
            confirmLabel: options.confirmLabel || 'Ya, Lanjutkan',
            cancelLabel: options.cancelLabel || 'Batal',
            variant: options.variant || 'danger',
          };

    if (resolverRef.current) {
      resolverRef.current(false);
    }

    setDialog(normalized);
    return new Promise<boolean>((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  const handleResolve = (result: boolean) => {
    const resolve = resolverRef.current;
    resolverRef.current = null;
    setDialog(null);
    if (resolve) resolve(result);
  };

  return (
    <ConfirmContext.Provider value={{ confirmAction }}>
      {children}
      <Modal
        isOpen={Boolean(dialog)}
        onClose={() => handleResolve(false)}
        title={dialog?.title || 'Konfirmasi'}
        maxWidth="sm"
      >
        {dialog && (
          <div className="space-y-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-lg shrink-0 ${
                  dialog.variant === 'danger'
                    ? 'bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400'
                    : 'bg-blue-100 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400'
                }`}
              >
                <AlertTriangle className="w-5 h-5" />
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-200 leading-relaxed">
                {dialog.message}
              </p>
            </div>
            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => handleResolve(false)}
                className="px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
              >
                {dialog.cancelLabel || 'Batal'}
              </button>
              <button
                type="button"
                onClick={() => handleResolve(true)}
                className={`px-4 py-2 rounded-lg text-white text-xs font-semibold shadow-xs transition-colors ${
                  dialog.variant === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {dialog.confirmLabel || 'Ya, Lanjutkan'}
              </button>
            </div>
          </div>
        )}
      </Modal>
    </ConfirmContext.Provider>
  );
};

export function useConfirm(): ConfirmContextValue {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error('useConfirm harus digunakan di dalam ConfirmProvider.');
  }
  return ctx;
}
