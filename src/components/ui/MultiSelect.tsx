import { useEffect, useId, useRef, useState } from 'react';
import { Check, ChevronDown, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface MultiSelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface MultiSelectProps {
  id?: string;
  options: MultiSelectOption[];
  value: string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
  isInvalid?: boolean;
  className?: string;
  'aria-label'?: string;
}

export function MultiSelect({
  id,
  options,
  value,
  onChange,
  placeholder = 'Select options...',
  disabled = false,
  isInvalid = false,
  className,
  'aria-label': ariaLabel,
}: MultiSelectProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const toggleValue = (optionValue: string) => {
    if (value.includes(optionValue)) {
      onChange(value.filter((item) => item !== optionValue));
    } else {
      onChange([...value, optionValue]);
    }
  };

  const selectedOptions = options.filter((opt) => value.includes(opt.value));

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <button
        id={id}
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-label={ariaLabel}
        aria-invalid={isInvalid ? true : undefined}
        disabled={disabled}
        onClick={() => !disabled && setOpen((prev) => !prev)}
        className={cn(
          'flex min-h-[var(--touch-target-min)] md:min-h-[var(--control-height-md)] w-full items-center justify-between gap-2 rounded-sm border border-line-control bg-surface px-3 py-1.5 text-left text-sm text-ink transition-colors duration-150',
          'focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
          isInvalid && 'border-status-error-solid bg-status-error-bg/40',
          disabled && 'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border'
        )}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {selectedOptions.length === 0 ? (
            <span className="text-ink-muted">{placeholder}</span>
          ) : (
            selectedOptions.map((opt) => (
              <span
                key={opt.value}
                className="inline-flex items-center gap-1 rounded-pill border border-brand-tint-border bg-brand-tint px-2 py-0.5 text-xs font-medium text-brand"
              >
                <span>{opt.label}</span>
                {!disabled && (
                  <span
                    role="button"
                    tabIndex={0}
                    aria-label={`Remove ${opt.label}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onChange(value.filter((item) => item !== opt.value));
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        event.stopPropagation();
                        onChange(value.filter((item) => item !== opt.value));
                      }
                    }}
                    className="inline-flex cursor-pointer items-center rounded-full p-0.5 hover:bg-brand/15"
                  >
                    <Icon icon={X} size="xs" className="h-3 w-3" />
                  </span>
                )}
              </span>
            ))
          )}
        </div>
        <Icon icon={ChevronDown} size="sm" className="shrink-0 text-ink-muted" />
      </button>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          aria-multiselectable="true"
          className="absolute left-0 right-0 z-[var(--z-dropdown)] mt-1 max-h-60 overflow-y-auto rounded-md border border-line-subtle bg-surface p-1 shadow-md"
        >
          {value.length > 0 && (
            <div className="mb-1 flex justify-end border-b border-line-subtle px-2 py-1">
              <button
                type="button"
                onClick={() => onChange([])}
                className="text-xs font-medium text-brand hover:underline"
              >
                Clear all ({value.length})
              </button>
            </div>
          )}
          {options.map((opt) => {
            const isSelected = value.includes(opt.value);
            return (
              <button
                key={opt.value}
                type="button"
                role="option"
                aria-selected={isSelected}
                disabled={opt.disabled}
                onClick={() => !opt.disabled && toggleValue(opt.value)}
                className={cn(
                  'flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-left text-sm transition-colors',
                  isSelected ? 'bg-brand-tint font-medium text-brand' : 'text-ink hover:bg-surface-hover',
                  opt.disabled && 'cursor-not-allowed opacity-50'
                )}
              >
                <span>{opt.label}</span>
                {isSelected && <Icon icon={Check} size="sm" className="text-brand" />}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

