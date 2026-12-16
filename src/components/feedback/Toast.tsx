import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { IconButton } from '../ui/IconButton';

export type ToastTone = 'success' | 'warning' | 'error' | 'info';

export interface ToastInput {
  title: string;
  message?: string;
  tone?: ToastTone;
  durationMs?: number;
}

export interface ToastItem extends ToastInput {
  id: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toasts: ToastItem[];
  pushToast: (toast: ToastInput) => string;
  dismissToast: (id: string) => void;
  clearToasts: () => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_ACCENT_STYLES: Record<ToastTone, { bar: string; iconColor: string; icon: typeof Info }> = {
  success: {
    bar: 'border-l-4 border-l-status-success-solid',
    iconColor: 'text-status-success-solid',
    icon: CheckCircle2,
  },
  warning: {
    bar: 'border-l-4 border-l-status-warning-solid',
    iconColor: 'text-status-warning-solid',
    icon: AlertTriangle,
  },
  error: {
    bar: 'border-l-4 border-l-status-error-solid',
    iconColor: 'text-status-error-solid',
    icon: AlertCircle,
  },
  info: {
    bar: 'border-l-4 border-l-status-info-solid',
    iconColor: 'text-status-info-solid',
    icon: Info,
  },
};

function ToastCard({
  toast,
  onDismiss,
}: {
  toast: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);
  const style = TOAST_ACCENT_STYLES[toast.tone];
  const autoDuration =
    toast.durationMs !== undefined ? toast.durationMs : toast.tone === 'error' ? 0 : 4000;

  useEffect(() => {
    if (autoDuration <= 0 || paused) return;
    const timer = window.setTimeout(() => {
      onDismiss(toast.id);
    }, autoDuration);
    return () => window.clearTimeout(timer);
  }, [autoDuration, paused, toast.id, onDismiss]);

  return (
    <div
      role={toast.tone === 'error' ? 'alert' : 'status'}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      className={cn(
        'pointer-events-auto flex w-full max-w-[360px] items-start gap-3 rounded-md border border-line-subtle bg-surface p-3.5 text-ink shadow-md',
        style.bar
      )}
    >
      <Icon icon={style.icon} size="md" className={cn('mt-0.5 shrink-0', style.iconColor)} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold leading-snug text-ink">{toast.title}</p>
        {toast.message && <p className="mt-0.5 text-xs text-ink-secondary">{toast.message}</p>}
      </div>
      <IconButton
        icon={X}
        size="sm"
        variant="ghost"
        aria-label="Dismiss notification"
        onClick={() => onDismiss(toast.id)}
      />
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const counterRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const clearToasts = useCallback(() => {
    setToasts([]);
  }, []);

  const pushToast = useCallback((input: ToastInput) => {
    counterRef.current += 1;
    const id = `toast-${counterRef.current}`;
    setToasts((prev) => [...prev, { ...input, id, tone: input.tone ?? 'info' }]);
    return id;
  }, []);

  const value = useMemo(
    () => ({ toasts, pushToast, dismissToast, clearToasts }),
    [toasts, pushToast, dismissToast, clearToasts]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        data-toast-region="true"
        aria-live="polite"
        aria-atomic="false"
        className="pointer-events-none fixed top-4 right-4 left-4 z-[var(--z-toast)] flex flex-col items-end gap-2 sm:left-auto sm:w-[360px]"
      >
        {toasts.map((toast) => (
          <ToastCard key={toast.id} toast={toast} onDismiss={dismissToast} />
        ))}
      </div>
    </ToastContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return ctx;
}

