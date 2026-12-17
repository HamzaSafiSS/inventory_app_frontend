import { forwardRef, type SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import type { ControlSize } from '../../styles/tokens';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'size'> {
  options?: SelectOption[];
  placeholder?: string;
  size?: ControlSize;
  isInvalid?: boolean;
}

const SELECT_SIZE_CLASSES: Record<ControlSize, string> = {
  sm: 'h-[var(--control-height-sm)] text-[13px]',
  md: 'min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)]',
  lg: 'h-[var(--control-height-lg)]',
};

export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  {
    options,
    placeholder,
    size = 'md',
    isInvalid = false,
    disabled = false,
    children,
    className,
    ...rest
  },
  ref
) {
  return (
    <div className="relative flex w-full items-center">
      <select
        ref={ref}
        disabled={disabled}
        aria-invalid={isInvalid ? true : rest['aria-invalid']}
        className={cn(
          'w-full appearance-none rounded-sm border border-line-control bg-surface pl-3 pr-9 text-sm text-ink transition-colors duration-150',
          'focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
          SELECT_SIZE_CLASSES[size],
          isInvalid && 'border-status-error-solid bg-status-error-bg/40',
          disabled && 'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border',
          className
        )}
        {...rest}
      >
        {placeholder && (
          <option value="" disabled>
            {placeholder}
          </option>
        )}
        {options
          ? options.map((opt) => (
              <option key={opt.value} value={opt.value} disabled={opt.disabled}>
                {opt.label}
              </option>
            ))
          : children}
      </select>
      <Icon
        icon={ChevronDown}
        size="sm"
        className="pointer-events-none absolute right-3 text-ink-muted"
      />
    </div>
  );
});

