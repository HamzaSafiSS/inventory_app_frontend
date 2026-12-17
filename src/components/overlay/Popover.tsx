import { cloneElement, isValidElement, useCallback, useEffect, useId, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface PopoverProps {
  trigger: ReactElement<Record<string, unknown>>;
  children: ReactNode | ((controls: { close: () => void }) => ReactNode);
  align?: 'start' | 'end';
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  ariaLabel?: string;
  widthClassName?: string;
  className?: string;
}

export function Popover({
  trigger,
  children,
  align = 'end',
  open: controlledOpen,
  onOpenChange,
  ariaLabel = 'Popover panel',
  widthClassName = 'w-80 max-w-[calc(100vw-2rem)]',
  className,
}: PopoverProps) {
  const [internalOpen, setInternalOpen] = useState(false);
  const isControlled = controlledOpen !== undefined;
  const isOpen = isControlled ? controlledOpen : internalOpen;

  const containerRef = useRef<HTMLDivElement>(null);
  const popoverId = useId();

  const setOpen = useCallback(
    (next: boolean) => {
      if (!isControlled) setInternalOpen(next);
      onOpenChange?.(next);
    },
    [isControlled, onOpenChange]
  );

  useEffect(() => {
    if (!isOpen) return;
    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        const triggerEl = containerRef.current?.querySelector<HTMLElement>('[aria-controls]');
        triggerEl?.focus({ preventScroll: true });
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, setOpen]);

  const triggerProps = isValidElement(trigger) ? trigger.props : {};
  const enhancedTrigger = cloneElement(trigger, {
    'aria-expanded': isOpen,
    'aria-controls': isOpen ? popoverId : undefined,
    onClick: (event: unknown) => {
      setOpen(!isOpen);
      if (typeof triggerProps.onClick === 'function') {
        (triggerProps.onClick as (e: unknown) => void)(event);
      }
    },
  });

  return (
    <div ref={containerRef} className={cn('relative inline-flex', className)}>
      {enhancedTrigger}
      {isOpen && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={ariaLabel}
          className={cn(
            'absolute top-full z-[var(--z-dropdown)] mt-2 rounded-lg border border-line-subtle bg-surface p-3 shadow-md',
            align === 'end' ? 'right-0' : 'left-0',
            widthClassName
          )}
        >
          {typeof children === 'function' ? children({ close: () => setOpen(false) }) : children}
        </div>
      )}
    </div>
  );
}

