import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react';
import { Check, ChevronDown, Loader2, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface ComboboxOption {
  value: string;
  label: string;
  subtitle?: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  id?: string;
  options: ComboboxOption[];
  value?: string;
  onChange: (value: string) => void;
  onQueryChange?: (query: string) => void;
  placeholder?: string;
  emptyMessage?: string;
  isLoading?: boolean;
  disabled?: boolean;
  isInvalid?: boolean;
  clearable?: boolean;
  className?: string;
  'aria-label'?: string;
}

export function Combobox({
  id,
  options,
  value,
  onChange,
  onQueryChange,
  placeholder = 'Search and select...',
  emptyMessage = 'No matching results',
  isLoading = false,
  disabled = false,
  isInvalid = false,
  clearable = true,
  className,
  'aria-label': ariaLabel,
}: ComboboxProps) {
  const selectedOption = options.find((opt) => opt.value === value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();

  const filteredOptions = onQueryChange
    ? options
    : options.filter((opt) => {
        const needle = query.trim().toLowerCase();
        if (!needle) return true;
        return (
          opt.label.toLowerCase().includes(needle) ||
          (opt.subtitle?.toLowerCase().includes(needle) ?? false)
        );
      });

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
        setQuery('');
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open]);

  const selectOption = (opt: ComboboxOption) => {
    if (opt.disabled) return;
    onChange(opt.value);
    setOpen(false);
    setQuery('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (!open && (event.key === 'ArrowDown' || event.key === 'Enter')) {
      setOpen(true);
      setHighlightedIndex(0);
      return;
    }

    if (!open) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0 ? 0 : (prev + 1) % filteredOptions.length
      );
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setHighlightedIndex((prev) =>
        filteredOptions.length === 0
          ? 0
          : (prev - 1 + filteredOptions.length) % filteredOptions.length
      );
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const target = filteredOptions[highlightedIndex];
      if (target) selectOption(target);
    } else if (event.key === 'Escape') {
      event.preventDefault();
      setOpen(false);
      setQuery('');
    }
  };

  const inputValue = open ? query : selectedOption?.label ?? '';

  return (
    <div ref={containerRef} className={cn('relative w-full', className)}>
      <div className="relative flex items-center">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={open ? listboxId : undefined}
          aria-label={ariaLabel}
          aria-invalid={isInvalid ? true : undefined}
          disabled={disabled}
          value={inputValue}
          placeholder={selectedOption ? selectedOption.label : placeholder}
          onFocus={() => {
            if (!disabled) {
              setOpen(true);
              setHighlightedIndex(0);
            }
          }}
          onChange={(event) => {
            const nextQuery = event.target.value;
            setQuery(nextQuery);
            setOpen(true);
            setHighlightedIndex(0);
            onQueryChange?.(nextQuery);
          }}
          onKeyDown={handleKeyDown}
          className={cn(
            'w-full rounded-sm border border-line-control bg-surface pl-3 pr-14 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150',
            'min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)]',
            'focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
            isInvalid && 'border-status-error-solid bg-status-error-bg/40',
            disabled && 'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border'
          )}
        />
        <div className="absolute right-2 flex items-center gap-1">
          {isLoading ? (
            <Icon icon={Loader2} size="sm" className="animate-spin text-ink-muted" />
          ) : (
            clearable &&
            value &&
            !disabled && (
              <button
                type="button"
                aria-label="Clear selection"
                onClick={() => {
                  onChange('');
                  setQuery('');
                }}
                className="rounded-xs p-1 text-ink-muted hover:bg-subtle hover:text-ink"
              >
                <Icon icon={X} size="xs" />
              </button>
            )
          )}
          <Icon icon={ChevronDown} size="sm" className="pointer-events-none text-ink-muted" />
        </div>
      </div>

      {open && (
        <div
          id={listboxId}
          role="listbox"
          className="absolute left-0 right-0 z-[var(--z-dropdown)] mt-1 max-h-60 overflow-y-auto rounded-md border border-line-subtle bg-surface p-1 shadow-md"
        >
          {isLoading ? (
            <div className="px-3 py-2 text-xs text-ink-muted">Loading options...</div>
          ) : filteredOptions.length === 0 ? (
            <div className="px-3 py-2 text-xs text-ink-muted">{emptyMessage}</div>
          ) : (
            filteredOptions.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isHighlighted = idx === highlightedIndex;
              return (
                <button
                  key={opt.value}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  disabled={opt.disabled}
                  onClick={() => selectOption(opt)}
                  className={cn(
                    'flex w-full items-center justify-between rounded-sm px-2.5 py-2 text-left text-sm transition-colors',
                    isHighlighted && 'bg-surface-hover',
                    isSelected && 'bg-brand-tint text-brand font-medium',
                    opt.disabled && 'cursor-not-allowed opacity-50'
                  )}
                >
                  <span className="flex flex-col">
                    <span>{opt.label}</span>
                    {opt.subtitle && (
                      <span className="font-mono text-xs text-ink-muted">{opt.subtitle}</span>
                    )}
                  </span>
                  {isSelected && <Icon icon={Check} size="sm" className="text-brand" />}
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

