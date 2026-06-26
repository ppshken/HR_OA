'use client';

import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { CheckCircle2, XCircle, AlertCircle, Info, X } from 'lucide-react';

type ToastType = 'success' | 'error' | 'warning' | 'info';

interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
}

interface ToastContextValue {
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const config: Record<ToastType, { icon: React.ReactNode; bg: string; border: string; iconColor: string; bar: string }> = {
  success: {
    icon: <CheckCircle2 className="h-5 w-5" />,
    bg: 'bg-white dark:bg-slate-900',
    border: 'border-emerald-200 dark:border-emerald-800',
    iconColor: 'text-emerald-500',
    bar: 'bg-emerald-500',
  },
  error: {
    icon: <XCircle className="h-5 w-5" />,
    bg: 'bg-white dark:bg-slate-900',
    border: 'border-red-200 dark:border-red-800',
    iconColor: 'text-red-500',
    bar: 'bg-red-500',
  },
  warning: {
    icon: <AlertCircle className="h-5 w-5" />,
    bg: 'bg-white dark:bg-slate-900',
    border: 'border-amber-200 dark:border-amber-800',
    iconColor: 'text-amber-500',
    bar: 'bg-amber-500',
  },
  info: {
    icon: <Info className="h-5 w-5" />,
    bg: 'bg-white dark:bg-slate-900',
    border: 'border-blue-200 dark:border-blue-800',
    iconColor: 'text-blue-500',
    bar: 'bg-blue-500',
  },
};

function ToastItem({ toast, onRemove }: { toast: Toast; onRemove: (id: string) => void }) {
  const [visible, setVisible] = useState(false);
  const c = config[toast.type];

  useEffect(() => {
    // Mount animation
    const showTimer = setTimeout(() => setVisible(true), 10);
    // Auto-dismiss after 4s
    const hideTimer = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onRemove(toast.id), 300);
    }, 4000);
    return () => { clearTimeout(showTimer); clearTimeout(hideTimer); };
  }, [toast.id, onRemove]);

  return (
    <div
      className={`relative overflow-hidden flex items-start gap-3 w-80 rounded-2xl border shadow-xl shadow-slate-900/10 p-4 transition-all duration-300 ease-out ${c.bg} ${c.border} ${
        visible ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-8'
      }`}
    >
      {/* Colored progress bar at top */}
      <div className={`absolute top-0 left-0 h-0.5 w-full ${c.bar} animate-toast-bar`} />

      {/* Icon */}
      <div className={`flex-shrink-0 mt-0.5 ${c.iconColor}`}>{c.icon}</div>

      {/* Text */}
      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-slate-800 dark:text-slate-50">{toast.title}</p>
        {toast.message && (
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">{toast.message}</p>
        )}
      </div>

      {/* Close */}
      <button
        onClick={() => { setVisible(false); setTimeout(() => onRemove(toast.id), 300); }}
        className="flex-shrink-0 p-0.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}

function ToastContainer({ toasts, onRemove }: { toasts: Toast[]; onRemove: (id: string) => void }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => { setMounted(true); }, []);
  if (!mounted) return null;

  return createPortal(
    <div className="fixed bottom-6 right-6 z-[9999] flex flex-col gap-2.5 pointer-events-none">
      {toasts.map((t) => (
        <div key={t.id} className="pointer-events-auto">
          <ToastItem toast={t} onRemove={onRemove} />
        </div>
      ))}
    </div>,
    document.body
  );
}

export const globalToast = {
  success: (title: string, message?: string) => listeners.forEach(l => l('success', title, message)),
  error: (title: string, message?: string) => listeners.forEach(l => l('error', title, message)),
  warning: (title: string, message?: string) => listeners.forEach(l => l('warning', title, message)),
  info: (title: string, message?: string) => listeners.forEach(l => l('info', title, message)),
};

type ToastListener = (type: ToastType, title: string, message?: string) => void;
let listeners: ToastListener[] = [];

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const remove = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const add = useCallback((type: ToastType, title: string, message?: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setToasts((prev) => [...prev, { id, type, title, message }]);
  }, []);

  useEffect(() => {
    const listener: ToastListener = (type, title, message) => add(type, title, message);
    listeners.push(listener);
    return () => {
      listeners = listeners.filter(l => l !== listener);
    };
  }, [add]);

  const value: ToastContextValue = {
    success: (title, message) => add('success', title, message),
    error: (title, message) => add('error', title, message),
    warning: (title, message) => add('warning', title, message),
    info: (title, message) => add('info', title, message),
  };

  return (
    <ToastContext.Provider value={value}>
      {children}
      <ToastContainer toasts={toasts} onRemove={remove} />
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside <ToastProvider>');
  return ctx;
}
