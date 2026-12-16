import type { ReactNode } from 'react';
import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  count?: number;
  action?: ReactNode;
  actionLabel?: string;
  actionTo?: string;
  className?: string;
}

export function SectionHeader({
  title,
  subtitle,
  count,
  action,
  actionLabel,
  actionTo,
  className,
}: SectionHeaderProps) {
  return (
    <div className={cn('mb-3 flex flex-wrap items-baseline justify-between gap-2', className)}>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          {count !== undefined && (
            <span className="inline-flex h-5 items-center rounded-pill bg-subtle px-2 text-xs font-semibold text-ink-secondary tabular-nums">
              {count}
            </span>
          )}
        </div>
        {subtitle && <p className="mt-0.5 text-xs text-ink-muted">{subtitle}</p>}
      </div>
      {action ??
        (actionLabel && actionTo && (
          <Link
            to={actionTo}
            className="inline-flex items-center gap-1 text-sm font-medium text-brand hover:text-brand-hover hover:underline"
          >
            <span>{actionLabel}</span>
            <Icon icon={ArrowRight} size="xs" />
          </Link>
        ))}
    </div>
  );
}

