import { useEffect, useState } from "react";
import { Check, Info, X, AlertTriangle } from "lucide-react";
import { useToastStore, type ToastItem, type ToastVariant } from "./toast.store";

const VARIANT_STYLES: Record<
  ToastVariant,
  { bg: string; iconColor: string; Icon: typeof Check }
> = {
  success: {
    bg: "bg-[#36D17B]",
    iconColor: "text-[#36D17B]",
    Icon: Check,
  },
  error: {
    bg: "bg-[#F04329]",
    iconColor: "text-[#F04329]",
    Icon: X,
  },
  info: {
    bg: "bg-[#0086D1]",
    iconColor: "text-[#0086D1]",
    Icon: Info,
  },
  warning: {
    bg: "bg-[#F4B400]",
    iconColor: "text-[#F4B400]",
    Icon: AlertTriangle,
  },
};

function ToastCard({ item, onClose }: { item: ToastItem; onClose: (id: string) => void }) {
  const [paused, setPaused] = useState(false);
  const { bg, iconColor, Icon } = VARIANT_STYLES[item.variant];

  useEffect(() => {
    if (paused || item.duration <= 0) return;
    const timer = window.setTimeout(() => onClose(item.id), item.duration);
    return () => window.clearTimeout(timer);
  }, [item.id, item.duration, paused, onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`pointer-events-auto relative overflow-hidden rounded-lg ${bg} px-4 py-3.5 pr-9 text-white shadow-lg shadow-slate-900/15 flex items-center gap-3.5 toast-slide-in`}
    >
      {/* White circular icon badge */}
      <div
        className={`flex size-9 shrink-0 items-center justify-center rounded-full bg-white ${iconColor} shadow-xs`}
      >
        <Icon className="size-5 stroke-[2.75]" aria-hidden="true" />
      </div>

      {/* Title & message */}
      <div className="min-w-0 flex-1">
        <p className="text-sm font-bold leading-tight tracking-tight">{item.title}</p>
        <p className="mt-0.5 text-xs leading-snug text-white/95 break-words">
          {item.message}
        </p>
      </div>

      {/* Dismiss button */}
      <button
        type="button"
        onClick={() => onClose(item.id)}
        aria-label="Close notification"
        className="absolute top-2.5 right-2.5 rounded p-0.5 text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
      >
        <X className="size-3.5 stroke-[2.5]" />
      </button>

      {/* Animated bottom progress bar */}
      {item.duration > 0 && (
        <div
          className="absolute bottom-0 left-0 right-0 h-1 bg-white/40 origin-left toast-progress"
          style={{
            animationDuration: `${item.duration}ms`,
            animationPlayState: paused ? "paused" : "running",
          }}
        />
      )}
    </div>
  );
}

/**
 * Global bottom-right toast container. Mount once in App.tsx.
 */
export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      aria-label="Notifications"
      className="fixed right-4 bottom-20 md:bottom-5 z-[9999] flex flex-col gap-3 w-[calc(100vw-2rem)] max-w-[360px] pointer-events-none"
    >
      {toasts.map((item) => (
        <ToastCard key={item.id} item={item} onClose={removeToast} />
      ))}
    </div>
  );
}

export { toast, useToastStore } from "./toast.store";
export type { ToastItem, ToastVariant } from "./toast.store";
