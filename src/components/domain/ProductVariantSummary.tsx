import { Package } from 'lucide-react';
import { cn } from '../../utils/cn';
import { Icon } from '../common/Icon';
import { StatusBadge } from '../common/StatusBadge';
import { IdentifierChip } from './IdentifierChip';

export interface ProductVariantSummaryProps {
  productName: string;
  variantName?: string;
  sku: string;
  imageUrl?: string;
  trackSerial?: boolean;
  trackBatch?: boolean;
  trackExpiry?: boolean;
  compact?: boolean;
  className?: string;
}

export function ProductVariantSummary({
  productName,
  variantName,
  sku,
  imageUrl,
  trackSerial = false,
  trackBatch = false,
  trackExpiry = false,
  compact = false,
  className,
}: ProductVariantSummaryProps) {
  return (
    <div className={cn('flex items-center gap-3 min-w-0', className)}>
      {!compact && (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-md border border-line-subtle bg-subtle text-ink-muted">
          {imageUrl ? (
            <img src={imageUrl} alt={productName} className="h-full w-full object-cover" />
          ) : (
            <Icon icon={Package} size="md" />
          )}
        </div>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="truncate text-sm font-medium text-ink">{productName}</span>
          {variantName && (
            <span className="truncate text-xs text-ink-secondary">({variantName})</span>
          )}
        </div>
        <div className="mt-1 flex flex-wrap items-center gap-1.5">
          <IdentifierChip value={sku} />
          {trackSerial && <StatusBadge size="sm" label="Serial" tone="info" />}
          {trackBatch && <StatusBadge size="sm" label="Batch" tone="neutral" />}
          {trackExpiry && <StatusBadge size="sm" label="Expiry" tone="warning" />}
        </div>
      </div>
    </div>
  );
}

