import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import type { ControlSize } from '../../styles/tokens';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { Tooltip } from '../overlay/Tooltip';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive'
  | 'destructive-outline'
  | 'link';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ControlSize;
  isLoading?: boolean;
  loadingText?: string;
  leadingIcon?: LucideIcon;
  trailingIcon?: LucideIcon;
  disabledReason?: string;
  fullWidth?: boolean;
  children?: ReactNode;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-ink-inverse border-transparent shadow-xs hover:bg-brand-hover active:bg-brand-active',
  secondary:
    'bg-brand-secondary text-ink-inverse border-transparent shadow-xs hover:bg-brand-secondary-hover',
  outline:
    'bg-surface text-ink border-line-strong shadow-xs hover:bg-surface-hover',
  ghost:
    'bg-transparent text-ink-secondary border-transparent hover:bg-subtle hover:text-ink',
  destructive:
    'bg-status-error-solid text-ink-inverse border-transparent shadow-xs hover:bg-status-error-solid-hover',
  'destructive-outline':
    'bg-surface text-status-error-text border-status-error-border hover:bg-status-error-bg',
  link:
    'bg-transparent text-brand border-transparent px-1 h-auto min-h-0 hover:text-brand-hover hover:underline',
};

const SIZE_CLASSES: Record<ControlSize, string> = {
  sm: 'min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-sm)] px-3 text-[13px] rounded-sm',
  md: 'min-h-[var(--touch-target-min)] md:min-h-0 md:h-[var(--control-height-md)] px-4 text-sm rounded-md',
  lg: 'h-[var(--control-height-lg)] px-5 text-sm rounded-md',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    type = 'button',
    isLoading = false,
    loadingText,
    leadingIcon,
    trailingIcon,
    disabled = false,
    disabledReason,
    fullWidth = false,
    className,
    children,
    onClick,
    ...rest
  },
  ref
) {
  const isBlocked = disabled || isLoading;
  const iconSize = size === 'sm' ? 'xs' : 'sm';

  const buttonNode = (
    <button
      ref={ref}
      type={type}
      disabled={disabledReason ? undefined : isBlocked}
      aria-disabled={isBlocked ? 'true' : undefined}
      aria-busy={isLoading ? 'true' : undefined}
      onClick={(event) => {
        if (isBlocked) {
          event.preventDefault();
          return;
        }
        onClick?.(event);
      }}
      className={cn(
        'inline-flex items-center justify-center gap-2 border font-medium transition-colors duration-150 select-none',
        variant !== 'link' && SIZE_CLASSES[size],
        VARIANT_CLASSES[variant],
        isBlocked &&
          variant !== 'link' &&
          'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border shadow-none hover:bg-state-disabled-bg',
        isBlocked && variant === 'link' && 'cursor-not-allowed opacity-60 hover:no-underline',
        fullWidth && 'w-full',
        className
      )}
      {...rest}
    >
      {isLoading ? (
        <Icon icon={Loader2} size={iconSize} className="animate-spin" />
      ) : (
        leadingIcon && <Icon icon={leadingIcon} size={iconSize} />
      )}
      <span>{isLoading && loadingText ? loadingText : children}</span>
      {!isLoading && trailingIcon && <Icon icon={trailingIcon} size={iconSize} />}
    </button>
  );

  if (isBlocked && disabledReason) {
    return <Tooltip content={disabledReason}>{buttonNode}</Tooltip>;
  }

  return buttonNode;
});

