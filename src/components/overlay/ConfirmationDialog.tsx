import { useId, useRef, useState, type ReactNode, type RefObject } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { Button } from '../ui/Button';
import { FormLabel, ValidationMessage } from '../ui/FormField';
import { Textarea } from '../ui/Textarea';
import { useFocusTrap, useInertBackground, useScrollLock } from './hooks';

export type ConfirmationVariant = 'destructive' | 'warning' | 'primary';

export interface ConfirmationDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (reason?: string) => void | Promise<void>;
  title: string;
  impactSummary: string;
  confirmLabel: string;
  cancelLabel?: string;
  variant?: ConfirmationVariant;
  isLoading?: boolean;
  requireReason?: boolean;
  reasonLabel?: string;
  reasonPlaceholder?: string;
  reasonRequiredError?: string;
  extraContent?: ReactNode;
  returnFocusTo?: RefObject<HTMLElement | null> | HTMLElement | null;
}

function ConfirmationDialogContent({
  onClose,
  onConfirm,
  title,
  impactSummary,
  confirmLabel,
  cancelLabel = 'Cancel',
  variant = 'destructive',
  isLoading = false,
  requireReason = false,
  reasonLabel = 'Reason',
  reasonPlaceholder = 'Enter reason for audit log...',
  reasonRequiredError = 'A reason is required to complete this action.',
  extraContent,
  returnFocusTo,
}: Omit<ConfirmationDialogProps, 'open'>) {
  const titleId = useId();
  const descriptionId = useId();
  const reasonId = useId();
  const reasonErrorId = useId();

  const dialogRef = useRef<HTMLDivElement>(null);
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  const portalRootRef = useRef<HTMLDivElement>(null);

  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);

  const handleClose = () => {
    if (isLoading) return;
    onClose();
  };

  useScrollLock(true);
  useInertBackground(true, portalRootRef);
  useFocusTrap({
    active: true,
    containerRef: dialogRef,
    initialFocusRef: cancelButtonRef,
    returnFocusTo,
    onEscape: handleClose,
    escapeDisabled: isLoading,
  });

  const handleSubmit = () => {
    if (isLoading) return;

    const trimmedReason = reason.trim();
    if (requireReason && trimmedReason.length === 0) {
      setReasonError(reasonRequiredError);
      reasonRef.current?.focus();
      return;
    }

    setReasonError(null);
    void onConfirm(requireReason ? trimmedReason : undefined);
  };

  const isDestructive = variant === 'destructive';

  return createPortal(
    <div
      ref={portalRootRef}
      className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center p-0 md:items-center md:p-4"
    >
      <div
        aria-hidden="true"
        onClick={() => {
          if (!isLoading) handleClose();
        }}
        className="fixed inset-0 bg-surface-dark/45"
      />
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
        className="relative z-[1] flex max-h-[90vh] w-full max-w-full flex-col overflow-hidden rounded-t-2xl md:max-w-[440px] md:rounded-xl border border-line-subtle bg-surface shadow-lg focus:outline-none"
      >
        <div className="flex items-start gap-3.5 px-5 pt-5 pb-4">
          <div
            className={cn(
              'flex h-10 w-10 shrink-0 items-center justify-center rounded-full',
              isDestructive
                ? 'bg-status-error-bg text-status-error-text'
                : variant === 'warning'
                  ? 'bg-status-warning-bg text-status-warning-text'
                  : 'bg-brand-tint text-brand'
            )}
          >
            <Icon icon={isDestructive ? ShieldAlert : AlertTriangle} size="md" />
          </div>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-base font-semibold text-ink">
              {title}
            </h2>
            <p id={descriptionId} className="mt-1.5 text-sm text-ink-secondary">
              {impactSummary}
            </p>
          </div>
        </div>

        {(extraContent || requireReason) && (
          <div className="flex flex-1 flex-col gap-3 overflow-y-auto px-5 pb-4">
            {extraContent}
            {requireReason && (
              <div className="flex flex-col gap-1.5">
                <FormLabel htmlFor={reasonId} required>
                  {reasonLabel}
                </FormLabel>
                <Textarea
                  ref={reasonRef}
                  id={reasonId}
                  value={reason}
                  disabled={isLoading}
                  isInvalid={Boolean(reasonError)}
                  aria-required="true"
                  aria-describedby={reasonError ? reasonErrorId : undefined}
                  placeholder={reasonPlaceholder}
                  onChange={(event) => {
                    setReason(event.target.value);
                    if (reasonError && event.target.value.trim().length > 0) {
                      setReasonError(null);
                    }
                  }}
                />
                {reasonError && (
                  <ValidationMessage id={reasonErrorId}>{reasonError}</ValidationMessage>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-col-reverse gap-2 border-t border-line-subtle bg-subtle/40 px-5 py-3.5 sm:flex-row sm:justify-end">
          <Button
            ref={cancelButtonRef}
            variant="outline"
            disabled={isLoading}
            onClick={handleClose}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={isDestructive ? 'destructive' : 'primary'}
            isLoading={isLoading}
            onClick={handleSubmit}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </div>,
    document.body
  );
}

/**
 * Accessible alertdialog confirmation implementing Phase 3.3 Section F.1 (Solution 3).
 */
export function ConfirmationDialog({ open, ...props }: ConfirmationDialogProps) {
  if (!open) return null;
  return <ConfirmationDialogContent {...props} />;
}
