import { cn } from '../../utils/cn';

export interface ProgressBarProps {
  value: number;
  max?: number;
  label?: string;
  showValueLabel?: boolean;
  tone?: 'brand' | 'warning' | 'danger' | 'info';
  className?: string;
}

const PROGRESS_FILL: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  brand: 'bg-brand',
  warning: 'bg-status-warning-solid',
  danger: 'bg-status-error-solid',
  info: 'bg-status-info-solid',
};

export function ProgressBar({
  value,
  max = 100,
  label,
  showValueLabel = false,
  tone = 'brand',
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const clampedValue = Math.max(0, Math.min(safeMax, value));
  const percent = Math.round((clampedValue / safeMax) * 100);

  return (
    <div className={cn('flex w-full flex-col gap-1.5', className)}>
      {(label || showValueLabel) && (
        <div className="flex items-center justify-between gap-2 text-xs">
          {label && <span className="font-medium text-ink-secondary">{label}</span>}
          {showValueLabel && (
            <span className="font-medium text-ink tabular-nums">
              {clampedValue} / {safeMax} ({percent}%)
            </span>
          )}
        </div>
      )}
      <div
        role="progressbar"
        aria-label={label ?? 'Progress'}
        aria-valuenow={clampedValue}
        aria-valuemin={0}
        aria-valuemax={safeMax}
        className="h-2 w-full overflow-hidden rounded-pill bg-line-subtle"
      >
        <div
          className={cn('h-full rounded-pill transition-[width] duration-200', PROGRESS_FILL[tone])}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}

