import { forwardRef, type InputHTMLAttributes } from 'react';
import { Calendar } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { Button } from './Button';

export interface DatePickerProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  includeTime?: boolean;
  isInvalid?: boolean;
}

export const DatePicker = forwardRef<HTMLInputElement, DatePickerProps>(function DatePicker(
  { includeTime = false, isInvalid = false, disabled = false, readOnly = false, className, ...rest },
  ref
) {
  return (
    <div className="relative flex w-full items-center">
      <Icon
        icon={Calendar}
        size="sm"
        className="pointer-events-none absolute left-3 text-ink-muted"
      />
      <input
        ref={ref}
        type={includeTime ? 'datetime-local' : 'date'}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={isInvalid ? true : rest['aria-invalid']}
        className={cn(
          'w-full rounded-sm border border-line-control bg-surface pl-9 pr-3 text-sm text-ink transition-colors duration-150',
          'min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)]',
          'focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
          isInvalid && 'border-status-error-solid bg-status-error-bg/40',
          readOnly && !disabled && 'bg-subtle text-ink-secondary',
          disabled && 'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border',
          className
        )}
        {...rest}
      />
    </div>
  );
});

export interface DateRangeValue {
  fromDate: string;
  toDate: string;
}

export interface DateRangePickerProps {
  value: DateRangeValue;
  onChange: (next: DateRangeValue) => void;
  fromLabel?: string;
  toLabel?: string;
  showPresets?: boolean;
  disabled?: boolean;
  className?: string;
}

function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function DateRangePicker({
  value,
  onChange,
  fromLabel = 'From date',
  toLabel = 'To date',
  showPresets = true,
  disabled = false,
  className,
}: DateRangePickerProps) {
  const applyPreset = (days: number | 'month') => {
    const today = new Date();
    const toDate = formatIsoDate(today);
    if (days === 'month') {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      onChange({ fromDate: formatIsoDate(firstDay), toDate });
      return;
    }
    const start = new Date(today);
    start.setDate(today.getDate() - days);
    onChange({ fromDate: formatIsoDate(start), toDate });
  };

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <DatePicker
          aria-label={fromLabel}
          value={value.fromDate}
          max={value.toDate || undefined}
          disabled={disabled}
          onChange={(e) => onChange({ ...value, fromDate: e.target.value })}
        />
        <DatePicker
          aria-label={toLabel}
          value={value.toDate}
          min={value.fromDate || undefined}
          disabled={disabled}
          onChange={(e) => onChange({ ...value, toDate: e.target.value })}
        />
      </div>
      {showPresets && (
        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="ghost" disabled={disabled} onClick={() => applyPreset(0)}>
            Today
          </Button>
          <Button size="sm" variant="ghost" disabled={disabled} onClick={() => applyPreset(6)}>
            Last 7d
          </Button>
          <Button size="sm" variant="ghost" disabled={disabled} onClick={() => applyPreset('month')}>
            This Month
          </Button>
          {(value.fromDate || value.toDate) && (
            <Button
              size="sm"
              variant="link"
              disabled={disabled}
              onClick={() => onChange({ fromDate: '', toDate: '' })}
            >
              Clear
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

