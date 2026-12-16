import { forwardRef, type InputHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface CurrencyInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  currency?: string;
  isInvalid?: boolean;
}

export const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  function CurrencyInput(
    { currency = 'ETB', isInvalid = false, disabled = false, readOnly = false, className, ...rest },
    ref
  ) {
    return (
      <div
        className={cn(
          'flex w-full items-stretch overflow-hidden rounded-sm border border-line-control bg-surface transition-colors duration-150',
          'focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20',
          isInvalid && 'border-status-error-solid bg-status-error-bg/40',
          disabled && 'cursor-not-allowed bg-state-disabled-bg border-state-disabled-border',
          className
        )}
      >
        <span
          aria-hidden="true"
          className="inline-flex items-center border-r border-line-subtle bg-subtle px-3 font-mono text-xs font-semibold text-ink-secondary select-none"
        >
          {currency}
        </span>
        <input
          ref={ref}
          type="text"
          inputMode="decimal"
          disabled={disabled}
          readOnly={readOnly}
          aria-invalid={isInvalid ? true : rest['aria-invalid']}
          className={cn(
            'w-full bg-transparent px-3 text-right text-sm text-ink tabular-nums placeholder:text-ink-muted focus:outline-none',
            'min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)]',
            disabled && 'cursor-not-allowed text-state-disabled-text'
          )}
          {...rest}
        />
      </div>
    );
  }
);

