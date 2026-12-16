import { Loader2 } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface SpinnerProps {
  size?: 'sm' | 'md' | 'lg';
  label?: string;
  className?: string;
}

const SPINNER_ICON_SIZE = {
  sm: 'sm',
  md: 'lg',
  lg: 'xl',
} as const;

export function Spinner({ size = 'md', label = 'Loading...', className }: SpinnerProps) {
  return (
    <span role="status" aria-live="polite" className={cn('inline-flex items-center gap-2', className)}>
      <Icon icon={Loader2} size={SPINNER_ICON_SIZE[size]} className="animate-spin text-brand" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

