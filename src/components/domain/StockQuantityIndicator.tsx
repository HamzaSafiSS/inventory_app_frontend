import { cn } from '../../utils/cn';
import { formatQuantity } from '../../utils/formatters';
import { StatusBadge } from '../common/StatusBadge';

export interface StockQuantityIndicatorProps {
  onHand: number;
  reserved: number;
  available: number;
  damaged?: number;
  quarantined?: number;
  inTransit?: number;
  mode?: 'inline' | 'grid';
  className?: string;
}

export function StockQuantityIndicator({
  onHand,
  reserved,
  available,
  damaged,
  quarantined,
  inTransit,
  mode = 'grid',
  className,
}: StockQuantityIndicatorProps) {
  const isOut = available <= 0;

  if (mode === 'inline') {
    return (
      <div className={cn('inline-flex items-center gap-3 text-xs tabular-nums', className)}>
        <span className="text-ink-secondary">
          On-Hand: <strong className="text-ink">{formatQuantity(onHand)}</strong>
        </span>
        <span className="text-ink-secondary">
          Res: <strong className="text-ink">{formatQuantity(reserved)}</strong>
        </span>
        <StatusBadge
          size="sm"
          label={`Avl ${formatQuantity(available)}`}
          tone={isOut ? 'danger' : 'success'}
        />
      </div>
    );
  }

  const metrics: Array<{ label: string; value: number; tone?: 'danger' | 'warning' }> = [
    { label: 'On-Hand', value: onHand },
    { label: 'Reserved', value: reserved },
    { label: 'Available', value: available, tone: isOut ? 'danger' : undefined },
  ];

  if (damaged !== undefined) metrics.push({ label: 'Damaged', value: damaged, tone: damaged > 0 ? 'danger' : undefined });
  if (quarantined !== undefined) metrics.push({ label: 'Quarantined', value: quarantined, tone: quarantined > 0 ? 'warning' : undefined });
  if (inTransit !== undefined) metrics.push({ label: 'In-Transit', value: inTransit });

  return (
    <dl className={cn('grid grid-cols-2 gap-2 sm:grid-cols-3 m-0', className)}>
      {metrics.map((metric) => (
        <div key={metric.label} className="rounded-md border border-line-subtle bg-subtle/60 px-3 py-2">
          <dt className="text-[11px] font-medium text-ink-muted">{metric.label}</dt>
          <dd
            className={cn(
              'm-0 mt-0.5 text-sm font-semibold tabular-nums',
              metric.tone === 'danger' && 'text-status-error-text',
              metric.tone === 'warning' && 'text-status-warning-text',
              !metric.tone && 'text-ink'
            )}
          >
            {formatQuantity(metric.value)}
          </dd>
        </div>
      ))}
    </dl>
  );
}

