import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { Breadcrumbs, type BreadcrumbItem } from '../navigation/Breadcrumbs';

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  breadcrumbs?: BreadcrumbItem[];
  badge?: ReactNode;
  meta?: ReactNode;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({
  title,
  subtitle,
  breadcrumbs,
  badge,
  meta,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <header className={cn('mb-6 border-b border-line-subtle pb-4', className)}>
      {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-xl font-bold tracking-tight text-ink md:text-2xl">{title}</h1>
            {badge}
          </div>
          {subtitle && <p className="mt-1 text-sm text-ink-secondary">{subtitle}</p>}
          {meta && <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">{meta}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
