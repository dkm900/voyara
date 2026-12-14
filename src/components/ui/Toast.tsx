"use client";

import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, AlertTriangle, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastVariant = "success" | "error" | "info";

type ToastItem = {
  id: number;
  title: string;
  message?: string;
  variant: ToastVariant;
};

type ToastApi = {
  push: (t: { title: string; message?: string; variant?: ToastVariant }) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
};

const ToastContext = createContext<ToastApi | null>(null);

const icons: Record<ToastVariant, React.ReactNode> = {
  success: <CheckCircle2 className="h-5 w-5 text-success" />,
  error: <AlertTriangle className="h-5 w-5 text-danger" />,
  info: <Info className="h-5 w-5 text-teal" />,
};

const accent: Record<ToastVariant, string> = {
  success: "before:bg-success",
  error: "before:bg-danger",
  info: "before:bg-teal",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const idRef = useRef(0);

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const push = useCallback<ToastApi["push"]>(
    ({ title, message, variant = "info" }) => {
      const id = ++idRef.current;
      setItems((prev) => [...prev.slice(-3), { id, title, message, variant }]);
      setTimeout(() => remove(id), 4600);
    },
    [remove],
  );

  const api = useMemo<ToastApi>(
    () => ({
      push,
      success: (title, message) => push({ title, message, variant: "success" }),
      error: (title, message) => push({ title, message, variant: "error" }),
      info: (title, message) => push({ title, message, variant: "info" }),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed right-4 top-4 z-[120] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2.5"
      >
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: -16, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 40, scale: 0.95 }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className={cn(
                "pointer-events-auto relative overflow-hidden rounded-2xl border border-line/60 bg-surface/95 px-4 py-3.5 shadow-luxe backdrop-blur",
                "before:absolute before:inset-y-0 before:left-0 before:w-1",
                accent[t.variant],
              )}
            >
              <div className="flex items-start gap-3">
                <div className="mt-0.5 shrink-0">{icons[t.variant]}</div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-paper">{t.title}</p>
                  {t.message && (
                    <p className="mt-0.5 text-xs leading-relaxed text-muted">
                      {t.message}
                    </p>
                  )}
                </div>
                <button
                  onClick={() => remove(t.id)}
                  aria-label="Dismiss notification"
                  className="shrink-0 rounded-full p-1 text-muted transition hover:bg-surface/10 hover:text-paper"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside <ToastProvider>");
  return ctx;
}
