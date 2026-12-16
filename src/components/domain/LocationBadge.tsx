import { Building2, Warehouse } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';

export interface LocationBadgeProps {
  warehouseName: string;
  warehouseCode?: string;
  branchName?: string;
  className?: string;
}

export function LocationBadge({
  warehouseName,
  warehouseCode,
  branchName,
  className,
}: LocationBadgeProps) {
  return (
    <div className={cn('inline-flex flex-wrap items-center gap-1.5 text-xs', className)}>
      <span className="inline-flex items-center gap-1.5 rounded-sm border border-line-subtle bg-subtle px-2 py-0.5 font-medium text-ink">
        <Icon icon={Warehouse} size="xs" className="text-brand" />
        <span>{warehouseName}</span>
        {warehouseCode && <code className="font-mono text-[11px] text-ink-muted">({warehouseCode})</code>}
      </span>
      {branchName && (
        <span className="inline-flex items-center gap-1 text-ink-muted">
          <Icon icon={Building2} size="xs" />
          <span>{branchName}</span>
        </span>
      )}
    </div>
  );
}

