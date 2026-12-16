import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import type { ControlSize } from '../../styles/tokens';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { Tooltip } from '../overlay/Tooltip';
import type { ButtonVariant } from './Button';

export interface IconButtonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> {
  icon: LucideIcon;
  'aria-label': string;
  variant?: Extract<ButtonVariant, 'outline' | 'ghost' | 'primary' | 'secondary' | 'destructive'>;
  size?: ControlSize;
  isLoading?: boolean;
  tooltip?: string;
  disabledReason?: string;
}

const ICON_BTN_VARIANT_CLASSES: Record<NonNullable<IconButtonProps['variant']>, string> = {
  ghost: 'bg-transparent text-ink-secondary border-transparent hover:bg-subtle hover:text-ink',
  outline: 'bg-surface text-ink border-line-subtle shadow-xs hover:bg-surface-hover',
  primary: 'bg-brand text-ink-inverse border-transparent hover:bg-brand-hover',
  secondary: 'bg-brand-secondary text-ink-inverse border-transparent hover:bg-brand-secondary-hover',
  destructive: 'bg-status-error-solid text-ink-inverse border-transparent hover:bg-status-error-solid-hover',
};

const ICON_BTN_SIZE_CLASSES: Record<ControlSize, string> = {
  sm: 'h-[var(--control-height-sm)] w-[var(--control-height-sm)] rounded-sm',
  md: 'h-[var(--touch-target-min)] w-[var(--touch-target-min)] md:h-[var(--control-height-md)] md:w-[var(--control-height-md)] rounded-md',
  lg: 'h-[var(--control-height-lg)] w-[var(--control-height-lg)] rounded-md',
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(function IconButton(
  {
    icon,
    'aria-label': ariaLabel,
    variant = 'ghost',
    size = 'md',
    type = 'button',
    isLoading = false,
    disabled = false,
    tooltip,
    disabledReason,
    className,
    onClick,
    ...rest
  },
  ref
) {
  const isBlocked = disabled || isLoading;
  const iconSize = size === 'lg' ? 'md' : 'sm';

  const buttonNode = (
    <button
      ref={ref}
      type={type}
      aria-label={ariaLabel}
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
        'inline-flex shrink-0 items-center justify-center border transition-colors duration-150',
        ICON_BTN_SIZE_CLASSES[size],
        ICON_BTN_VARIANT_CLASSES[variant],
        isBlocked &&
          'cursor-not-allowed bg-state-disabled-bg text-state-disabled-text border-state-disabled-border hover:bg-state-disabled-bg',
        className
      )}
      {...rest}
    >
      {isLoading ? (
        <Icon icon={Loader2} size={iconSize} className="animate-spin" />
      ) : (
        <Icon icon={icon} size={iconSize} />
      )}
    </button>
  );

  const tooltipContent = isBlocked && disabledReason ? disabledReason : tooltip;
  if (tooltipContent) {
    return <Tooltip content={tooltipContent}>{buttonNode}</Tooltip>;
  }

  return buttonNode;
});

