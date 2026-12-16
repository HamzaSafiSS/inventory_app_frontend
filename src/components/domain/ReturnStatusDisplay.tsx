import { cn } from '../../utils/cn';
import { formatQuantity } from '../../utils/formatters';
import { StatusBadge, type BadgeTone } from '../common/StatusBadge';
import { Card } from '../layout/Card';
import { IdentifierChip } from './IdentifierChip';

export interface ReturnStatusDisplayProps {
  returnNumber: string;
  statusLabel: string;
  statusTone: BadgeTone;
  restocked: number;
  damaged: number;
  quarantined: number;
  rejected: number;
  className?: string;
}

export function ReturnStatusDisplay({
  returnNumber,
  statusLabel,
  statusTone,
  restocked,
  damaged,
  quarantined,
  rejected,
  className,
}: ReturnStatusDisplayProps) {
  const buckets = [
    { label: 'Restocked', value: restocked, tone: 'text-status-success-text' },
    { label: 'Damaged', value: damaged, tone: 'text-status-error-text' },
    { label: 'Quarantined', value: quarantined, tone: 'text-status-warning-text' },
    { label: 'Rejected', value: rejected, tone: 'text-ink-secondary' },
  ];

  return (
    <Card className={cn('flex flex-col gap-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <IdentifierChip value={returnNumber} />
        <StatusBadge label={statusLabel} tone={statusTone} />
      </div>

      <dl className="grid grid-cols-2 gap-2 border-t border-line-subtle pt-3 sm:grid-cols-4 m-0">
        {buckets.map((bucket) => (
          <div key={bucket.label} className="rounded-sm bg-subtle px-3 py-2">
            <dt className="text-[11px] text-ink-muted">{bucket.label}</dt>
            <dd className={cn('m-0 mt-0.5 text-sm font-semibold tabular-nums', bucket.tone)}>
              {formatQuantity(bucket.value)}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}

