import type { ReactNode } from 'react';
import { cn } from '../../utils/cn';
import { StatusBadge, type BadgeTone } from '../common/StatusBadge';
import { InlineNotice } from '../feedback/InlineNotice';
import { Card } from '../layout/Card';
import { IdentifierChip } from './IdentifierChip';
import { MoneyDisplay } from './MoneyDisplay';

export interface OrderStatusSummaryProps {
  orderNumber: string;
  statusLabel: string;
  statusTone: BadgeTone;
  sourceLabel?: string;
  companyName?: string;
  totalPayable: number;
  paidAmount?: number;
  outstandingBalance?: number;
  currency?: string;
  reservationNotice?: string;
  variant?: 'internal' | 'portal';
  actions?: ReactNode;
  className?: string;
}

export function OrderStatusSummary({
  orderNumber,
  statusLabel,
  statusTone,
  sourceLabel,
  companyName,
  totalPayable,
  paidAmount,
  outstandingBalance,
  currency = 'ETB',
  reservationNotice,
  variant = 'internal',
  actions,
  className,
}: OrderStatusSummaryProps) {
  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <IdentifierChip value={orderNumber} />
            {variant === 'internal' && sourceLabel && (
              <StatusBadge size="sm" label={sourceLabel} tone="neutral" />
            )}
          </div>
          {companyName && <span className="text-xs text-ink-secondary">{companyName}</span>}
        </div>
        <StatusBadge label={statusLabel} tone={statusTone} />
      </div>

      {reservationNotice && <InlineNotice tone="warning">{reservationNotice}</InlineNotice>}

      <dl className="grid grid-cols-1 gap-2 border-t border-line-subtle pt-3 text-xs m-0">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-ink-muted">Total Payable</dt>
          <dd className="m-0 text-sm">
            <MoneyDisplay amount={totalPayable} currency={currency} />
          </dd>
        </div>
        {paidAmount !== undefined && (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-muted">Paid</dt>
            <dd className="m-0">
              <MoneyDisplay amount={paidAmount} currency={currency} />
            </dd>
          </div>
        )}
        {outstandingBalance !== undefined && (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-ink-muted">Outstanding</dt>
            <dd className="m-0">
              <MoneyDisplay amount={outstandingBalance} currency={currency} />
            </dd>
          </div>
        )}
      </dl>

      {actions && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-line-subtle pt-3">
          {actions}
        </div>
      )}
    </Card>
  );
}

