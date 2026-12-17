import { forwardRef, useId, type ReactNode } from 'react';
import { Lock } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface SwitchProps {
  id?: string;
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label?: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
  locked?: boolean;
  'aria-label'?: string;
  className?: string;
}

export const Switch = forwardRef<HTMLButtonElement, SwitchProps>(function Switch(
  {
    id,
    checked,
    onCheckedChange,
    label,
    description,
    disabled = false,
    locked = false,
    'aria-label': ariaLabel,
    className,
  },
  ref
) {
  const autoId = useId();
  const switchId = id ?? `switch-${autoId}`;
  const isBlocked = disabled || locked;

  return (
    <div className={cn('inline-flex min-h-[var(--touch-target-min)] md:min-h-0 items-center gap-3', className)}>
      <button
        ref={ref}
        id={switchId}
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={ariaLabel}
        disabled={isBlocked}
        onClick={() => {
          if (!isBlocked) {
            onCheckedChange(!checked);
          }
        }}
        className={cn(
          'relative inline-flex h-5 w-9 shrink-0 items-center rounded-pill border border-transparent transition-colors duration-150',
          checked ? 'bg-brand' : 'bg-line-control',
          isBlocked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            'inline-flex h-4 w-4 items-center justify-center rounded-full bg-surface shadow-xs transition-transform duration-150',
            checked ? 'translate-x-4' : 'translate-x-0.5'
          )}
        >
          {locked && <Icon icon={Lock} size="xs" className="h-2.5 w-2.5 text-ink-muted" />}
        </span>
      </button>
      {(label || description) && (
        <label
          htmlFor={switchId}
          className={cn(
            'flex flex-col select-none',
            isBlocked ? 'cursor-not-allowed text-ink-muted' : 'cursor-pointer text-ink'
          )}
        >
          {label && <span className="text-sm font-medium leading-snug">{label}</span>}
          {description && <span className="text-xs text-ink-muted">{description}</span>}
        </label>
      )}
    </div>
  );
});

