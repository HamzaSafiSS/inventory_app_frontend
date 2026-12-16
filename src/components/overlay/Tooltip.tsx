import { cloneElement, isValidElement, useEffect, useId, useState, type ReactElement, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type TooltipPlacement = 'top' | 'bottom' | 'left' | 'right';

export interface TooltipProps {
  content: ReactNode;
  children: ReactElement<Record<string, unknown>>;
  placement?: TooltipPlacement;
  disabled?: boolean;
  className?: string;
}

const PLACEMENT_CLASSES: Record<TooltipPlacement, string> = {
  top: 'bottom-full left-1/2 -translate-x-1/2 mb-2',
  bottom: 'top-full left-1/2 -translate-x-1/2 mt-2',
  left: 'right-full top-1/2 -translate-y-1/2 mr-2',
  right: 'left-full top-1/2 -translate-y-1/2 ml-2',
};

/**
 * Accessible dark tooltip (#0F172A) supporting hover, keyboard focus,
 * and Escape dismissal per Phase 3.2/3.3.
 */
export function Tooltip({
  content,
  children,
  placement = 'top',
  disabled = false,
  className,
}: TooltipProps) {
  const [open, setOpen] = useState(false);
  const tooltipId = useId();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [open]);

  if (disabled || !content) {
    return children;
  }

  const childProps = isValidElement(children) ? children.props : {};
  const existingDescribedBy =
    typeof childProps['aria-describedby'] === 'string' ? childProps['aria-describedby'] : undefined;
  const mergedDescribedBy = open
    ? [existingDescribedBy, tooltipId].filter(Boolean).join(' ')
    : existingDescribedBy;

  const enhancedTrigger = cloneElement(children, {
    'aria-describedby': mergedDescribedBy,
    onMouseEnter: (event: unknown) => {
      setOpen(true);
      if (typeof childProps.onMouseEnter === 'function') {
        (childProps.onMouseEnter as (e: unknown) => void)(event);
      }
    },
    onMouseLeave: (event: unknown) => {
      setOpen(false);
      if (typeof childProps.onMouseLeave === 'function') {
        (childProps.onMouseLeave as (e: unknown) => void)(event);
      }
    },
    onFocus: (event: unknown) => {
      setOpen(true);
      if (typeof childProps.onFocus === 'function') {
        (childProps.onFocus as (e: unknown) => void)(event);
      }
    },
    onBlur: (event: unknown) => {
      setOpen(false);
      if (typeof childProps.onBlur === 'function') {
        (childProps.onBlur as (e: unknown) => void)(event);
      }
    },
  });

  return (
    <span className={cn('relative inline-flex', className)}>
      {enhancedTrigger}
      {open && (
        <span
          id={tooltipId}
          role="tooltip"
          className={cn(
            'pointer-events-none absolute z-[var(--z-dropdown)] w-max max-w-[240px] rounded-sm bg-surface-dark px-2.5 py-1.5 text-xs font-medium text-ink-inverse shadow-md',
            PLACEMENT_CLASSES[placement]
          )}
        >
          {content}
        </span>
      )}
    </span>
  );
}

