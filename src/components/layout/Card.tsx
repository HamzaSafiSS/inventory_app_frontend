import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  padding?: 'none' | 'compact' | 'default';
  interactive?: boolean;
  tone?: 'default' | 'spotlight';
  children: ReactNode;
}

const PADDING_CLASSES: Record<NonNullable<CardProps['padding']>, string> = {
  none: 'p-0',
  compact: 'p-4',
  default: 'p-4 md:p-5',
};

export function Card({
  padding = 'default',
  interactive = false,
  tone = 'default',
  children,
  className,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-lg border shadow-xs',
        tone === 'spotlight'
          ? 'rounded-xl border-brand-tint-border bg-brand-tint'
          : 'border-line-subtle bg-surface',
        interactive &&
          'transition-all duration-150 hover:border-line-strong hover:shadow-sm',
        PADDING_CLASSES[padding],
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardHeader({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-b border-line-subtle pb-3.5 mb-4',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardBody({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn('min-w-0', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardFooter({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'mt-4 flex flex-wrap items-center justify-end gap-2 border-t border-line-subtle pt-3.5',
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

