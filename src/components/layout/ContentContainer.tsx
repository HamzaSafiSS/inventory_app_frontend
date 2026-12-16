import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '../../utils/cn';

export type ContainerVariant = 'workspace' | 'portal' | 'narrow' | 'split-form';

export interface ContentContainerProps extends HTMLAttributes<HTMLDivElement> {
  variant?: ContainerVariant;
  children: ReactNode;
}

const CONTAINER_MAX_WIDTH: Record<ContainerVariant, string> = {
  workspace: 'max-w-[var(--layout-max-workspace)]',
  portal: 'max-w-[var(--layout-max-portal)]',
  narrow: 'max-w-[var(--layout-max-form-single)]',
  'split-form': 'max-w-[var(--layout-max-form-split)]',
};

export function ContentContainer({
  variant = 'workspace',
  children,
  className,
  ...rest
}: ContentContainerProps) {
  return (
    <div
      className={cn(
        'mx-auto w-full px-4 py-6 md:px-6 md:py-6',
        CONTAINER_MAX_WIDTH[variant],
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

