import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';

export interface ButtonGroupProps {
  children: ReactNode;
  attached?: boolean;
  align?: 'start' | 'end' | 'between';
  className?: string;
}

export function ButtonGroup({
  children,
  attached = false,
  align = 'start',
  className,
}: ButtonGroupProps) {
  return (
    <div
      role="group"
      className={cn(
        'flex flex-wrap items-center',
        attached
          ? 'gap-0 [&>*:not(:first-child)]:-ml-px [&>*:not(:first-child)]:rounded-l-none [&>*:not(:last-child)]:rounded-r-none'
          : 'gap-2',
        align === 'end' && 'justify-end',
        align === 'between' && 'justify-between',
        className
      )}
    >
      {children}
    </div>
  );
}

