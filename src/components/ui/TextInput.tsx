import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import type { ControlSize } from '../../styles/tokens';
import { cn } from '../../utils/cn';

export interface TextInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  variant?: 'default' | 'code';
  size?: ControlSize;
  isInvalid?: boolean;
  leadingAddon?: ReactNode;
  trailingAddon?: ReactNode;
}

const INPUT_SIZE_CLASSES: Record<ControlSize, string> = {
  sm: 'h-[var(--control-height-sm)] text-[13px]',
  md: 'min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)]',
  lg: 'h-[var(--control-height-lg)]',
};

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  {
    variant = 'default',
    size = 'md',
    isInvalid = false,
    leadingAddon,
    trailingAddon,
    readOnly = false,
    disabled = false,
    className,
    ...rest
  },
  ref
) {
  const hasWrapper = Boolean(leadingAddon || trailingAddon);

  const inputClassName = cn(
    'w-full rounded-sm border border-line-control bg-surface px-3 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150',
    'focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
    INPUT_SIZE_CLASSES[size],
    variant === 'code' && 'font-mono tracking-tight',
    isInvalid && 'border-status-error-solid bg-status-error-bg/40 focus:border-status-error-solid focus:ring-status-error-solid/20',
    readOnly && !disabled && 'bg-subtle text-ink-secondary cursor-default focus:border-line-control focus:ring-0',
    disabled && 'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border',
    Boolean(leadingAddon) && 'pl-9',
    Boolean(trailingAddon) && 'pr-10',
    className
  );

  const inputElement = (
    <input
      ref={ref}
      readOnly={readOnly}
      disabled={disabled}
      aria-invalid={isInvalid ? true : rest['aria-invalid']}
      className={inputClassName}
      {...rest}
    />
  );

  if (!hasWrapper) {
    return inputElement;
  }

  return (
    <div className="relative flex w-full items-center">
      {leadingAddon && (
        <span className="pointer-events-none absolute left-3 flex items-center text-ink-muted">
          {leadingAddon}
        </span>
      )}
      {inputElement}
      {trailingAddon && (
        <span className="absolute right-2 flex items-center text-ink-muted">
          {trailingAddon}
        </span>
      )}
    </div>
  );
});
