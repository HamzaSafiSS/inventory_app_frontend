import { useId, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface RadioOption {
  value: string;
  label: ReactNode;
  description?: ReactNode;
  disabled?: boolean;
}

export interface RadioGroupProps {
  name?: string;
  legend?: ReactNode;
  options: RadioOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  layout?: 'vertical' | 'horizontal' | 'card';
  disabled?: boolean;
  isInvalid?: boolean;
  className?: string;
}

export function RadioGroup({
  name,
  legend,
  options,
  value,
  defaultValue,
  onChange,
  layout = 'vertical',
  disabled = false,
  isInvalid = false,
  className,
}: RadioGroupProps) {
  const autoName = useId();
  const groupName = name ?? `radio-group-${autoName}`;

  return (
    <fieldset
      className={cn('border-0 p-0 m-0', className)}
      role="radiogroup"
      aria-invalid={isInvalid ? true : undefined}
    >
      {legend && (
        <legend className="mb-2 text-[13px] font-medium text-ink-secondary">{legend}</legend>
      )}
      <div
        className={cn(
          'flex gap-2.5',
          layout === 'vertical' && 'flex-col',
          layout === 'horizontal' && 'flex-row flex-wrap gap-4',
          layout === 'card' && 'grid grid-cols-1 gap-2.5 sm:grid-cols-2'
        )}
      >
        {options.map((option) => {
          const isOptionDisabled = disabled || Boolean(option.disabled);
          const isSelected = value !== undefined ? value === option.value : undefined;
          const optionId = `${groupName}-${option.value}`;

          return (
            <label
              key={option.value}
              htmlFor={optionId}
              className={cn(
                'inline-flex min-h-[var(--touch-target-min)] md:min-h-0 items-start gap-2.5 select-none',
                layout === 'card' &&
                  'rounded-md border border-line-subtle bg-surface p-3 transition-colors duration-150 hover:bg-surface-hover',
                layout === 'card' && isSelected && 'border-brand bg-brand-tint/50',
                isOptionDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
              )}
            >
              <input
                id={optionId}
                type="radio"
                name={groupName}
                value={option.value}
                checked={isSelected}
                defaultChecked={value === undefined ? defaultValue === option.value : undefined}
                disabled={isOptionDisabled}
                onChange={() => onChange?.(option.value)}
                className="mt-0.5 h-[18px] w-[18px] shrink-0 accent-[var(--color-brand-primary)]"
              />
              <span className="flex flex-col">
                <span className="text-sm font-medium leading-snug text-ink">{option.label}</span>
                {option.description && (
                  <span className="text-xs text-ink-muted">{option.description}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}

