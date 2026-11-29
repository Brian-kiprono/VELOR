import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useApp } from '../../app/providers';

export function ToastContainer() {
  const { toasts, dismissToast } = useApp();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-20 md:bottom-6 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)]"
      role="status"
      aria-live="polite"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'error' || toast.tone === 'warning'
              ? AlertCircle
              : Info;
        const accentColor =
          toast.tone === 'success'
            ? 'text-emerald-400'
            : toast.tone === 'error'
              ? 'text-rose-400'
              : toast.tone === 'warning'
                ? 'text-amber-400'
                : 'text-zinc-300';

        return (
          <div
            key={toast.id}
            className="flex items-start gap-3 px-4 py-3 rounded-xl bg-[#16161B] border border-white/12 shadow-xl text-sm text-[#F4F4F6]"
          >
            <Icon className={`w-4 h-4 mt-0.5 shrink-0 ${accentColor}`} aria-hidden="true" />
            <p className="flex-1 leading-snug">{toast.message}</p>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              className="text-[#A1A1AA] hover:text-white p-0.5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
