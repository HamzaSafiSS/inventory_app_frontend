import { Banknote, Landmark, Smartphone } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { StatusBadge, type BadgeTone } from '../common/StatusBadge';
import { Card } from '../layout/Card';
import { IdentifierChip } from './IdentifierChip';
import { MoneyDisplay } from './MoneyDisplay';

export type PaymentMethodKind = 'CASH' | 'BANK_TRANSFER' | 'MOBILE_MONEY';

export interface PaymentStatusDisplayProps {
  paymentNumber: string;
  method: PaymentMethodKind;
  statusLabel: string;
  statusTone: BadgeTone;
  receivedAmount: number;
  allocatedAmount: number;
  unallocatedAmount: number;
  currency?: string;
  className?: string;
}

const METHOD_META: Record<PaymentMethodKind, { label: string; icon: typeof Banknote }> = {
  CASH: { label: 'Cash', icon: Banknote },
  BANK_TRANSFER: { label: 'Bank Transfer', icon: Landmark },
  MOBILE_MONEY: { label: 'Mobile Money', icon: Smartphone },
};

export function PaymentStatusDisplay({
  paymentNumber,
  method,
  statusLabel,
  statusTone,
  receivedAmount,
  allocatedAmount,
  unallocatedAmount,
  currency = 'ETB',
  className,
}: PaymentStatusDisplayProps) {
  const meta = METHOD_META[method];

  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <IdentifierChip value={paymentNumber} />
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-secondary">
            <Icon icon={meta.icon} size="xs" />
            <span>{meta.label}</span>
          </span>
        </div>
        <StatusBadge label={statusLabel} tone={statusTone} />
      </div>

      <dl className="grid grid-cols-1 gap-2 border-t border-line-subtle pt-3 sm:grid-cols-3 m-0">
        <div className="rounded-sm bg-subtle px-3 py-2">
          <dt className="text-[11px] text-ink-muted">Received</dt>
          <dd className="m-0 mt-0.5 text-xs">
            <MoneyDisplay amount={receivedAmount} currency={currency} />
          </dd>
        </div>
        <div className="rounded-sm bg-subtle px-3 py-2">
          <dt className="text-[11px] text-ink-muted">Allocated</dt>
          <dd className="m-0 mt-0.5 text-xs">
            <MoneyDisplay amount={allocatedAmount} currency={currency} />
          </dd>
        </div>
        <div className="rounded-sm bg-subtle px-3 py-2">
          <dt className="text-[11px] text-ink-muted">Unallocated</dt>
          <dd className="m-0 mt-0.5 text-xs">
            <MoneyDisplay amount={unallocatedAmount} currency={currency} />
          </dd>
        </div>
      </dl>
    </Card>
  );
}

