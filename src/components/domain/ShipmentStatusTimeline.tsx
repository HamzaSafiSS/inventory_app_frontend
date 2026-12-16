import { cn } from '../../utils/cn';
import { StatusBadge, type BadgeTone } from '../common/StatusBadge';
import { Timeline, type TimelineEntry } from '../data-display/KpiAndMeta';
import { WorkflowStepper, type WorkflowStep } from '../feedback/WorkflowStepper';
import { Card } from '../layout/Card';
import { IdentifierChip } from './IdentifierChip';

export interface ShipmentStatusTimelineProps {
  deliveryNumber: string;
  trackingNumber?: string;
  statusLabel: string;
  statusTone: BadgeTone;
  steps?: WorkflowStep[];
  entries?: TimelineEntry[];
  variant?: 'internal' | 'portal';
  className?: string;
}

export function ShipmentStatusTimeline({
  deliveryNumber,
  trackingNumber,
  statusLabel,
  statusTone,
  steps,
  entries,
  variant = 'internal',
  className,
}: ShipmentStatusTimelineProps) {
  return (
    <Card className={cn('flex flex-col gap-4', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line-subtle pb-3">
        <div className="flex flex-wrap items-center gap-2">
          <IdentifierChip value={deliveryNumber} />
          {trackingNumber && (
            <IdentifierChip label="Tracking" value={trackingNumber} copyable />
          )}
        </div>
        <StatusBadge label={statusLabel} tone={statusTone} />
      </div>

      {steps && steps.length > 0 && <WorkflowStepper steps={steps} />}

      {entries && entries.length > 0 && (
        <Timeline entries={entries} hideActor={variant === 'portal'} />
      )}
    </Card>
  );
}

