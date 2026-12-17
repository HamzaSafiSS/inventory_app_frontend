import { forwardRef, type TextareaHTMLAttributes } from 'react';
import { cn } from '../../utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  isInvalid?: boolean;
  showCount?: boolean;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  {
    isInvalid = false,
    showCount = false,
    maxLength,
    value,
    defaultValue,
    disabled = false,
    readOnly = false,
    className,
    ...rest
  },
  ref
) {
  const currentText =
    value !== undefined
      ? String(value)
      : defaultValue !== undefined
        ? String(defaultValue)
        : '';

  return (
    <div className="w-full">
      <textarea
        ref={ref}
        maxLength={maxLength}
        value={value}
        defaultValue={defaultValue}
        disabled={disabled}
        readOnly={readOnly}
        aria-invalid={isInvalid ? true : rest['aria-invalid']}
        className={cn(
          'min-h-[88px] w-full resize-y rounded-sm border border-line-control bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted transition-colors duration-150',
          'focus:border-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand',
          isInvalid && 'border-status-error-solid bg-status-error-bg/40 focus:border-status-error-solid focus:ring-status-error-solid/20',
          readOnly && !disabled && 'bg-subtle text-ink-secondary cursor-default',
          disabled && 'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border',
          className
        )}
        {...rest}
      />
      {showCount && maxLength !== undefined && (
        <div className="mt-1 text-right text-xs text-ink-muted tabular-nums">
          {currentText.length} / {maxLength}
        </div>
      )}
    </div>
  );
});

