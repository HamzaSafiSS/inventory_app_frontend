import { forwardRef, type InputHTMLAttributes } from 'react';
import { Minus, Plus } from 'lucide-react';
import { cn } from '../../utils/cn';
import { IconButton } from './IconButton';

export interface NumberInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'onChange'> {
  variant?: 'standard' | 'stepper';
  isInvalid?: boolean;
  value?: number | string;
  onValueChange?: (value: string) => void;
  onChange?: InputHTMLAttributes<HTMLInputElement>['onChange'];
  step?: number;
  min?: number;
  max?: number;
}

export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(function NumberInput(
  {
    variant = 'standard',
    isInvalid = false,
    value,
    onValueChange,
    onChange,
    step = 1,
    min,
    max,
    disabled = false,
    readOnly = false,
    className,
    ...rest
  },
  ref
) {
  const numericValue = typeof value === 'number' ? value : Number.parseFloat(String(value ?? '0'));
  const safeCurrent = Number.isFinite(numericValue) ? numericValue : 0;

  const stepBy = (delta: number) => {
    const nextRaw = safeCurrent + delta;
    const clampedMin = min !== undefined ? Math.max(min, nextRaw) : nextRaw;
    const clamped = max !== undefined ? Math.min(max, clampedMin) : clampedMin;
    const decimals = String(step).includes('.') ? String(step).split('.')[1].length : 0;
    onValueChange?.(clamped.toFixed(decimals));
  };

  const inputEl = (
    <input
      ref={ref}
      type="number"
      inputMode="decimal"
      value={value}
      min={min}
      max={max}
      step={step}
      disabled={disabled}
      readOnly={readOnly}
      aria-invalid={isInvalid ? true : rest['aria-invalid']}
      onWheel={(event) => event.currentTarget.blur()}
      onChange={(event) => {
        onChange?.(event);
        onValueChange?.(event.target.value);
      }}
      className={cn(
        'w-full rounded-sm border border-line-control bg-surface px-3 text-right text-sm text-ink tabular-nums transition-colors duration-150',
        'min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)]',
        'focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
        variant === 'stepper' && 'text-center rounded-none border-x-0',
        isInvalid && 'border-status-error-solid bg-status-error-bg/40',
        readOnly && !disabled && 'bg-subtle text-ink-secondary',
        disabled && 'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border',
        className
      )}
      {...rest}
    />
  );

  if (variant !== 'stepper') {
    return inputEl;
  }

  return (
    <div className="inline-flex w-full items-stretch">
      <IconButton
        icon={Minus}
        size="lg"
        variant="outline"
        aria-label="Decrease quantity"
        disabled={disabled || readOnly || (min !== undefined && safeCurrent <= min)}
        onClick={() => stepBy(-step)}
        className="rounded-r-none border-line-control"
      />
      {inputEl}
      <IconButton
        icon={Plus}
        size="lg"
        variant="outline"
        aria-label="Increase quantity"
        disabled={disabled || readOnly || (max !== undefined && safeCurrent >= max)}
        onClick={() => stepBy(step)}
        className="rounded-l-none border-line-control"
      />
    </div>
  );
});

