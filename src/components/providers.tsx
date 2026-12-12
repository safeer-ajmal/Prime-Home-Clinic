"use client";

import React, { createContext, useCallback, useContext, useState } from "react";
import { SessionProvider } from "next-auth/react";
import { CheckCircle2, AlertCircle, X } from "lucide-react";

type ToastVariant = "success" | "error" | "info";

interface ToastItem {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  toast: (opts: { title: string; description?: string; variant?: ToastVariant }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within Providers");
  }
  return ctx;
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback(
    ({
      title,
      description,
      variant = "info",
    }: {
      title: string;
      description?: string;
      variant?: ToastVariant;
    }) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, title, description, variant }]);
      setTimeout(() => removeToast(id), 4500);
    },
    [removeToast]
  );

  return (
    <SessionProvider>
      <ToastContext.Provider value={{ toast }}>
        {children}
        <div
          aria-live="polite"
          className="fixed bottom-20 right-4 z-50 flex w-full max-w-sm flex-col gap-2 sm:bottom-5"
        >
          {toasts.map((item) => (
            <div
              key={item.id}
              className={`flex items-start gap-3 rounded-xl border p-3.5 shadow-lg transition-all ${
                item.variant === "error"
                  ? "border-red-200 bg-red-50 text-red-900"
                  : item.variant === "success"
                  ? "border-emerald-200 bg-emerald-50 text-emerald-900"
                  : "border-sky-200 bg-white text-slate-900"
              }`}
            >
              {item.variant === "error" ? (
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              ) : (
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              )}
              <div className="flex-1 text-sm">
                <p className="font-semibold">{item.title}</p>
                {item.description && (
                  <p className="mt-0.5 text-xs opacity-85">{item.description}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => removeToast(item.id)}
                className="rounded-md p-1 opacity-60 hover:opacity-100"
                aria-label="Dismiss notification"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </ToastContext.Provider>
    </SessionProvider>
  );
}
