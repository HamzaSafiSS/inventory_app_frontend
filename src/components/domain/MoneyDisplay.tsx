import { AlertCircle } from 'lucide-react';
import { cn } from '../../utils/cn';
import { formatCurrency } from '../../utils/formatters';
import { Icon } from '../common/Icon';

export interface MoneyDisplayProps {
  amount: number;
  currency?: string;
  highlightNegative?: boolean;
  className?: string;
}

export function MoneyDisplay({
  amount,
  currency = 'ETB',
  highlightNegative = true,
  className,
}: MoneyDisplayProps) {
  const isNegative = amount < 0;
  const formatted = formatCurrency(Math.abs(amount), currency);

  return (
    <span
      className={cn(
        'inline-flex items-center justify-end gap-1 font-medium tabular-nums whitespace-nowrap',
        isNegative && highlightNegative ? 'text-status-error-text' : 'text-ink',
        className
      )}
    >
      {isNegative && highlightNegative && (
        <Icon icon={AlertCircle} size="xs" aria-label="Negative amount" />
      )}
      <span>{isNegative ? `-${formatted}` : formatted}</span>
    </span>
  );
}

