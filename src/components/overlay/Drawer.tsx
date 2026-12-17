import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { IconButton } from '../ui/IconButton';
import { useFocusTrap, useInertBackground, useScrollLock } from './hooks';

export type DrawerSize = 'sm' | 'md' | 'lg';
export type DrawerSide = 'left' | 'right';

export interface DrawerProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  side?: DrawerSide;
  size?: DrawerSize;
  children: ReactNode;
  footer?: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusTo?: RefObject<HTMLElement | null> | HTMLElement | null;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  isLoading?: boolean;
  className?: string;
}

const DRAWER_SIZE_CLASSES: Record<DrawerSize, string> = {
  sm: 'w-full max-w-[280px]',
  md: 'w-full md:max-w-[480px]',
  lg: 'w-full md:max-w-[640px]',
};

export function Drawer({
  open,
  onClose,
  title,
  description,
  side = 'right',
  size = 'md',
  children,
  footer,
  initialFocusRef,
  returnFocusTo,
  closeOnEscape = true,
  closeOnBackdrop = true,
  isLoading = false,
  className,
}: DrawerProps) {
  const titleId = useId();
  const descriptionId = useId();
  const drawerRef = useRef<HTMLDivElement>(null);
  const portalRootRef = useRef<HTMLDivElement>(null);

  const handleClose = () => {
    if (isLoading) return;
    onClose();
  };

  useScrollLock(open);
  useInertBackground(open, portalRootRef);
  useFocusTrap({
    active: open,
    containerRef: drawerRef,
    initialFocusRef,
    returnFocusTo,
    onEscape: handleClose,
    escapeDisabled: isLoading || !closeOnEscape,
  });

  if (!open) return null;

  return createPortal(
    <div
      ref={portalRootRef}
      className={cn(
        'fixed inset-0 z-[var(--z-drawer)] flex',
        side === 'left' ? 'justify-start' : 'justify-end'
      )}
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (closeOnBackdrop && !isLoading) handleClose();
        }}
        className="fixed inset-0 bg-surface-dark/45"
      />
      <div
        ref={drawerRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-[1] flex h-full flex-col bg-surface shadow-lg focus:outline-none',
          side === 'left' ? 'border-r border-line-subtle' : 'border-l border-line-subtle',
          DRAWER_SIZE_CLASSES[size],
          className
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-line-subtle px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-ink">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-1 text-xs text-ink-secondary">
                {description}
              </p>
            )}
          </div>
          <IconButton
            icon={X}
            size="sm"
            variant="ghost"
            aria-label="Close drawer"
            disabled={isLoading}
            onClick={handleClose}
          />
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-subtle bg-subtle/40 px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body
  );
}

