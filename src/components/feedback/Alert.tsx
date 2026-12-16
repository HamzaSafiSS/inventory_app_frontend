import { useState, type ReactNode } from 'react';
import { AlertCircle, AlertTriangle, Check, CheckCircle2, Copy, Info, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { IconButton } from '../ui/IconButton';

export type AlertTone = 'success' | 'warning' | 'error' | 'info';

export interface AlertProps {
  tone?: AlertTone;
  title: string;
  description?: ReactNode;
  correlationId?: string;
  action?: ReactNode;
  onDismiss?: () => void;
  className?: string;
}

const ALERT_STYLES: Record<AlertTone, { container: string; iconColor: string; icon: typeof Info }> = {
  success: {
    container: 'border-status-success-border bg-status-success-bg text-status-success-text',
    iconColor: 'text-status-success-solid',
    icon: CheckCircle2,
  },
  warning: {
    container: 'border-status-warning-border bg-status-warning-bg text-status-warning-text',
    iconColor: 'text-status-warning-solid',
    icon: AlertTriangle,
  },
  error: {
    container: 'border-status-error-border bg-status-error-bg text-status-error-text',
    iconColor: 'text-status-error-solid',
    icon: AlertCircle,
  },
  info: {
    container: 'border-status-info-border bg-status-info-bg text-status-info-text',
    iconColor: 'text-status-info-solid',
    icon: Info,
  },
};

export function Alert({
  tone = 'info',
  title,
  description,
  correlationId,
  action,
  onDismiss,
  className,
}: AlertProps) {
  const [copied, setCopied] = useState(false);
  const style = ALERT_STYLES[tone];
  const role = tone === 'error' || tone === 'warning' ? 'alert' : 'status';

  const handleCopyCorrelation = () => {
    if (!correlationId) return;
    navigator.clipboard?.writeText(correlationId).catch(() => {});
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div
      role={role}
      className={cn(
        'flex flex-col gap-3 rounded-md border p-4 sm:flex-row sm:items-start sm:justify-between',
        style.container,
        className
      )}
    >
      <div className="flex items-start gap-3">
        <Icon icon={style.icon} size="md" className={cn('mt-0.5 shrink-0', style.iconColor)} />
        <div className="flex flex-col gap-1">
          <p className="text-sm font-semibold leading-snug">{title}</p>
          {description && <div className="text-sm opacity-95">{description}</div>}
          {correlationId && (
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
              <span className="opacity-85">Correlation ID:</span>
              <code className="rounded-xs bg-surface/80 px-1.5 py-0.5 font-mono text-ink">
                {correlationId}
              </code>
              <button
                type="button"
                onClick={handleCopyCorrelation}
                className="inline-flex items-center gap-1 font-medium underline-offset-2 hover:underline"
              >
                <Icon icon={copied ? Check : Copy} size="xs" />
                <span>{copied ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
          )}
        </div>
      </div>
      {(action || onDismiss) && (
        <div className="flex shrink-0 items-center gap-2 self-end sm:self-start">
          {action}
          {onDismiss && (
            <IconButton
              icon={X}
              size="sm"
              variant="ghost"
              aria-label="Dismiss alert"
              onClick={onDismiss}
            />
          )}
        </div>
      )}
    </div>
  );
}

