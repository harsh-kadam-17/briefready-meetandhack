import { Check } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info';
}

export function Toast({ toast }: { toast: ToastMessage | null }) {
  if (!toast) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 animate-toast-in"
    >
      <div className="inline-flex items-center gap-2 rounded-md px-3.5 py-2 text-xs font-medium bg-navy text-white shadow-md border border-slate-700">
        {toast.tone !== 'info' && <Check className="w-3.5 h-3.5 text-emerald-400" />}
        {toast.text}
      </div>
    </div>
  );
}
