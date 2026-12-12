import { ReactNode, useCallback, useEffect, useRef, useState } from 'react';
import { newId } from '../lib/bookmarks';
import { ToastContext, ToastOptions } from './ToastContext';
import { CloseIcon } from '../components/icons';
import Action from '../components/ui/Action';

const TOAST_DURATION_MS = 5000;
const MAX_TOASTS = 3;

interface Toast extends ToastOptions {
  id: string;
  leaving?: boolean;
}

const EXIT_MS = 160;

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);
  const timers = useRef(new Map<string, number>());

  // Plays the exit, then removes the toast.
  const dismiss = useCallback((id: string) => {
    window.clearTimeout(timers.current.get(id));
    setToasts((prev) => prev.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    timers.current.set(id, window.setTimeout(() => {
      timers.current.delete(id);
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, EXIT_MS));
  }, []);

  const toast = useCallback((options: ToastOptions) => {
    const id = newId();
    setToasts((prev) => [...prev, { ...options, id }].slice(-MAX_TOASTS));
    timers.current.set(id, window.setTimeout(() => dismiss(id), TOAST_DURATION_MS));
  }, [dismiss]);

  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach((timer) => window.clearTimeout(timer));
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      {/* Sits above the mobile Generate bar. */}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(7rem+env(safe-area-inset-bottom,0px))] z-[60] flex flex-col items-center gap-2 px-4 lg:bottom-[calc(1.5rem+env(safe-area-inset-bottom,0px))] lg:items-end lg:px-6"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            data-leaving={t.leaving || undefined}
            className={`toast pointer-events-auto flex w-full max-w-sm items-center gap-2 rounded-mid border bg-surface py-2 pl-4 pr-2 text-[13px] shadow-pop ${t.leaving ? 'pointer-events-none' : ''} ${
              t.tone === 'error' ? 'border-danger/40 text-danger' : 'border-border text-fg'
            }`}
          >
            <span className="flex-1">{t.message}</span>
            {t.action && (
              <Action
                variant="ghost"
                onClick={() => {
                  t.action?.onClick();
                  dismiss(t.id);
                }}
              >
                {t.action.label}
              </Action>
            )}
            <Action variant="icon" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <CloseIcon className="h-4 w-4" />
            </Action>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
