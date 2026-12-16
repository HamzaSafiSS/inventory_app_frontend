import { cn } from '../../utils/cn';

export interface SkeletonProps {
  variant?: 'text' | 'card' | 'table-row' | 'detail-panel';
  rows?: number;
  className?: string;
}

export function Skeleton({ variant = 'text', rows = 1, className }: SkeletonProps) {
  if (variant === 'card') {
    return (
      <div
        aria-busy="true"
        aria-label="Loading content"
        className={cn('rounded-lg border border-line-subtle bg-surface p-5 shadow-xs', className)}
      >
        <div className="h-3.5 w-24 animate-pulse rounded-xs bg-line-subtle" />
        <div className="mt-3 h-7 w-32 animate-pulse rounded-xs bg-subtle" />
        <div className="mt-3 h-3 w-20 animate-pulse rounded-xs bg-line-subtle" />
      </div>
    );
  }

  if (variant === 'table-row') {
    return (
      <div aria-busy="true" aria-label="Loading table rows" className={cn('flex flex-col divide-y divide-line-subtle', className)}>
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} className="flex h-12 items-center gap-4 px-4">
            <div className="h-3.5 w-20 animate-pulse rounded-xs bg-line-subtle" />
            <div className="h-3.5 flex-1 animate-pulse rounded-xs bg-subtle" />
            <div className="h-3.5 w-24 animate-pulse rounded-xs bg-line-subtle" />
            <div className="h-5 w-20 animate-pulse rounded-pill bg-subtle" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'detail-panel') {
    return (
      <div
        aria-busy="true"
        aria-label="Loading details"
        className={cn('flex flex-col gap-3 rounded-lg border border-line-subtle bg-surface p-5 shadow-xs', className)}
      >
        <div className="h-5 w-40 animate-pulse rounded-xs bg-line-subtle" />
        <div className="h-3.5 w-full animate-pulse rounded-xs bg-subtle" />
        <div className="h-3.5 w-5/6 animate-pulse rounded-xs bg-subtle" />
        <div className="mt-2 h-9 w-full animate-pulse rounded-md bg-line-subtle" />
      </div>
    );
  }

  return (
    <div aria-busy="true" aria-label="Loading" className={cn('flex flex-col gap-2', className)}>
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="h-4 w-full animate-pulse rounded-xs bg-line-subtle" />
      ))}
    </div>
  );
}

