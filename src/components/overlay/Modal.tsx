import { useId, useRef, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cn } from '../../utils/cn';
import { IconButton } from '../ui/IconButton';
import { useFocusTrap, useInertBackground, useScrollLock } from './hooks';

export type ModalSize = 'sm' | 'md' | 'lg';

export interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  size?: ModalSize;
  children: ReactNode;
  footer?: ReactNode;
  initialFocusRef?: RefObject<HTMLElement | null>;
  returnFocusTo?: RefObject<HTMLElement | null> | HTMLElement | null;
  closeOnEscape?: boolean;
  closeOnBackdrop?: boolean;
  isLoading?: boolean;
  hasUnsavedChanges?: boolean;
  unsavedChangesMessage?: string;
  className?: string;
}

const MODAL_WIDTH_CLASSES: Record<ModalSize, string> = {
  sm: 'md:max-w-[440px]',
  md: 'md:max-w-[560px]',
  lg: 'md:max-w-[720px]',
};

export function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  initialFocusRef,
  returnFocusTo,
  closeOnEscape = true,
  closeOnBackdrop = true,
  isLoading = false,
  hasUnsavedChanges = false,
  unsavedChangesMessage = 'You have unsaved changes. Are you sure you want to close?',
  className,
}: ModalProps) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const portalRootRef = useRef<HTMLDivElement>(null);

  const attemptClose = () => {
    if (isLoading) return;
    if (hasUnsavedChanges && typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (!window.confirm(unsavedChangesMessage)) {
        return;
      }
    }
    onClose();
  };

  useScrollLock(open);
  useInertBackground(open, portalRootRef);
  useFocusTrap({
    active: open,
    containerRef: dialogRef,
    initialFocusRef,
    returnFocusTo,
    onEscape: attemptClose,
    escapeDisabled: isLoading || !closeOnEscape,
  });

  if (!open) return null;

  return createPortal(
    <div
      ref={portalRootRef}
      className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center p-0 md:items-center md:p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (closeOnBackdrop && !isLoading) {
            attemptClose();
          }
        }}
        className="fixed inset-0 bg-surface-dark/45 transition-opacity"
      />
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        tabIndex={-1}
        className={cn(
          'relative z-[1] flex max-h-[90vh] w-full flex-col overflow-hidden rounded-t-2xl md:rounded-xl border border-line-subtle bg-surface shadow-lg focus:outline-none',
          MODAL_WIDTH_CLASSES[size],
          className
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line-subtle px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-semibold text-ink">
              {title}
            </h2>
            {description && (
              <p id={descriptionId} className="mt-1 text-sm text-ink-secondary">
                {description}
              </p>
            )}
          </div>
          <IconButton
            icon={X}
            size="sm"
            variant="ghost"
            aria-label="Close modal"
            disabled={isLoading}
            onClick={attemptClose}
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

