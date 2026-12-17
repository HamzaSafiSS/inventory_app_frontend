import type { ReactNode } from 'react';
import { Inbox, type LucideIcon } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: ReactNode;
  tone?: 'neutral' | 'brand' | 'warning';
  headingAs?: 'h1' | 'h3';
  className?: string;
}

const WELL_CLASSES: Record<NonNullable<EmptyStateProps['tone']>, string> = {
  neutral: 'bg-subtle text-ink-secondary',
  brand: 'bg-brand-tint text-brand',
  warning: 'bg-status-warning-bg text-status-warning-text',
};

export function EmptyState({
  icon = Inbox,
  title,
  description,
  action,
  tone = 'neutral',
  headingAs = 'h3',
  className,
}: EmptyStateProps) {
  const HeadingTag = headingAs;
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-lg border border-line-subtle bg-surface px-6 py-8 text-center md:py-10',
        className
      )}
    >
      <div
        className={cn(
          'flex h-14 w-14 items-center justify-center rounded-full',
          WELL_CLASSES[tone]
        )}
      >
        <Icon icon={icon} size="xl" className="h-7 w-7" />
      </div>
      <HeadingTag className="mt-4 text-base font-semibold text-ink">{title}</HeadingTag>
      {description && <p className="mt-1.5 max-w-md text-sm text-ink-secondary">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  );
}

