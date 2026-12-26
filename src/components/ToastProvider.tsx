import { createContext, useCallback, useContext, useState, type ReactNode } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

type ToastKind = 'success' | 'error' | 'info';

interface Toast {
  id: number;
  message: string;
  kind: ToastKind;
}

interface ToastContextValue {
  notify: (message: string, kind?: ToastKind) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const notify = useCallback((message: string, kind: ToastKind = 'info') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, message, kind }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  }, []);

  const dismiss = (id: number) => setToasts((prev) => prev.filter((t) => t.id !== id));

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const Icon =
            toast.kind === 'success' ? CheckCircle2 : toast.kind === 'error' ? AlertCircle : Info;
          const tone =
            toast.kind === 'success'
              ? 'border-[#20A66A]/30 text-[#17172A] dark:text-[#F1F3FA]'
              : toast.kind === 'error'
                ? 'border-[#E65B68]/35 text-[#17172A] dark:text-[#F1F3FA]'
                : 'border-[#6257E8]/30 text-[#17172A] dark:text-[#F1F3FA]';
          const iconTone =
            toast.kind === 'success'
              ? 'text-[#20A66A]'
              : toast.kind === 'error'
                ? 'text-[#E65B68]'
                : 'text-[#6257E8] dark:text-[#9278FF]';
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 bg-white dark:bg-[#131826] border ${tone} rounded-xl px-4 py-3 shadow-lg`}
            >
              <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${iconTone}`} />
              <p className="text-sm leading-snug flex-1">{toast.message}</p>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismiss(toast.id)}
                className="text-[#73758B] hover:text-[#17172A] dark:hover:text-white transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
