import { cn } from '../../utils/cn';

export interface DividerProps {
  orientation?: 'horizontal' | 'vertical';
  label?: string;
  className?: string;
}

export function Divider({
  orientation = 'horizontal',
  label,
  className,
}: DividerProps) {
  if (orientation === 'vertical') {
    return (
      <div
        role="separator"
        aria-orientation="vertical"
        className={cn('h-5 w-px shrink-0 bg-line-subtle', className)}
      />
    );
  }

  if (label) {
    return (
      <div role="separator" className={cn('flex items-center gap-3', className)}>
        <span className="h-px flex-1 bg-line-subtle" />
        <span className="text-xs font-medium text-ink-muted">{label}</span>
        <span className="h-px flex-1 bg-line-subtle" />
      </div>
    );
  }

  return <hr className={cn('my-4 border-0 border-t border-line-subtle', className)} />;
}

