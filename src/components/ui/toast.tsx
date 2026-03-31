"use client";

import { useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { create } from "zustand";
import { cn } from "@/lib/utils";

/* ---------------------------------------------------------------
   Types
--------------------------------------------------------------- */

type ToastType = "success" | "error" | "info";

interface Toast {
  id: string;
  type: ToastType;
  message: string;
}

interface ToastStore {
  toasts: Toast[];
  add: (type: ToastType, message: string) => void;
  dismiss: (id: string) => void;
}

/* ---------------------------------------------------------------
   Store
--------------------------------------------------------------- */

let counter = 0;

const useToastStore = create<ToastStore>((set) => ({
  toasts: [],
  add: (type, message) => {
    const id = `toast-${++counter}-${Date.now()}`;
    set((s) => ({ toasts: [...s.toasts, { id, type, message }] }));
    // auto-dismiss after 4 seconds
    setTimeout(() => {
      set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) }));
    }, 4000);
  },
  dismiss: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
}));

/* ---------------------------------------------------------------
   Public hook  ---  toast.success("Saved!")
--------------------------------------------------------------- */

function useToast() {
  const add = useToastStore((s) => s.add);

  return {
    success: (msg: string) => add("success", msg),
    error: (msg: string) => add("error", msg),
    info: (msg: string) => add("info", msg),
  };
}

/* ---------------------------------------------------------------
   Appearance config per type
--------------------------------------------------------------- */

const typeConfig: Record<
  ToastType,
  { icon: typeof CheckCircle2; accent: string; bg: string }
> = {
  success: {
    icon: CheckCircle2,
    accent: "text-emerald-600",
    bg: "bg-emerald-50 border-emerald-200/60",
  },
  error: {
    icon: AlertTriangle,
    accent: "text-red-600",
    bg: "bg-red-50 border-red-200/60",
  },
  info: {
    icon: Info,
    accent: "text-sky-600",
    bg: "bg-sky-50 border-sky-200/60",
  },
};

/* ---------------------------------------------------------------
   Single toast row
--------------------------------------------------------------- */

function ToastItem({ toast, onDismiss }: { toast: Toast; onDismiss: () => void }) {
  const { icon: Icon, accent, bg } = typeConfig[toast.type];

  // Pause auto-dismiss is not needed for 4 s, but we add a
  // progress bar so users feel the timing.
  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: 60, scale: 0.95 }}
      animate={{ opacity: 1, x: 0, scale: 1 }}
      exit={{ opacity: 0, x: 40, scale: 0.95, transition: { duration: 0.15 } }}
      className={cn(
        "pointer-events-auto relative overflow-hidden",
        "flex items-start gap-3 rounded-xl border px-4 py-3.5",
        "shadow-lg shadow-gray-950/[0.06]",
        "w-80",
        bg
      )}
    >
      <Icon className={cn("mt-0.5 h-5 w-5 shrink-0", accent)} />

      <p className="flex-1 text-sm font-medium text-gray-800 leading-snug">
        {toast.message}
      </p>

      <button
        type="button"
        onClick={onDismiss}
        className="shrink-0 rounded-md p-0.5 text-gray-400 transition-colors hover:text-gray-600"
      >
        <X className="h-4 w-4" />
      </button>

      {/* Progress track */}
      <motion.span
        initial={{ scaleX: 1 }}
        animate={{ scaleX: 0 }}
        transition={{ duration: 4, ease: "linear" }}
        className={cn(
          "absolute bottom-0 left-0 h-[2px] w-full origin-left",
          toast.type === "success" && "bg-emerald-500",
          toast.type === "error" && "bg-red-500",
          toast.type === "info" && "bg-sky-500"
        )}
      />
    </motion.div>
  );
}

/* ---------------------------------------------------------------
   Container  ---  render once near the app root
--------------------------------------------------------------- */

function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  // Early return keeps the DOM clean when idle
  if (toasts.length === 0 && typeof window === "undefined") return null;

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className="pointer-events-none fixed inset-0 z-[100] flex flex-col items-end justify-end gap-2.5 p-5 sm:justify-start sm:items-end sm:p-6"
    >
      <AnimatePresence mode="popLayout">
        {toasts.map((t) => (
          <ToastItem key={t.id} toast={t} onDismiss={() => dismiss(t.id)} />
        ))}
      </AnimatePresence>
    </div>
  );
}

export {
  ToastContainer,
  useToast,
  useToastStore,
  type Toast,
  type ToastType,
};
