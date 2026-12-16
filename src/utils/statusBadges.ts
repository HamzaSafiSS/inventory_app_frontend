import type { BadgeTone } from '../components/common/StatusBadge';

const STATUS_TONE_MAP: Record<string, BadgeTone> = {
  // Positive / Active / Completed
  ACTIVE: 'success',
  APPROVED: 'success',
  CONFIRMED: 'success',
  COMPLETED: 'success',
  DELIVERED: 'success',
  DISPATCHED: 'success',
  PACKED: 'success',
  PICKED: 'success',
  RECEIVED: 'success',
  RECORDED: 'success',
  RESTOCKED: 'success',
  SUCCEEDED: 'success',
  AVAILABLE: 'success',
  UP: 'success',
  READ: 'success',

  // In-progress / Pending / Timed
  DRAFT: 'neutral',
  PENDING: 'warning',
  PENDING_CONFIRMATION: 'warning',
  SUBMITTED: 'info',
  PARTIALLY_RECEIVED: 'warning',
  PARTIALLY_ALLOCATED: 'warning',
  PICKING: 'info',
  READY_FOR_DISPATCH: 'info',
  READY_FOR_DELIVERY: 'info',
  IN_TRANSIT: 'info',
  OUT_FOR_DELIVERY: 'info',
  IN_PROGRESS: 'info',
  SCHEDULED: 'info',
  RETRY_PENDING: 'warning',
  PROCESSING: 'info',
  REQUESTED: 'warning',
  INSPECTED: 'info',
  RESERVED: 'info',
  ASSIGNED: 'info',
  ATTEMPTED: 'warning',
  QUARANTINED: 'warning',
  UNREAD: 'warning',
  SENT: 'info',

  // Negative / Failed / Rejected
  REJECTED: 'danger',
  CANCELLED: 'danger',
  FAILED: 'danger',
  EXPIRED: 'danger',
  RETURNED_TO_SENDER: 'danger',
  DAMAGED: 'danger',
  SUSPENDED: 'danger',
  INACTIVE: 'neutral',
  RELEASED: 'neutral',
  CONSUMED: 'neutral',
  DOWN: 'danger',
};

export function getStatusBadgeMeta(status?: string | null): {
  label: string;
  tone: BadgeTone;
} {
  if (!status) {
    return { label: 'UNKNOWN', tone: 'neutral' };
  }
  const normalized = status.trim().toUpperCase();
  return {
    label: normalized.replace(/_/g, ' '),
    tone: STATUS_TONE_MAP[normalized] ?? 'neutral',
  };
}

