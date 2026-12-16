import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { Card } from './Card';

export interface SplitLayoutProps {
  main: ReactNode;
  aside: ReactNode;
  className?: string;
}

export function SplitLayout({ main, aside, className }: SplitLayoutProps) {
  return (
    <div className={cn('grid grid-cols-1 items-start gap-6 lg:grid-cols-12', className)}>
      <div className="min-w-0 lg:col-span-8 flex flex-col gap-5">{main}</div>
      <aside className="min-w-0 lg:col-span-4">{aside}</aside>
    </div>
  );
}

export interface DetailPanelProps {
  title?: string;
  children: ReactNode;
  footer?: ReactNode;
  sticky?: boolean;
  className?: string;
}

export function DetailPanel({
  title,
  children,
  footer,
  sticky = true,
  className,
}: DetailPanelProps) {
  return (
    <Card
      className={cn(sticky && 'lg:sticky lg:top-[88px]', className)}
    >
      {title && (
        <h3 className="mb-3 border-b border-line-subtle pb-2.5 text-base font-semibold text-ink">
          {title}
        </h3>
      )}
      <div className="flex flex-col gap-3">{children}</div>
      {footer && <div className="mt-4 border-t border-line-subtle pt-4">{footer}</div>}
    </Card>
  );
}

export interface ResponsiveGridProps {
  cols?: 1 | 2 | 3 | 4;
  children: ReactNode;
  className?: string;
}

const GRID_CLASSES: Record<NonNullable<ResponsiveGridProps['cols']>, string> = {
  1: 'grid-cols-1',
  2: 'grid-cols-1 md:grid-cols-2',
  3: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 md:grid-cols-2 lg:grid-cols-4',
};

export function ResponsiveGrid({ cols = 4, children, className }: ResponsiveGridProps) {
  return (
    <div className={cn('grid gap-4 md:gap-5', GRID_CLASSES[cols], className)}>
      {children}
    </div>
  );
}

export interface FormSectionProps {
  title: string;
  description?: string;
  columns?: 1 | 2;
  children: ReactNode;
  className?: string;
}

export function FormSection({
  title,
  description,
  columns = 1,
  children,
  className,
}: FormSectionProps) {
  return (
    <Card className={className}>
      <div className="border-b border-line-subtle pb-3 mb-4">
        <h3 className="text-base font-semibold text-ink">{title}</h3>
        {description && <p className="mt-1 text-xs text-ink-muted">{description}</p>}
      </div>
      <div
        className={cn(
          'grid gap-4',
          columns === 2 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1'
        )}
      >
        {children}
      </div>
    </Card>
  );
}

