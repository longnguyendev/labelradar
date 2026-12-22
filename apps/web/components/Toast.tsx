'use client';

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';
import { CheckCircle2, CircleAlert, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';
type Toast = { id: number; kind: ToastKind; title: string; message?: string };

const ToastContext = createContext<{
  push: (toast: Omit<Toast, 'id'>) => void;
} | null>(null);

const iconMap = {
  success: CheckCircle2,
  error: CircleAlert,
  info: Info,
};

const styleMap = {
  success: 'border-moss-200 bg-white text-ink-900',
  error: 'border-red-200 bg-white text-ink-900',
  info: 'border-slate-200 bg-white text-ink-900',
};

const iconStyleMap = {
  success: 'text-moss-600',
  error: 'text-red-600',
  info: 'text-slate-500',
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const push = useCallback((toast: Omit<Toast, 'id'>) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((current) => [...current, { ...toast, id }]);
    setTimeout(() => {
      setToasts((current) => current.filter((item) => item.id !== id));
    }, 5000);
  }, []);
  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="pointer-events-none fixed bottom-5 right-5 z-[100] flex w-[min(380px,calc(100vw-2.5rem))] flex-col gap-2.5">
        {toasts.map((toast) => {
          const Icon = iconMap[toast.kind];
          return (
            <div
              key={toast.id}
              className={`animate-toast pointer-events-auto flex items-start gap-3 rounded-2xl border p-4 shadow-float ${styleMap[toast.kind]}`}
            >
              <Icon size={18} className={`mt-0.5 shrink-0 ${iconStyleMap[toast.kind]}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{toast.title}</p>
                {toast.message && (
                  <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                    {toast.message}
                  </p>
                )}
              </div>
              <button
                type="button"
                onClick={() =>
                  setToasts((current) => current.filter((item) => item.id !== toast.id))
                }
                className="rounded-md p-0.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
                aria-label="Đóng thông báo"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used inside ToastProvider');
  return context;
}
