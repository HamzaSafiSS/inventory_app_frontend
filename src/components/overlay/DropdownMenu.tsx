import {
  cloneElement,
  isValidElement,
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
} from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface DropdownMenuItem {
  id: string;
  label: string;
  icon?: LucideIcon;
  onSelect?: () => void;
  disabled?: boolean;
  tone?: 'default' | 'danger';
  dividerAbove?: boolean;
}

export interface DropdownMenuProps {
  trigger: ReactElement<Record<string, unknown>>;
  items: DropdownMenuItem[];
  align?: 'start' | 'end';
  ariaLabel?: string;
  className?: string;
}

export function DropdownMenu({
  trigger,
  items,
  align = 'end',
  ariaLabel = 'Actions menu',
  className,
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [initialFocusTarget, setInitialFocusTarget] = useState<'first' | 'last'>('first');
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const itemsRef = useRef(items);
  const initialFocusTargetRef = useRef(initialFocusTarget);
  const menuId = useId();

  useEffect(() => {
    itemsRef.current = items;
    initialFocusTargetRef.current = initialFocusTarget;
  });

  const enabledIndices = items
    .map((item, idx) => (item.disabled ? -1 : idx))
    .filter((idx) => idx !== -1);

  const restoreTriggerFocus = () => {
    const triggerButton = containerRef.current?.querySelector<HTMLElement>(
      '[aria-haspopup="menu"]'
    );
    triggerButton?.focus({ preventScroll: true });
  };

  useEffect(() => {
    if (!open) return;

    const currentItems = itemsRef.current;
    const currentEnabled = currentItems
      .map((item, idx) => (item.disabled ? -1 : idx))
      .filter((idx) => idx !== -1);

    if (currentEnabled.length > 0) {
      const targetIndex =
        initialFocusTargetRef.current === 'last'
          ? currentEnabled[currentEnabled.length - 1]
          : currentEnabled[0];
      itemRefs.current[targetIndex]?.focus();
    }

    const onPointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        restoreTriggerFocus();
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const handleMenuKeyDown = (event: ReactKeyboardEvent<HTMLDivElement>) => {
    if (enabledIndices.length === 0) return;
    const currentIndex = itemRefs.current.findIndex((el) => el === document.activeElement);
    const currentPos = enabledIndices.indexOf(currentIndex);

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      const nextPos = currentPos === -1 ? 0 : (currentPos + 1) % enabledIndices.length;
      itemRefs.current[enabledIndices[nextPos]]?.focus();
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      const prevPos = currentPos <= 0 ? enabledIndices.length - 1 : currentPos - 1;
      itemRefs.current[enabledIndices[prevPos]]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      itemRefs.current[enabledIndices[0]]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      itemRefs.current[enabledIndices[enabledIndices.length - 1]]?.focus();
    }
  };

  const triggerProps = isValidElement(trigger) ? trigger.props : {};
  const existingOnClick =
    typeof triggerProps.onClick === 'function'
      ? (triggerProps.onClick as (e: unknown) => void)
      : undefined;
  const existingOnKeyDown =
    typeof triggerProps.onKeyDown === 'function'
      ? (triggerProps.onKeyDown as (e: unknown) => void)
      : undefined;

  const enhancedTrigger = cloneElement(trigger, {
    'aria-haspopup': 'menu',
    'aria-expanded': open,
    'aria-controls': open ? menuId : undefined,
    onClick: (event: unknown) => {
      setInitialFocusTarget('first');
      setOpen((prev) => !prev);
      existingOnClick?.(event);
    },
    onKeyDown: (event: ReactKeyboardEvent<HTMLElement>) => {
      if (!open && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
        event.preventDefault();
        setInitialFocusTarget(event.key === 'ArrowUp' ? 'last' : 'first');
        setOpen(true);
      }
      existingOnKeyDown?.(event);
    },
  });

  return (
    <div ref={containerRef} className={cn('relative inline-flex', className)}>
      {enhancedTrigger}
      {open && (
        <div
          id={menuId}
          role="menu"
          aria-label={ariaLabel}
          onKeyDown={handleMenuKeyDown}
          className={cn(
            'absolute top-full z-[var(--z-dropdown)] mt-1.5 min-w-[200px] rounded-md border border-line-subtle bg-surface p-1 shadow-md',
            align === 'end' ? 'right-0' : 'left-0'
          )}
        >
          {items.map((item, idx) => (
            <div key={item.id}>
              {item.dividerAbove && (
                <div className="my-1 border-t border-line-subtle" role="separator" />
              )}
              <button
                ref={(node) => {
                  itemRefs.current[idx] = node;
                }}
                type="button"
                role="menuitem"
                disabled={item.disabled}
                onClick={() => {
                  if (item.disabled) return;
                  item.onSelect?.();
                  setOpen(false);
                }}
                className={cn(
                  'flex w-full items-center gap-2.5 rounded-sm px-3 py-2 text-left text-sm transition-colors',
                  item.tone === 'danger'
                    ? 'text-status-error-text hover:bg-status-error-bg'
                    : 'text-ink hover:bg-surface-hover',
                  item.disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent'
                )}
              >
                {item.icon && <Icon icon={item.icon} size="sm" />}
                <span>{item.label}</span>
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
