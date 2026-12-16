import { forwardRef, useEffect, useState, type ChangeEvent, type KeyboardEvent } from 'react';
import { Loader2, Search, X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { IconButton } from './IconButton';
import { TextInput, type TextInputProps } from './TextInput';

export interface SearchInputProps extends Omit<TextInputProps, 'type' | 'variant' | 'leadingAddon' | 'trailingAddon'> {
  variant?: 'default' | 'pill';
  isLoading?: boolean;
  debounceMs?: number;
  onDebouncedChange?: (value: string) => void;
  onClear?: () => void;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(function SearchInput(
  {
    variant = 'default',
    isLoading = false,
    debounceMs = 0,
    onDebouncedChange,
    onClear,
    value,
    defaultValue,
    onChange,
    onKeyDown,
    disabled,
    className,
    ...rest
  },
  ref
) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = useState<string>(
    typeof defaultValue === 'string' ? defaultValue : ''
  );
  const currentValue = isControlled ? String(value) : internalValue;

  useEffect(() => {
    if (!onDebouncedChange || debounceMs <= 0) return;
    const timer = window.setTimeout(() => {
      onDebouncedChange(currentValue);
    }, debounceMs);
    return () => window.clearTimeout(timer);
  }, [currentValue, debounceMs, onDebouncedChange]);

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) {
      setInternalValue(event.target.value);
    }
    onChange?.(event);
    if (onDebouncedChange && debounceMs <= 0) {
      onDebouncedChange(event.target.value);
    }
  };

  const handleClear = () => {
    if (!isControlled) {
      setInternalValue('');
    }
    onClear?.();
    onDebouncedChange?.('');
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Escape' && currentValue.length > 0) {
      event.preventDefault();
      handleClear();
    }
    onKeyDown?.(event);
  };

  return (
    <TextInput
      ref={ref}
      type="search"
      role="searchbox"
      value={currentValue}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      disabled={disabled}
      leadingAddon={<Icon icon={Search} size="sm" />}
      trailingAddon={
        isLoading ? (
          <Icon icon={Loader2} size="sm" className="animate-spin text-ink-muted" />
        ) : currentValue.length > 0 && !disabled ? (
          <IconButton
            icon={X}
            size="sm"
            variant="ghost"
            aria-label="Clear search"
            onClick={handleClear}
          />
        ) : undefined
      }
      className={cn(variant === 'pill' && 'rounded-pill', className)}
      {...rest}
    />
  );
});

