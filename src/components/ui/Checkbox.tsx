import { forwardRef, useEffect, useId, useRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { Check, Minus } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: ReactNode;
  description?: ReactNode;
  indeterminate?: boolean;
  isInvalid?: boolean;
}

export const Checkbox = forwardRef<HTMLInputElement, CheckboxProps>(function Checkbox(
  {
    id,
    label,
    description,
    indeterminate = false,
    isInvalid = false,
    checked,
    disabled = false,
    className,
    ...rest
  },
  forwardedRef
) {
  const autoId = useId();
  const inputId = id ?? `checkbox-${autoId}`;
  const internalRef = useRef<HTMLInputElement>(null);

  const assignRef = (node: HTMLInputElement | null) => {
    internalRef.current = node;
    if (typeof forwardedRef === 'function') {
      forwardedRef(node);
    } else if (forwardedRef) {
      forwardedRef.current = node;
    }
  };

  useEffect(() => {
    if (internalRef.current) {
      internalRef.current.indeterminate = indeterminate;
    }
  }, [indeterminate]);

  return (
    <label
      htmlFor={inputId}
      className={cn(
        'inline-flex min-h-[var(--touch-target-min)] md:min-h-0 items-start gap-2.5 select-none',
        disabled ? 'cursor-not-allowed text-state-disabled-text' : 'cursor-pointer text-ink',
        className
      )}
    >
      <span className="relative mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        <input
          ref={assignRef}
          id={inputId}
          type="checkbox"
          checked={checked}
          disabled={disabled}
          aria-invalid={isInvalid ? true : rest['aria-invalid']}
          className="peer sr-only"
          {...rest}
        />
        <span
          aria-hidden="true"
          className={cn(
            'flex h-[18px] w-[18px] items-center justify-center rounded-xs border-[1.5px] border-line-control bg-surface transition-colors duration-150',
            'peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand',
            'peer-checked:border-brand peer-checked:bg-brand peer-checked:text-ink-inverse',
            indeterminate && 'border-brand bg-brand text-ink-inverse',
            isInvalid && 'border-status-error-solid',
            disabled && 'border-state-disabled-border bg-state-disabled-bg text-state-disabled-text'
          )}
        >
          {indeterminate ? (
            <Icon icon={Minus} size="xs" />
          ) : (
            <Icon
              icon={Check}
              size="xs"
              className={cn('opacity-0 transition-opacity peer-checked:opacity-100', checked && 'opacity-100')}
            />
          )}
        </span>
      </span>
      {(label || description) && (
        <span className="flex flex-col">
          {label && <span className="text-sm font-medium leading-snug">{label}</span>}
          {description && <span className="text-xs text-ink-muted">{description}</span>}
        </span>
      )}
    </label>
  );
});

