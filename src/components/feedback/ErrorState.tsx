import type { ReactNode } from 'react';
import { AlertOctagon, LockKeyhole, SearchX, WifiOff, type LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { Button } from '../ui/Button';

export type ErrorStateKind = 'forbidden' | 'not-found' | 'server' | 'network';

export interface ErrorStateProps {
  kind?: ErrorStateKind;
  title?: string;
  description?: string;
  correlationId?: string;
  headingAs?: 'h1' | 'h3';
  onRetry?: () => void;
  action?: ReactNode;
  className?: string;
}

const ERROR_PRESETS: Record<
  ErrorStateKind,
  { title: string; description: string; icon: LucideIcon }
> = {
  forbidden: {
    title: 'Access Restricted',
    description: 'Your current account permissions do not allow viewing this section.',
    icon: LockKeyhole,
  },
  'not-found': {
    title: 'Resource Not Found',
    description: 'The requested page or record could not be located.',
    icon: SearchX,
  },
  network: {
    title: 'Network Connection Unavailable',
    description: 'Unable to reach the server. Check your connection and try again.',
    icon: WifiOff,
  },
  server: {
    title: 'Unable to Complete Request',
    description: 'An unexpected error occurred while loading this view.',
    icon: AlertOctagon,
  },
};

export function ErrorState({
  kind = 'server',
  title,
  description,
  correlationId,
  headingAs = 'h3',
  onRetry,
  action,
  className,
}: ErrorStateProps) {
  const preset = ERROR_PRESETS[kind];
  const HeadingTag = headingAs;

  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-status-error-border bg-surface px-6 py-8 text-center md:py-10',
        className
      )}
    >
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-status-error-bg text-status-error-text">
        <Icon icon={preset.icon} size="xl" className="h-7 w-7" />
      </div>
      <HeadingTag className="mt-4 text-base font-semibold text-ink">{title ?? preset.title}</HeadingTag>
      <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
        {description ?? preset.description}
      </p>
      {correlationId && (
        <p className="mt-2 text-xs text-ink-muted">
          Correlation ID:{' '}
          <code className="rounded-xs bg-subtle px-1.5 py-0.5 font-mono text-ink">
            {correlationId}
          </code>
        </p>
      )}
      {(onRetry || action) && (
        <div className="mt-5 flex flex-wrap justify-center gap-2">
          {onRetry && (
            <Button variant="outline" onClick={onRetry}>
              Retry
            </Button>
          )}
          {action}
        </div>
      )}
    </div>
  );
}

