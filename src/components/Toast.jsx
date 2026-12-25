import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export function Toast({ toast, onDismiss }) {
  if (!toast) return null;

  const isError = toast.type === 'error';

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 max-w-sm animate-fade-in-soft"
    >
      <div
        className={`flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm shadow-sm backdrop-blur-sm ${
          isError
            ? 'border-rose-200 bg-white/95 text-rose-700'
            : 'border-sky-200 bg-white/95 text-[#1E3A5F]'
        }`}
      >
        {isError ? (
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
        ) : (
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-500" />
        )}
        <span className="leading-snug">{toast.message}</span>
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="ml-1 rounded-md p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-600"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
