import type { LucideIcon } from 'lucide-react';
import type { StatusTone } from '../../styles/tokens';
import { cn } from '../../utils/cn';
import { Icon } from './Icon';

export type BadgeTone = StatusTone;

export interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  size?: 'sm' | 'md';
  icon?: LucideIcon;
  className?: string;
}

/**
 * Semantic status pill aligned with Phase 3.2 tokens.
 * `tone="danger"` maps strictly to `--color-error-{bg,text,border}`.
 */
const TONE_CLASSES: Record<BadgeTone, string> = {
  success:
    'bg-[var(--color-success-bg,#ecfdf3)] text-[var(--color-success-text,#166534)] border-[var(--color-success-border,#bbf7d0)]',
  warning:
    'bg-[var(--color-warning-bg,#fffbeb)] text-[var(--color-warning-text,#92400e)] border-[var(--color-warning-border,#fde68a)]',
  danger:
    'bg-[var(--color-error-bg,#fef2f2)] text-[var(--color-error-text,#b91c1c)] border-[var(--color-error-border,#fecaca)]',
  info:
    'bg-[var(--color-info-bg,#eff6ff)] text-[var(--color-info-text,#1d4ed8)] border-[var(--color-info-border,#bfdbfe)]',
  neutral:
    'bg-[var(--color-bg-subtle,#f1f5f3)] text-[var(--color-text-secondary,#475569)] border-[var(--color-border-strong,#cbd5e1)]',
};

export function StatusBadge({
  label,
  tone = 'neutral',
  size = 'md',
  icon,
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-pill border font-semibold whitespace-nowrap',
        size === 'sm' ? 'h-5 px-2 text-[11px]' : 'h-6 px-2.5 text-xs',
        TONE_CLASSES[tone],
        className
      )}
    >
      {icon ? (
        <Icon icon={icon} size="xs" className="h-3.5 w-3.5" />
      ) : (
        <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-current" />
      )}
      {label}
    </span>
  );
}
